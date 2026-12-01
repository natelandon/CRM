import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type Contract = components['schemas']['ContractDto']
export type ContractStatus = components['schemas']['ContractStatus']
export type SaveContractRequest = components['schemas']['SaveContractRequest']

export const CONTRACT_STATUSES: ContractStatus[] = ['Draft', 'Sent', 'Signed', 'Void']

export function contractsByEventQueryOptions(eventId: string) {
  return queryOptions({
    queryKey: ['contracts', 'byEvent', eventId],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/contracts', {
        params: { query: { eventId } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    // While a draft is being written in the background, poll until it's done.
    refetchInterval: (query) => (query.state.data?.some((c) => c.draftPending) ? 1500 : false),
  })
}

export function useGenerateDraftMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data, error, response } = await client.POST('/api/contracts/draft', {
        params: { query: { eventId } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contracts', 'byEvent', eventId], exact: true }),
  })
}

export function useRegenerateDraftMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error, response } = await client.POST('/api/contracts/{id}/regenerate', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contracts', 'byEvent', eventId], exact: true }),
  })
}

export function useContractsByEventQuery(eventId: string) {
  return useQuery(contractsByEventQueryOptions(eventId))
}

export function useCreateContractMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveContractRequest) => {
      const { data, error, response } = await client.POST('/api/contracts', {
        params: { query: { eventId } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contracts', 'byEvent', eventId], exact: true }),
  })
}

export function useUpdateContractMutation(eventId: string, id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveContractRequest) => {
      const { data, error, response } = await client.PUT('/api/contracts/{id}', {
        params: { path: { id } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contracts', 'byEvent', eventId], exact: true }),
  })
}

export function useDeleteContractMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/contracts/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contracts', 'byEvent', eventId], exact: true }),
  })
}
