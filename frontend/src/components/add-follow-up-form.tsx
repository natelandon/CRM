import { useState } from 'react'
import { targetLinks, useCreateFollowUpMutation, type ActivityTarget } from '@/api/followups'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { addDays, toDateOnly } from '@/lib/dates'
import { errorMessage } from '@/lib/errors'

export function AddFollowUpForm({ target = {} }: { target?: ActivityTarget }) {
  const create = useCreateFollowUpMutation()
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(() => addDays(toDateOnly(new Date()), 1))

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate(
          { title, details: null, dueDate, ...targetLinks(target) },
          { onSuccess: () => setTitle('') },
        )
      }}
    >
      <div className="flex flex-wrap items-end gap-2">
        <Input
          aria-label="New task"
          placeholder="Add a follow-up…"
          className="min-w-48 flex-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <Input
          aria-label="Due date"
          type="date"
          className="w-40"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          required
        />
        <Button type="submit" variant="outline" disabled={create.isPending}>
          Add
        </Button>
      </div>
      {create.error && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(create.error)}
        </p>
      )}
    </form>
  )
}
