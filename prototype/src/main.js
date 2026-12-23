import { interpolateDuo, openChannel } from './duo.js'
import { journal, bellText, lanternText, basinText, tip, atlas, estate, landbook, books } from './journal.js'
import { makeView } from './view.js'
import { icon, ware } from './icons.js'
import { Vector3 } from 'three'
import { makeAudio } from './audio.js'
import { drawChart } from './chart.js'
import { boot, tell, credits, prologue, epilogue } from './story.js'
import { lands, cistern, landAt, riverGap, pondShape } from './lands.js'
import { camps, invite, goal, outside, stamina, canRide } from './saga.js'
import { createGame, tick, idle, act, joinPartner, unplug, notify, restoreGame } from './game.js'
import {
  sites,
  outposts,
  regions,
  dock,
  cork,
  crossing,
  quest,
  valves,
  springs,
  packet,
  clip,
  launchFlower,
  door,
  nearest,
  clamp,
  dist,
  isNear,
  isNight,
} from './world.js'
import { atHome, load, packRoom, cap, heartMax, canRecall, canEat, lanes, fromWhere, nextStep, roman } from './base.js'
import { kinds, price, redNight } from './plans.js'
import { campMenu, sheet, sackText, waiting, names, chips } from './basemenu.js'
import { makePlacing } from './placing.js'
const $ = (q) => document.querySelector(q)
const show = (q, v) => ($(q).hidden = !v)
const label = (q, text) => {
  if ($(q).textContent !== String(text)) $(q).textContent = text
}
for (const node of document.querySelectorAll('[data-icon]'))
  node.insertAdjacentHTML('afterbegin', icon(node.dataset.icon))
for (const node of document.querySelectorAll('[data-ware]')) node.innerHTML = ware(node.dataset.ware)
const button = (id, text, gold = false) =>
  '<button data-cmd="' + id + '" class="' + (gold ? 'gold' : '') + '">' + text + '</button>'
const android = location.href === 'file:///android_asset/Terrier.html' && !!window.TerrierAndroid
if (android) {
  show('#full', false)
  label('#version', 'v2.0 · Android')
  $('#join').innerHTML = icon('duo') + 'Duo Wi-Fi'
}
const online = android || /^https?:$/.test(location.protocol)
const saveKey = 'terrier.souche.v1'
let game,
  id = 0,
  view,
  playing = false,
  dialog = '',
  yaw = 0,
  pitch = 0.18,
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
  lastPhase = -1,
  guide = null,
  tracking = false,
  helpEnd = 0
function saved() {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey))
    return restoreGame(data)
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
const audio = makeAudio()
try {
  sound = localStorage.getItem('terrier.sound') !== '0'
} catch {}
audio.muted = !sound
const playTone = (hz, length = 1, volume = 0.17) => audio.note(hz, length, volume)
const enableAudio = () => audio.unlock()
// What the ears should know about the place, gathered once per frame.
const ear = { near: 0 }
function listen(dt) {
  const p = game.players[id],
    v = view.weather,
    far = outside(p),
    f = game.saga.fight,
    land = far ? landAt(p.x, p.z) : null
  const gap = far ? Math.min(riverGap(p.x, p.z) - 8, (pondShape(p.x, p.z) - 1) * 70) : Math.hypot((p.x - 26) * 0.85, p.z - 17) - 8
  const fire = nearest(p, camps),
    hearth = nearest(p, outposts)
  const heat = Math.max(game.saga.camps[fire.id] ? 1 - dist(p, fire) / 14 : 0, game.lights[hearth.id] ? 1 - dist(p, hearth) / 14 : 0, 0)
  const heart = land && !game.saga.freed[land.id] ? clamp(1 - dist(p, land.heart) / 46, 0, 1) : !game.saga.ended ? clamp(1 - dist(p, cistern) / 60, 0, 1) : 0
  audio.update(
    {
      x: p.x,
      z: p.z,
      yaw,
      gust: v.gust,
      rain: v.rain,
      night: v.night,
      glide: p.glide ? 1 : 0,
      fast: p.speed > 8 ? 1 : 0,
      water: clamp(1 - gap / 26, 0, 1),
      fire: heat,
      heart: f ? 1 : heart * 0.8,
      ink: f ? 1 : heart,
      land: land ? land.id : -1,
      fight: f?.kind === 'mother' ? 2 : f || game.boss || (isNight(game) && !far && game.enemies.some((e) => !e.wild)) ? 1 : 0,
      threat: game.enemies.some((e) => dist(e, p) < 20) ? 1 : 0,
      notes: game.notes.length,
      paused: !!dialog,
    },
    dt,
  )
}
function soundToggle() {
  sound = !sound
  audio.muted = !sound
  enableAudio()
  try {
    localStorage.setItem('terrier.sound', sound ? '1' : '0')
  } catch {}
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
  $('#panel').classList.remove('book')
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
  view.film = null
  scene = saved() || createGame()
  if (isNight(scene)) scene.time = 640
  scene.boss = null
  scene.enemies = []
  Object.assign(scene.players[0], { x: 0.2, z: 8.4, angle: 0.36, y: 0, speed: 0, ride: false, glide: false, hp: 100, down: 0 })
  Object.assign(scene.saga, { fight: null, thorn: null })
  scene.duo = false
  show('#title', true)
  show('#hud', false)
  $('#play').innerHTML = icon('play') + (saved() ? 'Continuer' : 'Jouer')
}
// Behind the title, the camera drifts around the stump.
let scene
const vista = { eye: new Vector3(), look: new Vector3(), fov: 40, blur: 0.9 }
function titleFrame(dt, now) {
  const a = 0.5 + 0.11 * Math.sin(now * 0.00013),
    tall = innerHeight > innerWidth
  vista.eye.set(0.2 + 6.9 * Math.sin(a), 2.0 + 0.2 * Math.sin(now * 0.00017), 8.4 + 6.9 * Math.cos(a))
  vista.look.set(tall ? -0.5 : 0.9, tall ? 2.3 : 1.6, 6)
  view.film = vista
  scene.time = (scene.time + dt * 0.5) % 640
  view.render(scene, 0, 0.7, 0.2, dt)
  const v = view.weather
  audio.update({ x: 0, z: 0, yaw: 0, gust: v.gust, rain: v.rain, night: v.night, land: -1, water: 0.1, notes: 7, paused: !!dialog }, dt)
}
async function start(fresh = false, joinCode = '') {
  enableAudio()
  close()
  view.film = null
  previousFrame = null
  yaw = 0
  pitch = 0.18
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
  const kept = !fresh && saved()
  game = kept || createGame()
  id = 0
  enter()
  if (!kept) await story(prologue)
}
// A story takes the screen, the world keeps breathing behind it.
let telling = false
async function story(shots) {
  telling = true
  resetInput()
  show('#hud', false)
  await tell(shots, view, game, audio)
  telling = false
  view.film = null
  show('#hud', playing && !photo)
  helpEnd = performance.now() + 9000
  lastFrame = performance.now()
}
async function finale() {
  const nap = (ms) => new Promise((r) => setTimeout(r, ms))
  telling = true
  resetInput()
  show('#hud', false)
  const whole = await tell(epilogue.slice(0, 2), view, game)
  // The last picture, and the credits, belong to the stump.
  document.body.classList.add('veiled')
  await nap(380)
  view.film = null
  command('travel:-1')
  await nap(500)
  document.body.classList.remove('veiled')
  if (whole) await tell(epilogue.slice(2), view, game)
  await credits(game, view)
  telling = false
  view.film = null
  show('#hud', playing)
  save()
}
function enter() {
  connecting = false
  close()
  playing = true
  tracking = game.valves.some(Boolean)
  was = { land: null, freed: game.saga.freed.join(), ended: game.saga.ended, out: outside(game.players[id]), mark: '' }
  if (game.boss) focusOn(quest(game, game.players[id])[1])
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
let photo = null
const settings = ['Léger', 'Équilibré', 'Cinéma']
function graphics() {
  const hints = [
    'Image allégée et herbe moins dense. Pour les téléphones modestes.',
    'Rayons de lumière, reflets et pelage fournis. Conseillé.',
    'Herbe au loin, ombres fines et profondeur de champ. Pour les appareils puissants.',
  ]
  panel(
    'graphics',
    'Qualité visuelle',
    settings
      .map(
        (name, i) =>
          '<div class="row"><div><b>' +
          name +
          '</b><small>' +
          hints[i] +
          '</small></div>' +
          button('quality' + i, view.quality === i ? 'Actif' : 'Choisir', view.quality === i) +
          '</div>',
      )
      .join('') + button('pause', 'Retour'),
  )
}
function enterPhoto() {
  resetInput()
  close()
  photo = { yaw, pitch }
  yaw = game.players[id].angle + 0.28
  pitch = 0.065
  show('#hud', false)
  show('#photo', true)
}
function leavePhoto() {
  if (!photo) return
  yaw = photo.yaw
  pitch = photo.pitch
  photo = null
  resetInput()
  show('#hud', playing)
  show('#photo', false)
}
let previousFrame = null,
  receivedAt = 0,
  interval = 50
function draw(dt) {
  const zoom = photo ? 8.5 - Number($('#zoom').value) * 0.062 : 0
  const frame =
    id && previousFrame && !photo
      ? interpolateDuo(previousFrame, game, (performance.now() - receivedAt) / interval)
      : game
  view.render(frame, id, yaw, pitch, dt, zoom)
}
$('#leave-photo').onclick = leavePhoto
$('#snap').onclick = () => {
  if (!photo) return
  const btn = $('#snap')
  btn.disabled = true
  draw(0)
  $('#world').toBlob((blob) => {
    btn.disabled = false
    if (!blob) {
      label('#snap', 'Réessayer')
      return
    }
    if (android) {
      const reader = new FileReader()
      reader.onload = () => window.TerrierAndroid.savePng(reader.result)
      reader.onerror = () => label('#snap', 'Réessayer')
      reader.readAsDataURL(blob)
      return
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'Terrier-Jour-' + game.day + '-' + Date.now() + '.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }, 'image/png')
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
      button('photo', 'Mode photo') +
      button('graphics', 'Qualité · ' + settings[view.quality]) +
      button('help', 'Commandes') +
      button('assist', 'Caméra suiveuse · ' + (assist ? 'oui' : 'non')) +
      (game.saga.ended ? button('credits', 'Générique') : '') +
      button('audio', sound ? 'Couper le son' : 'Activer le son') +
      (android ? '' : button('screen', 'Plein écran')) +
      (!id && !game.duo ? button('reset', 'Nouvelle partie') : '') +
      button('exit', id ? 'Quitter le jardin' : 'Retour à l’accueil'),
    innerHeight < 520,
  )
}
function controls() {
  panel(
    'help',
    'Commandes',
    `<p>Déplace-toi avec le joystick ou les touches ZQSD, WASD ou les flèches. Pousse le joystick jusqu’au bord ou maintiens R en avançant pour sprinter. Fais glisser le décor pour tourner la caméra.</p>
 <p><b>E</b> pour utiliser le bouton doré, <b>Espace</b> pour sauter, <b>F</b> pour frapper ou tirer une graine à distance et <b>Maj</b> pour esquiver.</p>
 <p><b>C</b> active le mode photo. Glisse pour tourner autour de ton renard et touche Photo pour enregistrer l’image.</p>
 <p><b>V</b> appelle le scarabée une fois la Prairie libérée. <b>J</b> ouvre le carnet et <b>M</b> la carte. Touche l’objectif pour réorienter la vue. Trouve les sept notes pour doubler tes dégâts au contact.</p>
 <p><b>B</b> ou le marteau ouvre le camp. En posant une pièce : <b>T</b> et <b>G</b> la tournent, <b>E</b> la pose, <b>Échap</b> annule. Garde le bouton doré enfoncé pour ramasser en marchant. <b>X</b> mange deux champignons.</p>` +
      button('back', 'Compris', true),
  )
}
/* ---- the book of the camp ---- */
let leaf = 'souche',
  opened = 0,
  drawn = ''
// Pictures are taken one by one, so that the book opens at once even on a slow phone.
let album = 0
function pictures() {
  cancelAnimationFrame(album)
  const next = () => {
    const img = document.querySelector('#content img[data-pic]:not([src])')
    if (!img) return
    const [k, l] = img.dataset.pic.split(':')
    img.src = view.picture(k, +l)
    album = requestAnimationFrame(next)
  }
  // The first ones are ready before the page shows.
  for (const img of [...document.querySelectorAll('#content img[data-pic]:not([src])')].slice(0, 4)) img.src = view.picture(img.dataset.pic.split(':')[0], +img.dataset.pic.split(':')[1])
  album = requestAnimationFrame(next)
}
function book(key, title, html) {
  const again = dialog === key,
    top = again ? $('#panel').scrollTop : 0
  if (again && html === drawn) return
  drawn = html
  if (again) $('#content').innerHTML = html
  else panel(key, title, html, true)
  $('#panel').classList.add('book')
  label('#heading', title)
  pictures()
  $('#panel').scrollTop = top
}
function baseMenu(page = leaf) {
  if (page !== leaf) {
    leaf = page
    if (dialog === 'base') $('#panel').scrollTop = 0
  }
  book('base', leaf === 'souche' ? 'La souche' : names[leaf], campMenu(game, id, leaf))
}
function pieceMenu(k = opened) {
  opened = k
  const v = game.base.items.find((o) => o.i === k)
  if (!v) return close()
  book('piece', kinds[v.k].name + (kinds[v.k].group === 'decor' ? '' : ' · niveau ' + v.l), sheet(game, id, v))
}
const reread = () => (dialog === 'base' ? baseMenu() : dialog === 'piece' ? pieceMenu() : 0)
// An order from the book: played here by the host, sent by the guest, then the page is drawn again.
function give(what) {
  const before = game.signal
  command(what)
  if (!id) {
    save()
    if (game.signal !== before) {
      lastSignal = game.signal
      playTone(game.last.tone || 440)
      if (dialog) whisper(game.last.msg)
    }
    reread()
  }
}
function whisper(text) {
  const w = $('#whisper')
  w.textContent = text
  w.classList.remove('on')
  void w.offsetWidth
  w.classList.add('on')
}
/* ---- a piece in the paw ---- */
const placing = makePlacing()
let sightline = null
function beginPlacing(k, v = null) {
  close()
  placing.start(k, v)
  sightline = pitch
  pitch = Math.max(pitch, 0.42)
  $('#hud').classList.add('placing')
  $('#plan .cost')?.remove()
  $('#plan > div').insertAdjacentHTML('beforeend', v ? '' : chips(game, price(k, 1)))
  label('#plan b', kinds[k].name)
}
function endPlacing() {
  if (!placing.on) return
  placing.stop()
  view.fort.plan = null
  if (sightline !== null) pitch = sightline
  $('#hud').classList.remove('placing')
}
function layDown() {
  if (!placing.on) return
  if (!placing.ok) {
    playTone(147)
    $('#plan').animate([{ translate: '0' }, { translate: '-7px' }, { translate: '7px' }, { translate: '0' }], { duration: 190 })
    return
  }
  give(placing.order())
  if (!placing.again(game)) endPlacing()
  else {
    $('#plan .cost')?.remove()
    $('#plan > div').insertAdjacentHTML('beforeend', chips(game, price(placing.k, 1)))
  }
}
function journalMenu() {
  panel(
    'journal',
    game.boat.cleared
      ? 'Les quatre feux'
      : game.plot.cleared
        ? 'Le miroir de la mare'
        : game.built.heart
          ? 'Les fils du potager'
          : 'Le chant du dé',
    journal(game, id, button),
    true,
  )
}
let mapZoom = false
const atCamp = () => {
  const p = game.players[id],
    s = game.saga
  if (s.fight || game.boss) return false
  return [...camps.filter((c) => s.camps[c.id]), door].some((c) => isNear(p, c, 4))
}
function worldMenu(close = false) {
  panel('map', 'Le domaine', estate(game, id, button, atCamp(), close), true)
  $('#atlas').onclick = (e) => {
    const key = e.target.closest('[data-camp]')?.dataset.camp
    if (!key) return
    if (key === 'cistern') guide = cistern
    else if ((atCamp() || (game.saga.ended && key === 'home')) && (key === 'home' || game.saga.camps[+key])) return voyage(key === 'home' ? -1 : +key)
    else guide = key === 'home' ? door : camps[+key]
    close()
    focusOn(guide)
  }
}
// The picture closes on the flame, then opens on the other one.
function voyage(k) {
  close()
  resetInput()
  audio.call('kindle', {})
  document.body.classList.add('veiled')
  setTimeout(() => {
    guide = null
    command('travel:' + k)
    yaw = k < 0 ? 0 : Math.atan2(camps[k].x, camps[k].z)
    pitch = 0.16
    setTimeout(() => document.body.classList.remove('veiled'), 260)
  }, 380)
}
function landsMenu() {
  panel('lands', 'La Ronce', books('lands') + landbook(game, id, button), true)
}
function mapMenu() {
  panel(
    'map',
    'Le jardin',
    atlas(game, id, mapZoom) +
      button('dock', 'Radeau') +
      button('home', 'Vers la souche') +
      button('guide', 'Objectif', true) +
      button('journal', 'Carnet'),
    true,
  )
  $('#atlas').onclick = (e) => {
    const el = e.target.closest(
      '[data-site],[data-valve],[data-flower],[data-packet],[data-dock],[data-outpost]',
    )
    if (!el) return
    guide =
      el.dataset.outpost != null
        ? outposts[+el.dataset.outpost]
        : el.dataset.dock != null
          ? dock
          : el.dataset.packet != null
            ? packet
            : el.dataset.flower != null
              ? springs[+el.dataset.flower]
              : el.dataset.valve != null
                ? valves[+el.dataset.valve]
                : el.dataset.site === 'home'
                  ? door
                  : sites[+el.dataset.site]
    close()
    focusOn(guide)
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
  const instructions = android
    ? 'Sur le deuxième téléphone, ouvre Duo Wi-Fi et saisis ce code. Restez sur le même Wi-Fi privé.'
    : 'Sur le même serveur, choisis Rejoindre sur le deuxième appareil.'
  const text = game.duo
    ? id
      ? 'Tu joues Brume dans le jardin de Sureau.'
      : 'Tu héberges la partie. Le jardin reste sur ce téléphone.'
    : code
      ? 'Code de ton jardin<div class="code">' +
        (android ? code.slice(0, 5) + ' ' + code.slice(5, 8) + ' ' + code.slice(8) : code) +
        '</div>' +
        instructions
      : channel
        ? 'Ouverture du jardin…'
        : android
          ? 'Connectez vos deux téléphones au même Wi-Fi privé. Sureau garde le jardin et sa sauvegarde. Brume peut entrer et sortir à tout moment.'
          : 'Ouvre ton jardin pour créer un code à six chiffres. Une place est réservée à Brume.'
  panel(
    'party',
    android ? 'Duo Wi-Fi' : 'Jouer à deux',
    '<p>' +
      text +
      '</p>' +
      (game.duo
        ? '<p>Sureau et Brume sont réunis.</p>' +
          button('ping', 'Signaler ma position', true) +
          button('find', id ? 'Voir Sureau' : 'Voir Brume') +
          (id ? button('exit', 'Quitter le jardin') : '')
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
    android ? 'Duo Wi-Fi' : 'Rejoindre un jardin',
    android
      ? '<p>Connectez les deux téléphones au même Wi-Fi privé.</p>' +
          button('invite', 'Héberger mon jardin', true) +
          '<p class="hint">Ou entre le code à 11 chiffres de ton partenaire.</p><input aria-label="Code" maxlength="13" placeholder="00000 000 000" inputmode="numeric" autocomplete="off" id="code">' +
          button('connect', 'Rejoindre')
      : online
        ? '<p>Saisis le code affiché dans le menu Groupe de l’hôte.</p><input aria-label="Code" maxlength="6" placeholder="000000" inputmode="numeric" autocomplete="off" id="code">' +
          button('connect', 'Rejoindre', true)
        : '<p>La coopération nécessite le serveur Terrier. Le fichier autonome permet de jouer seul.</p>' +
          button('back', 'Retour', true),
  )
}
function send(m) {
  channel?.send(m)
}
function disconnect() {
  const ws = channel
  channel = null
  ws?.close()
  code = ''
  remote = idle
  connecting = false
  if (game && !id) unplug(game)
  guide = null
}
function connect(joinCode) {
  const failure = (reason) => {
    if (channel !== ws) return
    const wasGuest = !!id
    if (wasGuest) {
      playing = false
      leavePhoto()
      id = 0
      show('#hud', false)
      show('#title', true)
    }
    disconnect()
    const info =
      reason === 'version'
        ? 'Installez la même version du jeu sur les deux appareils.'
        : reason === 'wifi'
          ? 'Connecte ce téléphone à un réseau Wi-Fi privé avec IPv4, puis réessaie.'
          : android
            ? 'Vérifie le code, la place libre et le Wi-Fi. Les réseaux invités peuvent bloquer les échanges entre téléphones.'
            : 'Vérifie le code, la connexion et la place disponible chez l’hôte.'
    panel(
      'error',
      wasGuest ? 'Groupe fermé' : 'Connexion impossible',
      '<p>' +
        info +
        '</p>' +
        (joinCode ? button('retry', 'Réessayer', true) : '') +
        button('back', 'Retour', !joinCode),
    )
  }
  const ws = openChannel(
    android,
    joinCode,
    (m) => {
      if (m.type === 'code') {
        code = m.code
        if (dialog === 'party') partyMenu()
      }
      if (m.type === 'connected') {
        joinPartner(game)
        remote = idle
        notify(game, 'Brume a rejoint le jardin', 660)
        send({ type: 'state', game })
        if (dialog === 'party') close()
      }
      if (m.type === 'left') {
        unplug(game)
        if (guide === game.players[1]) guide = null
        remote = idle
        notify(game, 'Brume est partie')
        if (dialog === 'party') partyMenu()
      }
      if (m.type === 'state' && joinCode && m.game?.version === 7) {
        if (guide && guide === game?.boat) guide = m.game.boat
        const now = performance.now()
        previousFrame = connecting || now - receivedAt > 170 ? null : game
        interval = clamp(now - receivedAt, 45, 82)
        receivedAt = now
        game = m.game
        if (connecting) {
          id = 1
          send({ type: 'input', data: idle })
          enter()
        }
      }
      if (m.type === 'input' && m.data && game.duo) {
        remote = m.data
        remoteAt = performance.now()
      }
      if (m.type === 'action' && game.duo) {
        act(game, 1, m.what)
        reread()
      }
    },
    failure,
  )
  channel = ws
  setTimeout(
    () => {
      if (channel === ws && (connecting || (!joinCode && !code))) failure()
    },
    android ? 20000 : 10000,
  )
}
function command(what) {
  const p = game.players[id]
  if (
    (what === 'jump' || what === 'use') &&
    !p.y &&
    game.plot.ribbon &&
    !game.plot.clip &&
    isNear(p, launchFlower, 1.66)
  ) {
    guide = null
    tracking = true
    focusOn(clip)
    pitch = 0.1
  }
  if (!id) act(game, id, what)
  else send({ type: 'action', what })
  if ((what === 'summon' || what === 'weave') && game.boss) {
    playTone(392, 2, 0.083)
    playTone(784, 2.1, 0.035)
    playTone(1175, 1.7, 0.022)
  }
}
function use() {
  const choice = invite(game, id)
  if (choice[0] === 'base') baseMenu('souche')
  else if (choice[0] === 'piece') {
    drawn = ''
    pieceMenu(choice[2])
  }
  else if (choice[0] === 'camp') {
    command('use')
    worldMenu()
  }
  else if (choice[0] === 'basin') panel('basin', 'Le miroir de la mare', basinText(game, id, button))
  else if (choice[0] === 'lantern')
    panel('lantern', 'Le fanal du potager', lanternText(game, id, button))
  else if (choice[0] === 'bell') panel('bell', 'Le dé à coudre', bellText(game, id, button))
  else {
    if (choice[0] === 'valve' || choice[0] === 'ribbon') {
      guide = null
      tracking = true
    }
    if (choice[0] === 'kindle') {
      guide = null
      audio.call('kindle', {})
    }
    if (choice[0] === 'gather') audio.call('gather')
    if (choice[0] === 'light' || choice[0] === 'returnHome') guide = null
    command('use')
    if (['handle', 'boat', 'mirror', 'land'].includes(choice[0])) {
      guide = null
      if (choice[0] === 'boat') focusOn(game.boat.mirror ? sites[2] : cork)
      if (choice[0] === 'mirror') focusOn(sites[2])
    }
    if (choice[0] === 'ribbon') focusOn(launchFlower)
    if (choice[0] === 'cut' && !id && game.boss) focusOn(quest(game, game.players[id])[1])
  }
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
async function finaleOnly() {
  telling = true
  show('#hud', false)
  await credits(game, view)
  telling = false
  view.film = null
  show('#hud', playing)
}
$('#content').onclick = (e) => {
  const btn = e.target.closest('button'),
    cmd = btn?.dataset.cmd
  if (!btn) return
  audio.call('ui')
  if (btn.dataset.order) return give(btn.dataset.order)
  if (btn.dataset.leaf) return (dialog === 'base' ? 0 : (drawn = ''), baseMenu(btn.dataset.leaf))
  if (btn.dataset.place) return beginPlacing(btn.dataset.place)
  if (btn.dataset.shift) return beginPlacing(game.base.items.find((v) => v.i === +btn.dataset.shift)?.k, game.base.items.find((v) => v.i === +btn.dataset.shift))
  if (btn.dataset.scrap) {
    // Taking a piece apart asks once more, on the same button.
    if (btn.classList.contains('sure')) {
      give('scrap:' + btn.dataset.scrap)
      if (id) close()
    } else {
      btn.classList.add('sure')
      btn.textContent = 'Confirmer ?'
    }
    return
  }
  if (!cmd) return
  if (cmd === 'photo') enterPhoto()
  if (cmd === 'graphics') graphics()
  if (cmd === 'pause') pauseMenu()
  if (cmd.startsWith('quality')) {
    view.setQuality(Number(cmd.slice(-1)))
    graphics()
  }
  if (cmd === 'back') close()
  if (cmd === 'screen') fullscreen()
  if (cmd === 'audio') soundToggle()
  if (cmd === 'exit') menu()
  if (cmd === 'invite' && !playing && android) {
    start().then(() => {
      if (playing && !channel) {
        draw(0)
        hud(performance.now())
        connect()
        partyMenu()
      }
    })
  }
  if (cmd === 'host' && !channel) {
    connect()
    partyMenu()
  }
  if (cmd === 'stop') {
    disconnect()
    partyMenu()
  }
  if (cmd === 'retry') joinMenu()
  if (cmd === 'find' && game.duo) {
    close()
    focusOn(game.players[1 - id])
  }
  if (cmd === 'ping') {
    command('ping')
    close()
  }
  if (cmd === 'help') controls()
  if (cmd === 'journal') journalMenu()
  if (cmd === 'lands') landsMenu()
  if (cmd === 'mapbig') worldMenu()
  if (cmd === 'mapnear') worldMenu(true)
  if (cmd === 'assist') {
    assist = !assist
    try {
      localStorage.setItem('terrier.assist', assist ? '1' : '0')
    } catch {}
    pauseMenu()
  }
  if (cmd === 'credits') {
    close()
    finaleOnly()
  }
  if (/^land[0-8]$/.test(cmd)) {
    const k = +cmd.slice(-1),
      s = game.saga
    guide = k === 8 ? (s.camps[8] ? cistern : camps[8]) : s.camps[k] ? (s.freed[k] ? lands[k].camp : null) : lands[k].camp
    if (!guide) guide = nearest(game.players[id], lands[k].roots, (r) => s.roots[k][r.id] > 0) || lands[k].heart
    close()
    focusOn(guide)
  }
  if (cmd === 'zoommap') {
    mapZoom = !mapZoom
    mapMenu()
  }
  if (/^fire[0-3]$/.test(cmd)) {
    guide = outposts[+cmd.slice(-1)]
    close()
    focusOn(guide)
  }
  if (cmd === 'atlas') mapMenu()
  if (cmd === 'track') {
    guide = null
    tracking = true
    close()
    focusOn(destination()[1])
  }
  if (cmd === 'summon' || cmd === 'weave' || cmd === 'buzz') {
    command(cmd)
    if (game.boss) {
      save()
      guide = null
      tracking = true
      close()
      focusOn(quest(game, game.players[id])[1])
    } else if (cmd === 'buzz') panel('basin', 'Le miroir de la mare', basinText(game, id, button))
    else if (cmd === 'weave') panel('lantern', 'Le fanal du potager', lanternText(game, id, button))
    else panel('bell', 'Le dé à coudre', bellText(game, id, button))
  }
  if (cmd === 'dock') {
    guide = game.boat.crew.length || !game.boat.released ? dock : game.boat
    close()
    focusOn(guide)
  }
  if (cmd === 'home' || cmd === 'guide') {
    guide = cmd === 'home' ? door : null
    tracking = false
    close()
    focusOn(destination()[1])
  }
  if (cmd === 'reset')
    panel(
      'reset',
      'Nouveau jardin',
      '<p>La sauvegarde locale sera remplacée, avec la souche, le camp et les terres libérées.</p>' +
        button('back', 'Annuler', true) +
        button('confirm', 'Recommencer'),
    )
  if (cmd === 'confirm') {
    disconnect()
    start(true)
  }
  if (cmd === 'connect') {
    const v = $('#code').value.replace(/\s/g, '')
    if (!(android ? /^\d{11}$/ : /^\d{6}$/).test(v)) {
      label(
        '#content p',
        android ? 'Le code Wi-Fi contient 11 chiffres.' : 'Le code contient six chiffres.',
      )
      return
    }
    start(false, v)
  }
  if (cmd === 'night') {
    command('night')
    guide = null
    close()
    if (!game.base.rest) {
      yaw = lanes(game)[0] + Math.PI
      pitch = 0.3
    }
  }
  if (cmd === 'camp') baseMenu('souche')
}
$('#play').onclick = () => start()
$('#join').onclick = joinMenu
$('#close').onclick = close
$('#shade').onclick = (e) => {
  if (e.target === $('#shade')) close()
}
$('#pause').onclick = pauseMenu
$('#map').onclick = () => openMap()
$('#journal').onclick = () => openBook()
$('#place').onclick = () => openMap()
$('#party').onclick = partyMenu
$('#mate').onclick = () => {
  if (game.duo) focusOn(game.players[1 - id])
}
$('#full').onclick = fullscreen
$('.audio').onclick = soundToggle
$('#hammer').onclick = () => baseMenu(leaf)
$('#stocks').onclick = () => (atHome(game, game.players[id]) ? baseMenu('souche') : panel('sack', 'Ton sac', sackText(game, id), true))
$('#eat').onclick = () => give('eat')
$('#recall').onclick = () => {
  give('recall')
  guide = null
}
$('#siege').onclick = () => (game.enemies.some((e) => !e.wild) ? focusOn(nextStep(game, game.players[id])[1]) : focusOn(game.base.flag))
$('#plan-stop').onclick = endPlacing
$('#plan-left').onclick = () => placing.rotate(1)
$('#plan-right').onclick = () => placing.rotate(-1)
$('#plan-ok').onclick = layDown
$('#goal').onclick = () => {
  const [text, at] = destination()
  // At home, a building goal opens the right page of the book.
  const leaf = /^Bâtis/.test(text) ? 'batir' : /^Améliore/.test(text) ? 'souche' : /^Donne du travail/.test(text) ? 'equipe' : ''
  if (leaf && atHome(game, game.players[id])) baseMenu(leaf)
  else focusOn(at)
}
const openMap = () => (outside(game.players[id]) || game.built.heart ? worldMenu() : mapMenu())
const openBook = () => (outside(game.players[id]) || game.lights.every(Boolean) ? landsMenu() : journalMenu())
function focusOn(obj) {
  const p = game.players[id]
  yaw = Math.atan2(p.x - obj.x, p.z - obj.z)
  pitch = outposts.includes(obj) ? 0.025 : 0.32
}

const keys = new Set()
let fast = false,
  joy = [0, 0],
  drag,
  stick,
  lastFrame = performance.now(),
  held = false,
  nextAttack = 0
function resetInput() {
  keys.clear()
  picking = false
  joy = [0, 0]
  fast = false
  stick = null
  drag = null
  held = false
  $('#joystick div').style.transform = ''
}
window.addEventListener('keydown', (e) => {
  if (telling && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) {
    const b = document.querySelector('#credits:not([hidden]) button, #film:not([hidden]) button')
    b?.click()
    return
  }
  if (e.repeat || !playing || telling || e.metaKey || e.ctrlKey || e.altKey) return
  if (photo) {
    if (e.code === 'Escape' || e.code === 'KeyC') leavePhoto()
    return
  }
  if (placing.on) {
    const act = { Escape: endPlacing, KeyE: layDown, Enter: layDown, KeyT: () => placing.rotate(1), KeyG: () => placing.rotate(-1) }[e.code]
    if (act) return act()
  }
  if (e.code === 'Escape') {
    dialog ? close() : pauseMenu()
    return
  }
  if (dialog) {
    if ((e.code === 'KeyM' && dialog === 'map') || (e.code === 'KeyJ' && (dialog === 'journal' || dialog === 'lands')) || (e.code === 'KeyB' && dialog === 'base')) close()
    return
  }
  keys.add(e.code)
  if (e.code === 'KeyE') {
    nextPick = performance.now() + 320
    use()
  }
  if (e.code === 'Space') {
    e.preventDefault()
    command('jump')
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') command('dodge')
  if (e.code === 'KeyC') enterPhoto()
  if (e.code === 'KeyM') openMap()
  if (e.code === 'KeyJ') openBook()
  if (e.code === 'KeyB') baseMenu(leaf)
  if (e.code === 'KeyX') give('eat')
  if (e.code === 'KeyV') command('ride')
  if (e.code === 'KeyP') command('ping')
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', resetInput)
window.addEventListener('pagehide', save)
function pauseInBackground() {
  save()
  resetInput()
  if (playing && !game.duo && !dialog && !photo) pauseMenu()
}
if (android) {
  window.addEventListener('terrier-pause', pauseInBackground)
  window.terrierBack = () => {
    if (photo) leavePhoto()
    else if (dialog) close()
    else if (placing.on) endPlacing()
    else if (playing) pauseMenu()
    else return false
    return true
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseInBackground()
})
function steer(e) {
  const box = $('#joystick').getBoundingClientRect(),
    r = box.width * 0.36
  const x = (e.clientX - box.x - box.width / 2) / r,
    y = (e.clientY - box.y - box.height / 2) / r
  const d = Math.max(1, Math.hypot(x, y))
  fast = d > 1.21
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
    fast = false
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
// Keep the thumb on the gold button to pick up everything on the way.
let picking = false,
  nextPick = 0
$('#use').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId)
  picking = true
  nextPick = performance.now() + 320
}
$('#use').onlostpointercapture = () => (picking = false)
$('#use').onclick = use
window.addEventListener('wheel', (e) => placing.on && placing.rotate(Math.sign(e.deltaY)), { passive: true })
$('#dodge').onclick = () => command('dodge')
$('#leap').onclick = () => command('jump')
$('#ride').onclick = () => command('ride')
// On a phone one thumb is enough: the camera slides behind the run by itself.
let assist = true,
  handled = 0
try {
  assist = localStorage.getItem('terrier.assist') !== '0'
} catch {}
function follow(move, dt, now) {
  if (drag) handled = now
  const p = game.players[id]
  if (!assist || now - handled < 900 || p.speed < 2 || game.boss || (!move.dx && !move.dz)) return
  const f = game.saga.fight
  const want = f ? Math.atan2(p.x - f.x, p.z - f.z) : p.angle + Math.PI
  const gap = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw))
  // Running straight at the lens is left alone, otherwise the picture would spin.
  const k = f ? 1.5 : Math.abs(gap) > 2.5 ? 0 : 0.85 * Math.min(1, p.speed / 8)
  yaw += gap * Math.min(1, dt * k)
}
function input() {
  if (dialog || photo || telling) return idle
  const press = (...list) => Number(list.some((k) => keys.has(k)))
  const x = joy[0] + press('KeyD', 'ArrowRight') - press('KeyQ', 'KeyA', 'ArrowLeft')
  const z = joy[1] + press('KeyS', 'ArrowDown') - press('KeyZ', 'KeyW', 'ArrowUp')
  const mag = Math.max(1, Math.hypot(x, z))
  return {
    run: fast || keys.has('KeyR'),
    dx: (x * Math.cos(yaw) + z * Math.sin(yaw)) / mag,
    dz: (z * Math.cos(yaw) - x * Math.sin(yaw)) / mag,
  }
}
function destination() {
  const p = game.players[id]
  if (guide && isNear(p, guide, springs.includes(guide) ? 1.5 : 1.8)) guide = null
  if (game.boat.crew.includes(id)) {
    if (!game.boat.mirror || !game.boat.cleared) return crossing(game, p)
    return ['Ponton', dock]
  }
  if (game.ping && game.duo && game.ping.id !== id) return ['Signal du duo', game.ping]
  if (guide) return [guide === game.boat ? 'Radeau' : guide.name || 'La souche', guide]
  const next = goal(game, p)
  return tracking && !outside(p) && !isNight(game) && !game.saga.fight && quest(game, p)[1] !== door ? quest(game, p) : next
}
let was = {}
function banner(small, big, hue) {
  const b = $('#banner')
  b.classList.remove('on')
  b.style.setProperty('--hue', hue)
  label('#banner small', small)
  label('#banner b', big)
  void b.offsetWidth
  b.classList.add('on')
  audio.call('banner')
}
const paint = (c) => '#' + c.toString(16).padStart(6, '0')
let quietUntil = 0
function chapters(now, p) {
  const s = game.saga
  if (s.ended && !was.ended) {
    was.ended = true
    save()
    // Let the wave cross the garden before the last words.
    setTimeout(() => playing && finale(), 5200)
    quietUntil = now + 9000
  }
  const freed = s.freed.join()
  if (freed !== was.freed) {
    const old = was.freed.split(','),
      k = s.freed.findIndex((v, i) => v && old[i] !== 'true')
    was.freed = freed
    if (k >= 0) {
      quietUntil = now + 9000
      setTimeout(() => playing && banner('Terre libérée', lands[k].name, '#ffe48a'), 1500)
      setTimeout(() => playing && toast(lands[k].gift + '. ' + lands[k].perk, 5200), 5400)
    }
    save()
  }
  const land = outside(p) ? landAt(p.x, p.z) : null,
    out = outside(p)
  if (now < quietUntil || s.fight) return
  if (land && land !== was.land) {
    was.land = land
    quietUntil = now + 6000
    banner(s.freed[land.id] ? 'Terre libre' : 'Terre de ronces', land.name, paint(land.color))
  } else if (!out && was.out) {
    was.land = null
    quietUntil = now + 6000
    banner('Chez toi', 'Le jardin de la souche', '#b9e07c')
  }
  was.out = out
}
// One short order at a time, chosen from the blow that lands next.
function omen(f, p) {
  if (f.sealed) return 'Ouvre les vannes · ' + f.sluice.filter(Boolean).length + '/3'
  if (f.open > 0) return 'Frappe ! · ' + Math.ceil(f.open) + ' s'
  let best = null
  for (const h of f.hz) if (h.t < 0.4 && (!best || h.t < best.t)) best = h
  if (!best) return dist(p, f) > 9 ? 'Rapproche-toi' : 'Prépare-toi'
  return { ring: 'Saute l’onde !', spot: 'Sors des cercles !', line: 'Décale-toi !', arm: 'Saute le bras !' }[best.k]
}
let keyBefore = '',
  inHunt = false
// The part of the screen that belongs to the camp: goods or sack, siege, meals, way home.
let packed = -1,
  waveSeen = ''
function camp(p, night, f) {
  const near = atHome(game, p),
    b = game.base,
    calm = !game.boss && !f && !placing.on
  $('#stocks').classList.toggle('out', !near)
  if (near) for (const k of ['wood', 'fiber', 'grain']) {
    label('#' + k, game.bag[k])
    $('#' + k).classList.toggle('full', game.bag[k] >= cap(game))
  }
  else {
    const n = load(p),
      most = packRoom(game)
    label('#carried', n + '/' + most)
    $('#fill').style.width = Math.min(100, (100 * n) / most) + '%'
    $('#stocks').classList.toggle('heavy', n >= most)
    if (packed >= 0 && n > packed) $('#stocks').animate([{ scale: 1.12 }, { scale: 1 }], { duration: 220 })
    packed = n
  }
  show('#hammer', near && calm)
  $('#hammer').classList.toggle('spark', near && waiting(game))
  show('#recall', !near && calm && canRecall(game, id))
  show('#eat', canEat(game, id) && !placing.on)
  label('#eat b', Math.floor((game.bag.shroom || 0) / 2))
  const siege = night && !b.rest && !game.boss && !f
  show('#siege', siege)
  $('#hud').classList.toggle('besieged', siege)
  if (siege) {
    const left = game.enemies.filter((e) => !e.wild).length + b.queue.length
    $('#siege .bar i').style.width = (100 * game.hp) / heartMax(game) + '%'
    $('#siege').classList.toggle('weak', game.hp < heartMax(game) * 0.35)
    label('#siege b', game.wave ? 'Vague ' + game.wave + '/' + b.waves : 'Ils arrivent')
    label('#siege span', left ? left + (left > 1 ? ' bêtes' : ' bête') : '')
    label('#siege small', !left && game.wave ? 'La suite se prépare' : 'Par ' + fromWhere(game))
    if (waveSeen !== game.day + ':' + game.wave) {
      waveSeen = game.day + ':' + game.wave
      $('#siege').animate([{ scale: 1.14 }, { scale: 1 }], { duration: 420, easing: 'ease-out' })
    }
  }
  if (placing.on) {
    if (!near && dist(p, door) > 60) endPlacing()
    else {
      view.fort.plan = placing.aim(game, p, yaw)
      label('#plan small', placing.ok ? 'Bonne place' : placing.why)
      $('#plan').classList.toggle('bad', !placing.ok)
    }
  }
}
function hud(now) {
  const p = game.players[id],
    night = isNight(game)
  if (inHunt !== !!game.boss) {
    inHunt = !!game.boss
    $('#hud').classList.toggle('hunt', inHunt)
    if (inHunt) {
      guide = null
      focusOn(quest(game, game.players[id])[1])
    }
  }
  show('#mate', game.duo)
  if (game.duo) {
    const partner = game.players[1 - id]
    label('#mate b', (id ? 'Sureau' : 'Brume') + ' · ' + Math.ceil(dist(p, partner)) + ' H')
    $('#mate i').style.width = (100 * partner.hp) / stamina(game) + '%'
    $('#mate span').style.transform =
      'rotate(' + (Math.atan2(partner.x - p.x, p.z - partner.z) + yaw) + 'rad)'
  }
  const f = game.saga.fight
  show('#guardian', inHunt || !!f)
  $('#hud').classList.toggle('hunt', inHunt || !!f)
  if (f && !game.boss) {
    label('#guardian b', f.name)
    label('#guardian span', f.sealed ? 'Scellée' : Math.ceil(f.hp) + ' / ' + f.max)
    label('#guardian small', omen(f, p))
    $('#guardian i').style.width = (100 * f.hp) / f.max + '%'
    $('#guardian').dataset.state = f.open > 0 ? 'stunned' : f.hz.some((h) => h.t < 0 && h.t > -0.9) ? 'windup' : ''
  }
  if (game.boss) {
    const b = game.boss
    label(
      '#guardian b',
      b.kind === 'hornet' ? 'Bourdon noir' : b.kind === 'weaver' ? 'La Fileuse' : 'La Baveuse',
    )
    label('#guardian span', Math.ceil(b.hp) + ' / ' + b.max)
    label('#guardian small', tip(b))
    $('#guardian i').style.width = (100 * b.hp) / b.max + '%'
    if ($('#guardian').dataset.state !== b.state) {
      $('#guardian').dataset.state = b.state
      if (b.state === 'windup') {
        playTone(110, 0.54, 0.11)
        playTone(165, 0.49, 0.055)
      }
      if (b.state === 'charge' || b.state === 'leap') playTone(73, 0.41, 0.13)
      if (b.state === 'stunned') {
        playTone(988, 1.67, 0.053)
        playTone(1318, 1.14, 0.026)
      }
    }
  }
  $('#journal').classList.toggle('spark', !game.boat.cleared || !game.lights.every(Boolean))
  const phase = night ? 1 : 0
  if (lastPhase !== phase) {
    $('#phase').innerHTML = icon(night ? 'moon' : 'sun')
    lastPhase = phase
  }
  const seat = game.boat.crew.indexOf(id)
  label(
    '#area',
    seat === 0
      ? 'Pilote · ' + (game.boat.paddling ? 'Duo' : 'Radeau')
      : seat === 1
        ? 'Rame au joystick'
        : outside(p)
          ? landAt(p.x, p.z)?.name || (dist(p, cistern) < 70 ? 'La Citerne' : 'Les grands bois')
          : nearest(p, regions).name,
  )
  const mins = Math.floor(game.time / 60),
    secs = Math.floor(game.time % 60)
      .toString()
      .padStart(2, '0')
  label(
    '#hour',
    'Jour ' +
      game.day +
      '  ·  ' +
      (game.boss
        ? 'Duel'
        : night
          ? game.base.rest ? 'Nuit calme' : 'Siège'
          : game.time >= 600
            ? redNight(game.day) && !game.base.rest ? 'Lune rouge' : 'Crépuscule'
            : 'Soleil') +
      '  ·  ' +
      mins +
      ':' +
      secs,
  )
  $('#life').style.width = (100 * p.hp) / stamina(game) + '%'
  $('#joystick').classList.toggle('running', p.hustle > 0.42 && p.speed > 6.1)
  label('#hp', Math.ceil(p.hp) + ' PV' + (outside(p) ? '  ·  Rosée ' + game.saga.dew.length : '  ·  Cœur ' + roman(game.base.heart)))
  camp(p, night, f)
  const [text, dest] = destination(),
    d = dist(p, dest)
  label('#goal b', text)
  label('#goal small', Math.ceil(d) + ' H')
  $('#pointer').style.transform = 'rotate(' + (Math.atan2(dest.x - p.x, p.z - dest.z) + yaw) + 'rad)'
  const pos =
    game.boss && game.boss.state !== 'web'
      ? null
      : view.project(dest, dest === clip ? 7.5 : dest.id === undefined ? 2.16 : 1.75)
  show('#target', !outposts.includes(dest) && !!pos && pos[1] > (pos[0] < 250 ? 176 : 114) && d > 2.65 && d < 38)
  if (pos) {
    $('#target').style.left = pos[0] + 'px'
    $('#target').style.top = pos[1] + 'px'
    label('#target', Math.ceil(d) + ' H')
  }
  const [action, verb, which] = invite(game, id)
  view.fort.near = action === 'piece' && !placing.on ? game.base.items.find((v) => v.i === which) : null
  show('#leap', action !== 'jump' && !p.y)
  show('#ride', canRide(game) && !p.y && !game.boss && !f && action !== 'cut')
  $('#ride').classList.toggle('on', !!p.ride)
  const key = action === 'kindle' || action === 'camp' ? (action === 'camp' ? 'road' : 'light') : action === 'sluice' ? 'valve' : action === 'bound' ? 'thorn' : action === 'awaken' || action === 'descend' ? 'heart' : ['handle', 'land', 'recall'].includes(action)
    ? 'boat'
    : ['basin', 'reflect'].includes(action)
      ? 'mirror'
      : verb === 'Planer' || verb === 'Replier' || verb === 'Décoller'
        ? 'leaf'
        : action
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
    navigator.vibrate?.(35)
  }
  previousHp = p.hp
  if (p.down) toast(p.help > 0 ? 'On te relève…' : 'Retour dans ' + Math.ceil(p.down) + ' s', 80)
  else if (game.duo && game.players[1 - id].down) toast((id ? 'Sureau' : 'Brume') + ' est à terre. Reste à côté pour l’aider.', 80)
  if (now > toastTime) show('#toast', false)
  show('#tutorial', now < helpEnd && !game.boss && !placing.on)
  chapters(now, p)
}
let pageTurn = 0
function loop(now) {
  requestAnimationFrame(loop)
  let dt = Math.min(0.1, (now - lastFrame) / 1000)
  lastFrame = now
  if (document.hidden) return
  if (!view) return
  if (!playing) {
    if (scene && !connecting) titleFrame(dt, now)
    return
  }
  if (dialog && !game.duo) {
    listen(dt)
    return
  }
  if (telling && !game.duo) {
    draw(dt)
    listen(dt)
    return
  }
  if (photo && !game.duo) {
    draw(0)
    return
  }
  if (id === 0 && now - remoteAt > 360) remote = idle
  const move = input()
  if ((held || keys.has('KeyF')) && now >= nextAttack && !dialog) {
    command('attack')
    nextAttack = now + 470
  }
  if ((picking || keys.has('KeyE')) && now >= nextPick && !dialog && !placing.on) {
    nextPick = now + 260
    const [what] = invite(game, id)
    if (what === 'gather') {
      audio.call('gather')
      command('use')
    }
  }
  if (game.duo && (dialog === 'base' || dialog === 'piece') && now > pageTurn) {
    pageTurn = now + 400
    reread()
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
  follow(move, dt, now)
  draw(dt)
  listen(dt)
  if (!photo && !telling) hud(now)
}
// Studio logo, real loading, then the first touch opens the sound and the garden.
boot({
  async load(progress) {
    view = await makeView($('#world'), progress)
    view.onSound = (name, ...a) => audio.call(name, ...a)
    await drawChart((k) => progress(0.88 + k * 0.03))
    audio.prepare()
    await progress(0.92)
    await view.prepare(createGame())
  },
  touched() {
    enableAudio()
    menu()
    requestAnimationFrame(loop)
  },
  failed(err) {
    console.error(err)
    panel(
      'error',
      'Affichage 3D',
      android
        ? '<p>Le jeu nécessite WebGL 2. Vérifie que le composant Android System WebView et Chrome sont à jour.</p>'
        : '<p>Le jeu nécessite WebGL 2. Essaie un navigateur récent avec l’accélération graphique activée.</p>',
    )
  },
})
if (/[?&#]essai/.test(location.href))
  window.essai = {
    get game() {
      return game
    },
    set game(g) {
      game = restoreGame(g) || g
    },
    get view() {
      return view
    },
    get yaw() {
      return yaw
    },
    set yaw(v) {
      yaw = v
    },
    set pitch(v) {
      pitch = v
    },
    command,
    save,
    destination,
    lands,
    audio,
  }
