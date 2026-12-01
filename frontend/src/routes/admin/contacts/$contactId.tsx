import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { contactQueryOptions, useDeleteContactMutation, useUpdateContactMutation } from '@/api/contacts'
import { ContactForm } from '@/components/contact-form'
import { Button } from '@/components/ui/button'
import { ActivityPanel } from '@/components/activity-panel'

export const Route = createFileRoute('/admin/contacts/$contactId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(contactQueryOptions(params.contactId)),
  component: EditContact,
})

function EditContact() {
  const router = useRouter()
  const { contactId } = Route.useParams()
  const { data: contact } = useSuspenseQuery(contactQueryOptions(contactId))
  const updateContact = useUpdateContactMutation(contactId)
  const deleteContact = useDeleteContactMutation()

  if (!contact) return <p className="text-muted-foreground">Not found.</p>

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          {contact.firstName} {contact.lastName}
        </h1>
        <Button
          variant="destructive"
          onClick={() =>
            deleteContact.mutate(contactId, {
              onSuccess: () => router.navigate({ to: '/admin/contacts' }),
            })
          }
        >
          Delete
        </Button>
      </div>
      <ContactForm
        defaultValues={contact}
        submitLabel="Save"
        isSubmitting={updateContact.isPending}
        onSubmit={(values) => updateContact.mutate(values)}
      />
      <ActivityPanel target={{ contactId }} />
    </div>
  )
}
