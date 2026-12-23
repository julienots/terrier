import { build } from 'esbuild'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const load = (path) => readFile(new URL(path, import.meta.url), 'utf8')
const url = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile(new URL(path, import.meta.url))).toString('base64')
// Gather every texture of the assets folder in one importable list.
const gallery = {
  name: 'textures',
  setup(b) {
    b.onResolve({ filter: /^textures:all$/ }, () => ({ path: 'all', namespace: 'textures' }))
    b.onLoad({ filter: /.*/, namespace: 'textures' }, async () => {
      const dir = fileURLToPath(new URL('assets/', import.meta.url))
      const names = (await readdir(dir)).filter((f) => f.endsWith('.webp'))
      return {
        contents:
          names.map((f, i) => `import t${i} from ${JSON.stringify(dir + f)}`).join('\n') +
          `\nexport default {${names.map((f, i) => JSON.stringify(f.slice(0, -5)) + ':t' + i).join(',')}}`,
        resolveDir: dir,
      }
    })
  },
}
export const options = {
  bundle: true,
  loader: { '.webp': 'dataurl', '.bin': 'binary' },
  plugins: [gallery],
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2020',
}
export async function bundle() {
  const [html, css, word, drop, heading, ui, code, ...licenses] = await Promise.all([
    load('src/index.html'),
    load('src/style.css'),
    url('src/studio/mot.png', 'image/png'),
    url('src/studio/point.png', 'image/png'),
    url('node_modules/@fontsource/fraunces/files/fraunces-latin-900-normal.woff2', 'font/woff2'),
    url('node_modules/@fontsource/nunito/files/nunito-latin-800-normal.woff2', 'font/woff2'),
    build({
      entryPoints: [fileURLToPath(new URL('src/main.js', import.meta.url))],
      ...options,
    }),
    load('textures/credits.md'),
    ...['three', '@fontsource/nunito', '@fontsource/fraunces'].map((name) =>
      load('node_modules/' + name + '/LICENSE'),
    ),
  ])
  const style = css.replace('SILHOUETTE', word).replace('BACKDROP', await url('src/studio/souche.webp', 'image/webp')).replace('FONT_TITLE', heading).replace('FONT_UI', ui)
  return (
    html.replace('MOT', word).replace('POINT', drop).replace('/*STYLE*/', () => style).replace('/*JS*/', () => code.outputFiles[0].text) +
    '\n<!--\n' +
    licenses.join('\n') +
    '\n-->'
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await mkdir('dist', { recursive: true })
  await writeFile('dist/Terrier.html', await bundle())
}
