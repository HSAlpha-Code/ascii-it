const { cf, database } = require('./cloud.cjs')
const fs = require('node:fs')
const query =
  "SELECT day,page,metric,total FROM daily_counts WHERE day>=date('now','-89 days') ORDER BY day"
const [result] = cf('d1', 'query', database(), '--sql', query)
if (!result.success || !Array.isArray(result.results)) throw Error('Unable to load counts')
const data = { rows: result.results, stamp: new Date().toISOString() }
const report = fs
  .readFileSync('report.html', 'utf8')
  .replace('/*DATA*/', () => JSON.stringify(data).replaceAll('<', '\\u003c'))
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/analytics.html', report)
console.log('Updated private snapshot in dist/analytics.html')
