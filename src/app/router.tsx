import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Link,
  redirect,
} from '@tanstack/react-router'
import { z } from 'zod'
import type { GymTab } from '@/features/gym'
import { RootGate } from './RootGate'
import { TaskPage } from './TaskPage'

const taskSearchSchema = z.object({ task: z.string().optional() })
const smartViewSchema = z.enum(['inbox', 'today', 'week', 'completed'])
// Type-only import keeps the gym module out of the main chunk; satisfies checks the values.
const gymTabSchema = z.enum(['workout', 'templates', 'history'] satisfies GymTab[])

const rootRoute = createRootRoute({
  component: RootGate,
  notFoundComponent: () => (
    <div className="p-8 text-center">
      <p className="mb-4">Page not found.</p>
      <Link to="/view/$view" params={{ view: 'inbox' }} className="text-accent">
        Go to Inbox
      </Link>
    </div>
  ),
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/view/$view', params: { view: 'inbox' } })
  },
})

const viewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/view/$view',
  params: {
    parse: (p) => ({ view: smartViewSchema.parse(p.view) }),
    stringify: (p) => ({ view: p.view }),
  },
  validateSearch: taskSearchSchema,
  component: () => {
    const { view } = viewRoute.useParams()
    const { task } = viewRoute.useSearch()
    return <TaskPage view={{ kind: 'smart', view }} selectedId={task} />
  },
})

const listRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/list/$listId',
  validateSearch: taskSearchSchema,
  component: () => {
    const { listId } = listRoute.useParams()
    const { task } = listRoute.useSearch()
    return <TaskPage view={{ kind: 'list', listId }} selectedId={task} />
  },
})

const gymRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gym',
  validateSearch: z.object({
    tab: gymTabSchema.catch('workout'),
    template: z.string().optional(),
  }),
  // Gym is its own chunk; task views don't pay for it.
  component: lazyRouteComponent(() => import('./GymRoute'), 'GymRoute'),
})

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: lazyRouteComponent(() => import('./SettingsRoute'), 'SettingsRoute'),
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute, viewRoute, listRoute, gymRoute, settingsRoute]),
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
