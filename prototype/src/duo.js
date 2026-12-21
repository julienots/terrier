let serial = 0

// The native bridge sends transport events separately from untrusted peer messages.
// Both transports deliver the same state and actions to the simulation.
export function openChannel(android, joinCode, receive, failed) {
  const guest = !!joinCode
  let active = true
  const local = (message) => {
    if (active) receive(message)
  }
  function parse(data, native) {
    if (!active || typeof data !== 'string' || data.length > 32768) return
    try {
      const m = JSON.parse(data)
      if (!m || typeof m !== 'object') return
      if (m.type === 'input' || m.type === 'action') {
        if (guest) return
        if (m.type === 'input' && Number.isFinite(m.data?.dx) && Number.isFinite(m.data?.dz))
          local({ type: 'input', data: { dx: m.data.dx, dz: m.data.dz } })
        if (m.type === 'action' && typeof m.what === 'string' && m.what.length < 20) local(m)
      } else if (m.type === 'state') {
        if (!guest) return
        if (!validState(m.game)) return failed('version')
        local(m)
      } else if (!native) {
        if (guest && m.type === 'refused') failed('closed')
        if (
          !guest &&
          (m.type === 'connected' || m.type === 'left' || (m.type === 'code' && /^\d{6}$/.test(m.code)))
        )
          local(m)
      }
    } catch {
      failed('version')
    }
  }
  if (android) {
    const bridge = window.TerrierAndroid
    const session = ++serial
    window.terrierDuo = (token, kind, value) => {
      if (!active || session !== token) return
      if (kind === 'message') parse(value, true)
      else if (kind === 'closed' || kind === 'wifi') failed(kind)
      else if (!guest && kind === 'code' && /^\d{11}$/.test(value)) local({ type: 'code', code: value })
      else if (!guest && (kind === 'connected' || kind === 'left')) local({ type: kind })
    }
    bridge.openDuo(session, joinCode || '')
    return {
      send: (message) => bridge.sendDuo(session, JSON.stringify(message)),
      close: () => {
        active = false
        bridge.closeDuo(session)
      },
    }
  }
  const socket = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/duo',
  )
  const send = (m) => {
    if (active && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 60000)
      socket.send(JSON.stringify(m))
  }
  socket.onopen = () => send(guest ? { type: 'join', code: joinCode } : { type: 'host' })
  socket.onmessage = (event) => parse(event.data, false)
  socket.onclose = () => {
    if (active) failed('closed')
  }
  return {
    send,
    close() {
      active = false
      socket.close()
    },
  }
}

// Only plain game data may reach the guest's HUD and map templates.
function safe(value, depth = 0) {
  if (depth > 10) return false
  if (typeof value === 'string') return value.length < 240 && !/[<>"'`&]/.test(value)
  if (typeof value === 'number') return Number.isFinite(value)
  if (!value || typeof value === 'boolean') return true
  return Object.keys(value).every(
    (key) => /^\w{1,32}$/.test(key) && key !== '__proto__' && safe(value[key], depth + 1),
  )
}
export function validState(g) {
  return (
    g?.version === 4 &&
    g.duo === true &&
    g.players?.length === 2 &&
    g.players.every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.z)) &&
    g.boat &&
    g.plot &&
    g.bag &&
    g.button &&
    g.built &&
    Array.isArray(g.notes) &&
    g.notes.every((i) => Number.isInteger(i) && i >= 0 && i < 7) &&
    safe(g)
  )
}
