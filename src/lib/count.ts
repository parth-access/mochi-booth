// Anonymous totals for the maker's /admin page: a visit, and a saved strip. The request carries one
// word and nothing about the visitor or their photos. The server only adds one to today's number.

function send(event: 'visit' | 'save' | 'saver') {
  // Automated browsers are not visitors, and the maker's own browser opts out by opening /admin.
  if (!import.meta.env.PROD || navigator.webdriver) return
  try {
    if (localStorage.getItem('pb.uncounted')) return
  } catch {
    /* storage blocked: count it */
  }
  fetch('/api/count', { method: 'POST', body: event, keepalive: true }).catch(() => {})
}

/** True once per tab, so a refresh is not a new visit. */
const seen = new Set<string>()
function first(what: string) {
  if (seen.has(what)) return false
  seen.add(what)
  try {
    const key = `pb.${what}`
    if (sessionStorage.getItem(key)) return false
    sessionStorage.setItem(key, '1')
  } catch {
    /* storage blocked: once per page load instead */
  }
  return true
}

export const countVisit = () => {
  if (first('visited')) send('visit')
}
export const countSave = () => send(first('saved') ? 'saver' : 'save')
