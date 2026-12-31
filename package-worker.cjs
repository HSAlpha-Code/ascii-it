const fs = require('node:fs')
const { buildSync } = require('esbuild')
const { database } = require('./cloud.cjs')
const id = database()
const root = '.cloudflare/output/v1',
  dir = root + '/workers/default'
fs.mkdirSync(dir + '/bundle', { recursive: true })
fs.rmSync(dir + '/assets', { recursive: true, force: true })
fs.cpSync('dist/public', dir + '/assets', { recursive: true })
fs.writeFileSync(
  root + '/config.json',
  JSON.stringify({
    producer: { name: 'ascii-it', version: '1.0.0' },
    buildContext: { isPreview: false },
  }),
)
buildSync({
  entryPoints: ['worker.mjs'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  outfile: dir + '/bundle/index.mjs',
})
fs.writeFileSync(
  dir + '/worker.config.json',
  JSON.stringify({
    name: 'ascii-it',
    compatibilityDate: '2026-12-08',
    env: { COUNTS: { type: 'd1', id, name: 'ascii-it-counts' } },
    manifest: {
      type: 'complete',
      mainModule: 'index.mjs',
      modules: { 'index.mjs': { type: 'esm' } },
    },
  }),
)
