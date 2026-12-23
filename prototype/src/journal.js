import { icon } from './icons.js'
import {
  fullyOpen,
  quest,
  sites,
  outposts,
  regions,
  valves,
  springs,
  packet,
  dock,
  nearest,
  isNight,
  dist,
  dew,
} from './world.js'
import { lands, cistern } from './lands.js'
import { camps, liberated, stamina, rootsLeft } from './saga.js'
import { chart, span } from './chart.js'
import { protectedByShell } from './guardian.js'

const hue = (c) => '#' + c.toString(16).padStart(6, '0')
const tabs = (now, list) =>
  '<div class="tabs">' + list.map(([cmd, name]) => `<button data-cmd="${cmd}" class="${cmd === now ? 'on' : ''}">${name}</button>`).join('') + '</div>'
export const books = (now) => tabs(now, [['journal', 'La souche'], ['lands', 'Les huit terres']])
/* The long quest: every land with its state, what to do next and what it gives. */
export function landbook(g, id, button) {
  const s = g.saga,
    free = liberated(g)
  const cards = lands
    .map((l) => {
      const left = rootsLeft(g, l.id)
      const text = s.freed[l.id]
        ? `<b>${l.name}</b><small>${l.gift}. ${l.perk}</small>`
        : s.camps[l.id]
          ? `<b>${l.name}</b><small>${left ? 'Racines tranchées · ' + (3 - left) + '/3' : 'Le Cœur est à nu. Va le défier.'}</small>`
          : `<b>${l.name}</b><small>${s.seen?.[l.id] ? 'Allume son fanal pour ouvrir le voyage.' : 'Terre inconnue. Suis la route.'}</small>`
      return `<button class="land ${s.freed[l.id] ? 'free' : ''}" style="--hue:${hue(l.color)}" data-cmd="land${l.id}"><span>${s.freed[l.id] ? '✓' : icon(s.camps[l.id] ? (left ? 'thorn' : 'heart') : 'road')}</span><div>${text}</div></button>`
    })
    .join('')
  const end = s.ended
    ? '<b>La Citerne</b><small>L’eau est claire. Tes coups font moitié plus de dégâts.</small>'
    : `<b>La Citerne</b><small>${free < 8 ? 'Scellée. Encore ' + (8 - free) + (8 - free > 1 ? ' terres' : ' terre') + ' à libérer.' : 'Le sceau a cédé. La Ronce mère t’attend.'}</small>`
  return `<div class="tally"><span>${icon('thorn')}${free}/8 terres</span><span>${icon('drop2')}${s.dew.length}/${dew.length} rosées</span><span>${icon('heart')}${stamina(g)} PV</span></div>
  <div class="lands">${cards}<button class="land ${s.ended ? 'free' : ''}" style="--hue:#bfe3ea" data-cmd="land8"><span>${s.ended ? '✓' : icon('drop2')}</span><div>${end}</div></button></div>
  <p class="hint">Huit gouttes de rosée donnent 5 points de vie de plus. Touche une terre pour la suivre.</p>${button('mapbig', 'Voir la carte', true)}`
}
/* The estate, painted from the real ground. Lit camps open the way to each other. */
export function estate(g, id, button, here, close = false) {
  const s = g.saga,
    p = g.players[id],
    R = span,
    r = close ? 230 : R,
    at = (v) => (close ? Math.max(r - R, Math.min(R - r, v)) : 0)
  const names = lands
    .map((l) => {
      const known = s.seen?.[l.id] || s.camps[l.id]
      return `<text x="${l.x}" y="${l.z - 2}" text-anchor="middle" font-size="${close ? 22 : 42}" fill="${s.freed[l.id] ? '#fffbe2' : '#ffe9b8'}" stroke="#33240f" stroke-width="${close ? 5 : 9}" paint-order="stroke" opacity="${known ? 1 : 0.62}" pointer-events="none">${known ? l.label : '?'}</text>`
    })
    .join('')
  const hearts = lands
    .map((l) => {
      if (s.freed[l.id]) return `<circle cx="${l.heart.x}" cy="${l.heart.z}" r="13" fill="#ffd35f" stroke="#5a3a12" stroke-width="4" pointer-events="none"/>`
      if (!s.camps[l.id]) return ''
      const roots = l.roots.filter((_, i) => s.roots[l.id][i] > 0)
      return (
        `<path d="M${l.heart.x} ${l.heart.z - 17}q17 17 0 34q-17-17 0-34" fill="${roots.length ? '#4d2331' : '#e2502c'}" stroke="#ffe2b0" stroke-width="4" pointer-events="none"/>` +
        roots.map((r) => `<circle cx="${r.x}" cy="${r.z}" r="9" fill="#8c2f38" stroke="#ffe2b0" stroke-width="4" pointer-events="none"/>`).join('')
      )
    })
    .join('')
  const fires = camps
    .map(
      (c) => `<g data-camp="${c.id}" transform="translate(${c.x},${c.z}) scale(${close ? 0.8 : 1.4})" style="cursor:pointer"><circle r="36" fill="transparent"/>
      ${here && s.camps[c.id] ? '<circle r="26" fill="#ffcf6e55"/>' : ''}<circle r="17" fill="${s.camps[c.id] ? '#ffcf63' : '#3d2a1b'}" stroke="#fff1bc" stroke-width="4"/><path d="M0-11Q13 2 3 11Q-10 10 -8 0Q-3 3 0-11" fill="${s.camps[c.id] ? '#b65017' : '#a98a5c'}"/></g>`,
    )
    .join('')
  const drops = s.freed[5] || s.ended ? dew.filter((d) => !s.dew.includes(d.id)).map((d) => `<circle cx="${d.x}" cy="${d.z}" r="6" fill="#d8f6ff" stroke="#2c6577" stroke-width="3"/>`).join('') : ''
  const foxes = g.players
    .slice(0, g.duo ? 2 : 1)
    .map((q, i) => `<g transform="translate(${q.x},${q.z}) rotate(${180 - (q.angle * 180) / Math.PI}) scale(${close ? 0.8 : 1.5})" pointer-events="none"><path d="M0-24L16 18Q0 8 -16 18Z" fill="${i === id ? '#ff7a2c' : '#84cfe8'}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></g>`)
    .join('')
  const seal = `<g data-camp="cistern" transform="translate(${cistern.x},${cistern.z})" style="cursor:pointer"><circle r="27" fill="${s.ended ? '#7cc8d8' : '#1c1420'}" stroke="${s.ended ? '#fff1bc' : '#c5654a'}" stroke-width="5"/>${s.ended ? '' : '<path d="M-15-9L15 9M-15 9L15-9" stroke="#c5654a" stroke-width="5"/>'}</g>`
  const land = nearest(p, lands)
  const where = Math.hypot(p.x, p.z) < 104 ? 'Le jardin de la souche' : dist(p, cistern) < 60 ? 'La Citerne' : land.name
  return `${tabs('mapbig', [['mapbig', 'Le domaine'], ['atlas', 'La souche']])}
  <svg id="atlas" class="estate" viewBox="${at(p.x) - r} ${at(p.z) - r} ${r * 2} ${r * 2}" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="round"><circle cx="${at(p.x)}" cy="${at(p.z)}" r="${r}"/></clipPath></defs><g clip-path="url(#round)">
  ${chart() ? `<image href="${chart()}" x="${-R}" y="${-R}" width="${R * 2}" height="${R * 2}"/>` : `<circle r="${R - 26}" fill="#8d9a5e"/>`}
  <g data-camp="home" transform="translate(-3,0)" style="cursor:pointer"><circle r="26" fill="#80422b" stroke="#fff1bc" stroke-width="4"/><path d="M-13 1L0-12L13 1M-8 0V12H8V0" fill="none" stroke="#fff3ba" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>
  ${seal}${hearts}${names}${fires}${drops}${foxes}</g></svg><div class="legend">
  <p><b>${where}</b> · ${s.camps.filter(Boolean).length}/9 fanaux · ${s.dew.length}/${dew.length} rosées</p>
  <p class="hint">${here ? 'Touche un fanal allumé ou la souche pour voyager.' : 'Touche un lieu pour le suivre. On voyage d’un fanal allumé à l’autre.'}</p>
  ${button(close ? 'mapbig' : 'mapnear', close ? 'Tout le domaine' : 'Près de moi')}${button('guide', 'Objectif', true)}${button('lands', 'Les huit terres')}</div>`
}
export function journal(g, id, button) {
  const next = quest(g, g.players[id])
  const heart = g.built.heart
  const tasks = [
    [
      'valve',
      'Ouvrir les deux vannes',
      valves.map((v) => (g.valves[v.id] ? '✓ ' : '') + v.name).join('  ·  '),
      fullyOpen(g),
    ],
    [
      'bell',
      'Libérer la clairière',
      g.purified
        ? 'Le dé chante à nouveau.'
        : 'Au pied du dé, fais sonner la cloche. Attire la Baveuse contre le métal.',
      g.purified,
    ],
    [
      'sword',
      'Repousser le siège',
      g.wins ? 'La souche a tenu.' : 'À la souche, passe à la nuit et protège la porte jusqu’à l’aube.',
      !!g.wins,
    ],
    [
      'base',
      'Améliorer le Cœur',
      heart
        ? 'Les fleurs orange te propulsent dans les airs.'
        : 'Établi, 12 bois et 10 fibres. Seul l’hôte peut lancer les travaux.',
      !!heart,
    ],
    [
      'ribbon',
      'Tirer le ruban rouge',
      'Le sachet de graines attend à l’est, près de la fleur orange.',
      g.plot.ribbon,
    ],
    [
      'leaf',
      'Ouvrir la pince de zinc',
      'Décolle depuis la fleur du sachet. Lâche le joystick pour laisser le vent guider la samare.',
      g.plot.clip,
    ],
    [
      'cut',
      'Faire tomber la Fileuse',
      'Allume le fanal près de la carotte. Esquive, puis coupe les deux fils au sol.',
      g.plot.cleared,
    ],
    [
      'grain',
      'Cultiver la souche',
      'Construis le potager avec 4 bois et 2 humus. Chaque minute, 1 humus donne 6 graines.',
      g.built.garden,
    ],
    [
      'boat',
      'Libérer la feuille-radeau',
      'Sur le ponton à l’ouest de la mare, relève l’anse et monte à bord.',
      g.boat.released,
    ],
    [
      'mirror',
      'Récupérer le miroir',
      'Dirige la feuille vers le bouchon. Le second renard peut ramer au joystick. Prends le miroir puis descends.',
      g.boat.mirror,
    ],
    [
      'sword',
      'Éblouir le Bourdon noir',
      'À la soucoupe, lance le duel après la construction du potager. Esquive trois piqués, tourne le miroir et attaque.',
      g.boat.cleared,
    ],
    [
      'lantern',
      'Les quatre feux',
      'Ouvre la carte pour choisir un feu. Allume les quatre pour accélérer le vol. ' +
        g.lights.filter(Boolean).length +
        ' / 4 feux allumés.',
      g.lights.every(Boolean),
    ],
    [
      'note',
      'Réunir les sept notes',
      g.notes.length === 7
        ? 'Ton aiguille inflige le double de dégâts.'
        : g.notes.length + ' / 7 notes retrouvées dans le jardin.',
      g.notes.length === 7,
    ],
  ]
  if (heart) tasks.splice(0, g.boat.cleared ? 11 : g.built.garden ? 8 : 4)
  const current = tasks.findIndex((t) => !t[3])
  return (
    books('journal') +
    `<div class="logbook"><div class="paper">
   <p>${g.built.garden ? (g.boat.cleared ? 'Au-delà des grands arbres, quatre feux balisent le chemin de la souche.' : 'Le miroir de la soucoupe dérive sur un bouchon. Ramène-le pour réveiller la mare.') : heart ? (g.plot.cleared ? '« Ne laisse pas sécher les mèches. » La note du potager résonne à nouveau.' : 'La Fileuse a tendu sa toile sur le Potager penché. Suis le ruban rouge pour libérer le potager.') : 'Le bourdon du dé a perdu sa voix. Remets l’eau en circulation pour entendre à nouveau sa cloche.'}</p>
   <ol>${tasks.map(([pic, title, info, done], i) => `<li class="${done ? 'done' : i === current ? 'active' : ''}"><span>${done ? '✓' : icon(pic)}</span><div><b>${title}</b><small>${info}</small></div></li>`).join('')}</ol>
   </div><div class="book-actions">` +
    (current === -1
      ? button('back', 'Retour au jardin', true)
      : button('track', isNight(g) ? 'Reprendre le combat' : next[0], true)) +
    button('atlas', 'Carte') +
    '</div></div>'
  )
}

export function bellText(g, id, button) {
  if (!fullyOpen(g))
    return (
      '<p>La cloche du dé est muette. Ouvre les vannes près de la grande pelle et sur la berge de la mare, pendant la journée.</p>' +
      button('track', 'Suivre la quête', true)
    )
  if (g.button.held.length)
    return '<p>Pose le bouton avant de sonner la cloche.</p>' + button('back', 'Retour', true)
  return (
    '<p>La Baveuse sortira cette nuit. La souche sera à l’abri.</p>' +
    '<div class="paper"><p>Place le dé derrière toi. Dès que la piste rouge apparaît, esquive sur le côté. La Baveuse frappe le métal et perd sa protection pendant 4 secondes.</p></div>' +
    (id
      ? '<p>Rejoins Sureau au dé. L’hôte peut lancer le combat.</p>'
      : button('summon', 'Sonner le dé', true)) +
    button('back', 'Plus tard')
  )
}

export function lanternText(g, id, button) {
  if (!g.plot.clip)
    return (
      '<p>La mèche du fanal est prise dans une pince de zinc. ' +
      (!g.built.heart
        ? 'Améliore le Cœur de la souche pour débloquer la samare.'
        : !g.plot.ribbon
          ? 'Tire le ruban du sachet à côté de la fleur orange.'
          : 'Décolle sur la fleur près du sachet et lâche le joystick pour atteindre la pince.') +
      '</p>' +
      button('track', 'Suivre la quête', true)
    )
  if (g.button.held.length)
    return '<p>Pose le bouton avant d’allumer le fanal.</p>' + button('back', 'Retour')
  return (
    '<p>Le fanal attire la Fileuse à la nuit tombée. La souche sera à l’abri.</p><div class="paper"><p>Sors du cercle rouge avant le bond. À mi-vie, coupe les deux fils au pied des bobines. Tu auras six secondes pour frapper avant que la toile se reforme.</p></div>' +
    (id
      ? '<p>Rejoins Sureau au fanal. L’hôte peut lancer le combat.</p>'
      : button('weave', 'Allumer le fanal', true)) +
    button('back', 'Plus tard')
  )
}

export function basinText(g, id, button) {
  if (!g.built.garden || !g.boat.mirror)
    return (
      '<p>' +
      (!g.built.garden
        ? 'Après la Fileuse, construis ton potager à la souche pour défier le Bourdon noir.'
        : 'Va au ponton à l’ouest de la mare. Monte sur la feuille et récupère le miroir du bouchon flottant.') +
      '</p>' +
      button('track', 'Suivre la quête', true) +
      button('dock', 'Vers le ponton')
    )
  if (g.button.held.length)
    return '<p>Pose le bouton avant de défier le Bourdon.</p>' + button('back', 'Retour')
  return (
    '<p>La souche sera à l’abri pendant le duel.</p><div class="paper"><p>Esquive les trois piqués. Dès que le miroir brille près de la soucoupe, touche Tourner. Le Bourdon tombe cinq secondes. Profites-en pour frapper !</p></div>' +
    (id
      ? '<p>Rejoins Sureau au miroir. L’hôte lance la nuit.</p>'
      : button('buzz', 'Appeler le Bourdon', true)) +
    button('back', 'Plus tard')
  )
}

export function tip(b) {
  if (b.kind === 'hornet') {
    if (b.absent > 0) return 'Reviens au miroir · ' + Math.ceil(6 - b.absent) + ' s'
    if (b.state === 'mirror') return 'Tourne le miroir · ' + Math.ceil(b.left) + ' s'
    if (b.state === 'stunned') return 'Attaque ! · ' + Math.ceil(b.left) + ' s'
    if (b.state === 'return') return 'Rejoins le miroir !'
    return (
      'Piqué ' +
      (b.dives + 1) +
      '/3 · ' +
      (b.state === 'windup' || b.state === 'dive' ? 'Esquive !' : 'Prépare-toi')
    )
  }
  if (b.kind === 'weaver') {
    if (b.absent > 0) return 'Reviens au potager · ' + Math.ceil(6 - b.absent) + ' s'
    if (b.state === 'web' || b.state === 'reel')
      return 'Coupe les fils au sol · ' + b.cut.filter(Boolean).length + '/2'
    if (b.state === 'windup' || b.state === 'leap') return 'Sors du cercle !'
    if (b.state === 'fall') return 'Elle tombe !'
    if (b.state !== 'stunned') return 'Frappe entre ses bonds'
  }
  if (b.absent > 0) return 'Reviens au dé · ' + Math.ceil(6 - b.absent) + ' s'
  if (b.state === 'stunned') return 'Attaque !  ·  ' + Math.ceil(b.left) + ' s'
  if (b.state === 'windup' || b.state === 'charge') return 'Esquive sur le côté !'
  return protectedByShell(b) ? 'Coque active · attire-la contre le dé' : 'Place-toi devant le dé'
}

export function atlas(g, id, closeUp = false) {
  const p = g.players[id]
  const dots = sites
    .map((s) => {
      const note = g.notes.includes(s.id)
      const sigil =
        (s.id === 1 && !g.plot.cleared) || (s.id === 2 && !g.boat.cleared)
          ? '✧'
          : note
            ? '✓'
            : s.id === 0
              ? '♢'
              : '♪'
      return `<g data-site="${s.id}" transform="translate(${s.x},${s.z})" style="cursor:pointer">
    <circle r="5.6" fill="#133d31" stroke="#edd598" stroke-width=".55"/>
    <text y="2.3" text-anchor="middle" fill="${note ? '#a6e981' : '#ffce60'}" font-size="7">${sigil}</text>
    <text opacity="${closeUp ? 1 : 0}" text-anchor="middle" y="9.5" font-size="3.3" fill="white" stroke="#304323" stroke-width=".8" paint-order="stroke">${s.name.split(' ')[0]}</text></g>`
    })
    .join('')
  const spigots = valves
    .map(
      (v) =>
        `<g data-valve="${v.id}" transform="translate(${v.x},${v.z})" style="cursor:pointer"><circle r="4.3" fill="${g.valves[v.id] ? '#195548' : '#943e22'}" stroke="#fff1bc" stroke-width=".6"/><path d="M0-2.8 Q-4 2 0 2.4 Q4 2 0-2.8" fill="#93f3f6"/></g>`,
    )
    .join('')
  const flowers = g.built.heart
    ? springs
        .map(
          (
            pt,
            i,
          ) => `<g data-flower="${i}" transform="translate(${pt.x},${pt.z})" style="cursor:pointer">
  <circle r="4.3" fill="transparent"/>
  ${Array.from({ length: 6 }, (_, j) => `<ellipse cy="-1.85" ry="1.7" rx=".96" transform="rotate(${j * 60})" fill="#ff9137" stroke="#7b3923" stroke-width=".34"/>`).join('')}
  <circle r="1.34" fill="#fff49d" stroke="#964824" stroke-width=".33"/></g>`,
        )
        .join('')
    : ''
  const markers = g.players
    .slice(0, g.duo ? 2 : 1)
    .map(
      (player, i) =>
        `<circle cx="${player.x}" cy="${player.z}" r="2" fill="${i === id ? '#ed6d2c' : '#84cfe8'}" stroke="white" stroke-width=".7" pointer-events="none"/>`,
    )
    .join('')
  const edge = closeUp ? 54 : 101
  const beacons = outposts
    .map(
      (s) => `<g data-outpost="${s.id}" transform="translate(${s.x},${s.z})" style="cursor:pointer">
  <circle r="8" fill="${g.lights[s.id] ? '#ffcf63' : '#462e1c'}" stroke="#fff1bc" stroke-width=".8"/>
  <path d="M0 -5Q7 1 1 5Q-5 5 -4 0Q-2 2 0 -5" fill="${g.lights[s.id] ? '#b65017' : '#ffb341'}"/>
  <text y="${s.id === 0 ? -10 : 14}" text-anchor="middle" fill="white" font-size="6.8" stroke="#243323" stroke-width="1" paint-order="stroke">${s.label}</text></g>`,
    )
    .join('')
  return `${tabs('atlas', [['mapbig', 'Le domaine'], ['atlas', 'La souche']])}<div class="atlas-tools"><button data-cmd="zoommap">${closeUp ? 'Tout le jardin' : 'Zoom centre'}</button><span>Feux · ${g.lights.filter(Boolean).length}/4</span></div>
  <svg id="atlas" viewBox="${-edge} ${-edge} ${edge * 2} ${edge * 2}"  xmlns="http://www.w3.org/2000/svg">
  <circle r="95" fill="#426d4e"/><circle r="90" fill="#708e51"/><path d="M0 -76V76M-76 0H76" stroke="#e9c881" stroke-dasharray="3 2" stroke-width="2"/><circle r="54" stroke="#dadd85" stroke-dasharray="2 2" fill="#9ea45d" stroke-width=".6"/><ellipse cx="26" cy="17" rx="11" ry="9" fill="#4a8f89" stroke="#b1d0a6"/>
  <g stroke="#ebcc86" stroke-width="2" fill="none">${sites.map((s) => '<path d="M-3 0 Q ' + s.x * 0.7 + ' ' + s.z * 0.7 + ' ' + s.x + ' ' + s.z + '"/>').join('')}</g>
  <g fill="#183c2b">${Array.from({ length: 106 }, (_, i) => '<circle cx="' + 92 * Math.cos(i * 2.39) + '" cy="' + 92 * Math.sin(i * 2.39) + '" r="' + (2 + (i % 4)) + '"/>').join('')}</g>
  ${dots}${beacons}
  <g data-site="home" style="cursor:pointer"><circle cx="-3" r="4.3" fill="#80422b"/><text text-anchor="middle" x="-3" y="1.7" fill="#fff3ba" font-size="6">⌂</text></g>
  ${spigots}${flowers}
  <g data-dock="" transform="translate(${dock.x},${dock.z})" style="cursor:pointer"><circle r="3.9" fill="#125363" stroke="#ffe0a2" stroke-width=".6"/><path d="M-2.8 0h5.6l-1.6 2h-2.4ZM0-3v3h2Z" fill="#ffe2a1"/></g>
  ${g.built.heart && !g.plot.ribbon ? `<g data-packet="" transform="translate(${packet.x},${packet.z})"><circle r="3.3" fill="#b63a28" stroke="#ffe0a2" stroke-width=".6"/><path d="M0 -2v2.5m0 .7v.7" stroke="white" stroke-width=".9"/></g>` : ''}
  ${markers}</svg>
  <div class="beacon-keys">${outposts.map((s) => `<button data-cmd="fire${s.id}">${g.lights[s.id] ? '✓ ' : ''}${s.label}</button>`).join('')}</div>
  <p>${nearest(p, regions).name} · ${g.notes.length}/7 notes · ${g.valves.filter(Boolean).length}/2 vannes</p>
  <p class="hint">Touche un lieu pour le suivre. Chaque feu allumé permet de rentrer à la souche.</p>`
}
