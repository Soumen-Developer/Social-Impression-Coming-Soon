import { useEffect, useRef } from 'react'
import { ink } from '../lib/painter.js'

// strokes are small whole numbers on a 1000 x 400 grid
export default function SignaturePad({ value, onChange, id }) {
  const ref = useRef(null), lines = useRef([]), cur = useRef(null), dots = useRef(0)
  const show = () => { const x = ref.current.getContext('2d'); x.clearRect(0, 0, 1000, 400); x.strokeStyle = '#17223055'; x.lineWidth = 3; x.beginPath(); x.moveTo(60, 320); x.lineTo(940, 320); x.stroke(); ink(x, lines.current, 0, 0, 1, 9) }
  useEffect(() => { if (!value.length) { lines.current = []; dots.current = 0; cur.current = null } show() }, [value])
  const at = e => { const b = ref.current.getBoundingClientRect(), k = v => Math.min(1, Math.max(0, v)); return [Math.round(k((e.clientX - b.left) / b.width) * 1000), Math.round(k((e.clientY - b.top) / b.height) * 400)] }
  const down = e => { if (dots.current > 700) return; e.preventDefault(); ref.current.setPointerCapture?.(e.pointerId); cur.current = [at(e)]; lines.current.push(cur.current); dots.current++; show() }
  const move = e => { const c = cur.current; if (!c || dots.current > 700) return; const p = at(e), q = c[c.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 8) return; c.push(p); dots.current++; show() }
  const up = () => { if (cur.current) { cur.current = null; onChange(lines.current.map(l => [...l])) } }
  return <canvas ref={ref} id={id} width="1000" height="400" aria-label="Sign here with your finger" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
}
