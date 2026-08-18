import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { meQueryOptions, useLogoutMutation } from '@/api/auth'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/admin/')({
  component: AdminDashboard,
})

function AdminDashboard() {
  const router = useRouter()
  const { data: me } = useSuspenseQuery(meQueryOptions)
  const logout = useLogoutMutation()

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">Admin dashboard</h1>
      <p className="text-muted-foreground">Signed in as {me?.email}</p>
      <Button
        variant="outline"
        onClick={() =>
          logout.mutate(undefined, {
            onSuccess: () => router.navigate({ to: '/admin/login' }),
          })
        }
      >
        Log out
      </Button>
    </div>
  )
}
