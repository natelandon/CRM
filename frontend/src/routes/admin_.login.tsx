import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useLoginMutation } from '@/api/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const Route = createFileRoute('/admin_/login')({
  component: LoginPage,
  head: () => ({ meta: [{ title: 'Admin login | Nate Landon' }] }),
})

function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useLoginMutation()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    login.mutate(
      { email, password },
      { onSuccess: () => router.navigate({ to: '/admin' }) },
    )
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <form onSubmit={handleSubmit} className="flex w-72 flex-col gap-3">
        <h1 className="mb-2 text-xl font-semibold">Admin login</h1>
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
        {login.isError && (
          <p className="text-sm text-destructive">Invalid email or password.</p>
        )}
      </form>
    </div>
  )
}
