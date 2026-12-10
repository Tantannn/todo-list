import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { getDocs, onSnapshot, type Query, type QuerySnapshot } from 'firebase/firestore'
import { useEffect } from 'react'
import { clearPendingWrites, reportPendingWrites } from './syncStatus'

/**
 * Firestore collection -> query cache. The snapshot listener is the source of truth and fires
 * immediately for local (offline/pending) writes, so mutations need no optimistic-update code.
 */
export const useFirestoreCollection = <T,>(
  key: QueryKey,
  firestoreQuery: Query,
  map: (snap: QuerySnapshot) => T[],
) => {
  const client = useQueryClient()
  const keyHash = JSON.stringify(key)

  // key/query objects are recreated each render; keyHash identifies the subscription.
  useEffect(() => {
    let first = true
    // Metadata changes too, so the sync indicator sees pending writes get acknowledged.
    const unsubscribe = onSnapshot(
      firestoreQuery,
      { includeMetadataChanges: true },
      (snap) => {
        reportPendingWrites(keyHash, snap.metadata.hasPendingWrites)
        // Metadata-only events carry no data change; skip them to avoid re-renders.
        if (!first && snap.docChanges().length === 0) return
        first = false
        client.setQueryData(key, map(snap))
      },
      (err) => console.error('[firestore]', keyHash, err),
    )
    return () => {
      unsubscribe()
      clearPendingWrites(keyHash)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, keyHash])

  return useQuery({
    queryKey: key,
    queryFn: async () => map(await getDocs(firestoreQuery)),
    staleTime: Infinity,
  })
}
