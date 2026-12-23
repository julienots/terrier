// The tests share the game's own bundling rules, so models and textures load the same way.
import { build } from 'esbuild'
import { mkdtemp, rm } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { options } from './build.js'
const dir = await mkdtemp(new URL('dist/.test-', import.meta.url).pathname)
// `npm test game camp` runs only those two.
const files = (process.argv.length > 2 ? process.argv.slice(2) : ['game', 'camp', 'moves', 'saga', 'robot']).map((f) => f + '.test.js')
await build({
  ...options,
  minify: false,
  write: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  entryPoints: files,
  outdir: dir,
  outExtension: { '.js': '.mjs' },
  // A page is not needed: pictures simply never finish loading.
  banner: { js: 'globalThis.Image ??= class { decode() { return new Promise(() => {}) } };' },
})
const run = spawnSync(process.execPath, ['--test', ...files.map((f) => dir + '/' + f.replace('.js', '.mjs'))], { stdio: 'inherit' })
await rm(dir, { recursive: true })
process.exit(run.status)
