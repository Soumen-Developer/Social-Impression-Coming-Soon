import { useRef } from 'react'
import { motion, useAnimationFrame, useMotionValue, useScroll, useVelocity } from 'framer-motion'
import { usePage } from '../lib/page.js'
import { useNow } from '../lib/store.js'
import { dateText, still } from '../lib/util.js'
import Ink from './Ink.jsx'

export default function Finale() {
  const { settings: { release, follow } } = usePage(), run = release > useNow(), rotate = useMotionValue(0), disc = useRef(null)
  // the record turns, and faster when you scroll
  const speed = useVelocity(useScroll().scrollY), push = useRef(0)
  useAnimationFrame((_, dt) => { if (still || !disc.current || disc.current.getBoundingClientRect().top > innerHeight) return; push.current += (Math.min(3600, Math.abs(speed.get())) - push.current) * .08; rotate.set((rotate.get() + dt * (.033 + push.current * .00022)) % 360) })
  return (
    <footer className="end">
      <div className="finale"><motion.div className="disc" ref={disc} style={{ rotate }} aria-hidden="true" /><Ink className="date">{run ? dateText(release) : release ? 'Gaana aa gaya' : 'Jaldi aa raha hai'}</Ink></div>
      <a className="btn go" href={follow} target="_blank" rel="noopener">Spotify par follow karo</a>
      <dl className="cred"><div><dt>Singer aur lyrics</dt><dd>Yogiraj Pore</dd></div><div><dt>Music producer aur composer</dt><dd>Suprit Chakraborty</dd></div></dl>
      <small>© Yogiraj Pore</small>
    </footer>
  )
}
