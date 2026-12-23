import { createServer } from 'node:http'
import { randomInt } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { bundle } from './build.js'
import { gzipSync } from 'node:zlib'
const bytes = Buffer.from(await bundle()),
  compressed = gzipSync(bytes)
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path !== '/' && path !== '/Terrier.html') {
    res.writeHead(404)
    res.end()
    return
  }
  const zip = req.headers['accept-encoding']?.includes('gzip')
  res.setHeader('content-type', 'text/html; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  if (zip) res.setHeader('Content-Encoding', 'gzip')
  res.end(zip ? compressed : bytes)
})
const relay = new WebSocketServer({ server, path: '/duo', maxPayload: 32768 })
const gardens = new Map()
function send(socket, msg) {
  if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 200000)
    socket.send(JSON.stringify(msg))
}
relay.on('connection', (socket, req) => {
  const origin = req.headers.origin
  if (
    !URL.canParse(origin) ||
    ![req.headers.host, req.headers['x-forwarded-host']].includes(new URL(origin).host)
  ) {
    socket.close()
    return
  }
  socket.alive = true
  socket.on('error', () => socket.terminate())
  socket.on('pong', () => (socket.alive = true))
  let room,
    isHost = false
  socket.on('message', (buffer) => {
    let m
    try {
      m = JSON.parse(buffer.toString())
    } catch {
      return
    }
    if (!m || typeof m !== 'object') return
    if (!room) {
      if (m.type === 'host' && gardens.size < 128) {
        let code
        do {
          code = String(randomInt(100000, 1000000))
        } while (gardens.has(code))
        room = { host: socket, code }
        isHost = true
        gardens.set(code, room)
        send(socket, { type: 'code', code })
      } else if (m.type === 'join') {
        const target = gardens.get(m.code)
        if (!target || target.guest) {
          send(socket, { type: 'refused' })
          return socket.close()
        }
        room = target
        room.guest = socket
        send(room.host, { type: 'connected' })
      }
      return
    }
    if (isHost && m.type === 'state') send(room.guest, m)
    if (!isHost && m.type === 'input' && Number.isFinite(m.data?.dx) && Number.isFinite(m.data?.dz)) {
      send(room.host, {
        type: 'input',
        data: { dx: m.data.dx, dz: m.data.dz, run: m.data.run === true },
      })
    }
    if (!isHost && m.type === 'action' && typeof m.what === 'string' && m.what.length < 20) {
      send(room.host, { type: 'action', what: m.what })
    }
  })
  socket.on('close', () => {
    if (!room) return
    if (isHost) {
      gardens.delete(room.code)
      room.guest?.close()
    } else {
      room.guest = null
      send(room.host, { type: 'left' })
    }
  })
})
setInterval(() => {
  for (const socket of relay.clients) {
    if (!socket.alive) socket.terminate()
    else {
      socket.alive = false
      socket.ping()
    }
  }
}, 10000).unref()
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () =>
  console.log('Terrier • port', server.address().port),
)
