import { getRouteApi } from '@tanstack/react-router'
import { GymPage } from '@/features/gym'
import { useShell } from './shellContext'

const route = getRouteApi('/gym')

export const GymRoute = () => {
  const { tab, routine, day } = route.useSearch()
  const navigate = route.useNavigate()
  const { toggleSidebar } = useShell()

  return (
    <GymPage
      tab={tab}
      location={{ routineId: routine, dayId: day }}
      onNavigate={(nextTab, loc) => navigate({ search: { tab: nextTab, routine: loc?.routineId, day: loc?.dayId } })}
      onMenu={toggleSidebar}
    />
  )
}
