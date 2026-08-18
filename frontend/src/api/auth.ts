import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { client } from './client'

export const meQueryOptions = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: async () => {
    const { data, error, response } = await client.GET('/api/auth/me')
    if (response.status === 401) return null
    if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    return data
  },
})

export function useLoginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const { error, response } = await client.POST('/api/auth/login', {
        body: credentials,
      })
      if (!response.ok) throw error ?? new Error('Login failed')
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
  })
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await client.POST('/api/auth/logout')
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
  })
}
