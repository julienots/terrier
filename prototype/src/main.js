import { interpolateDuo, openChannel } from './duo.js'
import { journal, bellText, lanternText, basinText, tip, atlas } from './journal.js'
import { makeView } from './view.js'
import { icon } from './icons.js'
import { createGame, tick, idle, act, joinPartner, unplug, notify, restoreGame } from './game.js'
import {
  sites,
  outposts,
  regions,
  dock,
  cork,
  crossing,
  quest,
  maxHealth,
  totalWaves,
  valves,
  springs,
  packet,
  clip,
  launchFlower,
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
const android = location.href === 'file:///android_asset/Terrier.html' && !!window.TerrierAndroid
if (android) {
  show('#full', false)
  label('#version', 'v0.6 · Android')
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
  audio,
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
  const bell = dist(game.players[id], outposts[3])
  if (bell < 18) playTone([1174, 880, 1318, 1568, 988, 1174, 1760][beat % 7], 2.65, (18 - bell) * 0.0017)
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
      android
        ? '<p>Le jeu nécessite WebGL 2. Vérifie que le composant Android System WebView et Chrome sont à jour.</p>'
        : '<p>Le jeu nécessite WebGL 2. Essaie un navigateur récent avec l’accélération graphique activée.</p>',
    )
    return
  }
  show('#loading', false)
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
  game = fresh ? createGame() : saved() || createGame()
  id = 0
  enter()
}
function enter() {
  connecting = false
  close()
  playing = true
  tracking = game.valves.some(Boolean)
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
    'Résolution réduite, sans flou ni ombres dynamiques.',
    'Ombres du feuillage, rayons de lumière et flou d’arrière-plan.',
    'Définition et précision des effets accrues sur les écrans compatibles.',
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
      button('audio', sound ? 'Couper le son' : 'Activer le son') +
      (android ? '' : button('screen', 'Plein écran')) +
      (!id && !game.duo ? button('reset', 'Nouvelle partie') : '') +
      button('exit', id ? 'Quitter le jardin' : 'Retour à l’accueil'),
  )
}
function controls() {
  panel(
    'help',
    'Commandes',
    `<p>Déplace-toi avec le joystick ou les touches ZQSD, WASD ou les flèches. Pousse le joystick jusqu’au bord ou maintiens R en avançant pour sprinter. Fais glisser le décor pour tourner la caméra.</p>
 <p><b>E</b> pour utiliser le bouton doré, <b>Espace</b> pour sauter, <b>F</b> pour frapper ou tirer une graine à distance et <b>Maj</b> pour esquiver.</p>
 <p><b>C</b> active le mode photo. Glisse pour tourner autour de ton renard et touche Photo pour enregistrer l’image.</p>
 <p><b>J</b> ouvre le carnet de quête et <b>M</b> la carte. Touche l’objectif pour réorienter la vue. Approche de la porte turquoise pour construire et faire tomber la nuit. Trouve les sept notes pour doubler tes dégâts au contact.</p>` +
      button('back', 'Compris', true),
  )
}
function baseMenu() {
  const offset = dialog === 'base' ? $('#panel').scrollTop : 0
  const featured = game.built.heart ? 'garden' : 'heart'
  const cards = plans
    .filter((plan) => plan.id !== 'garden' || game.built.heart)
    .sort(
      (a, b) => Number(b.id === featured && game.purified) - Number(a.id === featured && game.purified),
    )
    .map((plan) => {
      const reason = canBuild(game, plan.id) || (id && plan.id === 'heart' ? 'Hôte requis' : ''),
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
      '/' +
      maxHealth(game) +
      '  ·  Bois ' +
      game.bag.wood +
      '  ·  Fibres ' +
      game.bag.fiber +
      '  ·  Graines ' +
      game.bag.grain +
      (game.plot.cleared ? '  ·  Humus ' + game.bag.humus : '') +
      (game.built.garden
        ? game.bag.humus
          ? '  ·  Récolte dans ' + Math.ceil(60 - game.plot.growth) + ' s'
          : '  ·  Humus épuisé'
        : '') +
      '</p>' +
      (game.built.heart
        ? '<p class="hint">Cœur II · Double saut pour planer, fleurs orange pour décoller.</p>'
        : '') +
      cards +
      (!id && !isNight(game) ? button('night', 'Passer à la nuit', true) : '') +
      button('back', 'Retour'),
    true,
  )
  $('#panel').scrollTop = offset
}
function journalMenu() {
  panel(
    'journal',
    game.boat.cleared
      ? 'Les quatre feux'
      : game.built.garden
        ? 'Le miroir de la mare'
        : game.built.heart
          ? 'Les fils du potager'
          : 'Le chant du dé',
    journal(game, id, button),
    true,
  )
}
let mapZoom = false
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
      if (m.type === 'state' && joinCode && m.game?.version === 5) {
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
        if (dialog === 'base') baseMenu()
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
  if (what === 'attack') playTone(149, 0.125, 0.043)
  if (what === 'use') playTone(375, 0.19, 0.04)
  if ((what === 'summon' || what === 'weave') && game.boss) {
    playTone(392, 2, 0.083)
    playTone(784, 2.1, 0.035)
    playTone(1175, 1.7, 0.022)
  }
}
function use() {
  const choice = interaction(game, id)
  if (choice[0] === 'base') baseMenu()
  else if (choice[0] === 'basin') panel('basin', 'Le miroir de la mare', basinText(game, id, button))
  else if (choice[0] === 'lantern')
    panel('lantern', 'Le fanal du potager', lanternText(game, id, button))
  else if (choice[0] === 'bell') panel('bell', 'Le dé à coudre', bellText(game, id, button))
  else {
    if (choice[0] === 'valve' || choice[0] === 'ribbon') {
      guide = null
      tracking = true
    }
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
$('#content').onclick = (e) => {
  const cmd = e.target.closest('button')?.dataset.cmd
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
      '<p>La sauvegarde locale sera remplacée, y compris les constructions et les sept notes.</p>' +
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
    yaw = Math.PI
    pitch = 0.42
    close()
  }
  if (cmd.startsWith('build:')) {
    command(cmd)
    if (id) close()
    else {
      save()
      if (cmd === 'build:heart' && game.built.heart) {
        tracking = true
        panel(
          'bloom',
          'Le Cœur fleurit',
          '<p>La souche passe à 400 PV. Les volets se déploient et la samare est prête.</p><div class="paper"><p>Sur une fleur orange, touche Décoller pour prendre de la hauteur. Ailleurs, saute puis touche Planer. Le prochain siège aura trois vagues.</p></div>' +
            button('track', 'Vers le Potager penché', true),
        )
      } else baseMenu()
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
$('#journal').onclick = journalMenu
$('#place').onclick = mapMenu
$('#party').onclick = partyMenu
$('#mate').onclick = () => {
  if (game.duo) focusOn(game.players[1 - id])
}
$('#full').onclick = fullscreen
$('.audio').onclick = soundToggle
$('#goal').onclick = () => focusOn(destination()[1])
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
  joy = [0, 0]
  fast = false
  stick = null
  drag = null
  held = false
  $('#joystick div').style.transform = ''
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || !playing || e.metaKey || e.ctrlKey || e.altKey) return
  if (photo) {
    if (e.code === 'Escape' || e.code === 'KeyC') leavePhoto()
    return
  }
  if (e.code === 'Escape') {
    dialog ? close() : pauseMenu()
    return
  }
  if (dialog) {
    if ((e.code === 'KeyM' && dialog === 'map') || (e.code === 'KeyJ' && dialog === 'journal')) close()
    return
  }
  keys.add(e.code)
  if (e.code === 'KeyE') use()
  if (e.code === 'Space') {
    e.preventDefault()
    command('jump')
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') command('dodge')
  if (e.code === 'KeyC') enterPhoto()
  if (e.code === 'KeyM') mapMenu()
  if (e.code === 'KeyJ') journalMenu()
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
$('#use').onclick = use
$('#dodge').onclick = () => command('dodge')
function input() {
  if (dialog || photo) return idle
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
  if (isNight(game)) return objective(game, p)
  if (game.boat.crew.includes(id)) {
    if (!game.boat.mirror || (game.built.garden && !game.boat.cleared)) return crossing(game, p)
    return ['Ponton', dock]
  }
  if (game.ping && game.duo && game.ping.id !== id) return ['Signal du duo', game.ping]
  if (guide) return [guide === game.boat ? 'Radeau' : guide.name || 'La souche', guide]
  return tracking ? quest(game, p) : objective(game, p)
}
let keyBefore = '',
  inHunt = false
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
    $('#mate i').style.width = partner.hp + '%'
    $('#mate span').style.transform =
      'rotate(' + (Math.atan2(partner.x - p.x, p.z - partner.z) + yaw) + 'rad)'
  }
  show('#guardian', inHunt)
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
          ? 'Siège ' + game.wave + '/' + totalWaves(game)
          : game.time >= 600
            ? 'Crépuscule'
            : 'Soleil') +
      '  ·  ' +
      mins +
      ':' +
      secs,
  )
  $('#life').style.width = p.hp + '%'
  $('#joystick').classList.toggle('running', p.hustle > 0.42 && p.speed > 6.1)
  label('#hp', p.hp + ' PV  ·  Souche ' + game.hp)
  for (const k of ['wood', 'fiber', 'grain']) label('#' + k, game.bag[k])
  const [text, dest] = destination(),
    d = dist(p, dest)
  label('#goal b', text)
  label('#goal small', Math.ceil(d) + ' H')
  $('#pointer').style.transform = 'rotate(' + (Math.atan2(dest.x - p.x, p.z - dest.z) + yaw) + 'rad)'
  const pos =
    game.boss && game.boss.state !== 'web'
      ? null
      : view.project(dest, dest === clip ? 7.5 : dest.id === undefined ? 2.16 : 1.75)
  show('#target', !outposts.includes(dest) && !!pos && pos[1] > 114 && d > 2.65 && d < 38)
  if (pos) {
    $('#target').style.left = pos[0] + 'px'
    $('#target').style.top = pos[1] + 'px'
    label('#target', Math.ceil(d) + ' H')
  }
  const [action, verb] = interaction(game, id)
  const key = ['handle', 'land', 'recall'].includes(action)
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
    playTone(98)
  }
  previousHp = p.hp
  if (p.down) toast('Retour dans ' + Math.ceil(p.down) + ' s', 80)
  if (now > toastTime) show('#toast', false)
  show('#tutorial', now < helpEnd && !game.boss)
}
function loop(now) {
  requestAnimationFrame(loop)
  let dt = Math.min(0.1, (now - lastFrame) / 1000)
  lastFrame = now
  if (!playing || (dialog && !game.duo)) return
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
  draw(dt)
  if (!photo) hud(now)
}
menu()
requestAnimationFrame(loop)
