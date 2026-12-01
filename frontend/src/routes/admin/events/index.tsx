import { createFileRoute, Link } from '@tanstack/react-router'
import { useEventsQuery } from '@/api/events'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const Route = createFileRoute('/admin/events/')({
  component: EventsList,
})

function EventsList() {
  const { data: events, isPending } = useEventsQuery()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Events</h1>
        <Link to="/admin/events/new" className={buttonVariants()}>
          New event
        </Link>
      </div>

      {isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : events?.length === 0 ? (
        <p className="text-muted-foreground">No events yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Fee</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events?.map((ev) => (
              <TableRow key={ev.id}>
                <TableCell>
                  <Link to="/admin/events/$eventId" params={{ eventId: ev.id }} className="hover:underline">
                    {ev.title}
                  </Link>
                </TableCell>
                <TableCell>{ev.contactName}</TableCell>
                <TableCell>{ev.eventDate ?? '—'}</TableCell>
                <TableCell>{ev.status}</TableCell>
                <TableCell>{ev.fee != null ? `$${ev.fee.toLocaleString()}` : '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
