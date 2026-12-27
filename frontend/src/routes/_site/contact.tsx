import { useState } from 'react'
import { createFileRoute, useHydrated } from '@tanstack/react-router'
import { useSubmitInquiryMutation } from '@/api/public'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { pageHead, pages } from '@/site/seo'

export const Route = createFileRoute('/_site/contact')({
  component: ContactPage,
  head: () => pageHead(pages.contact),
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
  // The page shows before its code has loaded. Text typed before then would be lost, so the form
  // can't be used until it's ready.
  const ready = useHydrated()

  if (submitInquiry.isSuccess) {
    return (
      <div role="status" className="mx-auto max-w-2xl px-6 pt-24">
        <h1 className="text-4xl font-extrabold tracking-tight">Your inquiry is in.</h1>
        <p className="mt-4 text-stone">I&apos;ll reply by email with my availability and a quote.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-6 pt-16 md:grid-cols-[1fr_1.1fr]">
      <div>
        <h1 className="text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">Book me</h1>
        <div className="mt-6 flex max-w-md flex-col gap-4 text-stone">
          <p>
            Tell me about your event: who&apos;s in the audience, the date, and whether it&apos;s in person or
            virtual.
          </p>
          <p>
            My fee depends on the format, length and travel. I&apos;ll reply by email with my availability and a quote.
          </p>
        </div>
      </div>
      <form
        className="flex w-full flex-col gap-4"
        inert={!ready}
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
          <Label htmlFor="phone">Phone (optional)</Label>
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
            <Label htmlFor="budget">Budget, if known (USD)</Label>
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
          <Label htmlFor="message">About your event</Label>
          <Textarea
            id="message"
            rows={5}
            placeholder="Audience, number of attendees, in person or virtual, and which talk interests you"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        <Button type="submit" size="lg" className="mt-2 h-12 text-base" disabled={submitInquiry.isPending}>
          {submitInquiry.isPending ? 'Sending…' : 'Send inquiry'}
        </Button>
        {submitInquiry.isError && (
          <p role="alert" className="text-[0.95rem] text-destructive">
            The inquiry didn&apos;t send. Check your connection and try again.
          </p>
        )}
      </form>
    </div>
  )
}