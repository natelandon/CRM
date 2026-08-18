import { useState } from 'react'
import type { SaveOrganizationRequest } from '@/api/organizations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function OrganizationForm({
  defaultValues,
  onSubmit,
  submitLabel,
  isSubmitting,
}: {
  defaultValues?: Partial<SaveOrganizationRequest>
  onSubmit: (values: SaveOrganizationRequest) => void
  submitLabel: string
  isSubmitting?: boolean
}) {
  const [name, setName] = useState(defaultValues?.name ?? '')
  const [website, setWebsite] = useState(defaultValues?.website ?? '')
  const [industry, setIndustry] = useState(defaultValues?.industry ?? '')
  const [notes, setNotes] = useState(defaultValues?.notes ?? '')

  return (
    <form
      className="flex max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({
          name,
          website: website || null,
          industry: industry || null,
          notes: notes || null,
        })
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Name</Label>
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="website">Website</Label>
        <Input id="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="industry">Industry</Label>
        <Input id="industry" value={industry} onChange={(e) => setIndustry(e.target.value)} />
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
