import { createFileRoute } from '@tanstack/react-router'
import { useTodayQuery, type FollowUp } from '@/api/followups'
import { AddFollowUpForm } from '@/components/add-follow-up-form'
import { FollowUpItem } from '@/components/follow-up-item'
import { parseDateOnly } from '@/lib/dates'
import { errorMessage } from '@/lib/errors'

export const Route = createFileRoute('/admin/')({
  component: TodayView,
})

function Section({ title, items, today, empty, tone }: {
  title: string
  items: FollowUp[]
  today: string
  empty: string
  tone?: 'danger'
}) {
  return (
    <section className="flex flex-col gap-2" aria-label={title}>
      <h2 className={tone === 'danger' && items.length > 0 ? 'font-medium text-destructive' : 'font-medium'}>
        {title} <span className="text-muted-foreground">({items.length})</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((f) => (
            <FollowUpItem key={f.id} followUp={f} today={today} showRelated />
          ))}
        </ul>
      )}
    </section>
  )
}

function TodayView() {
  const { data, isPending, error } = useTodayQuery()

  if (isPending) return <p className="text-muted-foreground">Loading…</p>
  if (error || !data) return <p role="alert" className="text-destructive">{errorMessage(error)}</p>

  const overdue = data.items.filter((f) => f.dueDate < data.today)
  const dueToday = data.items.filter((f) => f.dueDate === data.today)
  const upcoming = data.items.filter((f) => f.dueDate > data.today)

  const heading = parseDateOnly(data.today).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Today</h1>
        <p className="text-muted-foreground">{heading}</p>
      </div>
      <AddFollowUpForm />
      <Section title="Overdue" items={overdue} today={data.today} empty="Nothing overdue." tone="danger" />
      <Section title="Due today" items={dueToday} today={data.today} empty="Nothing due today." />
      <Section title="Next 7 days" items={upcoming} today={data.today} empty="Nothing coming up this week." />
    </div>
  )
}
