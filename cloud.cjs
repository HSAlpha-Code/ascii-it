const { execFileSync } = require('node:child_process')
function cf(...args) {
  // Only fixed command tokens and validated database IDs reach the CLI.
  if (process.platform === 'win32') {
    const cli = execFileSync('where.exe', ['cf.cmd'], {
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
    }).split(/\r?\n/)[0]
    const bin = require('node:path').join(
      require('node:path').dirname(cli),
      'node_modules/cf/bin/cf',
    )
    if (require('node:fs').existsSync(bin))
      return JSON.parse(
        execFileSync(process.execPath, [bin, ...args], {
          encoding: 'utf8',
          maxBuffer: 4 * 1024 * 1024,
        }),
      )
  }
  return JSON.parse(execFileSync('cf', args, { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }))
}
function database() {
  const db = cf('d1', 'list').find((d) => d.name === 'ascii-it-counts')
  if (!db || !/^[-a-f0-9]{36}$/.test(db.uuid))
    throw Error('Select the Cloudflare account with the ascii-it-counts D1 database.')
  return db.uuid
}
module.exports = { cf, database }
