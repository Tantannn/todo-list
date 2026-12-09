import { HabitsPage } from '@/features/habits'
import { useShell } from './shellContext'

export const HabitsRoute = () => {
  const { toggleSidebar } = useShell()
  return <HabitsPage onMenu={toggleSidebar} />
}
