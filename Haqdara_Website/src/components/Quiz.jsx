import { useEffect, useRef, useState } from 'react'
import { animate, AnimatePresence, motion } from 'framer-motion'
import { usePage } from '../lib/page.js'
import { alike, ASK, points, verdict } from '../lib/quiz.js'
import { openQuiz, packQuiz } from '../lib/tiny.js'
import { drawQuizCard } from '../lib/painter.js'
import { copyText, sharePicture } from '../lib/share.js'
import { burst } from '../lib/burst.js'
import { glide, still } from '../lib/util.js'
import RecordMeter from './RecordMeter.jsx'

const soft = [.23, 1, .32, 1], blank = { step: 'names', i: 0, from: '', to: '', ans: [], got: [], ok: [], play: false }
const linkTo = q => `${location.href.split('#')[0]}#w-${packQuiz(q)}`

export default function Quiz() {
  const { me, setMe, them, setThem } = usePage(), [q, setQ] = useState(blank), section = useRef(null)
  const show = behavior => section.current.scrollIntoView({ behavior })
  useEffect(() => {
    const open = () => {
      const m = location.hash.match(/^#w-([0-9A-Za-z]{8,3000})$/), got = m && openQuiz(m[1])
      if (got) { setQ({ ...blank, ...got, play: true, step: got.done ? 'score' : 'ask' }); requestAnimationFrame(() => show('instant')) }
    }
    open(); addEventListener('hashchange', open)
    return () => removeEventListener('hashchange', open)
  }, [])

  const begin = (from, to) => { setQ({ ...blank, from, to, step: 'ask' }); show(glide) }
  const answer = v => {
    if (!q.play) { const ans = [...q.ans, v]; if (q.i === 4) { setQ({ ...q, ans, step: 'made' }); show(glide) } else setQ({ ...q, ans, i: q.i + 1 }) }
    else { const got = [...q.got, v]; setQ({ ...q, got, ok: alike(v, q.ans[q.i]) ? [...q.ok, true] : q.ok, step: 'reveal' }) }
  }
  const mark = v => { navigator.vibrate?.(v ? 40 : [20, 50, 20]); setQ({ ...q, ok: [...q.ok, v] }) }
  const next = () => { if (q.i === 4) { setQ({ ...q, step: 'score' }); show(glide) } else setQ({ ...q, i: q.i + 1, step: 'ask' }) }
  const again = () => { if (q.play) { setMe(q.to); setThem(q.from) } setQ(blank) }

  const asking = q.step === 'ask' || q.step === 'reveal', filled = q.step === 'made' ? 1 : asking ? (q.play ? q.ok.length : q.i) / 5 : 0
  const title = q.step === 'made' ? 'Quiz taiyaar hai' : asking && q.play ? `${q.to}, kitna haq hai tumhara?` : 'Kitna haq hai tumhara?'
  const lead = q.step === 'names' ? 'Apne baare mein 5 sawaal ke jawaab do. Phir dekho, woh tumhe kitna jaante hain.' : !asking ? '' : q.play ? `${q.from} ne 5 sawaal ke jawaab diye hain. Tumhe guess karna hai.` : `Apne baare mein sach batao. ${q.to} yahi guess karenge.`
  return (
    <section className={'quiz' + (asking ? ' asking' : '')} id="quiz" ref={section}>
      <h2>{title}</h2>
      {lead && <p>{lead}</p>}
      {q.step === 'score' ? <Score q={q} again={again} /> : (
        <>
          <RecordMeter value={filled}>{asking ? `${q.i + 1}/5` : '?'}</RecordMeter>
          {q.step === 'names' && <Names me={me} them={them} setMe={setMe} setThem={setThem} begin={begin} />}
          {asking && <Question key={q.i} q={q} answer={answer} mark={mark} next={next} />}
          {q.step === 'made' && <Made q={q} again={again} />}
        </>
      )}
    </section>
  )
}

function Names({ me, them, setMe, setThem, begin }) {
  const [err, setErr] = useState('')
  const go = e => { e.preventDefault(); const from = me.trim().slice(0, 16), to = them.trim().slice(0, 16); if (!from || !to) { setErr(from ? 'Unka naam bhi likho.' : 'Pehle apna naam likho.'); document.getElementById(from ? 'kTo' : 'kFrom').focus() } else begin(from, to) }
  return (
    <form className="kset" onSubmit={go} noValidate>
      <label htmlFor="kFrom">Tumhara naam<input id="kFrom" maxLength={16} autoComplete="given-name" placeholder="Apna naam likho" value={me} onChange={e => setMe(e.target.value)} /></label>
      <label htmlFor="kTo">Kiska haq check karna hai?<input id="kTo" maxLength={16} autoComplete="off" placeholder="Unka naam" value={them} onChange={e => setThem(e.target.value)} /></label>
      {err && <p className="warn" role="alert">{err}</p>}
      <button className="go">Quiz banao</button>
    </form>
  )
}

const Pair = ({ q, i, state = '' }) => (
  <div className={'both ' + state}><div><small>{q.to} ka guess</small><b>{q.got[i]}</b></div><div><small>{q.from} ka jawaab</small><b>{q.ans[i]}</b></div></div>
)

function Question({ q, answer, mark, next }) {
  const [v, setV] = useState(''), [tell, setTell] = useState(''), box = useRef(null), judged = q.ok.length > q.i
  useEffect(() => { if (q.i || !q.play) box.current?.focus({ preventScroll: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const send = e => { e.preventDefault(); const t = v.trim(); if (!t) { setTell('Kuch toh likho.'); box.current.focus() } else { setTell(''); answer(t) } }
  return (
    <motion.div className="ask" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3, ease: soft }}>
      <p className="q" id="kQ">{ASK[q.i][q.play ? 2 : 1].replace('N', () => q.from)}</p>
      <div className="opts">
        {q.step === 'ask' ? (
          <form className="type" onSubmit={send} noValidate>
            <input ref={box} maxLength={40} autoComplete="off" enterKeyHint="next" aria-labelledby="kQ" placeholder={q.play ? 'Guess karke likho' : 'Apna jawaab likho'} value={v} onChange={e => setV(e.target.value)} />
            <button className="go">{q.play ? 'Yeh mera guess hai' : q.i < 4 ? 'Agla sawaal' : 'Quiz banao'}</button>
          </form>
        ) : (
          <>
            <motion.div initial={{ opacity: 0, rotateX: -70 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ duration: .5, ease: soft }} style={{ transformPerspective: 900 }}><Pair q={q} i={q.i} state={judged ? (q.ok[q.i] ? 'yes' : 'no') : ''} /></motion.div>
            {!judged && <p>Dono ka matlab same hai?</p>}
            <div className="row2">{judged ? <button type="button" className="go" autoFocus onClick={next}>{q.i < 4 ? 'Agla sawaal' : 'Result dekho'}</button> : <><button type="button" className="go" onClick={() => mark(true)}>Haan, same hai</button><button type="button" className="line" onClick={() => mark(false)}>Nahi, alag hai</button></>}</div>
          </>
        )}
      </div>
      <p className="ktell" role="status">{tell || (judged ? (q.ok[q.i] ? 'Sahi pakde!' : 'Arre nahi. Yeh nahi pata tha?') : '')}</p>
    </motion.div>
  )
}

const wa = (text, q) => 'https://wa.me/?text=' + encodeURIComponent(`${text} ${linkTo(q)}`)

function Made({ q, again }) {
  const [msg, setMsg] = useState('')
  return (
    <motion.div className="kout" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, ease: soft }}>
      <h2>Ab {q.to} ki baari</h2>
      <p>Yeh link bhejo. {q.to} jawaab guess karenge, aur dono ko pata chalega ki kitna haq hai.</p>
      <a className="btn go" target="_blank" rel="noopener" href={wa(`${q.to}, mere baare mein kitna pata hai tumhe? 5 sawaal hain. Dekhte hain tumhara kitna haq hai:`, q)}>WhatsApp par bhejo</a>
      <button type="button" className="line" onClick={async () => setMsg(await copyText(linkTo(q)))}>Link copy karo</button>
      <button type="button" className="line" onClick={again}>Naya quiz banao</button>
      {msg && <p className="warn" role="status">{msg}</p>}
    </motion.div>
  )
}

function Score({ q, again }) {
  const { settings: { release, presave, listen, follow }, title } = usePage(), n = points(q), [shown, setShown] = useState(still ? n : 0), [msg, setMsg] = useState('')
  const card = useRef(null), meter = useRef(null), song = release && Date.now() >= release ? listen || presave : presave
  useEffect(() => { const a = animate(0, n, { duration: still ? 0 : 1.7, ease: [.33, 1, .68, 1], onUpdate: v => setShown(Math.round(v)), onComplete: () => n >= 45 && meter.current && burst(meter.current, .5) }); return () => a.stop() }, [n])
  useEffect(() => { if (title) drawQuizCard(card.current, { from: q.from, to: q.to, n, verdict: verdict(n), title }) }, [q, n, title])
  return (
    <AnimatePresence>
      <RecordMeter key="m" ref={meter} value={shown / 100}>{shown}%</RecordMeter>
      <motion.div key="o" className="kout" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, ease: soft }}>
        <h2>{q.to} ka {n}% haq hai</h2>
        <p>{verdict(n)}</p>
        <canvas ref={card} width="1080" height="1920" role="img" aria-label={`Card: ${q.to} ka ${q.from} par ${n}% haq hai`} />
        <a className="btn go" target="_blank" rel="noopener" href={wa(`${q.to} ka ${q.from} par ${n}% haq hai. Dekho:`, q)}>{q.done ? 'WhatsApp par bhejo' : `${q.from} ko result bhejo`}</a>
        {song ? <a className="btn go" href={song} target="_blank" rel="noopener">Save our song</a> : <a className="btn go" href="#khat">Gaana aaye toh mujhe batao</a>}
        <a className="btn line" href={follow} target="_blank" rel="noopener">Spotify par follow karo</a>
        <button type="button" className="line" onClick={async () => setMsg(await sharePicture(card.current, 'Kitna haq hai'))}>Card Story par lagao</button>
        <button type="button" className="line" onClick={async () => setMsg(await copyText(linkTo(q)))}>Link copy karo</button>
        <button type="button" className="line" onClick={again}>Ab apna quiz banao</button>
        {msg && <p className="warn" role="status">{msg}</p>}
        <ul className="kall">{ASK.map((a, i) => <li key={i}><p>{a[2].replace('N', () => q.from)}</p><Pair q={q} i={i} state={q.ok[i] ? 'yes' : 'no'} /></li>)}</ul>
      </motion.div>
    </AnimatePresence>
  )
}
