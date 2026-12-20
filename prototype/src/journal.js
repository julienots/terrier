import { icon } from './icons.js'
import { fullyOpen, quest, sites, valves, springs, nearest, isNight } from './world.js'
import { protectedByShell } from './guardian.js'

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
      'note',
      'Réunir les sept notes',
      g.notes.length === 7
        ? 'Ton aiguille inflige le double de dégâts.'
        : g.notes.length + ' / 7 notes retrouvées dans le jardin.',
      g.notes.length === 7,
    ],
  ]
  const current = tasks.findIndex((t) => !t[3])
  return (
    `<div class="logbook"><div class="paper">
   <p>${heart ? 'Les volets de la souche se sont ouverts. Saute sur une fleur orange pour survoler le jardin.' : 'Le bourdon du dé a perdu sa voix. Remets l’eau en circulation pour entendre à nouveau sa cloche.'}</p>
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

export function tip(b) {
  if (b.absent > 0) return 'Reviens au dé · ' + Math.ceil(6 - b.absent) + ' s'
  if (b.state === 'stunned') return 'Attaque !  ·  ' + Math.ceil(b.left) + ' s'
  if (b.state === 'windup' || b.state === 'charge') return 'Esquive sur le côté !'
  return protectedByShell(b) ? 'Coque active · attire-la contre le dé' : 'Place-toi devant le dé'
}

export function atlas(g, id) {
  const p = g.players[id]
  const dots = sites
    .map((s) => {
      const note = g.notes.includes(s.id)
      const sigil = note ? '✓' : s.id === 0 ? '♢' : '♪'
      return `<g data-site="${s.id}" transform="translate(${s.x},${s.z})" style="cursor:pointer">
    <circle r="5.6" fill="#133d31" stroke="#edd598" stroke-width=".55"/>
    <text y="2.3" text-anchor="middle" fill="${note ? '#a6e981' : '#ffce60'}" font-size="7">${sigil}</text>
    <text text-anchor="middle" y="9.5" font-size="3.3" fill="white" stroke="#304323" stroke-width=".8" paint-order="stroke">${s.name.split(' ')[0]}</text></g>`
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
  return `<svg id="atlas" viewBox="-58 -58 116 116" xmlns="http://www.w3.org/2000/svg">
  <circle r="58" fill="#75884b"/><circle r="54" stroke="#dadd85" stroke-dasharray="2 2" fill="#9ea45d" stroke-width=".6"/><ellipse cx="26" cy="17" rx="11" ry="9" fill="#4a8f89" stroke="#b1d0a6"/>
  <g stroke="#ebcc86" stroke-width="2" fill="none">${sites.map((s) => '<path d="M-3 0 Q ' + s.x * 0.7 + ' ' + s.z * 0.7 + ' ' + s.x + ' ' + s.z + '"/>').join('')}</g>
  <g fill="#183c2b">${Array.from({ length: 69 }, (_, i) => '<circle cx="' + 55 * Math.cos(i * 2.39) + '" cy="' + 55 * Math.sin(i * 2.39) + '" r="' + (2 + (i % 4)) + '"/>').join('')}</g>
  ${dots}
  <g data-site="home" style="cursor:pointer"><circle cx="-3" r="4.3" fill="#80422b"/><text text-anchor="middle" x="-3" y="1.7" fill="#fff3ba" font-size="6">⌂</text></g>
  ${spigots}${flowers}${markers}</svg>
  <p>${nearest(p, sites).name} · ${g.notes.length}/7 notes · ${g.valves.filter(Boolean).length}/2 vannes</p>
  <p class="hint">Touche une note, une goutte${g.built.heart ? ', une fleur orange' : ''} ou la souche pour la repérer.</p>`
}
