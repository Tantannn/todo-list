import { SettingsPage } from '@/features/reminders'
import { useShell } from './shellContext'

export const SettingsRoute = () => {
  const { toggleSidebar } = useShell()
  return <SettingsPage onMenu={toggleSidebar} />
}
