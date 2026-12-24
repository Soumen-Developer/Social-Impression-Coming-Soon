import { useCallback, useEffect, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Page } from './lib/page.js'
import { useSettings } from './lib/store.js'
import { readPhoto } from './lib/photo.js'
import { remember, recall, still } from './lib/util.js'
import coverUrl from './assets/cover.jpg'
import titleUrl from './assets/title.png'
import RecordButton from './components/RecordButton.jsx'
import Film from './components/Film.jsx'
import Gift from './components/Gift.jsx'
import Letter from './components/Letter.jsx'
import Haqnama from './components/Haqnama.jsx'
import Quiz from './components/Quiz.jsx'
import Finale from './components/Finale.jsx'
import Thread from './components/Thread.jsx'

function usePicture(url) {
  const [img, set] = useState(null)
  useEffect(() => { const i = new Image(); i.src = url; i.decode().then(() => set(i)).catch(() => {}) }, [url])
  return img
}

export default function App() {
  const [settings, setSettings] = useSettings()
  const art = usePicture(coverUrl), title = usePicture(titleUrl)
  // one pair of names for the letter, the Haqnama and the quiz
  const [me, setMe] = useState(() => recall('hq_name', '')), [them, setThem] = useState('')
  const [email, setEmail] = useState('') // typed once, used by the letter and the Haqnama
  const [photo, setPhoto] = useState(null), [photoMsg, setPhotoMsg] = useState('')
  const [dedicated, setDedicated] = useState(null) // {from, to} when somebody opened a Haqnama link
  const file = useRef(null), flash = useRef(null)
  useEffect(() => remember('hq_name', me), [me])
  // the browser looks for #haq before the page is drawn, so a link from an email needs a hand
  useEffect(() => { if (/^#(gift|khat|haq|quiz)$/.test(location.hash)) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })) }, [])

  const pick = async e => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      setPhoto(await readPhoto(f)); setPhotoMsg('')
      if (!still) flash.current.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.23,1,.32,1)' })
    } catch { setPhotoMsg('This photo did not open. Try a JPG or a screenshot of it.') }
  }
  const choosePhoto = useCallback(() => file.current.click(), []), removePhoto = useCallback(() => { setPhoto(null); setPhotoMsg('') }, [])

  return (
    <Page.Provider value={{ settings, setSettings, art, title, me, setMe, them, setThem, email, setEmail, photo, photoMsg, choosePhoto, removePhoto, dedicated, setDedicated }}>
      <MotionConfig reducedMotion="user">
        <main id="main" style={{ position: 'relative' }}>
          <Thread />
          <RecordButton className="sound" />
          <input type="file" ref={file} accept="image/*" hidden aria-label="Choose a photo" onChange={pick} />
          <div className="flash" ref={flash} aria-hidden="true" />
          <Film />
          <Gift />
          <Letter />
          <Haqnama />
          <Quiz />
          <Finale />
        </main>
      </MotionConfig>
    </Page.Provider>
  )
}
