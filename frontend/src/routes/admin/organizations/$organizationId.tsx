import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import {
  organizationQueryOptions,
  useDeleteOrganizationMutation,
  useUpdateOrganizationMutation,
} from '@/api/organizations'
import { OrganizationForm } from '@/components/organization-form'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/admin/organizations/$organizationId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(organizationQueryOptions(params.organizationId)),
  component: EditOrganization,
})

function EditOrganization() {
  const router = useRouter()
  const { organizationId } = Route.useParams()
  const { data: organization } = useSuspenseQuery(organizationQueryOptions(organizationId))
  const updateOrganization = useUpdateOrganizationMutation(organizationId)
  const deleteOrganization = useDeleteOrganizationMutation()

  if (!organization) return <p className="text-muted-foreground">Not found.</p>

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{organization.name}</h1>
        <Button
          variant="destructive"
          onClick={() =>
            deleteOrganization.mutate(organizationId, {
              onSuccess: () => router.navigate({ to: '/admin/organizations' }),
            })
          }
        >
          Delete
        </Button>
      </div>
      <OrganizationForm
        defaultValues={organization}
        submitLabel="Save"
        isSubmitting={updateOrganization.isPending}
        onSubmit={(values) => updateOrganization.mutate(values)}
      />
    </div>
  )
}
