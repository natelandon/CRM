import { createFileRoute, Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import {
  LEAD_STAGES,
  LEAD_STAGE_LABELS,
  leadQueryOptions,
  useUpdateLeadStageMutation,
  type LeadStage,
} from '@/api/leads'
import { ActivityPanel } from '@/components/activity-panel'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatTimestamp, parseDateOnly } from '@/lib/dates'

export const Route = createFileRoute('/admin/leads/$leadId')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(leadQueryOptions(params.leadId)),
  component: LeadDetail,
})

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function LeadDetail() {
  const { leadId } = Route.useParams()
  const { data: lead } = useSuspenseQuery(leadQueryOptions(leadId))
  const updateStage = useUpdateLeadStageMutation()

  if (!lead) return <p className="text-muted-foreground">Not found.</p>

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link to="/admin/leads" className="text-sm hover:underline">
          &larr; Pipeline
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">
            <Link to="/admin/contacts/$contactId" params={{ contactId: lead.contactId }} className="hover:underline">
              {lead.contactName}
            </Link>
          </h1>
          <Select
            items={LEAD_STAGE_LABELS}
            value={lead.stage}
            onValueChange={(v) => v && updateStage.mutate({ id: lead.id, stage: v as LeadStage })}
          >
            <SelectTrigger className="w-44" aria-label="Stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEAD_STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {LEAD_STAGE_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <dl className="grid max-w-2xl grid-cols-2 gap-4 text-sm sm:grid-cols-3">
        <Fact label="Email">{lead.contactEmail ?? '—'}</Fact>
        <Fact label="Requested date">
          {lead.eventDateRequested ? parseDateOnly(lead.eventDateRequested).toLocaleDateString() : '—'}
        </Fact>
        <Fact label="Location">{lead.eventLocation ?? '—'}</Fact>
        <Fact label="Budget">{lead.budget != null ? `$${lead.budget.toLocaleString()}` : '—'}</Fact>
        <Fact label="Source">{lead.source}</Fact>
        <Fact label="Received">{formatTimestamp(lead.createdAt)}</Fact>
      </dl>

      {lead.message && (
        <blockquote className="max-w-2xl whitespace-pre-wrap border-l-2 pl-4 text-sm">{lead.message}</blockquote>
      )}

      <ActivityPanel target={{ leadId }} />
    </div>
  )
}
