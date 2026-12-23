const icons = {
  beetle: 'M12 8q-6 0-6 7t6 7q6 0 6-7t-6-7ZM12 8v14M8 9q-1-5 4-5t4 5M10 4 8 1m6 3 2-3M6 13l-4-2m4 6-4 2m16-6 4-2m-4 6 4 2',
  thorn: 'M4 21Q5 8 20 3M7 14l-4-3m7-1L8 5m6 3 0-5M10 13l5 3m-1-6 6 2',
  heart: 'M12 21Q2 14 3 8q2-6 9-1 7-5 9 1 1 6-9 13ZM12 7l-2 5 4 2-2 4',
  drop2: 'M12 2Q4 12 5 16a7 6 0 0 0 14 0Q20 12 12 2ZM9 16q0 3 3 3',
  road: 'M5 21Q3 14 10 12t6-9M19 3h-5m5 0v5M4 21h3',
  boat: 'M2 12q8 6 20 0l-4 7H6ZM12 14V2l7 8h-7M4 22h16',
  mirror: 'M7 16 3 21l2 1 5-5M20 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M10 9l3-3',
  light: 'M12 2C14 9 23 10 18 19Q13 24 6 19Q0 14 7 8Q7 13 10 11Q13 8 12 2Z',
  returnHome: 'M2 12 12 3l10 9M5 10v11h5v-7h4v7h5V10',
  lantern: 'M8 6V4a4 4 0 0 1 8 0v2M5 6h14l-2 14H7zM4 20h16M12 9q-6 7 0 8 6-1 0-8',
  ribbon: 'M12 10Q2 0 2 7q0 6 10 3t10-3q0-7-10 3L6 21l4-1 2-10 2 10 4 1Z',
  cut: 'M9 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M22 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M8 15 20 3M16 15 4 3',
  journal: 'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15M6 9l2 1m-2 3 2 1m8-4 2-1m-2 5 2-1',
  valve: 'M12 4a8 8 0 1 1-8 8 8 8 0 0 1 8-8Zm0-2v20M2 12h20M6 6l12 12M6 18 18 6',
  bell: 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2V1',
  leaf: 'M12 12Q8 4 2 6q0 8 10 6t10-6q-8 0-10 6v9',
  play: 'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  duo: 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20v-1a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v1ZM17 5a3 3 0 0 1 0 6M19 14q4 1 3 6',
  full: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6 3V6',
  close: 'M5 5l14 14m0-14L5 19',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M19 16A9 9 0 0 1 8 4 9 9 0 1 0 19 16Z',
  compass: 'M12 2 3 21l9-5 9 5z',
  wood: 'M2 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 11l10-7a4 4 0 0 1 6 8L9 18M6 15h.1M10 19l7-1a4 4 0 0 0 4-6',
  fiber: 'M4 18Q0 6 21 3q-1 20-16 16M2 22l13-13',
  grain: 'M4 10Q1 5 12 4q10 0 8 6ZM6 10q0 11 6 11 6-2 6-11M12 4l1-2',
  sword: 'M7 14L18 3l3-1-1 6L10 17M4 11l9 9M8 16l-6 6M2 19l3 3',
  roll: 'M2 8h6m-7 4h5m-4 4h5M22 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M16 9q-7 1-1 6',
  jump: 'M12 20V4m-7 7 7-7 7 7',
  base: 'M2 12 12 3l10 9M5 10v11h5v-7h4v7h5V10',
  carry: 'M3 9v11h18V9M2 5h20v4H2ZM12 5v15',
  drop: 'M3 16v5h18v-5M12 3v13m-5-5 5 5 5-5',
  note: 'M8 18V6l12-3v13M8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  gather: 'M12 2v20M2 12h20M6 6l12 12M6 18 18 6',
  piece: 'M4 20V9l8-6 8 6v11M9 20v-6h6v6M2 20h20',
  hammer: 'M3 21l9-10M9 7l8 7M7 9q-1-5 5-6l8 7-3 4M12 3q4-1 8 3',
  sack: 'M8 8Q2 13 4 19q1 2 4 2h8q3 0 4-2 2-6-4-11ZM8 8 6 3q3 2 6 0 3 2 6 0l-2 5ZM7 8h10',
  meal: 'M3 11Q4 3 12 3t9 8q-9 3-18 0ZM9 12v6q0 3 3 3t3-3v-6M8 7h.1M14 6h.1',
  homeward: 'M13 5H5v14h8M9 12h12m-4-4 4 4-4 4',
  shield: 'M12 2 4 5v7q1 7 8 10 7-3 8-10V5ZM12 6v12M8 10h8',
  crew: 'M8 8.5A3.4 3.4 0 1 0 5 11.5M16 8.5A3.4 3.4 0 1 1 19 11.5M5 12.5Q6 7.5 12 7.5t7 5q-1 5-5 7.5-2 1.5-4 0-4-2.5-5-7.5M9.5 13h.1M14.5 13h.1M11.5 18.5h1',
  lore: 'M12 3l2.4 5.4L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.6-.6Z',
  up: 'M12 21V9m-6 5 6-6 6 6M5 4h14',
  mend: 'M14 4a5 5 0 0 0 6 6L10 20q-3 2-5 0t0-5L15 5M6 18h.1',
  turn: 'M20 12a8 8 0 1 1-3-6.200M20 2v5h-5',
  turnback: 'M4 12a8 8 0 1 0 3-6.200M4 2v5h5',
  shift: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  scrap: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  sleep: 'M4 6h8l-8 9h8M14 12h6l-6 7h6',
  check: 'M4 13l5 6L20 5',
  lock: 'M6 11h12v10H6ZM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  rally: 'M6 22V3M6 4q5-3 8 0t6 0v9q-3 3-6 0t-8 0',
  escort: 'M9 20q-4-4-1-8t-1-8M17 20q-4-4-1-8t-1-8M4 7l3-3 3 3M12 7l3-3 3 3',
  slingshot: 'M12 21v-8M12 13Q6 12 6 4M12 13q6-1 6-9M6 4q6 8 12 0M12 9h.1',
  coat: 'M9 3 3 7l2 5 2-1v10h10V11l2 1 2-5-6-4q-3 3-6 0ZM12 6v15',
  sickle: 'M5 20l5-5M8 13l3 3M9 12Q4 3 14 3q7 1 7 8-2-5-7-4-4 1-2 8',
  boots: 'M8 3h7v9q6 1 6 5v3H6q-1-9 2-17ZM6 17h15M8 7h4',
  moonshard: 'M12 2l5 7-3 13-7-9ZM12 2l-1 10 3 10M17 9l-6 3-4 1',
  star: 'M12 3v18M3 12h18',
}
/* The goods, drawn in two tones so that they stay readable at 18 pixels. */
const wares = {
  wood: ['#8a5530', 'M3 14 15 4l6 6L9 20Z', '#e3b47c', 'M9 17a4 4 0 1 1-6-5 4 4 0 0 1 6 5Z', '#8a5530', 'M7 15.500a1.6 1.6 0 1 1-2.4-2 1.6 1.6 0 0 1 2.4 2Z'],
  fiber: ['#86b34f', 'M4 21Q2 8 21 3 19 20 6 18Z', '#d3ea94', 'M4 21Q9 11 18 6 13 14 6 18Z'],
  grain: ['#d98f3c', 'M5 10q0 11 7 11t7-11Z', '#8a5530', 'M3 10Q3 4 12 4t9 6q-9 3-18 0Z', '#f5c87c', 'M8 12q0 5 3 7-5-2-5-7Z'],
  humus: ['#4d3423', 'M2 19q3-9 7-9 2-5 6-3 5 1 7 12Z', '#8c6544', 'M7 14l3-1 1 2-3 1ZM13 11l3 1-1 2-2-1ZM15 16l3 0 0 2-3 0Z', '#86b34f', 'M12 8q-1-5 4-6 1 5-4 6Z'],
  petal: ['#e98aa6', 'M12 21Q2 14 7 5q3-4 5 1 2-5 5-1 5 9-5 16Z', '#ffd3da', 'M12 18Q9 12 12 7q3 5 0 11Z'],
  pit: ['#a8653d', 'M12 2q9 8 7 14-3 6-7 6t-7-6Q3 10 12 2Z', '#e0a36d', 'M11 5Q6 12 9 18 6 15 7 11t4-6ZM14 8l1 4-1 6Z'],
  reed: ['#7f9a4d', 'M7 22 9 3h3l-1 19ZM13 22l1-13h3l0 13Z', '#cbd98a', 'M9 4l1 0-1 17H8ZM15 10h1v11h-1Z', '#55692f', 'M7 9h5v1.500H7ZM13 15h4v1.500h-4Z'],
  metal: ['#8d9aa5', 'M4 20 16 7l3 2L7 21ZM14 5l4-3 4 4-3 4Z', '#e4edf2', 'M6 19 17 8l1 1L7 20ZM17 4l1-1 2 2-1 1Z'],
  stone: ['#7d8288', 'M3 17 6 8l7-4 7 6 1 8-7 3H8Z', '#b9bfc4', 'M7 9l6-4 5 5-6 2Z', '#5d6167', 'M12 12l6-2 2 8-6 2Z'],
  glow: ['#3fa79a', 'M12 3q8 3 8 10t-8 8q-8-1-8-8T12 3Z', '#aef7e3', 'M12 7q4 2 4 6t-4 5q-4-1-4-5t4-6Z', '#fff', 'M12 10l1.5 3-1.5 3-1.5-3Z'],
  glass: ['#79b7c9', 'M12 2 20 9l-4 13H8L4 9Z', '#d9f5fb', 'M12 2 9 10l3 12-8-13ZM15 10l5-1-4 11Z'],
  sugar: ['#e9dcc8', 'M4 8l8-4 8 4v9l-8 5-8-5Z', '#fff', 'M4 8l8-4 8 4-8 4Z', '#c9b697', 'M12 12l8-4v9l-8 5Z'],
  rope: ['#b98a4d', 'M12 4a8 8 0 1 0 .1 0ZM12 9a3 3 0 1 1-.1 0Z', '#eccb8e', 'M6 7q3-3 6-2L9 8 6 9ZM17 8l2 4-3 1-1-3ZM15 17l2 1-4 2-1-3ZM6 14l3 1-1 3-2-2Z'],
  shroom: ['#e9d9bd', 'M9 12h6l1 8q-4 3-8 0Z', '#c4482f', 'M2 13Q3 3 12 3t10 10q-10 3-20 0Z', '#fff0d8', 'M7 9a1.6 1.6 0 1 0 .1 0ZM13 5.500a1.7 1.7 0 1 0 .1 0ZM17 10a1.3 1.3 0 1 0 .1 0Z'],
  honey: ['#e6952a', 'M12 2q8 10 7 14t-7 6q-7-1-7-6T12 2Z', '#ffd989', 'M10 8q-4 6-2 10-3-2-2-5t4-5Z'],
  wax: ['#e3a63a', 'M12 2l8 5v10l-8 5-8-5V7Z', '#ffe3a1', 'M12 6l5 3v6l-5 3-5-3V9Z', '#c57f22', 'M12 9l2.5 1.500v3L12 15l-2.5-1.500v-3Z'],
  rivet: ['#8a7a6c', 'M9 9h6v9l-3 4-3-4Z', '#d8cbbd', 'M4 9q1-6 8-6t8 6Z', '#fff', 'M8 7q1-2 4-2-2 1-2 2Z'],
  thorn: ['#5b2233', 'M3 20Q9 17 20 2q1 14-11 20Z', '#b8485a', 'M7 19q8-4 11-12 0 9-9 13Z'],
  shard: ['#7f8fe0', 'M12 1l6 8-4 14-8-10Z', '#dfe5ff', 'M12 1 11 12 6 13ZM18 9l-7 3 3 11Z'],
}
export function ware(k) {
  const w = wares[k] || wares.wood
  let out = '<svg class="ware" viewBox="0 0 24 24" aria-hidden="true">'
  for (let i = 0; i < w.length; i += 2) out += '<path fill="' + w[i] + '" fill-rule="evenodd"' + (i ? '' : ' stroke="#2a1a10" stroke-width="1.5" stroke-linejoin="round" paint-order="stroke"') + ' d="' + w[i + 1] + '"/>'
  return out + '</svg>'
}
export function icon(name) {
  const fill = ['play', 'compass', 'pause'].includes(name) ? 'currentColor' : 'none'
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    fill +
    '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
  )
}
