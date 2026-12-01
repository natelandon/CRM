import { useState } from 'react'
import { useFollowUpsForQuery, type ActivityTarget, type FollowUp } from '@/api/followups'
import { useCreateNoteMutation, useDeleteNoteMutation, useNotesForQuery, type Note } from '@/api/notes'
import { AddFollowUpForm } from '@/components/add-follow-up-form'
import { FollowUpItem } from '@/components/follow-up-item'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toDateOnly, formatTimestamp } from '@/lib/dates'
import { errorMessage } from '@/lib/errors'

type TimelineEntry =
  | { kind: 'note'; at: string; note: Note }
  | { kind: 'done'; at: string; followUp: FollowUp }

/**
 * Follow-ups and a notes timeline for one lead, event or contact. The timeline mixes
 * notes with completed tasks, so it doubles as a history of what's been done.
 */
export function ActivityPanel({ target }: { target: ActivityTarget }) {
  const { data: followUps } = useFollowUpsForQuery(target)
  const { data: notes } = useNotesForQuery(target)
  const createNote = useCreateNoteMutation(target)
  const deleteNote = useDeleteNoteMutation(target)
  const [body, setBody] = useState('')
  const today = toDateOnly(new Date())

  const open = (followUps ?? []).filter((f) => f.completedAt == null)
  const timeline: TimelineEntry[] = [
    ...(notes ?? []).map((note) => ({ kind: 'note' as const, at: note.createdAt, note })),
    ...(followUps ?? [])
      .filter((f) => f.completedAt != null)
      .map((followUp) => ({ kind: 'done' as const, at: followUp.completedAt!, followUp })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="flex flex-col gap-3" aria-labelledby="followups-heading">
        <h2 id="followups-heading" className="text-lg font-medium">
          Follow-ups
        </h2>
        {open.length === 0 && <p className="text-sm text-muted-foreground">Nothing open.</p>}
        <ul className="flex flex-col gap-2">
          {open.map((f) => (
            <FollowUpItem key={f.id} followUp={f} today={today} />
          ))}
        </ul>
        <AddFollowUpForm target={target} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="activity-heading">
        <h2 id="activity-heading" className="text-lg font-medium">
          Notes &amp; activity
        </h2>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            createNote.mutate(body, { onSuccess: () => setBody('') })
          }}
        >
          <Textarea
            aria-label="New note"
            placeholder="e.g. Called Sarah — she wants a March date"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
          <Button type="submit" variant="outline" className="self-start" disabled={createNote.isPending}>
            Add note
          </Button>
          {createNote.error && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(createNote.error)}
            </p>
          )}
        </form>
        {timeline.length === 0 && <p className="text-sm text-muted-foreground">No activity yet.</p>}
        <ol className="flex flex-col gap-3 border-l pl-4">
          {timeline.map((entry) =>
            entry.kind === 'note' ? (
              <li key={`n-${entry.note.id}`} className="flex flex-col gap-0.5 text-sm">
                <p className="whitespace-pre-wrap">{entry.note.body}</p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  {formatTimestamp(entry.at)}
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline"
                    onClick={() => deleteNote.mutate(entry.note.id)}
                  >
                    Delete
                  </button>
                </p>
              </li>
            ) : (
              <li key={`f-${entry.followUp.id}`} className="flex flex-col gap-0.5 text-sm">
                <p>
                  <span className="text-muted-foreground">Done: </span>
                  {entry.followUp.title}
                </p>
                <p className="text-xs text-muted-foreground">{formatTimestamp(entry.at)}</p>
              </li>
            ),
          )}
        </ol>
      </section>
    </div>
  )
}
