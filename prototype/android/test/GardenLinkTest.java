package com.julienots.terrier;

import java.net.InetAddress;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Run on a desktop JVM using only the local loopback network. */
public final class GardenLinkTest {
    private static final class Phone implements AutoCloseable {
        final GardenLink link;
        final LinkedBlockingQueue<String> events = new LinkedBlockingQueue<>();

        Phone(String local, String code) throws Exception {
            link = new GardenLink(local == null ? null : InetAddress.getByName(local),
                    (kind, data) -> events.add(kind + data));
            new Thread(() -> link.run(code)).start();
        }

        String expect(String type) throws Exception {
            String result = events.poll(5, TimeUnit.SECONDS);
            if (result == null || !result.startsWith(type)) throw new AssertionError(type + " vs " + result);
            return result.substring(type.length());
        }

        @Override public void close() { link.close(); }
    }

    public static void main(String[] args) throws Exception {
        if (args.length > 0 && args[0].equals("cold-start")) {
            try (Phone host = new Phone("127.0.0.3", "");
                 Phone guest = new Phone("127.0.0.4", host.expect("code"))) {
                host.expect("connected");
                guest.link.send("idle");
                host.expect("messageidle");
                host.link.send("initial");
                guest.expect("messageinitial");
                Thread.sleep(32000);
                guest.link.send("sprint");
                host.expect("messagesprint");
                host.link.send("ready");
                guest.expect("messageready");
            }
            System.out.println("OK · reprise après 32 secondes de chargement");
            return;
        }
        try (Phone offline = new Phone(null, "")) { offline.expect("wifi"); }
        InetAddress local = InetAddress.getByName("192.168.10.22");
        if (!"192.168.1.1".equals(GardenLink.destination(local,"00257123456").getHostAddress()))
            throw new AssertionError("address");
        try (Phone host = new Phone("127.0.0.1", "")) {
            String code = host.expect("code");
            if (!code.matches("00001[0-9]{6}")) throw new AssertionError("code");
            String wrong = code.substring(0,10) + (code.endsWith("0") ? "1" : "0");
            try (Phone guest = new Phone("127.0.0.2",wrong)) { guest.expect("closed"); }
            for (int i=0; i<2; i++) {
                try (Phone guest = new Phone("127.0.0.2",code)) {
                    host.expect("connected");
                    guest.link.send("input");
                    host.expect("messageinput");
                    host.link.send("état du jardin 🌿");
                    guest.expect("messageétat du jardin 🌿");
                }
                host.expect("left");
            }
            try (Phone guest = new Phone("127.0.0.2",code)) {
                host.expect("connected");
                host.close();
                guest.expect("closed");
            }
        }
        System.out.println("OK · Wi-Fi absent, invitation, refus, commandes, état, départ, retour et fermeture");
    }
}
