package com.julienots.terrier;

import java.io.Closeable;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Locale;
import java.util.concurrent.ArrayBlockingQueue;

/** One local two-player session. Only the host simulates and saves the garden. */
final class GardenLink implements Closeable {
    interface Events {
        void emit(String event, String value);
    }

    private static final int PORT = 41729;
    private static final String VERSION = "Terrier/6 ";
    private final Events events;
    private final InetAddress local;
    private volatile boolean closed;
    private volatile ServerSocket listener;
    private volatile Socket peer;
    private volatile ArrayBlockingQueue<String> outbound;

    GardenLink(InetAddress local, Events events) {
        this.events = events;
        this.local = local;
    }

    // Encoding the low 16 bits avoids scanning, broadcasts, and location permissions.
    static InetAddress destination(InetAddress local, String code) throws IOException {
        if (!code.matches("[0-9]{11}")) throw new IOException("code");
        int address = Integer.parseInt(code.substring(0, 5));
        if (address > 65535) throw new IOException("address");
        byte[] bytes = local.getAddress();
        bytes[2] = (byte) (address >> 8);
        bytes[3] = (byte) address;
        return InetAddress.getByAddress(bytes);
    }

    // Called on a worker thread. Loopback is used only by the JVM integration tests.
    void run(String invitation) {
        try {
            if (!(local instanceof Inet4Address) || !(local.isSiteLocalAddress() || local.isLoopbackAddress())) {
                events.emit("wifi", "");
                return;
            }
            if (closed) return;
            if (invitation.isEmpty()) host();
            else join(invitation);
        } catch (IOException | SecurityException ex) {
            // Report one terminal event below, unless this was an intentional shutdown.
        } finally {
            if (!closed && local != null) events.emit("closed", "");
            close();
        }
    }

    private void host() throws IOException {
        byte[] ip = local.getAddress();
        int tail = (ip[2] & 255) * 256 + (ip[3] & 255);
        String code = String.format(Locale.ROOT, "%05d%06d", tail, new SecureRandom().nextInt(1000000));
        try (ServerSocket server = new ServerSocket()) {
            listener = server;
            if (closed) return;
            server.setReuseAddress(true);
            server.bind(new InetSocketAddress(local, PORT), 2);
            events.emit("code", code);
            int attempts = 0;
            while (!closed && attempts < 10) {
                try (Socket socket = server.accept()) {
                    peer = socket;
                    if (closed) return;
                    InetAddress address = socket.getInetAddress();
                    if (!address.isSiteLocalAddress() && !address.isLoopbackAddress()) continue;
                    socket.setSoTimeout(2500);
                    DataInputStream in = new DataInputStream(socket.getInputStream());
                    DataOutputStream out = new DataOutputStream(socket.getOutputStream());
                    if (!(VERSION + code).equals(in.readUTF())) {
                        attempts++;
                        out.writeUTF("refused");
                        continue;
                    }
                    attempts = 0;
                    out.writeUTF("ok");
                    exchange(socket, in, out, true);
                } catch (IOException ex) {
                    if (server.isClosed()) return;
                } finally {
                    peer = null;
                }
            }
        }
    }

    private void join(String code) throws IOException {
        InetAddress target = destination(local, code);
        if (target.equals(local)) return;
        try (Socket socket = new Socket()) {
            peer = socket;
            if (closed) return;
            socket.bind(new InetSocketAddress(local, 0));
            socket.connect(new InetSocketAddress(target, PORT), 4200);
            socket.setSoTimeout(3500);
            DataInputStream in = new DataInputStream(socket.getInputStream());
            DataOutputStream out = new DataOutputStream(socket.getOutputStream());
            out.writeUTF(VERSION + code);
            if ("ok".equals(in.readUTF())) exchange(socket, in, out, false);
        }
    }

    private void exchange(Socket socket, DataInputStream in, DataOutputStream out, boolean host)
            throws IOException {
        socket.setTcpNoDelay(true);
        // The guest sends an idle input immediately, before its first WebGL frame.
        // Allow for cold shader compilation, then restore the normal inactivity timeout.
        int startupPackets = 3;
        socket.setSoTimeout(90000);
        ArrayBlockingQueue<String> queue = new ArrayBlockingQueue<>(8);
        outbound = queue;
        Thread writer = new Thread(() -> {
            try {
                while (!closed && !socket.isClosed()) {
                    byte[] data = queue.take().getBytes(StandardCharsets.UTF_8);
                    out.writeInt(data.length);
                    out.write(data);
                }
            } catch (IOException | InterruptedException ex) {
                quietlyClose(socket);
            }
        }, "TerrierSend");
        writer.start();
        try {
            if (host) events.emit("connected", "");
            long start = System.nanoTime();
            int received = 0;
            while (!closed) {
                int length = in.readInt();
                if (length <= 0 || length > (host ? 512 : 32768)) return;
                if (System.nanoTime() - start > 1000000000L) {
                    start = System.nanoTime();
                    received = 0;
                }
                if (++received > 100) return;
                byte[] data = new byte[length];
                in.readFully(data);
                if (startupPackets > 0 && --startupPackets == 0) socket.setSoTimeout(30000);
                events.emit("message", new String(data, StandardCharsets.UTF_8));
            }
        } finally {
            outbound = null;
            writer.interrupt();
            if (host && !closed) events.emit("left", "");
        }
    }

    // Don't block the JS interface on a slow client.
    void send(String data) {
        ArrayBlockingQueue<String> queue = outbound;
        if (queue != null && data != null && data.length() <= 32768) queue.offer(data);
    }

    private static void quietlyClose(Closeable c) {
        if (c == null) return;
        try { c.close(); } catch (IOException ignored) {}
    }

    @Override public void close() {
        closed = true;
        quietlyClose(listener);
        quietlyClose(peer);
    }
}
