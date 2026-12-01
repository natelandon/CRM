import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type Event = components['schemas']['EventDto']
export type EventStatus = components['schemas']['EventStatus']
export type SaveEventRequest = components['schemas']['SaveEventRequest']

export const EVENT_STATUSES: EventStatus[] = ['Tentative', 'Confirmed', 'Completed', 'Cancelled']

export const eventsQueryOptions = queryOptions({
  queryKey: ['events'],
  queryFn: async () => {
    const { data, error, response } = await client.GET('/api/events')
    if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    return data
  },
})

export function eventQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['events', id],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/events/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function useEventsQuery() {
  return useQuery(eventsQueryOptions)
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveEventRequest) => {
      const { data, error, response } = await client.POST('/api/events', { body })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'], exact: true }),
  })
}

export function useUpdateEventMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveEventRequest) => {
      const { data, error, response } = await client.PUT('/api/events/{id}', {
        params: { path: { id } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['events'], exact: true })
      if (data) queryClient.setQueryData(['events', id], data)
      // Confirming an event can create a contract draft, and dates drive automatic follow-ups.
      queryClient.invalidateQueries({ queryKey: ['contracts', 'byEvent', id], exact: true })
      queryClient.invalidateQueries({ queryKey: ['followups'] })
    },
  })
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/events/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['events', id] })
      queryClient.invalidateQueries({ queryKey: ['events'], exact: true })
    },
  })
}

export function useConvertLeadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (leadId: string) => {
      const { data, error, response } = await client.POST('/api/leads/{id}/convert', {
        params: { path: { id: leadId } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'], exact: true })
      queryClient.invalidateQueries({ queryKey: ['events'], exact: true })
    },
  })
}
