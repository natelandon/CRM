import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { eventQueryOptions, useDeleteEventMutation, useUpdateEventMutation } from '@/api/events'
import { EventForm } from '@/components/event-form'
import { ContractsPanel } from '@/components/contracts-panel'
import { InvoicesPanel } from '@/components/invoices-panel'
import { ActivityPanel } from '@/components/activity-panel'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/errors'

export const Route = createFileRoute('/admin/events/$eventId')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(eventQueryOptions(params.eventId)),
  component: EventDetail,
})

function EventDetail() {
  const router = useRouter()
  const { eventId } = Route.useParams()
  const { data: event } = useSuspenseQuery(eventQueryOptions(eventId))
  const updateEvent = useUpdateEventMutation(eventId)
  const deleteEvent = useDeleteEventMutation()

  if (!event) return <p className="text-muted-foreground">Not found.</p>

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        <Button
          variant="destructive"
          onClick={() =>
            deleteEvent.mutate(eventId, {
              onSuccess: () => router.navigate({ to: '/admin/events' }),
            })
          }
        >
          Delete
        </Button>
      </div>

      {(deleteEvent.error || updateEvent.error) && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(deleteEvent.error ?? updateEvent.error)}
        </p>
      )}

      <EventForm
        defaultValues={{ ...event, contactName: event.contactName }}
        submitLabel="Save"
        isSubmitting={updateEvent.isPending}
        lockContact
        onSubmit={(values) => updateEvent.mutate(values)}
      />

      <ContractsPanel eventId={eventId} />
      <InvoicesPanel eventId={eventId} />
      <ActivityPanel target={{ eventId }} />
    </div>
  )
}
