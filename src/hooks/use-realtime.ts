import { useEffect, useRef } from 'react'
import type { RecordModel, RecordSubscription } from 'pocketbase'

import pb from '@/lib/pocketbase/client'

/**
 * Hook for real-time subscriptions to a PocketBase collection.
 * ALWAYS use this hook instead of subscribing inline.
 * Uses the per-listener UnsubscribeFunc so multiple components
 * can safely subscribe to the same collection without conflicts.
 *
 * Generic over the record type: pass your collection's interface as
 * `useRealtime<MyRecord>(...)` to get a typed subscription payload
 * instead of `unknown`.
 *
 * O retorno do useEffect é SEMPRE uma função de limpeza síncrona (nunca a
 * Promise do subscribe — isso derruba o componente com "destroy is not a
 * function" quando o React tenta chamar destroy() no cleanup).
 */
export function useRealtime<TRecord extends RecordModel = RecordModel>(
  collectionName: string,
  callback: (data: RecordSubscription<TRecord>) => void,
  enabled: boolean = true,
) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    if (!enabled) return

    let cancelled = false
    let unsubscribeFn: (() => Promise<void>) | undefined

    try {
      pb.collection<TRecord>(collectionName)
        .subscribe('*', (e) => {
          if (!cancelled) callbackRef.current(e)
        })
        .then((fn) => {
          if (cancelled) {
            fn().catch(() => {})
          } else {
            unsubscribeFn = fn
          }
        })
        .catch((err) => console.error('useRealtime subscribe falhou', collectionName, err))
    } catch (err) {
      // Nunca deixar o erro de subscrição derrubar a página.
      console.error('useRealtime subscribe (sync) falhou', collectionName, err)
    }

    // Cleanup síncrono, seguro para o React chamar como destroy().
    return () => {
      cancelled = true
      if (unsubscribeFn) {
        unsubscribeFn().catch(() => {})
      }
    }
  }, [collectionName, enabled])
}

export default useRealtime
