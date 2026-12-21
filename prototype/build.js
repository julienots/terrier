import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const load = (path) => readFile(new URL(path, import.meta.url), 'utf8')
const url = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile(new URL(path, import.meta.url))).toString('base64')
export async function bundle() {
  const [html, css, cover, heading, ui, code, ...licenses] = await Promise.all([
    load('src/index.html'),
    load('src/style.css'),
    url('../conception/retour.jpg', 'image/jpeg'),
    url('node_modules/@fontsource/fraunces/files/fraunces-latin-900-normal.woff2', 'font/woff2'),
    url('node_modules/@fontsource/nunito/files/nunito-latin-800-normal.woff2', 'font/woff2'),
    build({
      entryPoints: ['src/main.js'],
      bundle: true,
      loader: { '.webp': 'dataurl' },
      format: 'iife',
      minify: true,
      write: false,
      target: 'es2020',
    }),
    load('textures/credits.md'),
    ...['three', '@fontsource/nunito', '@fontsource/fraunces'].map((name) =>
      load('node_modules/' + name + '/LICENSE'),
    ),
  ])
  const style = css.replace('COVER', cover).replace('FONT_TITLE', heading).replace('FONT_UI', ui)
  return (
    html.replace('/*STYLE*/', () => style).replace('/*JS*/', () => code.outputFiles[0].text) +
    '\n<!--\n' +
    licenses.join('\n') +
    '\n-->'
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await mkdir('dist', { recursive: true })
  await writeFile('dist/Terrier.html', await bundle())
}
