import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useCreateContactMutation } from '@/api/contacts'
import { ContactForm } from '@/components/contact-form'

export const Route = createFileRoute('/admin/contacts/new')({
  component: NewContact,
})

function NewContact() {
  const router = useRouter()
  const createContact = useCreateContactMutation()

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">New contact</h1>
      <ContactForm
        submitLabel="Create"
        isSubmitting={createContact.isPending}
        onSubmit={(values) =>
          createContact.mutate(values, {
            onSuccess: () => router.navigate({ to: '/admin/contacts' }),
          })
        }
      />
    </div>
  )
}
