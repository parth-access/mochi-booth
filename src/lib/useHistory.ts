import { useCallback, useEffect, useState, type RefObject } from 'react'

const LIMIT = 60

export interface History<T> {
  past: T[]
  future: T[]
  settled: T
}

/**
 * Undo / redo for a value that lives elsewhere. Changes closer together than 300 ms (a drag, a
 * typed word) become one step. The steps live in `storeRef`, owned by the caller, so they outlast the
 * component; set it to null to start over.
 */
export function useHistory<T>(value: T, set: (v: T) => void, storeRef: RefObject<History<T> | null>) {
  // oxlint-disable-next-line react/immutability -- a ref the caller owns, filled in on first use
  const steps = useCallback(() => (storeRef.current ??= { past: [], future: [], settled: value }), [storeRef, value])
  const [can, setCan] = useState(() => ({ undo: steps().past.length > 0, redo: steps().future.length > 0 }))
  const sync = useCallback(() => setCan({ undo: steps().past.length > 0, redo: steps().future.length > 0 }), [steps])

  const commit = useCallback(() => {
    const h = steps()
    if (value === h.settled) return
    h.past.push(h.settled)
    if (h.past.length > LIMIT) h.past.shift()
    h.settled = value
    h.future = []
  }, [value, steps])

  useEffect(() => {
    if (value === steps().settled) return
    const t = setTimeout(() => {
      commit()
      sync()
    }, 300)
    return () => clearTimeout(t)
  }, [value, steps, commit, sync])

  const undo = () => {
    commit()
    const h = steps()
    const prev = h.past.pop()
    if (prev === undefined) return
    h.future.push(value)
    h.settled = prev
    set(prev)
    sync()
  }
  const redo = () => {
    commit()
    const h = steps()
    const next = h.future.pop()
    if (next === undefined) return sync()
    h.past.push(value)
    h.settled = next
    set(next)
    sync()
  }
  return { undo, redo, canUndo: can.undo, canRedo: can.redo }
}
