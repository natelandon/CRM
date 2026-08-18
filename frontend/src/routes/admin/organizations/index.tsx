import { createFileRoute, Link } from '@tanstack/react-router'
import { useOrganizationsQuery } from '@/api/organizations'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const Route = createFileRoute('/admin/organizations/')({
  component: OrganizationsList,
})

function OrganizationsList() {
  const { data: organizations, isPending } = useOrganizationsQuery()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Organizations</h1>
        <Link to="/admin/organizations/new" className={buttonVariants()}>
          New organization
        </Link>
      </div>

      {isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : organizations?.length === 0 ? (
        <p className="text-muted-foreground">No organizations yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Website</TableHead>
              <TableHead>Industry</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {organizations?.map((org) => (
              <TableRow key={org.id} className="cursor-pointer">
                <TableCell>
                  <Link
                    to="/admin/organizations/$organizationId"
                    params={{ organizationId: org.id }}
                    className="hover:underline"
                  >
                    {org.name}
                  </Link>
                </TableCell>
                <TableCell>{org.website ?? '—'}</TableCell>
                <TableCell>{org.industry ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
