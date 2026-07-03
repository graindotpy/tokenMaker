import { useCallback, useState } from 'react'
import { cloneState, statesEqual } from '../utils'

type HistoryState<T> = {
  past: T[]
  present: T
  future: T[]
}

export function useHistoryState<T>(initial: T) {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    present: initial,
    future: [],
  })

  const commit = useCallback((updater: (state: T) => T) => {
    setHistory((current) => {
      const base = cloneState(current.present)
      const next = updater(cloneState(current.present))
      if (statesEqual(base, next)) {
        return current
      }
      return {
        past: [...current.past, base],
        present: next,
        future: [],
      }
    })
  }, [])

  const preview = useCallback((updater: (state: T) => T) => {
    setHistory((current) => ({
      ...current,
      present: updater(cloneState(current.present)),
    }))
  }, [])

  const commitFrom = useCallback((base: T | null, updater: (state: T) => T) => {
    setHistory((current) => {
      const next = updater(cloneState(current.present))
      if (!base) {
        if (statesEqual(current.present, next)) {
          return current
        }
        return {
          past: [...current.past, cloneState(current.present)],
          present: next,
          future: [],
        }
      }
      if (statesEqual(base, next)) {
        return { ...current, present: next }
      }
      return {
        past: [...current.past, cloneState(base)],
        present: next,
        future: [],
      }
    })
  }, [])

  const undo = useCallback(() => {
    setHistory((current) => {
      if (current.past.length === 0) {
        return current
      }
      const previous = current.past[current.past.length - 1]
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [cloneState(current.present), ...current.future],
      }
    })
  }, [])

  const redo = useCallback(() => {
    setHistory((current) => {
      if (current.future.length === 0) {
        return current
      }
      const [next, ...rest] = current.future
      return {
        past: [...current.past, cloneState(current.present)],
        present: next,
        future: rest,
      }
    })
  }, [])

  return {
    history,
    setHistory,
    commit,
    preview,
    commitFrom,
    undo,
    redo,
  }
}
