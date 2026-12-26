import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { usePage } from '../lib/page.js'
import { api, PREVIEW, useNow } from '../lib/store.js'
import { lock, strokes, unlock, word } from '../lib/lock.js'
import { sharePicture } from '../lib/share.js'
import { dateText, recall, still } from '../lib/util.js'
import SignaturePad from './SignaturePad.jsx'
import Deed from './Deed.jsx'
import { keepLetter } from './Haqnama.jsx'

// what opens from a Haqnama link: #l-<id>-<key>
export default function Gift() {
  const { me, setMe, setDedicated } = usePage(), [state, setState] = useState(null), section = useRef(null) // null, 'opening', 'none', 'offline' or the Haqnama

  const open = useCallback(async () => {
    const m = location.hash.match(/^#l-([0-9a-f]{32})-([0-9a-f]{32})$/)
    if (!m) return
    setState('opening')
    let j
    try { j = await api(m[1]) } catch { return setState('offline') }
    try {
      if (!j.ok) throw Error('none')
      const v = await unlock(m[2], j.deed)
      const d = { from: word(v.from, 24), to: word(v.to, 24), over: word(v.over, 50), sig: strokes(v.sig), sig2: j.sig ? strokes(await unlock(m[2], j.sig).catch(() => [])) : [] }
      const mine = recall('hq_letters', []).some(k => k.id === m[1] && k.sent)
      if (!mine) { if (!PREVIEW) keepLetter({ id: m[1], k: m[2], who: d.from }); setDedicated({ from: d.from, to: d.to }); if (!me) setMe(d.to) }
      setState({ id: m[1], k: m[2], d, mine })
    } catch { setState(j.error && j.error !== 'none' ? 'offline' : 'none') }
  }, [me, setMe, setDedicated])
  const latest = useRef(open); latest.current = open
  useEffect(() => { const f = () => latest.current(); f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])

  if (!state) return null
  if (typeof state === 'string') {
    const [title, lead] = { opening: ['Opening your Haqnama', ''], none: ['This Haqnama could not be found', 'The link may be incomplete. Ask for it again.'], offline: ['The Haqnama did not open', 'Check your internet and refresh the page.'] }[state]
    return <section className="gift" id="gift" ref={section}><h2>{title}</h2><p>{lead}</p></section>
  }
  return <Opened key={state.id} gift={state} section={section} />
}

function Opened({ gift, section }) {
  const { d, id, k, mine } = gift, [sig2, setSig2] = useState(d.sig2), [sig, setSig] = useState([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const card = useRef(null), both = sig2.length > 0, deed = useMemo(() => ({ ...d, sig2 }), [d, sig2])
  useLayoutEffect(() => { section.current.scrollIntoView({ behavior: 'instant' }) }, [section]) // braces: scrollIntoView now returns a promise in Chrome, which React would call as a cleanup
  const accept = async () => {
    if (!sig.length) return setMsg('Sign with your finger first.')
    setBusy(true); setMsg('')
    try {
      const j = await api('', { do: 'sign', id, sig: await lock(k, sig) })
      if (j.error === 'signed') { setMsg('This Haqnama is already signed. Refresh the page to see it.'); return setBusy(false) }
      if (!j.ok) throw Error('not signed')
      flushSync(() => setSig2(sig)); await card.current.press({ ...d, sig2: sig })
    } catch { setMsg('Your signature was not saved. Please try again.') }
    setBusy(false)
  }
  return (
    <section className="gift" id="gift" ref={section}>
      <h2>{mine ? 'Your Haqnama for ' + d.to : d.from + ' has dedicated Haqdara to you'}</h2>
      <p>{both ? 'Signed by both of you. It is official now, at least in this song.' : mine ? `Waiting for ${d.to} to sign. Send the link again if they missed it.` : `${d.to}, this Haqnama is yours. Sign it to accept.`}</p>
      <Deed deed={deed} seal={1} handle={card} />
      {!both && !mine && (
        <div className="pad"><p>{d.to}, sign here to accept.</p><SignaturePad value={sig} onChange={setSig} />
          <div className="row"><button type="button" className="line" onClick={() => setSig([])}>Clear</button><button type="button" className="go" disabled={busy} onClick={accept}>Sign the Haqnama</button></div></div>
      )}
      {both && <button type="button" className="go" onClick={async () => setMsg(await sharePicture(card.current.canvas, 'Haqnama'))}>Share the Haqnama to Story</button>}
      {msg && <p className="warn" role="status">{msg}</p>}
      <Envelope gift={gift} />
    </section>
  )
}

function Envelope({ gift: { d, id, k, mine } }) {
  const { settings: { release, listen, presave }, setSettings } = usePage(), left = release - useNow(), run = release && left > 0, out = release && !run
  const [breaking, setBreaking] = useState(false), [letter, setLetter] = useState(null), [sub, setSub] = useState(''), text = useRef(null)
  useEffect(() => { if (letter != null) text.current.focus({ preventScroll: true }) }, [letter])
  const s = Math.floor(left / 1e3), two = n => String(n).padStart(2, '0')
  const open = async () => {
    try {
      const j = await api(id)
      if (!j.note) return setSub('Almost there. Try again in a minute.')
      const t = word(await unlock(k, j.note), 600)
      setBreaking(true); navigator.vibrate?.(70); setTimeout(() => setLetter(t), still ? 0 : 800)
    } catch { setSub('The letter did not open. Please try again.') }
  }
  if (letter != null) return (
    <>
      <h2>{mine ? 'What you wrote' : 'What ' + d.from + ' wrote'}</h2>
      <div className="note" ref={text} tabIndex={-1}>{letter}</div>
      {(listen || presave) && <a className="btn go" href={listen || presave} target="_blank" rel="noopener">Save our song</a>}
    </>
  )
  return (
    <>
      <h2>{mine ? 'Your letter is sealed' : 'There is a letter inside'}</h2>
      <div className={'env' + (breaking ? ' open' : '')}><div className="wax" aria-hidden="true">H</div>
        <b>{out ? 'The seal is ready to break' : run ? `${Math.floor(s / 86400)}d ${two(Math.floor(s / 3600) % 24)}h ${two(Math.floor(s / 60) % 60)}m ${two(s % 60)}s` : 'Sealed'}</b>
        <span>{sub || (out ? 'Haqdara is out' : run ? 'Opens on ' + dateText(release) : 'Opens the day Haqdara is out')}</span></div>
      {out && !breaking && <button type="button" className="go" onClick={open}>Break the seal</button>}
      {PREVIEW && !out && <button type="button" className="line" onClick={() => setSettings(v => ({ ...v, release: Date.now() + 6000 }))}>Preview: jump to release day</button>}
    </>
  )
}
