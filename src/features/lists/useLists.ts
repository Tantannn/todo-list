import { useFirestoreCollection } from '@/core/useFirestoreCollection'
import { useUid } from '@/features/auth'
import { listsQuery, mapLists } from './listRepo'

export const listKeys = {
  all: (uid: string) => ['users', uid, 'lists'] as const,
}

export const useLists = () => {
  const uid = useUid()
  return useFirestoreCollection(listKeys.all(uid), listsQuery(uid), mapLists)
}
