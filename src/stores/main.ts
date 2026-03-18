import { useSyncExternalStore } from 'react'

export function createStore<T>(initialState: T) {
  let state = initialState
  const listeners = new Set<() => void>()

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  const getSnapshot = () => state

  const setState = (updater: (prev: T) => T) => {
    state = updater(state)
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
