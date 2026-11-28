import { useRef, useEffect } from 'react'

export function usePrevious<Value> (value: Value) {
  const ref = useRef<Value | undefined>(undefined)
  useEffect(() => {
    ref.current = value
  })
  return ref.current
}
