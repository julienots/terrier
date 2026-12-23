import { Vector3 } from 'three'
import { floor, height } from './world.js'
import { lands, cistern } from './lands.js'
const $ = (q) => document.querySelector(q)
const show = (q, v) => ($(q).hidden = !v)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const lore = [
  'Une souche, deux renards, et tout un pays pour se servir.',
  'Le jour, on ramasse. Le soir, on rentre. La nuit, on tient.',
  'Reste près d’un chantier : il avance deux fois plus vite.',
  'La lune rouge revient toutes les cinq nuits, avec une grande bête.',
  'Une tourelle derrière une palissade en vaut trois devant.',
  'Les porteurs travaillent même quand tu explores au loin.',
  'Chaque terre cache une matière que les autres n’ont pas.',
  'Un renard à terre ? Reste à côté de lui, il se relève.',
]
/* Studio logo first, then a true progress bar, then one touch. */
export async function boot({ load, touched, failed }) {
  const seen = (() => {
    try {
      return localStorage.getItem('superessence.vu') === '1'
    } catch {
      return false
    }
  })()
  let turn = 0
  const say = () => ($('#lore').textContent = lore[turn++ % lore.length])
  say()
  const clock = setInterval(say, 3200)
  await Promise.all([...document.querySelectorAll('#studio img')].map((i) => i.decode().catch(() => {})))
  await frame()
  $('#studio').classList.add('on')
  let skip
  const skipped = new Promise((r) => (skip = r))
  if (seen) $('#studio').onclick = skip
  await Promise.race([wait(calm ? 1500 : 2350), skipped])
  $('#studio').classList.add('off')
  await wait(360)
  $('#studio').remove()
  try {
    localStorage.setItem('superessence.vu', '1')
  } catch {}
  const bar = $('#loading .rise i')
  const progress = async (k) => {
    bar.style.width = Math.round(k * 100) + '%'
    await frame()
  }
  try {
    await load(progress)
  } catch (err) {
    clearInterval(clock)
    return failed(err)
  }
  await progress(1)
  clearInterval(clock)
  await wait(250)
  $('.rise').style.visibility = 'hidden'
  show('#wake', true)
  $('#wake').onclick = () => {
    $('#wake').onclick = null
    touched()
    $('#loading').classList.add('off')
    setTimeout(() => $('#loading').remove(), 700)
  }
}

const eye = new Vector3(),
  look = new Vector3()
const pan = (a, b, fov = 40, blur = 0.7) => (k) => ({
  eye: eye.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k),
  look: look.set(a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k, a[5] + (b[5] - a[5]) * k),
  fov,
  blur,
})
const smooth = (k) => k * k * (3 - 2 * k)
export const prologue = [
  { text: 'Un soir d’octobre, le jardinier a posé ses outils et n’est jamais revenu.', time: 5.4, shot: () => pan([15, 7.5, 23, -3, 3, 0], [8, 4.2, 15, -3, 3.2, 0]) },
  { text: 'Depuis, chaque nuit, la Ronce sort des bois. Elle vient pour cette souche, la dernière lampe encore allumée.', time: 7, shot: () => pan([1.9, 0.8, 7.8, -1.6, 0.8, 1.5], [3.6, 2.9, 9, -2.4, 3, 0]) },
  {
    text: 'Alors on ramasse le jour, on bâtit le soir, et on tient la nuit. Un anneau de plus, puis un autre.',
    time: 6.4,
    shot: (g) => {
      const p = g.players[0],
        y = floor(p.x, p.z),
        s = Math.sin(p.angle),
        c = Math.cos(p.angle)
      return pan([p.x + s * 4.4 + c * 1.5, y + 0.9, p.z + c * 4.4 - s * 1.5, p.x, y + 1.05, p.z], [p.x + s * 3.6 - c * 0.7, y + 1.4, p.z + c * 3.6 + s * 0.7, p.x, y + 1.15, p.z], 38, 1.2)
    },
  },
]
export const epilogue = [
  {
    text: 'L’eau redescend dans la terre, claire comme au premier jour.',
    time: 5.6,
    shot: (g) => {
      const p = g.players[0],
        y = height(cistern.x, cistern.z)
      const a = Math.atan2(p.x - cistern.x, p.z - cistern.z)
      return pan([cistern.x + 30 * Math.sin(a + 0.5), y + 12, cistern.z + 30 * Math.cos(a + 0.5), cistern.x, y + 5, cistern.z], [cistern.x + 23 * Math.sin(a - 0.2), y + 7, cistern.z + 23 * Math.cos(a - 0.2), cistern.x, y + 6, cistern.z], 44, 0.4)
    },
  },
  {
    text: 'Les huit terres respirent. Personne ne sait si le jardinier reviendra. Ce n’est plus très important.',
    time: 7,
    shot: (g) => {
      const p = g.players[0],
        y = floor(p.x, p.z),
        s = Math.sin(p.angle),
        c = Math.cos(p.angle)
      return pan([p.x + s * 5 + c * 2.4, y + 1.7, p.z + c * 5 - s * 2.4, p.x, y + 1.4, p.z], [p.x + s * 3.1 + c * 0.9, y + 1.25, p.z + c * 3.1 - s * 0.9, p.x, y + 1.35, p.z], 38, 1.1)
    },
  },
  {
    text: 'Car au milieu du domaine, il y a une souche, une lampe allumée, et un renard qui veille.',
    time: 6.4,
    shot: (g) => {
      const p = g.players[0],
        y = floor(p.x, p.z)
      return pan([p.x + 1.5, y + 2, p.z + 5, p.x, y + 1.5, p.z], [2.5, 5.2, 22, -2.2, 3.6, 1], 46, 0.5)
    },
  },
]
export async function tell(shots, view, game) {
  show('#film', true)
  const text = $('#film p')
  let stop = false
  $('#skip').onclick = () => (stop = true)
  for (const s of shots) {
    if (stop) break
    const shot = s.shot(game),
      begun = performance.now()
    text.textContent = s.text
    text.classList.remove('in')
    void text.offsetWidth
    text.classList.add('in')
    while (!stop) {
      const k = (performance.now() - begun) / 1000 / s.time
      if (k >= 1) break
      const f = shot(smooth(k))
      // Never let the lens dig into a slope.
      f.eye.y = Math.max(f.eye.y, floor(f.eye.x, f.eye.z) + 0.5)
      view.film = f
      await frame()
    }
  }
  show('#film', false)
  return !stop
}
export async function credits(game, view) {
  const n = game.saga.dew.length
  const roll = $('#credits > div')
  roll.innerHTML = `<h2>Terrier</h2><p>La Ronce mère est tombée. Jour ${game.day}. Souche au Cœur ${game.base.heart}.</p>
  <p>${n === 64 ? 'Les soixante-quatre rosées sont réunies.' : n + ' rosées sur 64. Les autres brillent encore quelque part.'}</p>
  <h3>Un jeu de</h3><p>Super Essence Studio</p>
  <h3>Conception</h3><p>Le développeur, et ses renards</p>
  <h3>Avec</h3><p>Sureau, à l’aiguille</p><p>Brume, au deuxième téléphone</p><p>Silex, scarabée de selle</p>
  <h3>Les huit terres</h3>${lands.map((l) => `<p>${l.name}</p>`).join('')}
  <h3>Matières et objets photographiés</h3><p>Poly Haven, domaine public</p>
  <h3>Moteur</h3><p>Three.js</p>
  <h3>Lettres</h3><p>Fraunces et Nunito</p>
  <h2>Merci d’avoir rallumé la lampe.</h2>`
  roll.style.animation = 'none'
  void roll.offsetWidth
  roll.style.animation = ''
  roll.style.setProperty('--long', calm ? '60s' : '40s')
  show('#credits', true)
  const p = game.players[0]
  let stop = false
  $('#uncredit').onclick = () => (stop = true)
  roll.onanimationend = () => (stop = true)
  const begun = performance.now()
  const y = floor(p.x, p.z)
  while (!stop) {
    const t = (performance.now() - begun) / 1000,
      // Swing in front of the porch at home, turn slowly around the fox elsewhere.
      a = Math.hypot(p.x, p.z) < 12 ? 0.25 + 0.75 * Math.sin(t * 0.07) : p.angle + 0.5 + t * 0.045,
      r = 7 + 3 * Math.sin(t * 0.08)
    eye.set(p.x + Math.sin(a) * r, y + 2.6 + Math.sin(t * 0.11), p.z + Math.cos(a) * r)
    eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 0.6)
    view.film = { eye, look: look.set(p.x, y + 1.6, p.z), fov: 42, blur: 0.8 }
    await frame()
  }
  show('#credits', false)
}
