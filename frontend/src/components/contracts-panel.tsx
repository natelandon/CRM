import { useState } from 'react'
import {
  CONTRACT_STATUSES,
  useContractsByEventQuery,
  useCreateContractMutation,
  useDeleteContractMutation,
  useUpdateContractMutation,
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

const statusItems = Object.fromEntries(CONTRACT_STATUSES.map((s) => [s, s]))

export function ContractsPanel({ eventId }: { eventId: string }) {
  const { data: contracts, isPending } = useContractsByEventQuery(eventId)
  const createContract = useCreateContractMutation(eventId)
  const [fileUrl, setFileUrl] = useState('')

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">Contracts</h2>
      {isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        contracts?.map((c) => <ContractRow key={c.id} eventId={eventId} contract={c} />)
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
          placeholder="Contract file URL (optional)"
          value={fileUrl}
          onChange={(e) => setFileUrl(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" variant="outline" disabled={createContract.isPending}>
          Add contract
        </Button>
      </form>
    </div>
  )
}

function ContractRow({
  eventId,
  contract,
}: {
  eventId: string
  contract: { id: string; status: ContractStatus; fileUrl: string | null }
}) {
  const updateContract = useUpdateContractMutation(eventId, contract.id)
  const deleteContract = useDeleteContractMutation(eventId)

  return (
    <div className="flex items-center gap-2 rounded-lg border p-2 text-sm">
      {contract.fileUrl ? (
        <a href={contract.fileUrl} target="_blank" rel="noreferrer" className="flex-1 truncate hover:underline">
          {contract.fileUrl}
        </a>
      ) : (
        <span className="flex-1 text-muted-foreground">No file linked</span>
      )}
      <Select
        items={statusItems}
        value={contract.status}
        onValueChange={(v) =>
          v && updateContract.mutate({ status: v as ContractStatus, fileUrl: contract.fileUrl, terms: null })
        }
      >
        <SelectTrigger size="sm">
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
      <Button
        variant="ghost"
        size="sm"
        onClick={() => deleteContract.mutate(contract.id)}
      >
        Delete
      </Button>
    </div>
  )
}
