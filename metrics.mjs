export const pages = ['home', 'editor', 'discord', 'github', 'terminal', 'png']
export const outputs = ['plain', 'formatted', 'fitted', 'image', 'txt', 'html', 'png']
export const events = ['view', 'converted', 'exported', ...outputs]
export function counter(page) {
  const online = location.protocol === 'https:' && location.hostname === __HOST__
  const seen = new Set()
  function emit(metric, once = false) {
    if (
      !online ||
      navigator.globalPrivacyControl ||
      navigator.doNotTrack === '1' ||
      window.doNotTrack === '1' ||
      !pages.includes(page) ||
      !events.includes(metric) ||
      (once && seen.has(metric))
    )
      return
    if (once) seen.add(metric)
    // A fixed path and two allowlisted labels. No payload, browser storage or referrer.
    try {
      void fetch('/count', {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        mode: 'same-origin',
        referrerPolicy: 'no-referrer',
        keepalive: true,
        headers: { 'X-Tool': page, 'X-Action': metric },
      }).catch(() => {})
    } catch {}
  }
  const view = () => {
    if (document.visibilityState === 'visible') emit('view', true)
  }
  view()
  document.addEventListener('visibilitychange', view)
  return {
    converted: () => emit('converted', true),
    output: (type) => {
      if (!outputs.includes(type)) return
      emit('exported', true)
      emit(type)
    },
  }
}
