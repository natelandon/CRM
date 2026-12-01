import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  CONTRACT_STATUSES,
  useContractsByEventQuery,
  useCreateContractMutation,
  useDeleteContractMutation,
  useGenerateDraftMutation,
  useRegenerateDraftMutation,
  useUpdateContractMutation,
  type Contract,
  type ContractStatus,
} from '@/api/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { errorMessage } from '@/lib/errors'

const statusItems = Object.fromEntries(CONTRACT_STATUSES.map((s) => [s, s]))

export function ContractsPanel({ eventId }: { eventId: string }) {
  const queryClient = useQueryClient()
  const { data: contracts, isPending } = useContractsByEventQuery(eventId)
  const createContract = useCreateContractMutation(eventId)
  const generateDraft = useGenerateDraftMutation(eventId)
  const [fileUrl, setFileUrl] = useState('')

  // When a background draft finishes, the server also adds a "Review contract draft" task,
  // so refresh follow-ups at that moment.
  const anyPending = contracts?.some((c) => c.draftPending) ?? false
  const wasPending = useRef(anyPending)
  useEffect(() => {
    if (wasPending.current && !anyPending) queryClient.invalidateQueries({ queryKey: ['followups'] })
    wasPending.current = anyPending
  }, [anyPending, queryClient])

  return (
    <section className="flex flex-col gap-3" aria-labelledby="contracts-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="contracts-heading" className="text-lg font-medium">
          Contracts
        </h2>
        <Button variant="outline" size="sm" disabled={generateDraft.isPending} onClick={() => generateDraft.mutate()}>
          Generate contract draft
        </Button>
      </div>
      {generateDraft.error && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(generateDraft.error)}
        </p>
      )}
      {isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : contracts?.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No contracts yet. A draft is created automatically when this event is confirmed.
        </p>
      ) : (
        contracts?.map((c) => <ContractCard key={c.id} eventId={eventId} contract={c} />)
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          createContract.mutate(
            { status: 'Draft', fileUrl: fileUrl || null, terms: null },
            { onSuccess: () => setFileUrl('') },
          )
        }}
      >
        <Input
          aria-label="Contract file URL"
          placeholder="Or link a contract file (URL)"
          value={fileUrl}
          onChange={(e) => setFileUrl(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" variant="outline" disabled={createContract.isPending}>
          Add contract
        </Button>
      </form>
    </section>
  )
}

function ContractCard({ eventId, contract }: { eventId: string; contract: Contract }) {
  const updateContract = useUpdateContractMutation(eventId, contract.id)
  const deleteContract = useDeleteContractMutation(eventId)
  const regenerate = useRegenerateDraftMutation(eventId)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const error = updateContract.error ?? regenerate.error ?? deleteContract.error
  const reviewNotes = contract.reviewNotes?.split('\n').filter(Boolean) ?? []

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex-1 font-medium">
          {contract.isGeneratedDraft ? (
            'Speaking agreement'
          ) : contract.fileUrl ? (
            <a href={contract.fileUrl} target="_blank" rel="noreferrer" className="hover:underline">
              {contract.fileUrl}
            </a>
          ) : (
            <span className="text-muted-foreground">No file linked</span>
          )}
        </span>
        {contract.isGeneratedDraft && !contract.draftPending && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {contract.aiTailored ? 'AI-tailored draft' : 'Standard clauses'}
          </span>
        )}
        {contract.draftPending ? (
          <span role="status" className="text-muted-foreground">
            Drafting…
          </span>
        ) : (
          <Select
            items={statusItems}
            value={contract.status}
            onValueChange={(v) =>
              v &&
              updateContract.mutate({ status: v as ContractStatus, fileUrl: contract.fileUrl, terms: contract.terms })
            }
          >
            <SelectTrigger size="sm" aria-label="Contract status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONTRACT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={contract.draftPending}
          onClick={() => deleteContract.mutate(contract.id)}
        >
          Delete
        </Button>
      </div>

      {reviewNotes.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          <p className="font-medium">Check before sending</p>
          <ul className="ml-4 list-disc">
            {reviewNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {contract.terms && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? 'Hide draft' : 'View draft'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(contract.terms ?? '')
              setCopied(true)
              setTimeout(() => setCopied(false), 2000)
            }}
          >
            {copied ? 'Copied' : 'Copy text'}
          </Button>
          {contract.isGeneratedDraft && contract.status === 'Draft' && (
            <Button
              variant="outline"
              size="sm"
              disabled={regenerate.isPending || contract.draftPending}
              onClick={() => regenerate.mutate(contract.id)}
            >
              Regenerate draft
            </Button>
          )}
        </div>
      )}

      {open && contract.terms && (
        <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 font-sans text-sm leading-relaxed">
          {contract.terms}
        </pre>
      )}

      {error && (
        <p role="alert" className="text-destructive">
          {errorMessage(error)}
        </p>
      )}
    </div>
  )
}
