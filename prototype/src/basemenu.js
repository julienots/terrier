// The book of the camp: what to build, what it costs, who works, what was learnt.
// Only text here. Buttons carry the order that main.js sends to the game.
import { icon, ware } from './icons.js'
import {
  goods, common, rare, crafted, kinds, price, effect, crafts, pace, heartPrice, heartNights, heartGift, gear, gearPrice, perks, perkPrice, perkMax, troops, troopPrice, ceiling, redNight,
} from './plans.js'
import {
  atHome, cap, count, lack, canPlace, canRaise, canGrow, canForge, mendCost, heartMend, heartMax, solidity, hands, busy, barracks, jobs, roman, perk, packRoom, load, taskPay, guardMax, fromWhere, comfort,
} from './base.js'
import { isNight } from './world.js'

const { round, floor, min, ceil } = Math
const nice = (n) => (n >= 10000 ? round(n / 1000) + ' k' : String(round(n)))
const comma = (n) => String(round(n * 10) / 10).replace('.', ',')
const order = (what, text, o = {}) =>
  `<button data-order="${what}" class="${o.gold ? 'gold ' : ''}${o.small ? 'small ' : ''}${o.kind || ''}" ${o.off ? 'disabled' : ''} ${o.label ? `aria-label="${o.label}"` : ''}>${text}</button>`
// The price, with what is missing in red.
export function chips(g, cost) {
  return `<span class="cost">${Object.entries(cost)
    .map(([k, n]) => {
      const have = g.bag[k] || 0
      return `<i class="${have < n ? 'short' : ''}" title="${goods[k]}">${ware(k)}${have < n ? floor(have) + '/' : ''}${nice(n)}</i>`
    })
    .join('')}</span>`
}
const picture = (k, l) => `<img data-pic="${k}:${l}" alt="">`

/* ---- what a piece does at a level, in short lines: [label, value] ---- */
export function worth(g, k, l) {
  const o = effect[k]?.(l),
    out = []
  if (k === 'store') out.push(['Place en plus', '+' + o])
  if (k === 'hearth') out.push(['Vie des renards', '+' + o])
  if (k === 'nest') out.push(['Porteurs logés', o], ['Leur rythme', '+' + 8 * (l - 1) + ' %'])
  if (k === 'barrack') out.push(['Mulots logés', o], ['Entraînement', '×' + comma(1.2 ** (l - 1))])
  if (k === 'turret' || k === 'sling') out.push(['Dégâts', round(o.hit * perk(g, 'spark'))], ['Cadence', comma(60 / o.wait) + '/min'], ['Portée', round(o.range) + ' H'])
  if (k === 'lens') out.push(['Dégâts', round(o.hit * perk(g, 'spark')) + '/s'], ['Portée', round(o.range) + ' H'])
  if (k === 'lamp') out.push(['Ralentit', round(o.slow * 100) + ' %'], ['Portée', comma(o.range) + ' H'])
  if (k === 'trap') out.push(['Dégâts', round(o.hit * perk(g, 'spark'))], ['Ralentit', '50 %'])
  if (k === 'wall') out.push(['Piquants', round(o.sting * perk(g, 'spark'))])
  const c = crafts[k]
  if (c) {
    const rounds = (60 / c.time) * pace(l) * perk(g, 'craft') * (g.built.lift ? 1.25 : 1)
    out.push(['Produit : ' + goods[c.to[0]].toLowerCase(), comma(rounds * c.to[1]) + '/min'])
    for (const [m, n] of Object.entries(c.from)) out.push(['Consomme : ' + goods[m].toLowerCase(), comma(rounds * n) + '/min'])
  }
  if (kinds[k].group === 'decor') out.push(['Récolte', '+1 %'])
  return out
}

/* ---------- The five leaves of the book ---------- */
const leaves = [
  ['souche', 'piece', 'Souche'],
  ['batir', 'hammer', 'Bâtir'],
  ['outils', 'sword', 'Équipement'],
  ['equipe', 'crew', 'Équipage'],
  ['savoirs', 'lore', 'Savoirs'],
]
export const names = Object.fromEntries(leaves.map(([k, , n]) => [k, n]))
// A dot on the leaves where something can be done right now.
function calls(g) {
  const b = g.base
  return {
    souche: !canGrow(g) || g.hp < heartMax(g) * 0.6 || b.items.some((v) => v.h < solidity(g, v) * 0.5),
    batir: Object.keys(kinds).some((k) => kinds[k].group !== 'decor' && k !== 'wall' && k !== 'trap' && !canPlace(g, k)),
    outils: Object.keys(gear).some((k) => !canForge(g, k)),
    equipe: hands(g) > busy(g) || (b.guards.length < barracks(g) && Object.keys(troops).some((k) => !lack(g, troopPrice(k, b.guards.length)).length)),
    savoirs: Object.keys(perks).some((k) => (b.perks[k] || 0) < perkMax && (g.bag.shard || 0) >= perkPrice(b.perks[k] || 0)),
  }
}
export const waiting = (g) => !isNight(g) && Object.values(calls(g)).some(Boolean)
export function campMenu(g, id, leaf) {
  const dots = calls(g)
  const tabs = leaves
    .map(([k, pic, name]) => `<button data-leaf="${k}" class="${k === leaf ? 'on' : ''}" aria-label="${name}">${icon(pic)}<b>${name}</b>${dots[k] ? '<em></em>' : ''}</button>`)
    .join('')
  const away = !atHome(g, g.players[id], 3)
  return (
    `<nav class="leaves">${tabs}</nav>` +
    (away ? '<p class="note">Tu es loin de la souche : tu peux lire, pas commander.</p>' : '') +
    `<div class="leaf ${away ? 'away' : ''}">${{ souche, batir, outils, equipe, savoirs }[leaf](g, id)}</div>`
  )
}
export function stockList(g) {
  const top = cap(g)
  const cell = (k) => {
    const n = g.bag[k] || 0
    return `<span class="good ${n >= top && k !== 'shard' ? 'full' : ''} ${n ? '' : 'none'}">${ware(k)}<b>${nice(n)}</b><small>${goods[k]}</small></span>`
  }
  const known = [...common, ...crafted, ...rare].filter((k) => common.includes(k) || g.bag[k] > 0 || g.base.tally[k])
  return `<div class="stock"><p>Réserve <b>${top}</b> par matière</p><div>${known.map(cell).join('')}</div></div>`
}
function threat(g) {
  const b = g.base,
    top = ceiling(b.heart)
  const word = b.rest ? 'La nuit prochaine sera calme.' : redNight(g.day) ? 'Lune rouge cette nuit : une grande bête mène la meute.' : 'Prochaine lune rouge : ' + (5 - (g.day % 5) > 1 ? 'dans ' + (5 - (g.day % 5)) + ' nuits.' : 'demain.')
  return `<div class="threat"><div><b>Menace ${b.threat}</b><small>plafond ${top} à ce palier</small></div><div class="gauge"><i style="width:${(100 * b.threat) / top}%"></i></div><p>${word} ${b.rest ? '' : 'Ils viendront par ' + fromWhere(g) + '.'}</p></div>`
}
function contracts(g) {
  const label = { slay: 'Bêtes de la nuit battues', build: 'Chantiers lancés', prowl: 'Bêtes sauvages battues', hold: 'Nuit sans rien perdre', forge: 'Équipement amélioré', mend: 'Réparations' }
  const pay = Object.entries(taskPay(g)).map(([k, n]) => `<i>${ware(k)}${n}</i>`).join('')
  return `<h3>Contrats</h3><div class="tasks">${g.base.tasks
    .map((t) => `<div class="${t.d >= t.n ? 'done' : ''}"><b>${goods[t.k] ? 'Ramasser : ' + goods[t.k].toLowerCase() : label[t.k]}</b><span>${t.d >= t.n ? 'Payé' : nice(t.d) + ' / ' + nice(t.n)}</span><div class="gauge"><i style="width:${(100 * t.d) / t.n}%"></i></div></div>`)
    .join('')}</div><p class="note">Chaque contrat rapporte <span class="cost">${pay}</span>. De nouveaux arrivent à l’aube.</p>`
}
function souche(g) {
  const b = g.base,
    h = b.heart + 1,
    no = canGrow(g),
    need = heartNights(h),
    top = heartMax(g)
  const hurt = b.items.filter((v) => v.h < solidity(g, v) - 0.5).length
  const wood = b.items.reduce((n, v) => n + (v.h < solidity(g, v) - 0.5 ? mendCost(g, v).wood : 0), g.hp < top ? heartMend(g).wood : 0)
  return `<section class="heart"><div class="seal"><b>${roman(b.heart)}</b><small>Cœur</small></div><div><div class="gauge red"><i style="width:${(100 * g.hp) / top}%"></i></div><p>${ceil(g.hp)} / ${top} · ${g.wins} nuit${g.wins > 1 ? 's' : ''} tenue${g.wins > 1 ? 's' : ''} · jour ${g.day}</p>${
    hurt || g.hp < top ? order('mendall', icon('mend') + `Tout réparer <span class="cost"><i class="${(g.bag.wood || 0) < wood ? 'short' : ''}">${ware('wood')}${nice(wood)}</i></span>`, { small: 1, off: !g.bag.wood }) : '<p class="ok">Tout est solide.</p>'
  }</div></section>
  <section class="grow"><h3>Vers le Cœur ${roman(h)}</h3><ul>${heartGift(h).map((t) => `<li>${t}</li>`).join('')}<li>Niveau ${h} pour toutes les pièces</li></ul>${chips(g, heartPrice(h))}
  <p class="${g.wins < need ? 'short' : 'ok'}">Nuits tenues : ${min(g.wins, need)} / ${need}</p>${order('heart', no === 'Il manque' ? 'Il manque des matières' : no || 'Faire grandir la souche', { gold: !no, off: !!no })}</section>
  ${threat(g)}${isNight(g) ? '' : `<button data-cmd="night">${icon(b.rest ? 'sleep' : 'moon')}${b.rest ? 'Dormir jusqu’à demain' : 'Faire tomber la nuit'}</button>`}
  ${contracts(g)}${stockList(g)}`
}
const groups = [
  ['guard', 'Défenses'],
  ['work', 'Ateliers'],
  ['decor', 'Ornements'],
]
function batir(g) {
  const b = g.base
  const card = (k) => {
    const o = kinds[k],
      no = canPlace(g, k),
      n = count(g, k),
      shut = b.heart < o.at
    if (shut)
      return `<div class="card shut">${picture(k, 1)}<div><b>${o.name}</b><small>${o.info}</small><p>${icon('lock')}Cœur ${roman(o.at)}</p></div></div>`
    return `<button class="card" data-place="${k}" ${no && no !== 'Il manque' ? 'disabled' : ''}>${picture(k, 1)}<div><b>${o.name}<span>${n}/${o.max(b.heart)}</span></b><small>${o.info}</small>${no && no !== 'Il manque' ? `<p>${no}</p>` : chips(g, price(k, 1))}</div></button>`
  }
  const wip = b.items.filter((v) => v.b > 0)
  return (
    (wip.length ? `<p class="note">${wip.length > 1 ? wip.length + ' chantiers en cours' : 'Chantier en cours : ' + kinds[wip[0].k].name.toLowerCase()}. Reste à côté, ça va deux fois plus vite.</p>` : '') +
    // On the first day only the workbench can be built: it comes first.
    (count(g, 'bench') ? groups : [groups[1], groups[0], groups[2]])
      .map(([id, name]) => {
        const list = Object.keys(kinds).filter((k) => kinds[k].group === id && kinds[k].at <= b.heart + 2)
        return `<h3>${name}</h3><div class="cards">${list.filter((k) => kinds[k].at <= b.heart).map(card).join('')}${list.filter((k) => kinds[k].at > b.heart).map(card).join('')}</div>`
      })
      .join('') +
    '<p class="note">Pour améliorer une pièce, approche-toi d’elle et touche Ouvrir. Démonter rend les trois quarts des matières.</p>'
  )
}
const tools = { needle: 'sword', sling: 'slingshot', coat: 'coat', pack: 'sack', sickle: 'sickle', boots: 'boots' }
function outils(g) {
  const b = g.base
  return (
    '<p class="note">Partagé par les deux renards.</p><div class="cards tools">' +
    Object.entries(gear)
      .map(([k, o]) => {
        const l = b.gear[k],
          no = canForge(g, k)
        return `<div class="card"><span class="badge">${icon(tools[k])}<em>${l}</em></span><div><b>${o.name}</b><small>${o.info} : ${o.show(l)} <u>→ ${o.show(l + 1)}</u></small>${chips(g, gearPrice(k, l + 1))}${order('forge:' + k, no === 'Il manque' ? 'Il manque des matières' : no || 'Niveau ' + (l + 1), { small: 1, gold: !no, off: !!no })}</div></div>`
      })
      .join('') +
    '</div>'
  )
}
function equipe(g, id) {
  const b = g.base,
    all = hands(g),
    free = all - busy(g)
  const work = all
    ? `<p class="note">${free ? free + (free > 1 ? ' porteurs attendent' : ' porteur attend') + ' un travail.' : 'Tout le monde travaille.'} La nuit, ils restent à l’abri et réparent.</p><div class="jobs">${jobs(g)
        .map((k) => {
          const n = b.jobs[k] || 0
          return `<div>${k === 'mend' ? icon('mend') : ware(k)}<b>${k === 'mend' ? 'Réparer' : goods[k]}</b>${order('job:' + k + ':-1', '−', { off: !n, kind: 'step', label: 'Retirer' })}<em>${n}</em>${order('job:' + k + ':1', '+', { off: !free, kind: 'step', label: 'Ajouter' })}</div>`
        })
        .join('')}</div>`
    : `<p class="note">Bâtis un logis pour accueillir des mulots porteurs. Ils ramassent pour vous, même quand vous êtes loin.</p>`
  const full = b.guards.length >= barracks(g)
  const army = barracks(g)
    ? `${
        b.guards.length
          ? `<div class="guards">${b.guards
              .map((t) => `<div><b>${troops[t.k].name}</b><div class="gauge red"><i style="width:${(100 * t.hp) / guardMax(g, t)}%"></i></div>${order('fire:' + t.i, icon('close'), { kind: 'step', label: 'Renvoyer' })}</div>`)
              .join('')}</div><div class="pair">${order('rally', icon('rally') + 'Garder ici', { small: 1 })}${order('escort', icon('escort') + (b.follow === id ? 'Rester au camp' : 'Me suivre'), { small: 1 })}</div>`
          : ''
      }<p class="note">${b.guards.length} / ${barracks(g)} dans la garnison.${full ? ' Agrandis la caserne pour en loger plus.' : ''}</p><div class="cards">${Object.entries(troops)
        .map(([k, o]) => {
          const cost = troopPrice(k, b.guards.length),
            short = lack(g, cost).length
          return `<div class="card">${picture('mouse-' + k, 1)}<div><b>${o.name}</b><small>${o.info}</small>${chips(g, cost)}${order('hire:' + k, full ? 'Caserne pleine' : short ? 'Il manque des matières' : 'Recruter', { small: 1, gold: !full && !short, off: full || short })}</div></div>`
        })
        .join('')}</div>`
    : '<p class="note">Bâtis une caserne pour lever une garnison.</p>'
  return `<h3>Porteurs</h3>${work}<h3>Garnison</h3>${army}`
}
function savoirs(g) {
  const b = g.base,
    have = g.bag.shard || 0
  return `<div class="shards">${ware('shard')}<b>${have}</b><span>éclat${have > 1 ? 's' : ''} de lune</span></div><p class="note">Les grandes bêtes des lunes rouges, les Cœurs de ronce et un contrat sur trois en donnent.</p><div class="perks">${Object.entries(perks)
    .map(([k, o]) => {
      const n = b.perks[k] || 0,
        cost = perkPrice(n)
      return `<div><b>${o.name}</b><small>${o.info} par rang</small><span class="pips">${Array.from({ length: perkMax }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>${n >= perkMax ? '<p class="ok">Maîtrisé</p>' : order('learn:' + k, ware('shard') + cost, { small: 1, gold: have >= cost, off: have < cost, label: 'Apprendre ' + o.name })}</div>`
    })
    .join('')}</div>${comfort(g) ? `<p class="note">Les ornements du camp donnent +${comfort(g)} % de récolte.</p>` : ''}`
}

/* ---------- The sheet of one piece ---------- */
export function sheet(g, id, v) {
  const o = kinds[v.k],
    top = solidity(g, v),
    no = canRaise(g, v),
    night = isNight(g),
    decor = o.group === 'decor',
    now = worth(g, v.k, v.l),
    next = decor ? [] : worth(g, v.k, v.l + 1)
  const state = v.b > 0 ? 'Chantier : encore ' + ceil(v.b) + ' s' : v.h <= 0 ? 'En ruine' : v.o ? 'À l’arrêt' : ''
  const lines = now.map(([name, a], i) => `<div><small>${name}</small><b>${a}${next[i] && String(next[i][1]) !== String(a) ? ` <u>→ ${next[i][1]}</u>` : ''}</b></div>`).join('')
  const hurt = v.h < top - 0.5 && !(v.b > 0)
  return `<section class="sheet">${picture(v.k, v.l)}<div><p>${o.info}</p><div class="gauge red"><i style="width:${(100 * v.h) / top}%"></i></div><small>${ceil(v.h)} / ${top} solidité</small>${state ? `<p class="${v.h <= 0 ? 'short' : 'ok'}">${state}</p>` : ''}</div></section>
  <div class="facts">${lines}</div>
  ${hurt ? order('mend:' + v.i, icon('mend') + (v.h <= 0 ? 'Relever' : 'Réparer') + ' ' + chips(g, mendCost(g, v)), { gold: 1, off: lack(g, mendCost(g, v)).length }) : ''}
  ${decor ? '' : `<section class="grow">${chips(g, price(v.k, v.l + 1))}${order('raise:' + v.i, no === 'Il manque' ? 'Il manque des matières' : no || 'Niveau ' + (v.l + 1), { gold: !no, off: !!no })}</section>`}
  <div class="pair">${crafts[v.k] ? order('power:' + v.i, icon(v.o ? 'play' : 'pause') + (v.o ? 'Relancer' : 'Arrêter'), { small: 1 }) : ''}<button class="small" data-shift="${v.i}" ${night ? 'disabled' : ''}>${icon('shift')}Déplacer</button><button class="small" data-scrap="${v.i}" ${night ? 'disabled' : ''}>${icon('scrap')}Démonter</button></div>
  ${v.k === 'nest' || v.k === 'barrack' ? `<button data-leaf="equipe">${icon('crew')}Équipage</button>` : v.k === 'bench' ? `<button data-leaf="outils">${icon('sword')}Équipement</button>` : ''}`
}
/* What a fox carries, for the button of the sack. */
export function sackText(g, id) {
  const p = g.players[id],
    list = Object.entries(p.pack || {}).filter(([, n]) => n > 0)
  return `<div class="stock"><p>Dans ton sac : <b>${load(p)} / ${packRoom(g)}</b></p><div>${list.map(([k, n]) => `<span class="good">${ware(k)}<b>${n}</b><small>${goods[k]}</small></span>`).join('') || '<p class="note">Vide pour l’instant.</p>'}</div></div>
  <p class="note">Le sac se vide tout seul en rentrant dans le camp. Si tu tombes, la moitié reste au sol dans un baluchon.</p>${stockList(g)}`
}

