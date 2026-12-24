// a spinning record whose rim fills up
export default function RecordMeter({ value, children, ref }) {
  return (
    <div className="meter" ref={ref} aria-hidden="true"><div className="plate" />
      <svg viewBox="0 0 100 100"><circle className="bg" cx="50" cy="50" r="45" /><circle className="fg" cx="50" cy="50" r="45" pathLength="1" style={{ strokeDashoffset: 1 - value, opacity: value ? 1 : 0 }} /></svg>
      <b>{children}</b></div>
  )
}
