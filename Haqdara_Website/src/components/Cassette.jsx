import { usePage } from '../lib/page.js'
import { useNow } from '../lib/store.js'
import { dayText } from '../lib/util.js'

export default function Cassette() {
  const { settings: { release, presaveAt } } = usePage(), now = useNow(), left = release - now, run = release && left > 0, out = release && !run
  const s = Math.floor(left / 1e3), two = n => String(n).padStart(2, '0')
  // tape moves from one spool to the other over the last 45 days
  const p = out ? 1 : run ? Math.min(1, Math.max(.04, 1 - left / (45 * 864e5))) : .1
  return (
    <>
      <div className="tape">
        <div className="label">
          <p className="t">Ek gaana, tumhare naam</p>
          {run ? (
            <div className="count" role="timer">
              {[[two(Math.floor(s / 86400)), 'din'], [two(Math.floor(s / 3600) % 24), 'ghante'], [two(Math.floor(s / 60) % 60), 'minute'], [two(s % 60), 'second']].map(([n, name]) => <div key={name}><b>{n}</b><span>{name}</span></div>)}
            </div>
          ) : <p className="big">{out ? 'Gaana aa gaya' : 'Jaldi aa raha hai'}</p>}
        </div>
        <div className="win">
          <div className="wind" style={{ left: 34, transform: `scale(${1.15 - .55 * p})` }} /><div className="wind" style={{ left: 'calc(100% - 34px)', transform: `scale(${.6 + .55 * p})` }} />
          <div className="reel" /><div className="reel" />
        </div>
        <div className="foot" />
      </div>
      <p id="when">{run ? dayText(release) + ' ko aa raha hai' : ''}</p>
      {run && presaveAt > now && presaveAt < release && <p id="presave">Pre-save {dayText(presaveAt)} se</p>}
    </>
  )
}
