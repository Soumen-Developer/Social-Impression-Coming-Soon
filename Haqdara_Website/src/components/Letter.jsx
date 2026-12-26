import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { usePage } from '../lib/page.js'
import { api, PREVIEW } from '../lib/store.js'
import { drawStoryCard } from '../lib/painter.js'
import { savePicture, sharePicture } from '../lib/share.js'
import { dayText, ease, goTo, isEmail, still } from '../lib/util.js'
import Ink from './Ink.jsx'

export default function Letter() {
  const { me, setMe, email, setEmail, settings } = usePage()
  const section = useRef(null), [joined, setJoined] = useState(false), out = settings.release > 0 && Date.now() >= settings.release
  // the paper unfolds towards you
  const { scrollYProgress } = useScroll({ target: section, offset: ['start 0.95', 'start 0.2'] })
  const transform = useTransform(scrollYProgress, v => { const q = still ? 1 : ease(v); return `perspective(1500px) translateY(${(1 - q) * 90}px) rotateX(${(1 - q) * -58}deg) rotate(${-.7 - (1 - q) * 5}deg)` })

  return (
    <section className="desk" id="khat" ref={section}>
      <Ink as="h2">A letter for you</Ink>
      <motion.div className="khat" style={{ transform }}>
        {joined ? <Joined out={out} /> : <Form out={out} me={me} setMe={setMe} email={email} setEmail={setEmail} onDone={() => { setJoined(true); goTo('khat') }} />}
      </motion.div>
    </section>
  )
}

function Form({ out, me, setMe, email, setEmail, onDone }) {
  const [trap, setTrap] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(PREVIEW ? 'Preview page: emails are not saved yet.' : '')
  const box = useRef(null)
  const send = async e => {
    e.preventDefault(); setErr('')
    if (!isEmail(email)) { setErr('Please check your email, like name@email.com'); box.current.focus(); return }
    setBusy(true)
    try {
      const j = await api('', { email: email.trim(), name: me.trim(), website: trap })
      if (j.ok) return onDone()
      setErr(j.error === 'email' ? 'Please check your email, like name@email.com' : 'Your email was not saved. Please try again.')
    } catch { setErr('Your email was not saved. Please try again.') }
    setBusy(false)
  }
  return (
    <form onSubmit={send} noValidate>
      <label htmlFor="name"><span>Your name</span><input id="name" maxLength={24} autoComplete="given-name" placeholder="Write your name" value={me} onChange={e => setMe(e.target.value)} /></label>
      <Ink>{me.trim() || 'Hey you'}, I wrote a song. It is called Haqdara.</Ink>
      <Ink>{out ? 'It is out now. Leave me your email and I will send it to you.' : 'The day it comes out, I want you to be the first to hear it. Leave me your email and I will write to you.'}</Ink>
      <label htmlFor="email"><span>Your email</span><input id="email" ref={box} type="email" maxLength={255} autoComplete="email" inputMode="email" placeholder="name@email.com" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button disabled={busy}>{busy ? 'Sending' : 'Tell me first'}</button>
      <small>I will only email you about Haqdara. To be removed, reply to any email.</small>
      <p className="sign">Yogiraj Pore</p>
    </form>
  )
}

function Joined({ out }) {
  const { me, them, setThem, photo, photoMsg, choosePhoto, removePhoto, art, title, settings } = usePage()
  const { release, presaveAt, presave, listen } = settings, song = out ? listen || presave : presave
  const when = out ? 'Haqdara is out now.' : `I will email you when the song is out${release ? ', on ' + dayText(release) : ''}${presaveAt > Date.now() && presaveAt < release ? '. Pre-save opens on ' + dayText(presaveAt) : ''}.`
  const card = useRef(null), top = useRef(null), [msg, setMsg] = useState(PREVIEW ? 'Preview: this email was not saved.' : '')
  useEffect(() => top.current.focus({ preventScroll: true }), [])
  useEffect(() => {
    const t = setTimeout(() => title && drawStoryCard(card.current, { me: me.trim(), them: them.trim(), photo, art, title, settings }), 200)
    return () => clearTimeout(t)
  }, [me, them, photo, art, title, settings])
  return (
    <motion.div className="done" ref={top} tabIndex={-1} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, ease: [.23, 1, .32, 1] }}>
      <p>{me.trim() ? me.trim() + ', you' : 'You'} are on the list. {when}</p>
      {!PREVIEW && <small>I have just emailed you. The full letter with pictures may land in spam: open it there and press "Not spam".</small>}
      {song && <a className="btn" href={song} target="_blank" rel="noopener">{out ? 'Hear Haqdara' : 'Pre-save on Spotify'}</a>}
      <a className="btn alt" href={settings.follow} target="_blank" rel="noopener">Follow me on Spotify</a>
      <label htmlFor="whom"><span>Who do you want to dedicate this song to?</span><input id="whom" maxLength={24} autoComplete="off" placeholder="Their name" value={them} onChange={e => setThem(e.target.value)} /><small>This name goes on your card and on your Haqnama. I never see it.</small></label>
      <div className="snap">
        <button type="button" className="alt" onClick={choosePhoto}>{photo ? 'Change the photo' : 'Add their photo, or one of you two'}</button>
        {photo && <button type="button" className="alt" onClick={removePhoto}>Remove photo</button>}
        <small>{photoMsg || 'The photo stays on your phone. It is never uploaded.'}</small>
      </div>
      <canvas id="card" ref={card} width="1080" height="1920" role="img" aria-label="Your Haqdara card" />
      <a className="btn" href="#haq">{them.trim() ? `Next: sign a Haqnama for ${them.trim()}` : 'Next: sign a Haqnama for someone'}</a>
      <button type="button" className="alt" onClick={async () => setMsg(await sharePicture(card.current, 'Haqdara card'))}>Share my card to Story</button>
      <button type="button" className="alt" onClick={() => savePicture(card.current, 'Haqdara card').then(() => setMsg('Card saved.'), () => setMsg('The card was not saved. Take a screenshot instead.'))}>Save my card</button>
      {msg && <p className="err" role="status">{msg}</p>}
    </motion.div>
  )
}
