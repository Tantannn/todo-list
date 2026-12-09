import { getRouteApi } from '@tanstack/react-router'
import { CalendarPage, currentMonth } from '@/features/calendar'
import { useShell } from './shellContext'

const route = getRouteApi('/calendar')

export const CalendarRoute = () => {
  const { month } = route.useSearch()
  const navigate = route.useNavigate()
  const { toggleSidebar } = useShell()

  return (
    <CalendarPage
      month={month ?? currentMonth()}
      onMonthChange={(m) => navigate({ search: { month: m }, replace: true })}
      onMenu={toggleSidebar}
    />
  )
}
