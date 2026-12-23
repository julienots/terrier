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
