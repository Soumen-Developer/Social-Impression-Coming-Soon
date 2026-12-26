// Release settings and saving. What the backend answers always wins over the values here.
// On socialimpression.co that is public/haqdara.php; a standalone build can use sheet/Code.gs
// instead, which saves the same things but does not keep Haqnama leads or send emails.
import { useEffect, useState } from 'react'
import { recall, remember } from './util.js'

const API = import.meta.env.VITE_HAQDARA_API || import.meta.env.VITE_SHEET_URL || ''
export const PREVIEW = !API // nothing is saved until a backend is connected
const DEFAULTS = {
  release: Date.parse('2027-01-29T00:00:00+05:30'),
  presaveAt: Date.parse('2027-01-04T00:00:00+05:30'),
  presave: '',
  listen: '',
  follow: 'https://open.spotify.com/artist/0LkRQvoXzFq9vtfY2kPjXH',
}
const web = u => (typeof u === 'string' && /^https:\/\/[^\s"<>]+$/.test(u) ? u : '')

const box = {} // preview only: letters live in the page until it is closed
export async function api(id, body) {
  if (API) {
    const r = await fetch(API + (id ? '?l=' + id : ''), body ? { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) } : {})
    return r.json()
  }
  if (body?.do === 'seal') { const key = crypto.randomUUID().replaceAll('-', ''); box[key] = { deed: body.deed, note: body.note, sig: '' }; return { ok: true, id: key } }
  if (body?.do === 'sign') { box[body.id].sig = body.sig; return { ok: true } }
  if (body) return { ok: true }
  const l = box[id]
  return l ? { ok: true, deed: l.deed, sig: l.sig, note: l.note } : { error: 'none' }
}

export function useSettings() {
  const [s, set] = useState(() => ({ ...DEFAULTS, ...(PREVIEW ? {} : recall('hq_set', {})) }))
  useEffect(() => {
    if (PREVIEW) return
    api().then(r => {
      if (!r.ok) return
      const next = { release: Number(r.release) || 0, presaveAt: Number(r.presaveAt) || 0, presave: web(r.presave), listen: web(r.listen), follow: web(r.follow) || DEFAULTS.follow }
      set(next); remember('hq_set', next)
    }).catch(() => {})
  }, [])
  return [s, set]
}

export function useNow(every = 1000) {
  const [now, set] = useState(Date.now)
  useEffect(() => { const t = setInterval(() => set(Date.now()), every); return () => clearInterval(t) }, [every])
  return now
}
