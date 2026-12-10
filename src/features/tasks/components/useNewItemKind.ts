import { useLists } from '@/features/lists'
import type { TaskKind } from '../types'

/** New items in a note list start as notes. */
export const useNewItemKind = (listId: string | null): TaskKind => {
  const lists = useLists().data ?? []
  return listId !== null && lists.find((l) => l.id === listId)?.kind === 'note' ? 'note' : 'task'
}
