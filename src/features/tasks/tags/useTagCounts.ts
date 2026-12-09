import { tagCounts } from './tagLogic'
import { useTasks } from '../useTasks'

/** All tags on open tasks with counts, for the sidebar. Empty while loading. */
export const useTagCounts = () => {
  const { data } = useTasks()
  return data ? tagCounts(data) : []
}
