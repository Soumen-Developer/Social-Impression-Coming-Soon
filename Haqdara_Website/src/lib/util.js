export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ease = t => t * t * (3 - 2 * t)
export const mix = (a, b, t) => a + (b - a) * t
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches
export const glide = still ? 'auto' : 'smooth'
export const dateText = ms => ms ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(ms) : ''
export const dayText = ms => new Date(ms).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' }) + ', ' + dateText(ms)
export const goTo = (id, block = 'start') => document.getElementById(id)?.scrollIntoView({ behavior: glide, block })
export const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim())
export const recall = (key, other) => { try { return JSON.parse(localStorage.getItem(key)) ?? other } catch { return other } }
export const remember = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private window */ } }
