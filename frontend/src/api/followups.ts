import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type FollowUp = components['schemas']['FollowUpDto']
export type CreateFollowUpRequest = components['schemas']['CreateFollowUpRequest']
export type UpdateFollowUpRequest = components['schemas']['UpdateFollowUpRequest']

/** Exactly what a task or note can hang off; used by the activity panels. */
export type ActivityTarget = { leadId?: string; eventId?: string; contactId?: string }

/** The API's request bodies take explicit nulls for the links that don't apply. */
export function targetLinks(target: ActivityTarget) {
  return {
    leadId: target.leadId ?? null,
    eventId: target.eventId ?? null,
    contactId: target.contactId ?? null,
  }
}

export const todayQueryOptions = queryOptions({
  queryKey: ['followups', 'today'],
  queryFn: async () => {
    const { data, error, response } = await client.GET('/api/followups/today')
    if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    return data
  },
})

export function followUpsForQueryOptions(target: ActivityTarget) {
  return queryOptions({
    queryKey: ['followups', 'for', target],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/followups', {
        params: { query: { ...target, includeCompleted: true } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function useTodayQuery() {
  return useQuery(todayQueryOptions)
}

export function useFollowUpsForQuery(target: ActivityTarget) {
  return useQuery(followUpsForQueryOptions(target))
}

// Every follow-up change can move a task between the Today view and any record's panel,
// so all mutations refresh the whole ['followups'] family.
function useInvalidateFollowUps() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['followups'] })
}

export function useCreateFollowUpMutation() {
  const invalidate = useInvalidateFollowUps()
  return useMutation({
    mutationFn: async (body: CreateFollowUpRequest) => {
      const { data, error, response } = await client.POST('/api/followups', { body })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: invalidate,
  })
}

export function useUpdateFollowUpMutation() {
  const invalidate = useInvalidateFollowUps()
  return useMutation({
    mutationFn: async ({ id, ...body }: UpdateFollowUpRequest & { id: string }) => {
      const { data, error, response } = await client.PUT('/api/followups/{id}', {
        params: { path: { id } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: invalidate,
  })
}

export function useSetFollowUpDoneMutation() {
  const invalidate = useInvalidateFollowUps()
  return useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const path = done ? '/api/followups/{id}/complete' : '/api/followups/{id}/reopen'
      const { data, error, response } = await client.POST(path, { params: { path: { id } } })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: invalidate,
  })
}

export function useDeleteFollowUpMutation() {
  const invalidate = useInvalidateFollowUps()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/followups/{id}', { params: { path: { id } } })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: invalidate,
  })
}
