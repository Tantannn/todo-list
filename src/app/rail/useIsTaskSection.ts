import { useRouterState } from '@tanstack/react-router'

const TASK_PATH = /^\/(view|list|tag)\//

/** True on routes that belong to the Tasks section (smart views, lists, tags). */
export const useIsTaskSection = (): boolean =>
  useRouterState({ select: (s) => TASK_PATH.test(s.location.pathname) })
