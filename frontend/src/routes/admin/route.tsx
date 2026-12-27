import { createFileRoute, Link, Outlet, redirect, useRouter } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { meQueryOptions, useLogoutMutation } from '@/api/auth'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: 'Admin | Nate Landon' }] }),
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery(meQueryOptions)
    if (!me) {
      throw redirect({ to: '/admin/login' })
    }
    return { me }
  },
  component: AdminLayout,
})

const navLinkClass =
  'text-sm font-medium text-muted-foreground hover:text-foreground [&.active]:text-foreground'

function AdminLayout() {
  const router = useRouter()
  const { data: me } = useSuspenseQuery(meQueryOptions)
  const logout = useLogoutMutation()

  return (
    <div className="min-h-svh">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <nav className="flex items-center gap-6">
          <Link to="/admin" className={navLinkClass}>
            Today
          </Link>
          <Link to="/admin/leads" className={navLinkClass}>
            Leads
          </Link>
          <Link to="/admin/events" className={navLinkClass}>
            Events
          </Link>
          <Link to="/admin/contacts" className={navLinkClass}>
            Contacts
          </Link>
          <Link to="/admin/organizations" className={navLinkClass}>
            Organizations
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{me?.email}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              logout.mutate(undefined, {
                onSuccess: () => router.navigate({ to: '/admin/login' }),
              })
            }
          >
            Log out
          </Button>
        </div>
      </header>
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  )
}
