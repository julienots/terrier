const icons = {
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
