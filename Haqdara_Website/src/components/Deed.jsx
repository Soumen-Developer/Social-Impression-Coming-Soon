import { useEffect, useImperativeHandle, useRef } from 'react'
import { drawDeed } from '../lib/painter.js'
import { burst } from '../lib/burst.js'
import { still } from '../lib/util.js'
import { usePage } from '../lib/page.js'

// the Haqnama picture. press() brings the wax seal down on it
export default function Deed({ deed, seal, handle }) {
  const ref = useRef(null), busy = useRef(false), { title } = usePage()
  useEffect(() => { if (!title || busy.current) return; const t = setTimeout(() => drawDeed(ref.current, deed, seal, title), 80); return () => clearTimeout(t) }, [deed, seal, title])
  useImperativeHandle(handle, () => ({
    canvas: ref.current,
    async press(d) {
      ref.current.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); busy.current = true
      const t0 = performance.now()
      for (let p = still ? 1 : 0; ; p = Math.min(1, (performance.now() - t0) / 380)) { await drawDeed(ref.current, d, 1 + (1 - p * p) * 1.3, title); if (p >= 1) break; await new Promise(requestAnimationFrame) }
      busy.current = false; navigator.vibrate?.(70); burst(ref.current)
    },
  }))
  return <canvas className="deed" ref={ref} width="1080" height="1920" role="img" aria-label={`Haqnama: I, ${deed.from || 'your name'}, give ${deed.to || 'their name'} full haq over ${deed.over || 'my heart'}.`} />
}
