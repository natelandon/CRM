import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type Contact = components['schemas']['ContactDto']
export type SaveContactRequest = components['schemas']['SaveContactRequest']

export const contactsQueryOptions = queryOptions({
  queryKey: ['contacts'],
  queryFn: async () => {
    const { data, error, response } = await client.GET('/api/contacts')
    if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    return data
  },
})

export function contactQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['contacts', id],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/contacts/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function useContactsQuery() {
  return useQuery(contactsQueryOptions)
}

export function useCreateContactMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveContactRequest) => {
      const { data, error, response } = await client.POST('/api/contacts', { body })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contacts'], exact: true }),
  })
}

export function useUpdateContactMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveContactRequest) => {
      const { data, error, response } = await client.PUT('/api/contacts/{id}', {
        params: { path: { id } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['contacts'], exact: true })
      if (data) queryClient.setQueryData(['contacts', id], data)
    },
  })
}

export function useDeleteContactMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/contacts/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['contacts', id] })
      queryClient.invalidateQueries({ queryKey: ['contacts'], exact: true })
    },
  })
}
