import { makeView } from './view.js'
import { icon } from './icons.js'
import { createGame, tick, idle, act, unplug, notify } from './game.js'
import {
  sites,
  home,
  door,
  nearest,
  clamp,
  dist,
  interaction,
  isNear,
  isNight,
  stock,
  objective,
  plans,
  canBuild,
} from './world.js'
const $ = (q) => document.querySelector(q)
const show = (q, v) => ($(q).hidden = !v)
const label = (q, text) => {
  if ($(q).textContent !== String(text)) $(q).textContent = text
}
for (const node of document.querySelectorAll('[data-icon]'))
  node.insertAdjacentHTML('afterbegin', icon(node.dataset.icon))
const button = (id, text, gold = false) =>
  '<button data-cmd="' + id + '" class="' + (gold ? 'gold' : '') + '">' + text + '</button>'
const online = /^https?:$/.test(location.protocol)
const saveKey = 'terrier.souche.v1'
let game,
  id = 0,
  view,
  playing = false,
  dialog = '',
  yaw = 0,
  pitch = 0.29,
  toastTime = 0,
  lastSignal = 0,
  previousHp = 100,
  started = 0
let channel,
  code = '',
  connecting = false,
  remote = idle,
  remoteAt = 0,
  sentAt = 0,
  lastSave = 0,
  blockedSave = false
let sound = true,
  audio,
  lastPhase = -1,
  guide = null,
  helpEnd = 0
function saved() {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey))
    if (data?.version === 1 && data.players?.length === 2) {
      unplug(data)
      return data
    }
  } catch {}
}
function save() {
  if (playing && !id)
    try {
      localStorage.setItem(saveKey, JSON.stringify(game))
      blockedSave = false
    } catch {
      blockedSave = true
    }
}
function playTone(hz, length = 0.29, volume = 0.095) {
  if (!audio || !sound || !hz) return
  const wave = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime
  wave.type = 'sine'
  wave.frequency.value = hz
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.017)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
  wave.connect(gain)
  gain.connect(audio.destination)
  wave.start()
  wave.stop(now + length + 0.02)
}
function enableAudio() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}
// The home melody gains one more note at each discovered landmark.
let nextMusic = 0,
  beat = 0
function score(now) {
  if (!audio || !sound || now < nextMusic) return
  const night = isNight(game)
  const notes = [294, ...game.notes.map((n) => sites[n].tone), 440]
  const pitch = notes[beat % notes.length]
  const tune = night ? [147, 165, 196, 156] : [147, 196, 220, 165]
  if (beat % 4 === 0) playTone(tune[(beat / 4) % 4], night ? 0.6 : 2.8, 0.038)
  if (night || beat % 4 !== 3) {
    playTone(pitch, night ? 0.31 : 1.55, night ? 0.036 : 0.026)
    playTone(pitch * 2, 0.52, 0.008)
  }
  beat = (beat + 1) % 16
  nextMusic = now + (night ? 450 : 1250)
}
function soundToggle() {
  sound = !sound
  enableAudio()
  $('.audio').innerHTML = icon(sound ? 'sound' : 'mute')
  if (dialog === 'pause') pauseMenu()
  playTone(523)
}
function toast(text, ms = 2300) {
  label('#toast', text)
  toastTime = performance.now() + ms
  show('#toast', true)
}
function panel(key, title, html, wide = false) {
  dialog = key
  resetInput()
  label('#heading', title)
  $('#content').innerHTML = html
  $('#panel').classList.toggle('wide', wide)
  show('#shade', true)
  $('#panel').scrollTop = 0
}
function close() {
  if (connecting) {
    disconnect()
    connecting = false
  }
  show('#shade', false)
  dialog = ''
  lastFrame = performance.now()
}
function menu() {
  save()
  disconnect()
  playing = false
  id = 0
  close()
  show('#title', true)
  show('#hud', false)
  $('#play').innerHTML = icon('play') + (saved() ? 'Continuer' : 'Jouer')
}
async function start(fresh = false, joinCode = '') {
  enableAudio()
  close()
  show('#loading', true)
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  try {
    view ??= makeView($('#world'))
  } catch (err) {
    console.error(err)
    show('#loading', false)
    panel(
      'error',
      'Affichage 3D',
      '<p>Le jeu nécessite WebGL 2. Essaie un navigateur récent avec l’accélération graphique activée.</p>',
    )
    return
  }
  show('#loading', false)
  yaw = 0
  pitch = 0.29
  lastSignal = 0
  lastPhase = -1
  guide = null
  previousHp = 100
  if (joinCode) {
    panel('joining', 'Connexion', '<p>En attente de la souche…</p>')
    connecting = true
    connect(joinCode)
    return
  }
  game = fresh ? createGame() : saved() || createGame()
  id = 0
  enter()
}
function enter() {
  connecting = false
  close()
  playing = true
  $('#face').style.color = id ? '#abbbc5' : '#f18a35'
  label('#name', id ? 'Brume' : 'Sureau')
  started = performance.now()
  helpEnd = started + 9000
  show('#title', false)
  show('#hud', true)
  show('#toast', false)
  lastSignal = game.signal
  playTone(294)
  setTimeout(() => playTone(440), 200)
}
function pauseMenu() {
  save()
  const saveInfo = id
    ? 'Ton sac reste dans ce jardin.'
    : blockedSave
      ? 'Stockage indisponible sur cet appareil.'
      : 'Partie sauvegardée sur cet appareil.'
  panel(
    'pause',
    game.duo ? 'En équipe' : 'Pause',
    '<p>' +
      saveInfo +
      (game.duo ? ' Le monde continue pendant ce menu.' : '') +
      '</p>' +
      button('back', 'Reprendre', true) +
      button('help', 'Commandes') +
      button('audio', sound ? 'Couper le son' : 'Activer le son') +
      button('screen', 'Plein écran') +
      (!id && !game.duo ? button('reset', 'Nouvelle partie') : '') +
      button('exit', id ? 'Quitter le jardin' : 'Retour à l’accueil'),
  )
}
function controls() {
  panel(
    'help',
    'Commandes',
    `<p>Déplace-toi avec le joystick ou les touches ZQSD, WASD ou les flèches. Fais glisser le décor pour tourner la caméra.</p>
 <p><b>E</b> pour utiliser le bouton doré, <b>Espace</b> pour sauter, <b>F</b> pour frapper ou tirer une graine à distance et <b>Maj</b> pour esquiver.</p>
 <p><b>M</b> ouvre la carte. Touche l’objectif pour réorienter la vue. Approche de la porte turquoise pour construire et faire tomber la nuit. Trouve les sept notes pour doubler tes dégâts au contact.</p>` +
      button('back', 'Compris', true),
  )
}
function baseMenu() {
  const offset = dialog === 'base' ? $('#panel').scrollTop : 0
  const cards = plans
    .map((plan) => {
      const reason = canBuild(game, plan.id),
        cost = Object.entries(plan.price)
          .map(([k, n]) => n + ' ' + stock[k][0].toLowerCase())
          .join(' · ')
      return (
        '<div class="row"><div><b>' +
        plan.name +
        '</b><small>' +
        plan.info +
        '</small>' +
        cost +
        '</div><button ' +
        (reason ? 'disabled' : 'class="gold"') +
        ' data-cmd="build:' +
        plan.id +
        '">' +
        (reason || 'Construire') +
        '</button></div>'
      )
    })
    .join('')
  panel(
    'base',
    'La souche',
    '<p>Cœur ' +
      game.hp +
      '/300  ·  Bois ' +
      game.bag.wood +
      '  ·  Fibres ' +
      game.bag.fiber +
      '  ·  Graines ' +
      game.bag.grain +
      '</p>' +
      cards +
      (!id && !isNight(game) ? button('night', 'Passer à la nuit', true) : '') +
      button('back', 'Retour'),
    true,
  )
  $('#panel').scrollTop = offset
}
function mapMenu() {
  panel(
    'map',
    'Le jardin',
    `<svg id="atlas" viewBox="-58 -58 116 116" xmlns="http://www.w3.org/2000/svg"></svg>
 <p id="route"></p><p class="hint">Touche une note pour la suivre ou le centre pour rentrer.</p>` +
      button('home', 'Retour à la souche') +
      button('guide', 'Suivre l’objectif', true),
    true,
  )
  const svg = $('#atlas')
  const p = game.players[id]
  svg.innerHTML = `<circle r="58" fill="#75884b"/><circle r="54" stroke="#dadd85" stroke-dasharray="2 2" fill="#9ea45d" stroke-width=".6"/><ellipse cx="26" cy="17" rx="11" ry="9" fill="#4a8f89" stroke="#b1d0a6"/>
 <g stroke="#ebcc86" stroke-width="2" fill="none">${sites.map((s) => '<path d="M-3 0 Q ' + (s.x * 0.7 + 7) + ' ' + s.z * 0.7 + ' ' + s.x + ' ' + s.z + '"/>').join('')}</g>
 <g fill="#183c2b">${Array.from({ length: 69 }, (_, i) => '<circle cx="' + 55 * Math.cos(i * 2.39) + '" cy="' + 55 * Math.sin(i * 2.39) + '" r="' + (2 + (i % 4)) + '"/>').join('')}</g>
 ${sites.map((s) => '<g data-site="' + s.id + '" transform="translate(' + s.x + ',' + s.z + ')" style="cursor:pointer"><circle r="5.6" fill="#133d31" stroke="#edd598" stroke-width=".55"/><text y="2.3" text-anchor="middle" fill="' + (game.notes.includes(s.id) ? '#a6e981' : '#ffce60') + '" font-size="7">' + (game.notes.includes(s.id) ? '✓' : '♪') + '</text><text text-anchor="middle" y="9" font-size="3.3" fill="white" stroke="#304323" stroke-width=".8" paint-order="stroke">' + s.name.split(' ')[0] + '</text></g>').join('')}
 <g data-site="home" style="cursor:pointer"><circle cx="-3" r="4.3" fill="#80422b"/><text text-anchor="middle" x="-3" y="1.7" fill="#fff3ba" font-size="6">⌂</text></g>
 <circle cx="${p.x}" cy="${p.z}" r="2.2" fill="#ed6d2c" stroke="white" stroke-width=".8" pointer-events="none"/>
 ${game.duo ? '<circle cx="' + game.players[1 - id].x + '" cy="' + game.players[1 - id].z + '" r="2" fill="#84cfe8" stroke="white" stroke-width=".6" pointer-events="none"/>' : ''}`
  label('#route', nearest(p, sites).name + '   ·   ' + game.notes.length + ' / 7 notes')
  svg.onclick = (e) => {
    const el = e.target.closest('[data-site]')
    if (el) {
      guide = el.dataset.site === 'home' ? door : sites[+el.dataset.site]
      close()
    }
  }
}
function partyMenu() {
  if (!online) {
    panel(
      'party',
      'Jouer à deux',
      '<p>Le fichier téléchargé permet de jouer en solo. Pour le duo, ouvrez tous les deux le jeu sur le même serveur Terrier.</p>' +
        button('back', 'Compris', true),
    )
    return
  }
  const text = id
    ? 'Tu joues Brume dans le jardin de Sureau.'
    : code
      ? 'Code de ton jardin<div class="code">' +
        code +
        '</div>Sur le même serveur, choisis « Rejoindre » sur le deuxième appareil.'
      : 'Ouvre ton jardin pour créer un code à six chiffres. Une place est réservée à Brume.'
  panel(
    'party',
    'Jouer à deux',
    '<p>' +
      text +
      '</p>' +
      (game.duo
        ? '<p>Sureau et Brume sont réunis.</p>' + button('ping', 'Signaler ma position', true)
        : '') +
      (!id
        ? channel
          ? button('stop', 'Fermer le groupe')
          : button('host', 'Créer le code', true)
        : '') +
      button('back', 'Retour'),
  )
}
function joinMenu() {
  panel(
    'join',
    'Rejoindre un jardin',
    online
      ? '<p>Saisis le code affiché dans le menu Groupe de l’hôte.</p><input aria-label="Code" maxlength="6" placeholder="000000" inputmode="numeric" autocomplete="off" id="code">' +
          button('connect', 'Rejoindre', true)
      : '<p>La coopération nécessite le serveur Terrier. Le fichier autonome permet de jouer seul.</p>' +
          button('back', 'Retour', true),
  )
}
function send(m) {
  if (channel?.readyState === WebSocket.OPEN && channel.bufferedAmount < 60000)
    channel.send(JSON.stringify(m))
}
function disconnect() {
  const ws = channel
  channel = null
  ws?.close()
  code = ''
  remote = idle
  connecting = false
  if (game && !id) unplug(game)
}
function connect(joinCode) {
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/duo',
  )
  channel = ws
  const failure = () => {
    if (channel !== ws) return
    if (id) {
      playing = false
      id = 0
      show('#hud', false)
      show('#title', true)
    }
    disconnect()
    panel(
      'error',
      'Groupe fermé',
      '<p>Vérifie le code, la connexion et la place disponible chez l’hôte.</p>' +
        button('back', 'Retour', true),
    )
  }
  ws.onopen = () => send(joinCode ? { type: 'join', code: joinCode } : { type: 'host' })
  ws.onmessage = (event) => {
    if (channel !== ws) return
    const m = JSON.parse(event.data)
    if (m.type === 'code') {
      code = m.code
      if (dialog === 'party') partyMenu()
    }
    if (m.type === 'refused') failure()
    if (m.type === 'connected') {
      game.duo = true
      remote = idle
      notify(game, 'Brume a rejoint le jardin', 660)
      if (dialog === 'party') partyMenu()
    }
    if (m.type === 'left') {
      unplug(game)
      remote = idle
      notify(game, 'Brume est partie')
      if (dialog === 'party') partyMenu()
    }
    if (m.type === 'state' && joinCode && m.game?.version === 1) {
      game = m.game
      if (connecting) {
        id = 1
        enter()
      }
    }
    if (m.type === 'input' && m.data && game.duo) {
      remote = m.data
      remoteAt = performance.now()
    }
    if (m.type === 'action' && game.duo) {
      act(game, 1, m.what)
      if (dialog === 'base') baseMenu()
    }
  }
  ws.onclose = failure
  setTimeout(() => {
    if (channel === ws && (connecting || (!joinCode && !code))) failure()
  }, 10000)
}
function command(what) {
  if (!id) act(game, id, what)
  else send({ type: 'action', what })
  if (what === 'attack') playTone(149, 0.125, 0.043)
  if (what === 'use') playTone(375, 0.19, 0.04)
}
function use() {
  const choice = interaction(game, id)
  if (choice[0] === 'base') baseMenu()
  else command('use')
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    panel(
      'error',
      'Plein écran',
      '<p>Ce navigateur ne permet pas le plein écran. Pour agrandir le jeu, tourne le téléphone en mode paysage.</p>',
    )
  }
}
$('#content').onclick = (e) => {
  const cmd = e.target.closest('button')?.dataset.cmd
  if (!cmd) return
  if (cmd === 'back') close()
  if (cmd === 'screen') fullscreen()
  if (cmd === 'audio') soundToggle()
  if (cmd === 'exit') menu()
  if (cmd === 'host' && !channel) {
    connect()
    partyMenu()
  }
  if (cmd === 'stop') {
    disconnect()
    partyMenu()
  }
  if (cmd === 'ping') {
    command('ping')
    close()
  }
  if (cmd === 'help') controls()
  if (cmd === 'home' || cmd === 'guide') {
    guide = cmd === 'home' ? door : null
    close()
  }
  if (cmd === 'reset')
    panel(
      'reset',
      'Nouveau jardin',
      '<p>La sauvegarde locale sera remplacée, y compris les constructions et les sept notes.</p>' +
        button('back', 'Annuler', true) +
        button('confirm', 'Recommencer'),
    )
  if (cmd === 'confirm') start(true)
  if (cmd === 'connect') {
    const v = $('#code').value.trim()
    if (!/^\d{6}$/.test(v)) {
      label('#content p', 'Le code contient six chiffres.')
      return
    }
    start(false, v)
  }
  if (cmd === 'night') {
    command('night')
    guide = null
    yaw = Math.PI
    pitch = 0.42
    close()
  }
  if (cmd.startsWith('build:')) {
    command(cmd)
    if (id) close()
    else {
      save()
      baseMenu()
    }
  }
}
$('#play').onclick = () => start()
$('#join').onclick = joinMenu
$('#close').onclick = close
$('#shade').onclick = (e) => {
  if (e.target === $('#shade')) close()
}
$('#pause').onclick = pauseMenu
$('#map').onclick = mapMenu
$('#place').onclick = mapMenu
$('#party').onclick = partyMenu
$('#full').onclick = fullscreen
$('.audio').onclick = soundToggle
$('#goal').onclick = () => {
  const obj = destination()[1],
    p = game.players[id]
  yaw = Math.atan2(p.x - obj.x, p.z - obj.z)
  pitch = 0.32
}

const keys = new Set()
let joy = [0, 0],
  drag,
  stick,
  lastFrame = performance.now(),
  held = false,
  nextAttack = 0
function resetInput() {
  keys.clear()
  joy = [0, 0]
  stick = null
  drag = null
  held = false
  $('#joystick div').style.transform = ''
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || !playing || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Escape') {
    dialog ? close() : pauseMenu()
    return
  }
  if (dialog) {
    if (e.code === 'KeyM' && dialog === 'map') close()
    return
  }
  keys.add(e.code)
  if (e.code === 'KeyE') use()
  if (e.code === 'Space') {
    e.preventDefault()
    command('jump')
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') command('dodge')
  if (e.code === 'KeyM') mapMenu()
  if (e.code === 'KeyP') command('ping')
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', resetInput)
window.addEventListener('pagehide', save)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    resetInput()
    if (playing && !game.duo && !dialog) pauseMenu()
  }
})
function steer(e) {
  const box = $('#joystick').getBoundingClientRect(),
    r = box.width * 0.36
  const x = (e.clientX - box.x - box.width / 2) / r,
    y = (e.clientY - box.y - box.height / 2) / r
  const d = Math.max(1, Math.hypot(x, y))
  joy = [x / d, y / d]
  $('#joystick div').style.transform = 'translate(' + joy[0] * r + 'px,' + joy[1] * r + 'px)'
}
$('#joystick').onpointerdown = (e) => {
  stick = e.pointerId
  e.target.setPointerCapture(stick)
  steer(e)
}
$('#world').onpointerdown = (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  e.target.setPointerCapture(e.pointerId)
}
window.onpointermove = (e) => {
  if (stick === e.pointerId) steer(e)
  if (drag?.id === e.pointerId) {
    yaw -= (e.clientX - drag.x) * 0.006
    pitch = clamp(pitch + (e.clientY - drag.y) * 0.005, -0.21, 1.08)
    drag.x = e.clientX
    drag.y = e.clientY
  }
}
window.onpointerup = window.onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = null
  if (stick === e.pointerId) {
    stick = null
    joy = [0, 0]
    $('#joystick div').style.transform = ''
  }
}
$('#attack').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId)
  held = true
}
$('#attack').onlostpointercapture = () => {
  held = false
}
$('#use').onclick = use
$('#dodge').onclick = () => command('dodge')
function input() {
  if (dialog) return idle
  const press = (...list) => Number(list.some((k) => keys.has(k)))
  const x = joy[0] + press('KeyD', 'ArrowRight') - press('KeyQ', 'KeyA', 'ArrowLeft')
  const z = joy[1] + press('KeyS', 'ArrowDown') - press('KeyZ', 'KeyW', 'ArrowUp')
  const mag = Math.max(1, Math.hypot(x, z))
  return {
    dx: (x * Math.cos(yaw) + z * Math.sin(yaw)) / mag,
    dz: (z * Math.cos(yaw) - x * Math.sin(yaw)) / mag,
  }
}
function destination() {
  const p = game.players[id]
  if (guide && (isNear(p, guide, 1.8) || (guide.id != null && game.notes.includes(guide.id))))
    guide = null
  if (game.ping && game.duo) return ['Signal du duo', game.ping]
  if (guide) return [guide.name || 'La souche', guide]
  return objective(game, p)
}
let keyBefore = ''
function hud(now) {
  const p = game.players[id],
    night = isNight(game)
  const phase = night ? 1 : 0
  if (lastPhase !== phase) {
    $('#phase').innerHTML = icon(night ? 'moon' : 'sun')
    lastPhase = phase
  }
  label('#area', nearest(p, sites).name)
  const mins = Math.floor(game.time / 60),
    secs = Math.floor(game.time % 60)
      .toString()
      .padStart(2, '0')
  label(
    '#hour',
    'Jour ' +
      game.day +
      '  ·  ' +
      (night ? 'Siège ' + game.wave + '/2' : game.time >= 600 ? 'Crépuscule' : 'Soleil') +
      '  ·  ' +
      mins +
      ':' +
      secs,
  )
  $('#life').style.width = p.hp + '%'
  label('#hp', p.hp + ' PV  ·  Souche ' + game.hp)
  for (const k of Object.keys(stock)) label('#' + k, game.bag[k])
  const [text, dest] = destination(),
    d = dist(p, dest)
  label('#goal b', text)
  label('#goal small', Math.ceil(d) + ' H')
  $('#pointer').style.transform = 'rotate(' + (Math.atan2(dest.x - p.x, p.z - dest.z) + yaw) + 'rad)'
  const pos = view.project(dest, dest.id === undefined ? 2.16 : 1.75)
  show('#target', !!pos && pos[1] > 114 && d > 2.65 && d < 38)
  if (pos) {
    $('#target').style.left = pos[0] + 'px'
    $('#target').style.top = pos[1] + 'px'
    label('#target', Math.ceil(d) + ' H')
  }
  const [key, verb] = interaction(game, id)
  if (keyBefore !== key) {
    $('#action').innerHTML = icon(key)
    keyBefore = key
  }
  label('#verb', verb)
  if (game.signal !== lastSignal) {
    lastSignal = game.signal
    toast(game.last.msg)
    playTone(game.last.tone)
  }
  if (p.hp < previousHp) {
    $('#hurt').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480 })
    playTone(98)
  }
  previousHp = p.hp
  if (p.down) toast('Retour dans ' + Math.ceil(p.down) + ' s', 80)
  if (now > toastTime) show('#toast', false)
  show('#tutorial', now < helpEnd)
}
function loop(now) {
  requestAnimationFrame(loop)
  let dt = Math.min(0.1, (now - lastFrame) / 1000)
  lastFrame = now
  if (!playing || (dialog && !game.duo)) return
  if (id === 0 && now - remoteAt > 360) remote = idle
  const move = input()
  if ((held || keys.has('KeyF')) && now >= nextAttack && !dialog) {
    command('attack')
    nextAttack = now + 470
  }
  if (!id) {
    let span = dt
    while (span > 0) {
      const t = Math.min(span, 0.033)
      tick(game, [move, remote], t)
      span -= t
    }
    if (now - lastSave > 2000) {
      save()
      lastSave = now
    }
  }
  if (game.duo && now - sentAt > 45) {
    send(id ? { type: 'input', data: move } : { type: 'state', game })
    sentAt = now
  }
  score(now)
  view.render(game, id, yaw, pitch, dt)
  hud(now)
}
menu()
requestAnimationFrame(loop)
