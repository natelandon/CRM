import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useSubmitInquiryMutation } from '@/api/public'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export const Route = createFileRoute('/contact')({
  component: ContactPage,
})

function ContactPage() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [eventDateRequested, setEventDateRequested] = useState('')
  const [eventLocation, setEventLocation] = useState('')
  const [budget, setBudget] = useState('')
  const [message, setMessage] = useState('')
  // Honeypot: left blank by real visitors, invisible on screen.
  const [website, setWebsite] = useState('')

  const submitInquiry = useSubmitInquiryMutation()

  if (submitInquiry.isSuccess) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-2 text-center">
        <h1 className="text-2xl font-semibold">Thanks for reaching out!</h1>
        <p className="text-muted-foreground">We&apos;ll be in touch soon.</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 py-12">
      <form
        className="flex w-full max-w-md flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          submitInquiry.mutate({
            firstName,
            lastName,
            email,
            phone: phone || null,
            organizationName: organizationName || null,
            eventDateRequested: eventDateRequested || null,
            eventLocation: eventLocation || null,
            budget: budget ? Number(budget) : null,
            message: message || null,
            website: website || null,
          })
        }}
      >
        <h1 className="mb-2 text-2xl font-semibold">Book a talk</h1>

        <div
          className="absolute -left-full"
          aria-hidden="true"
        >
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="flex gap-3">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="firstName">First name</Label>
            <Input
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="lastName">Last name</Label>
            <Input
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="organizationName">Organization</Label>
          <Input
            id="organizationName"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="eventDateRequested">Event date</Label>
            <Input
              id="eventDateRequested"
              type="date"
              value={eventDateRequested}
              onChange={(e) => setEventDateRequested(e.target.value)}
            />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="budget">Budget (USD)</Label>
            <Input
              id="budget"
              type="number"
              min="0"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="eventLocation">Event location</Label>
          <Input
            id="eventLocation"
            value={eventLocation}
            onChange={(e) => setEventLocation(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="message">Tell us about your event</Label>
          <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <Button type="submit" disabled={submitInquiry.isPending}>
          {submitInquiry.isPending ? 'Sending…' : 'Submit inquiry'}
        </Button>
        {submitInquiry.isError && (
          <p className="text-sm text-destructive">
            Something went wrong. Please try again in a moment.
          </p>
        )}
      </form>
    </div>
  )
}