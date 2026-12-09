import { getRouteApi } from '@tanstack/react-router'
import { GymPage } from '@/features/gym'
import { useShell } from './shellContext'

const route = getRouteApi('/gym')

export const GymRoute = () => {
  const { tab, template } = route.useSearch()
  const navigate = route.useNavigate()
  const { toggleSidebar } = useShell()

  return (
    <GymPage
      tab={tab}
      templateId={template}
      onNavigate={(nextTab, templateId) => navigate({ search: { tab: nextTab, template: templateId } })}
      onMenu={toggleSidebar}
    />
  )
}
