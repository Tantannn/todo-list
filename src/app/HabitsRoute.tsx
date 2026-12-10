import { getRouteApi } from '@tanstack/react-router'
import { HabitsPage } from '@/features/habits'
import { useShell } from './shellContext'

const route = getRouteApi('/habits')

export const HabitsRoute = () => {
  const { habit } = route.useSearch()
  const navigate = route.useNavigate()
  const { toggleSidebar } = useShell()
  return (
    <HabitsPage
      selectedId={habit}
      onSelect={(id) => navigate({ search: id ? { habit: id } : {}, replace: id === null })}
      onMenu={toggleSidebar}
    />
  )
}
