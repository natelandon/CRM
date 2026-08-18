import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useCreateOrganizationMutation } from '@/api/organizations'
import { OrganizationForm } from '@/components/organization-form'

export const Route = createFileRoute('/admin/organizations/new')({
  component: NewOrganization,
})

function NewOrganization() {
  const router = useRouter()
  const createOrganization = useCreateOrganizationMutation()

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">New organization</h1>
      <OrganizationForm
        submitLabel="Create"
        isSubmitting={createOrganization.isPending}
        onSubmit={(values) =>
          createOrganization.mutate(values, {
            onSuccess: () => router.navigate({ to: '/admin/organizations' }),
          })
        }
      />
    </div>
  )
}
