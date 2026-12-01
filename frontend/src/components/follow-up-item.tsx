import { Link } from '@tanstack/react-router'
import { useDeleteFollowUpMutation, useSetFollowUpDoneMutation, type FollowUp } from '@/api/followups'
import { Button } from '@/components/ui/button'
import { describeDue } from '@/lib/dates'
import { cn } from '@/lib/utils'

function RelatedLink({ followUp }: { followUp: FollowUp }) {
  const className = 'text-muted-foreground underline-offset-2 hover:underline'
  if (followUp.eventId)
    return (
      <Link to="/admin/events/$eventId" params={{ eventId: followUp.eventId }} className={className}>
        {followUp.relatedLabel}
      </Link>
    )
  if (followUp.leadId)
    return (
      <Link to="/admin/leads/$leadId" params={{ leadId: followUp.leadId }} className={className}>
        {followUp.relatedLabel}
      </Link>
    )
  if (followUp.contactId)
    return (
      <Link to="/admin/contacts/$contactId" params={{ contactId: followUp.contactId }} className={className}>
        {followUp.relatedLabel}
      </Link>
    )
  return followUp.relatedLabel ? <span className="text-muted-foreground">{followUp.relatedLabel}</span> : null
}

export function FollowUpItem({
  followUp,
  today,
  showRelated = false,
}: {
  followUp: FollowUp
  /** Today's date from the server, so "overdue" matches the CRM's own day. */
  today: string
  showRelated?: boolean
}) {
  const setDone = useSetFollowUpDoneMutation()
  const remove = useDeleteFollowUpMutation()
  const done = followUp.completedAt != null
  const overdue = !done && followUp.dueDate < today

  return (
    <li className="flex items-start gap-3 rounded-lg border p-3 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 size-4 accent-primary"
        checked={done}
        disabled={setDone.isPending}
        onChange={(e) => setDone.mutate({ id: followUp.id, done: e.target.checked })}
        aria-label={done ? `Mark "${followUp.title}" not done` : `Mark "${followUp.title}" done`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className={cn('font-medium', done && 'text-muted-foreground line-through')}>{followUp.title}</p>
        {followUp.details && <p className="text-muted-foreground">{followUp.details}</p>}
        <p className="flex flex-wrap items-center gap-x-2 text-xs">
          {!done && (
            <span className={cn(overdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>
              {describeDue(followUp.dueDate, today)}
            </span>
          )}
          {showRelated && <RelatedLink followUp={followUp} />}
          {followUp.rule && <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">Auto</span>}
        </p>
      </div>
      <Button
        variant="ghost"
        size="xs"
        disabled={remove.isPending}
        onClick={() => remove.mutate(followUp.id)}
        aria-label={followUp.rule ? `Dismiss "${followUp.title}"` : `Delete "${followUp.title}"`}
      >
        {followUp.rule ? 'Dismiss' : 'Delete'}
      </Button>
    </li>
  )
}
