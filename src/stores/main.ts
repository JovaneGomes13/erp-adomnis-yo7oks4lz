import { useSyncExternalStore } from 'react'

export function createStore<T extends object>(initialState: T, storageKey?: string) {
  let state = initialState

  if (storageKey) {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        state = { ...initialState, ...JSON.parse(stored) }
      }
    } catch (e) {
      console.warn(`Could not load state for ${storageKey}`, e)
    }
  }

  const listeners = new Set<() => void>()

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  const getSnapshot = () => state

  const setState = (updater: Partial<T> | ((prev: T) => T)) => {
    const nextState =
      typeof updater === 'function' ? (updater as (prev: T) => T)(state) : { ...state, ...updater }
    state = nextState
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(state))
      } catch (e) {
        console.warn(`Could not save state for ${storageKey}`, e)
      }
    }
    listeners.forEach((l) => l())
  }

  const useStore = () => {
    return useSyncExternalStore(subscribe, getSnapshot)
  }

  useStore.getState = getSnapshot
  useStore.setState = setState

  return useStore
}

export const formatDate = (d: Date) => {
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}
