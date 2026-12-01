import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useCreateEventMutation } from '@/api/events'
import { EventForm } from '@/components/event-form'

export const Route = createFileRoute('/admin/events/new')({
  component: NewEvent,
})

function NewEvent() {
  const router = useRouter()
  const createEvent = useCreateEventMutation()

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">New event</h1>
      <EventForm
        submitLabel="Create"
        isSubmitting={createEvent.isPending}
        onSubmit={(values) =>
          createEvent.mutate(values, {
            onSuccess: (ev) => ev && router.navigate({ to: '/admin/events/$eventId', params: { eventId: ev.id } }),
          })
        }
      />
    </div>
  )
}
