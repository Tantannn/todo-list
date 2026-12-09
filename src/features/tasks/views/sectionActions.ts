import { insertSection, removeSection, renameSection, reorderSections, saveSections, type Section, type TaskList } from '@/features/lists'
import { clearSection, moveSectionTasks } from '../taskRepo'
import type { Task } from '../types'

const NEW_SECTION_NAME = 'New section'

/**
 * Section edits for one list: sections live on the list doc, membership on the tasks.
 * `tasks` must be ALL tasks (incl. completed/trashed) so none are left behind on move/delete.
 */
export const sectionActions = (uid: string, list: TaskList, tasks: readonly Task[]) => ({
  /** Returns the new section's id so the caller can open it for renaming. */
  add: (index: number): string => {
    const section = { id: crypto.randomUUID(), name: NEW_SECTION_NAME }
    saveSections(uid, list.id, insertSection(list.sections, section, index))
    return section.id
  },
  reorder: (activeId: string, overId: string) =>
    saveSections(uid, list.id, reorderSections(list.sections, activeId, overId)),
  rename: (id: string, name: string) => saveSections(uid, list.id, renameSection(list.sections, id, name)),
  remove: (section: Section) => {
    if (!confirm(`Delete section "${section.name}"? Its tasks move to Not Sectioned.`)) return
    clearSection(uid, tasks, section.id)
    saveSections(uid, list.id, removeSection(list.sections, section.id))
  },
  /** Appends the section (with its tasks) to the end of `target`. */
  moveTo: (section: Section, target: TaskList) => {
    moveSectionTasks(uid, tasks, section.id, target.id)
    saveSections(uid, target.id, [...target.sections, section])
    saveSections(uid, list.id, removeSection(list.sections, section.id))
  },
})
