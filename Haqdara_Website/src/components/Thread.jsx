import { useEffect, useRef } from 'react'
import { still } from '../lib/util.js'

// the golden thread from the cover, drawn through the letter as you scroll
export default function Thread() {
  const path = useRef(null)
  useEffect(() => {
    const el = path.current, main = document.getElementById('main'), khat = document.getElementById('khat')
    let len = 0
    const draw = () => { const p = still ? 1 : Math.min(1, Math.max(.18, (scrollY + innerHeight * .75 - khat.offsetTop + 260) / (khat.offsetHeight + 270))); el.style.strokeDashoffset = len * (1 - p) }
    const lay = () => {
      const w = main.clientWidth, a = khat.offsetTop, h = a + khat.offsetHeight + 150, s = w >= 900 ? a + 20 : a - 26, l = -5, r = w - 14
      el.setAttribute('d', `M${l} ${s} C${w * .3} ${s + 70},${w * .55} ${s - 60},${w * .74} ${s + 16} c14 -34,44 -22,30 6 c-8 16,-22 24,-30 30 c-8 -10,-24 -18,-24 -34 c0 -18,20 -20,24 -2 C${r} ${s + 60},${r} ${a + 260},${r - 4} ${a + 420} S${w + 20} ${h - 420},${w * .8} ${h - 250} S${w * .1} ${h - 200},${-10} ${h - 165}`)
      len = el.getTotalLength(); el.style.strokeDasharray = len; draw()
    }
    const ro = new ResizeObserver(lay)
    ro.observe(main); addEventListener('scroll', draw, { passive: true })
    return () => { ro.disconnect(); removeEventListener('scroll', draw) }
  }, [])
  return <svg id="thread" aria-hidden="true"><path ref={path} /></svg>
}
