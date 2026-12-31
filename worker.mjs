import { pages, events } from './metrics.mjs'

// Static files are served by Workers Assets first. The only API accepts empty
// same-origin POSTs and has no read route. No identifier or event log is stored.
const response = (status) =>
  new Response(null, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== '/count' || url.search) return response(404)
    if (request.method !== 'POST') return response(405)
    const h = request.headers
    if (
      h.get('Origin') !== url.origin ||
      (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site') !== 'same-origin')
    )
      return response(403)
    if (h.get('Sec-GPC') === '1' || h.get('DNT') === '1') return response(204)
    if (Number(h.get('Content-Length') || 0) !== 0) return response(400)
    // Workers can expose a readable stream even on a zero-byte POST.
    if (request.body) {
      const reader = request.body.getReader()
      try {
        if (!(await reader.read()).done) return response(400)
      } finally {
        reader.releaseLock()
      }
    }
    const page = h.get('X-Tool'),
      metric = h.get('X-Action')
    if (!pages.includes(page) || !events.includes(metric)) return response(400)
    const permitted = {
      home: ['view'],
      discord: ['view', 'converted', 'exported', 'fitted'],
      github: ['view', 'converted', 'exported', 'fitted'],
      terminal: ['view', 'converted', 'exported', 'plain'],
      png: ['view', 'converted', 'exported', 'png'],
    }
    if (page !== 'editor' && !permitted[page].includes(metric)) return response(400)
    try {
      await env.COUNTS.prepare(
        'INSERT INTO daily_counts (page,metric) VALUES (?,?) ON CONFLICT(day,page,metric) DO UPDATE SET total=total+1',
      )
        .bind(page, metric)
        .run()
      return response(204)
    } catch {
      return response(503)
    }
  },
}
