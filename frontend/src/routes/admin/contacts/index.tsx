import { createFileRoute, Link } from '@tanstack/react-router'
import { useContactsQuery } from '@/api/contacts'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const Route = createFileRoute('/admin/contacts/')({
  component: ContactsList,
})

function ContactsList() {
  const { data: contacts, isPending } = useContactsQuery()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contacts</h1>
        <Link to="/admin/contacts/new" className={buttonVariants()}>
          New contact
        </Link>
      </div>

      {isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : contacts?.length === 0 ? (
        <p className="text-muted-foreground">No contacts yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Organization</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts?.map((contact) => (
              <TableRow key={contact.id}>
                <TableCell>
                  <Link
                    to="/admin/contacts/$contactId"
                    params={{ contactId: contact.id }}
                    className="hover:underline"
                  >
                    {contact.firstName} {contact.lastName}
                  </Link>
                </TableCell>
                <TableCell>{contact.email ?? '—'}</TableCell>
                <TableCell>{contact.organizationName ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
