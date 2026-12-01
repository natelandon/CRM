import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import {
  INVOICE_STATUSES,
  NATURE_OF_PAYMENT_LABELS,
  invoiceQueryOptions,
  useDeletePaymentMutation,
  useRecordPaymentMutation,
  useUpdateInvoiceMutation,
  type Invoice,
  type InvoiceStatus,
  type NatureOfPayment,
} from '@/api/invoices'
import { errorMessage } from '@/lib/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const statusItems = Object.fromEntries(INVOICE_STATUSES.map((s) => [s, s]))
const NONE = 'none'
const natureItems = { [NONE]: 'Not reportable / not set', ...NATURE_OF_PAYMENT_LABELS }

// The PUT replaces every field, so start from the current invoice and override only what changed.
function toSaveRequest(invoice: Invoice) {
  return {
    invoiceNumber: invoice.invoiceNumber,
    amountDue: invoice.amountDue,
    currency: invoice.currency,
    status: invoice.status,
    dueDate: invoice.dueDate,
    notes: invoice.notes,
    natureOfPayment: invoice.natureOfPayment,
  }
}

export const Route = createFileRoute('/admin/invoices/$invoiceId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(invoiceQueryOptions(params.invoiceId)),
  component: InvoiceDetail,
})

function InvoiceDetail() {
  const { invoiceId } = Route.useParams()
  const { data: invoice } = useSuspenseQuery(invoiceQueryOptions(invoiceId))
  const updateInvoice = useUpdateInvoiceMutation(invoiceId)
  const recordPayment = useRecordPaymentMutation(invoiceId)
  const deletePayment = useDeletePaymentMutation(invoiceId)

  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')

  if (!invoice) return <p className="text-muted-foreground">Not found.</p>

  return (
    <div className="flex max-w-lg flex-col gap-6">
      <div>
        <Link to="/admin/events/$eventId" params={{ eventId: invoice.eventId }} className="text-sm hover:underline">
          &larr; Back to event
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">{invoice.invoiceNumber}</h1>
      </div>

      <div className="flex items-center gap-3">
        <Label>Status</Label>
        <Select
          items={statusItems}
          value={invoice.status}
          onValueChange={(v) =>
            v &&
            updateInvoice.mutate({ ...toSaveRequest(invoice), status: v as InvoiceStatus })
          }
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {INVOICE_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <Label>Open Payments category</Label>
        <Select
          items={natureItems}
          value={invoice.natureOfPayment ?? NONE}
          onValueChange={(v) =>
            v &&
            updateInvoice.mutate({
              ...toSaveRequest(invoice),
              natureOfPayment: v === NONE ? null : (v as NatureOfPayment),
            })
          }
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(natureItems).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(updateInvoice.error || recordPayment.error || deletePayment.error) && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(updateInvoice.error ?? recordPayment.error ?? deletePayment.error)}
        </p>
      )}

      <p className="text-lg">
        ${invoice.amountPaid.toLocaleString()} paid of ${invoice.amountDue.toLocaleString()}{' '}
        {invoice.currency}
      </p>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Payments</h2>
        {invoice.payments.length === 0 && (
          <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
        )}
        {invoice.payments.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-lg border p-2 text-sm">
            <div>
              <p>
                ${p.amount.toLocaleString()} {p.currency} — {p.method}
              </p>
              {p.notes && <p className="text-muted-foreground">{p.notes}</p>}
            </div>
            <Button variant="ghost" size="sm" onClick={() => deletePayment.mutate(p.id)}>
              Remove
            </Button>
          </div>
        ))}
      </div>

      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          recordPayment.mutate(
            { amount: Number(amount), paidAt: null, notes: notes || null },
            {
              onSuccess: () => {
                setAmount('')
                setNotes('')
              },
            },
          )
        }}
      >
        <Input
          placeholder="Amount"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <Input placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button type="submit" disabled={recordPayment.isPending}>
          Record payment
        </Button>
      </form>
    </div>
  )
}
