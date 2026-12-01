import { useState } from 'react'
import { EVENT_STATUSES, type EventStatus, type SaveEventRequest } from '@/api/events'
import { useContactsQuery } from '@/api/contacts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const statusItems = Object.fromEntries(EVENT_STATUSES.map((s) => [s, s]))

export function EventForm({
  defaultValues,
  submitLabel,
  isSubmitting,
  onSubmit,
  lockContact,
}: {
  defaultValues?: Partial<SaveEventRequest> & { contactName?: string }
  submitLabel: string
  isSubmitting?: boolean
  onSubmit: (values: SaveEventRequest) => void
  /** When converting from a lead, the contact is already fixed. */
  lockContact?: boolean
}) {
  const { data: contacts } = useContactsQuery()
  const [contactId, setContactId] = useState(defaultValues?.contactId ?? '')
  const [title, setTitle] = useState(defaultValues?.title ?? '')
  const [eventDate, setEventDate] = useState(defaultValues?.eventDate ?? '')
  const [venue, setVenue] = useState(defaultValues?.venue ?? '')
  const [location, setLocation] = useState(defaultValues?.location ?? '')
  const [fee, setFee] = useState(defaultValues?.fee?.toString() ?? '')
  const [status, setStatus] = useState<EventStatus>(defaultValues?.status ?? 'Tentative')
  const [notes, setNotes] = useState(defaultValues?.notes ?? '')
  const [fmvNotes, setFmvNotes] = useState(defaultValues?.fairMarketValueNotes ?? '')
  const [reportable, setReportable] = useState(defaultValues?.openPaymentsReportable ?? false)
  const [payerName, setPayerName] = useState(defaultValues?.reportingPayerName ?? '')
  const [sponsored, setSponsored] = useState(defaultValues?.isSponsored ?? false)
  const [sponsorName, setSponsorName] = useState(defaultValues?.sponsorName ?? '')
  const [contractNotes, setContractNotes] = useState(defaultValues?.contractNotes ?? '')

  const contactItems = Object.fromEntries(
    (contacts ?? []).map((c) => [c.id, `${c.firstName} ${c.lastName}`]),
  )

  return (
    <form
      className="flex max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({
          contactId,
          title,
          eventDate: eventDate || null,
          venue: venue || null,
          location: location || null,
          fee: fee ? Number(fee) : null,
          status,
          notes: notes || null,
          fairMarketValueNotes: fmvNotes || null,
          openPaymentsReportable: reportable,
          reportingPayerName: reportable ? payerName || null : null,
          isSponsored: sponsored,
          sponsorName: sponsored ? sponsorName || null : null,
          contractNotes: contractNotes || null,
        })
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label>Contact</Label>
        {lockContact ? (
          <Input value={defaultValues?.contactName ?? ''} disabled />
        ) : (
          <Select items={contactItems} value={contactId} onValueChange={(v) => v && setContactId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a contact" />
            </SelectTrigger>
            <SelectContent>
              {contacts?.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="eventDate">Event date</Label>
          <Input
            id="eventDate"
            type="date"
            value={eventDate ?? ''}
            onChange={(e) => setEventDate(e.target.value)}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="fee">Fee (USD)</Label>
          <Input id="fee" type="number" min="0" value={fee} onChange={(e) => setFee(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="venue">Venue</Label>
        <Input id="venue" value={venue ?? ''} onChange={(e) => setVenue(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="location">Location</Label>
        <Input id="location" value={location ?? ''} onChange={(e) => setLocation(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Status</Label>
        <Select items={statusItems} value={status} onValueChange={(v) => v && setStatus(v as EventStatus)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EVENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" value={notes ?? ''} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <fieldset className="flex flex-col gap-3 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Booking &amp; contract</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={sponsored}
            onChange={(e) => setSponsored(e.target.checked)}
          />
          Sponsored engagement (the sponsor provides the contract)
        </label>
        {sponsored && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sponsorName">Sponsor</Label>
            <Input
              id="sponsorName"
              value={sponsorName ?? ''}
              onChange={(e) => setSponsorName(e.target.value)}
              required
            />
          </div>
        )}
        {!sponsored && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="contractNotes">Contract notes</Label>
            <Textarea
              id="contractNotes"
              aria-describedby="contractNotesHint"
              placeholder="e.g. Virtual event, two 45-minute sessions, client wants to record for internal training"
              value={contractNotes ?? ''}
              onChange={(e) => setContractNotes(e.target.value)}
            />
            <p id="contractNotesHint" className="text-xs text-muted-foreground">
              Used to tailor the contract draft when this event is confirmed. These notes are sent to the AI service, so
              leave out names and private details.
            </p>
          </div>
        )}
      </fieldset>
      <fieldset className="flex flex-col gap-3 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Compliance</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fmvNotes">Fair-market-value notes</Label>
          <Textarea
            id="fmvNotes"
            placeholder="How the fee was set, e.g. hourly rate × prep + delivery time, speaker tier"
            value={fmvNotes ?? ''}
            onChange={(e) => setFmvNotes(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={reportable}
            onChange={(e) => setReportable(e.target.checked)}
          />
          Reportable to CMS Open Payments (paid by a pharma or device company)
        </label>
        {reportable && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="payerName">Reporting company</Label>
            <Input
              id="payerName"
              placeholder="The manufacturer that pays you and reports the payment"
              value={payerName ?? ''}
              onChange={(e) => setPayerName(e.target.value)}
              required
            />
          </div>
        )}
      </fieldset>
      <Button type="submit" disabled={isSubmitting || !contactId}>
        {submitLabel}
      </Button>
    </form>
  )
}
