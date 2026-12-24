import { player, usePlayer } from '../lib/player.js'

export default function RecordButton({ className }) {
  const state = usePlayer()
  return (
    <button type="button" className={className} aria-pressed={state === 'on'} onClick={player.toggle}>
      <b aria-hidden="true" /><span>{state === 'on' ? 'Record roko' : state === 'failed' ? 'Song did not load' : 'Record bajao'}</span>
    </button>
  )
}
