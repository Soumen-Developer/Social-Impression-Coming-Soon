import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/caveat-brush/400.css'
import '@fontsource/mukta/latin-400.css'
import '@fontsource/mukta/latin-600.css'
import '@fontsource/mukta/devanagari-400.css'
import '@fontsource/mukta/devanagari-600.css'
import './styles/base.css'
import './styles/film.css'
import './styles/gift.css'
import './styles/letter.css'
import './styles/haqnama.css'
import './styles/quiz.css'
import './styles/finale.css'
import App from './App.jsx'

document.documentElement.classList.add('js')
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
