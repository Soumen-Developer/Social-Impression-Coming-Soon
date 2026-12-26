import { useMemo, useRef, useState } from 'react'
import { motion, useMotionTemplate, useSpring, useTransform } from 'framer-motion'
import { flushSync } from 'react-dom'
import { usePage } from '../lib/page.js'
import { api, PREVIEW } from '../lib/store.js'
import { hex, lock } from '../lib/lock.js'
import { copyText, pageUrl, sharePicture, whatsapp } from '../lib/share.js'
import { dateText, isEmail, recall, remember, still } from '../lib/util.js'
import Ink from './Ink.jsx'
import SignaturePad from './SignaturePad.jsx'
import Deed from './Deed.jsx'

const HAQ = ['my heart', 'my playlists', 'my hoodies', 'the last bite', 'my late night calls']
export const keepLetter = o => remember('hq_letters', [o, ...recall('hq_letters', []).filter(k => k.id !== o.id)].slice(0, 8))
const linkTo = s => `${pageUrl()}#l-${s.id}-${s.k}`

const BAD = { email: ['Please check your email, like name@email.com', 'hMail'], phone: ['Please check your WhatsApp number, or leave it empty.', 'hPhone'] }

// the card leans towards the pointer and catches the light
function Lean({ children }) {
  const x = useSpring(0, { stiffness: 140, damping: 18 }), y = useSpring(0, { stiffness: 140, damping: 18 })
  const rotateY = useTransform(x, v => v * 13), rotateX = useTransform(y, v => v * -9), sx = useTransform(x, v => 50 - v * 110), so = useTransform([x, y], ([a, b]) => Math.min(1, (Math.abs(a) + Math.abs(b)) * 5))
  const on = !still && matchMedia('(hover:hover) and (pointer:fine)').matches
  const move = e => { const b = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - b.left) / b.width - .5); y.set((e.clientY - b.top) / b.height - .5) }
  return <motion.div className="card3" style={{ rotateX, rotateY, transformPerspective: 1100, '--sx': useMotionTemplate`${sx}%`, '--so': so }} onPointerMove={on ? move : undefined} onPointerLeave={() => { x.set(0); y.set(0) }}>{children}</motion.div>
}

export default function Haqnama() {
  const { me, setMe, them, setThem, email, setEmail, settings } = usePage()
  const [choice, setChoice] = useState(0), [own, setOwn] = useState(''), [sig, setSig] = useState([]), [note, setNote] = useState(''), [phone, setPhone] = useState(''), [trap, setTrap] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(null), [msg, setMsg] = useState('')
  const card = useRef(null), form = useRef(null), letters = recall('hq_letters', []).filter(k => /^[0-9a-f]{32}$/.test(k.id) && /^[0-9a-f]{32}$/.test(k.k))
  const over = choice === HAQ.length ? own.trim() : HAQ[choice]
  const draft = useMemo(() => ({ from: me.trim(), to: them.trim(), over, sig }), [me, them, over, sig])

  const complain = ([text, id]) => { setErr(text); const el = document.getElementById(id); el.focus(); el.scrollIntoView({ block: 'center' }) }
  const seal = async e => {
    e.preventDefault()
    const miss = !draft.from ? ['Write your name first.', 'hFrom'] : !draft.to ? ['Write who it is for.', 'hTo'] : !over ? ['Write what you are giving them haq over.', 'hOwn'] : !sig.length ? ['Sign the Haqnama with your finger.', 'hPad'] : !note.trim() ? ['Write your secret letter.', 'hNote'] : !isEmail(email) ? BAD.email : phone.trim() && !/^\+?[0-9\s\-().]{10,20}$/.test(phone.trim()) ? BAD.phone : null
    if (miss) return complain(miss)
    setErr(''); setBusy(true)
    try {
      const k = hex(crypto.getRandomValues(new Uint8Array(16)))
      const j = await api('', { do: 'seal', deed: await lock(k, draft), note: await lock(k, note.trim()), k, name: draft.from, email: email.trim(), phone: phone.trim(), website: trap })
      if (BAD[j.error]) { setBusy(false); return complain(BAD[j.error]) }
      if (!j.ok || !/^[0-9a-f]{32}$/.test(j.id)) throw Error('not sealed')
      if (!PREVIEW) keepLetter({ id: j.id, k, who: draft.to, sent: 1 })
      flushSync(() => setSent({ ...draft, id: j.id, k, email: email.trim() })) // the page settles first, then we scroll to the seal
      await card.current.press(draft)
    } catch { setErr('It was not sealed. Please try again.') }
    setBusy(false)
  }
  const opens = settings.release > Date.now() ? 'on ' + dateText(settings.release) : settings.release ? 'right away' : 'the day Haqdara is out'

  return (
    <section className="haq" id="haq">
      <Ink as="h2">{them.trim() ? `Give ${them.trim()} the haq` : 'Give someone the haq'}</Ink>
      <p>Sign a Haqnama for someone and hide a secret letter behind it. They can sign it today, but the letter stays sealed until Haqdara is out.</p>
      {letters.length > 0 && <ul className="mine">{letters.map(l => <li key={l.id}><a href={`#l-${l.id}-${l.k}`}>{l.sent ? 'Your Haqnama for ' : 'Your letter from '}{String(l.who).slice(0, 24)}</a></li>)}</ul>}
      <div className="make">
        {!sent ? (
          <form ref={form} onSubmit={seal} noValidate>
            <label htmlFor="hFrom">Your name<input id="hFrom" type="text" maxLength={24} autoComplete="given-name" placeholder="Write your name" value={me} onChange={e => setMe(e.target.value)} /></label>
            <label htmlFor="hTo">Who is it for?<input id="hTo" type="text" maxLength={24} autoComplete="off" placeholder="Their name" value={them} onChange={e => setThem(e.target.value)} /></label>
            <fieldset><legend>I give you full haq over</legend>
              <div className="pick">{[...HAQ, 'my own words'].map((t, i) => <label key={t}><input type="radio" name="haq" checked={choice === i} onChange={() => setChoice(i)} /><span>{t}</span></label>)}</div>
              {choice === HAQ.length && <label htmlFor="hOwn">Your own words<input id="hOwn" type="text" maxLength={50} autoComplete="off" placeholder="my last slice of pizza" value={own} onChange={e => setOwn(e.target.value)} /></label>}
            </fieldset>
            <div className="pad" style={{ width: '100%' }}><label htmlFor="hPad">Sign with your finger</label><SignaturePad id="hPad" value={sig} onChange={setSig} /><button type="button" className="line" onClick={() => setSig([])}>Clear signature</button></div>
            <label htmlFor="hNote">Your secret letter<textarea id="hNote" rows={5} maxLength={600} placeholder="What you never said out loud" value={note} onChange={e => setNote(e.target.value)} /><small>It is locked with your link. Only someone with that link can read it, and only after Haqdara is out.</small></label>
            <label htmlFor="hMail">Your email<input id="hMail" type="email" maxLength={255} autoComplete="email" inputMode="email" placeholder="name@email.com" value={email} onChange={e => setEmail(e.target.value)} /><small>I will email you the private link, so you do not lose it, and tell you when they sign.</small></label>
            <label htmlFor="hPhone">Your WhatsApp number (optional)<input id="hPhone" type="tel" maxLength={20} autoComplete="tel" inputMode="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} /><small>Your name, email and number are saved with Social Impression. Their name and your letter stay locked.</small></label>
            <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label>
            {err && <p className="warn" role="alert">{err}</p>}
            <button className="go" disabled={busy}>{busy ? 'Sealing your promise' : 'Seal my promise'}</button>
          </form>
        ) : (
          <motion.div className="sealed" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, ease: [.23, 1, .32, 1] }}>
            <h2>Sealed</h2>
            <p>Send this link to {sent.to}. They can sign the Haqnama now. Your letter opens for them {opens}. {PREVIEW ? 'Keep the link safe, because nobody can recover it.' : `I am also emailing the link to ${sent.email}. Check spam if you do not see it.`}</p>
            {PREVIEW ? <button type="button" className="go" onClick={() => setMsg('Preview: sending works once the page is connected.')}>Send it to {sent.to}</button>
              : <a className="btn go" target="_blank" rel="noopener" href={whatsapp(`${sent.to}, I have dedicated Haqdara to you. Open your Haqnama: ${linkTo(sent)}`)}>Send it to {sent.to} on WhatsApp</a>}
            <button type="button" className="line" onClick={async () => setMsg(PREVIEW ? 'Preview: this link works once the page is connected.' : await copyText(linkTo(sent)))}>Copy the link</button>
            <button type="button" className="line" onClick={async () => setMsg(await sharePicture(card.current.canvas, 'Haqnama'))}>Share the Haqnama to Story</button>
            {PREVIEW && <button type="button" className="line" onClick={() => { location.hash = `l-${sent.id}-${sent.k}` }}>Preview: see what they will see</button>}
            <button type="button" className="line" onClick={() => { setSent(null); setThem(''); setNote(''); setSig([]); setMsg('') }}>Make another one</button>
            {msg && <p className="warn" role="status">{msg}</p>}
          </motion.div>
        )}
        <Lean><Deed deed={sent || draft} seal={sent ? 1 : 0} handle={card} /></Lean>
      </div>
    </section>
  )
}
