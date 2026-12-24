import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useTransform } from 'framer-motion'
import { startFilm, STOPS, END } from '../lib/film.js'
import { usePage } from '../lib/page.js'
import { clamp, still } from '../lib/util.js'
import coverUrl from '../assets/cover.jpg'
import titleUrl from '../assets/title.png'
import RecordButton from './RecordButton.jsx'
import Cassette from './Cassette.jsx'

// words that belong to one stop of the camera: they rise, write themselves in and leave
function Caption({ at, prog, className = '', children }) {
  const from = p => clamp(p / END) * (STOPS - 1) - at
  const seen = p => clamp(1 - (Math.abs(from(p)) - .2) / .2) * (p > .97 ? 0 : 1)
  const opacity = useTransform(prog, seen)
  const y = useTransform(prog, p => (still ? 0 : (from(p) > 0 ? -1 : 1) * (1 - seen(p)) * 34))
  const visibility = useTransform(prog, p => (seen(p) > .02 ? 'visible' : 'hidden'))
  const write = useTransform(prog, p => (still || from(p) > 0 ? '0%' : (1 - clamp((.42 + from(p)) / .3)) * 100 + '%'))
  return <motion.div className={`cap ${className}`} data-cap={at} style={{ opacity, y, visibility, '--w': write }}>{children}</motion.div>
}

export default function Film() {
  const { art, photo, photoMsg, choosePhoto, removePhoto, dedicated } = usePage()
  const film = useRef(null), stage = useRef(null), host = useRef(null), engine = useRef(null), latest = useRef(photo)
  const prog = useMotionValue(0), cue = useTransform(prog, p => (p > .03 ? 0 : 1))
  latest.current = photo

  useEffect(() => {
    if (!art) return
    const root = document.documentElement
    engine.current = startFilm({
      film: film.current, stage: stage.current, host: host.current, art, prog,
      onReady: ok => { root.classList.toggle('gl', ok); if (ok && latest.current) engine.current.setPhoto(latest.current) },
      onPlace: p => { root.classList.toggle('past', p.includes('past')); root.classList.toggle('start', p.includes('start')) },
    })
    return () => { engine.current.stop(); engine.current = null; root.classList.remove('gl') }
  }, [art, prog])
  useEffect(() => engine.current?.setPhoto(photo), [photo])

  return (
    <section className="film" ref={film} id="film">
      <div className="stage" ref={stage}>
        <div className="art" ref={host}><img src={coverUrl} alt="Haqdara cover: ek ladka aur ladki vinyl record par, guitar, sunflower aur cassette ke saath" /></div>
        <h1 className="vh"><img src={titleUrl} width="1100" height="374" alt="Haqdara" /></h1>
        <Caption at={0} prog={prog} className="open">
          <p className="who">{dedicated ? `Dedicated to ${dedicated.to}, from ${dedicated.from}` : 'Yogiraj Pore ka naya gaana'}</p>
          <a className="btn go" href={dedicated ? '#gift' : '#khat'}>{dedicated ? 'Open your Haqnama' : 'Open your letter'}</a>
          <RecordButton className="bajao" />
        </Caption>
        <Caption at={1} prog={prog} className="vow lid"><p>Tumhare aane se sab badal gaya</p></Caption>
        <Caption at={2} prog={prog} className="vow">
          <p>Har achhi yaad mein tum saath ho</p>
          <div className="snap">
            <button type="button" className="bajao" onClick={choosePhoto}>{photo ? 'Photo badlo' : 'Apni photo lagao'}</button>
            {photo && <button type="button" className="bajao" onClick={removePhoto}>Hatao</button>}
          </div>
          <small role="status">{photoMsg || (photo ? 'Yeh photo sirf tumhare phone par hai.' : 'Uski photo, ya dono ki saath mein. Upload nahi hoti.')}</small>
        </Caption>
        <Caption at={3} prog={prog} className="high"><Cassette /></Caption>
        <Caption at={4} prog={prog} className="vow last">
          <p>Yeh gaana tumhare liye hai</p>
          <div className="snap"><a className="btn go" href="#haq">Kisi ko dedicate karo</a><a className="btn bajao" href="#quiz">Kitna haq hai? Quiz khelo</a></div>
        </Caption>
        <motion.div className="cue" style={{ opacity: cue }} aria-hidden="true"><i />Scroll karo</motion.div>
      </div>
    </section>
  )
}
