import { useRef } from 'react'
import { useInView } from 'framer-motion'

// text that writes itself in the first time it is seen
export default function Ink({ as: Tag = 'p', className = '', children, ...rest }) {
  const ref = useRef(null), seen = useInView(ref, { once: true, amount: .3 })
  return <Tag ref={ref} className={`ink ${seen ? 'in' : ''} ${className}`} {...rest}>{children}</Tag>
}
