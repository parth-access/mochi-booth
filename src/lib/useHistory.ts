import { useCallback, useEffect, useRef, useState } from 'react'

const LIMIT = 60

/**
 * Undo / redo for a value that lives elsewhere. Changes closer together than 300 ms (a drag, a
 * typed word) become one step.
 */
export function useHistory<T>(value: T, set: (v: T) => void) {
  const past = useRef<T[]>([])
  const future = useRef<T[]>([])
  const settled = useRef(value)
  const [can, setCan] = useState({ undo: false, redo: false })
  const sync = () => setCan({ undo: past.current.length > 0, redo: future.current.length > 0 })

  const commit = useCallback((v: T) => {
    if (v === settled.current) return
    past.current.push(settled.current)
    if (past.current.length > LIMIT) past.current.shift()
    settled.current = v
    future.current = []
  }, [])

  useEffect(() => {
    if (value === settled.current) return
    const t = setTimeout(() => {
      commit(value)
      sync()
    }, 300)
    return () => clearTimeout(t)
  }, [value, commit])

  const undo = () => {
    commit(value)
    const prev = past.current.pop()
    if (prev === undefined) return
    future.current.push(value)
    settled.current = prev
    set(prev)
    sync()
  }
  const redo = () => {
    const next = future.current.pop()
    if (next === undefined) return
    past.current.push(value)
    settled.current = next
    set(next)
    sync()
  }
  return { undo, redo, canUndo: can.undo, canRedo: can.redo }
}
