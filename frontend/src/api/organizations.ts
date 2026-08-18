import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type Organization = components['schemas']['OrganizationDto']
export type SaveOrganizationRequest = components['schemas']['SaveOrganizationRequest']

export const organizationsQueryOptions = queryOptions({
  queryKey: ['organizations'],
  queryFn: async () => {
    const { data, error, response } = await client.GET('/api/organizations')
    if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    return data
  },
})

export function organizationQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['organizations', id],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/organizations/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function useOrganizationsQuery() {
  return useQuery(organizationsQueryOptions)
}

export function useCreateOrganizationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveOrganizationRequest) => {
      const { data, error, response } = await client.POST('/api/organizations', { body })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['organizations'], exact: true }),
  })
}

export function useUpdateOrganizationMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveOrganizationRequest) => {
      const { data, error, response } = await client.PUT('/api/organizations/{id}', {
        params: { path: { id } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['organizations'], exact: true })
      if (data) queryClient.setQueryData(['organizations', id], data)
    },
  })
}

export function useDeleteOrganizationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/organizations/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['organizations', id] })
      queryClient.invalidateQueries({ queryKey: ['organizations'], exact: true })
    },
  })
}
