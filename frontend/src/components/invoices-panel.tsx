import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useCreateInvoiceMutation, useInvoicesByEventQuery } from '@/api/invoices'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/errors'

export function InvoicesPanel({ eventId }: { eventId: string }) {
  const { data: invoices, isPending } = useInvoicesByEventQuery(eventId)
  const createInvoice = useCreateInvoiceMutation(eventId)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [amountDue, setAmountDue] = useState('')

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">Invoices</h2>
      {isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        invoices?.map((inv) => (
          <Link
            key={inv.id}
            to="/admin/invoices/$invoiceId"
            params={{ invoiceId: inv.id }}
            className="flex items-center justify-between rounded-lg border p-2 text-sm hover:bg-muted/50"
          >
            <span>{inv.invoiceNumber}</span>
            <span className="text-muted-foreground">
              {inv.status} · ${inv.amountPaid.toLocaleString()} / ${inv.amountDue.toLocaleString()}
            </span>
          </Link>
        ))
      )}
      {createInvoice.error && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(createInvoice.error)}
        </p>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          createInvoice.mutate(
            {
              invoiceNumber,
              amountDue: Number(amountDue),
              currency: 'USD',
              status: 'Draft',
              dueDate: null,
              notes: null,
            },
            {
              onSuccess: () => {
                setInvoiceNumber('')
                setAmountDue('')
              },
            },
          )
        }}
      >
        <Input
          placeholder="Invoice #"
          value={invoiceNumber}
          onChange={(e) => setInvoiceNumber(e.target.value)}
          required
        />
        <Input
          placeholder="Amount due"
          type="number"
          min="0"
          value={amountDue}
          onChange={(e) => setAmountDue(e.target.value)}
          required
        />
        <Button type="submit" variant="outline" disabled={createInvoice.isPending}>
          Add invoice
        </Button>
      </form>
    </div>
  )
}
