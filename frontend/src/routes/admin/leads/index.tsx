import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { LEAD_STAGES, LEAD_STAGE_LABELS as stageLabels, useLeadsQuery, useUpdateLeadStageMutation, type Lead, type LeadStage } from '@/api/leads'
import { useConvertLeadMutation } from '@/api/events'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/errors'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export const Route = createFileRoute('/admin/leads/')({
  component: LeadsPipeline,
})

const stageItems = Object.fromEntries(LEAD_STAGES.map((s) => [s, stageLabels[s]]))

function LeadsPipeline() {
  const router = useRouter()
  const { data: leads, isPending } = useLeadsQuery()
  const updateStage = useUpdateLeadStageMutation()
  const convertLead = useConvertLeadMutation()

  if (isPending) return <p className="text-muted-foreground">Loading…</p>

  const byStage = new Map<LeadStage, Lead[]>(LEAD_STAGES.map((s) => [s, []]))
  for (const lead of leads ?? []) {
    byStage.get(lead.stage)?.push(lead)
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Leads pipeline</h1>
      {convertLead.error && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(convertLead.error)}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {LEAD_STAGES.map((stage) => (
          <div key={stage} className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              {stageLabels[stage]} ({byStage.get(stage)?.length ?? 0})
            </h2>
            <div className="flex flex-col gap-2">
              {byStage.get(stage)?.map((lead) => (
                <div key={lead.id} className="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
                  <Link
                    to="/admin/leads/$leadId"
                    params={{ leadId: lead.id }}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    {lead.contactName}
                  </Link>
                  {lead.eventDateRequested && (
                    <p className="text-muted-foreground">{lead.eventDateRequested}</p>
                  )}
                  {lead.eventLocation && <p className="text-muted-foreground">{lead.eventLocation}</p>}
                  <Select
                    items={stageItems}
                    value={lead.stage}
                    onValueChange={(value) =>
                      value && updateStage.mutate({ id: lead.id, stage: value as LeadStage })
                    }
                  >
                    <SelectTrigger size="sm" className="mt-1 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_STAGES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {stageLabels[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {stage !== 'Booked' && stage !== 'Lost' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={convertLead.isPending}
                      onClick={() =>
                        convertLead.mutate(lead.id, {
                          onSuccess: (ev) =>
                            ev &&
                            router.navigate({ to: '/admin/events/$eventId', params: { eventId: ev.id } }),
                        })
                      }
                    >
                      Convert to event
                    </Button>
                  )}
                </div>
              ))}
              {byStage.get(stage)?.length === 0 && (
                <p className="text-xs text-muted-foreground">No leads</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
