import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { meQueryOptions } from '@/api/auth'

export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery(meQueryOptions)
    if (!me) {
      throw redirect({ to: '/admin/login' })
    }
    return { me }
  },
  component: () => <Outlet />,
})
