import { useState } from 'react'
import type { SaveContactRequest } from '@/api/contacts'
import { useOrganizationsQuery } from '@/api/organizations'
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

const NO_ORGANIZATION = 'none'

export function ContactForm({
  defaultValues,
  onSubmit,
  submitLabel,
  isSubmitting,
}: {
  defaultValues?: Partial<SaveContactRequest>
  onSubmit: (values: SaveContactRequest) => void
  submitLabel: string
  isSubmitting?: boolean
}) {
  const { data: organizations } = useOrganizationsQuery()
  const organizationItems = {
    [NO_ORGANIZATION]: 'None',
    ...Object.fromEntries((organizations ?? []).map((org) => [org.id, org.name])),
  }
  const [firstName, setFirstName] = useState(defaultValues?.firstName ?? '')
  const [lastName, setLastName] = useState(defaultValues?.lastName ?? '')
  const [email, setEmail] = useState(defaultValues?.email ?? '')
  const [phone, setPhone] = useState(defaultValues?.phone ?? '')
  const [title, setTitle] = useState(defaultValues?.title ?? '')
  const [notes, setNotes] = useState(defaultValues?.notes ?? '')
  const [organizationId, setOrganizationId] = useState(
    defaultValues?.organizationId ?? NO_ORGANIZATION,
  )

  return (
    <form
      className="flex max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({
          firstName,
          lastName,
          email: email || null,
          phone: phone || null,
          title: title || null,
          notes: notes || null,
          organizationId: organizationId === NO_ORGANIZATION ? null : organizationId,
        })
      }}
    >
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
        <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Organization</Label>
        <Select
          items={organizationItems}
          value={organizationId ?? NO_ORGANIZATION}
          onValueChange={(value) => setOrganizationId(value ?? NO_ORGANIZATION)}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="None" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_ORGANIZATION}>None</SelectItem>
            {organizations?.map((org) => (
              <SelectItem key={org.id} value={org.id}>
                {org.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
