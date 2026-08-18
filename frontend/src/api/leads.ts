import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type Lead = components['schemas']['LeadDto']
export type LeadStage = components['schemas']['LeadStage']

export const LEAD_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'ProposalSent',
  'Negotiating',
  'Booked',
  'Lost',
]

export const leadsQueryOptions = queryOptions({
  queryKey: ['leads'],
  queryFn: async () => {
    const { data, error, response } = await client.GET('/api/leads')
    if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    return data
  },
})

export function useLeadsQuery() {
  return useQuery(leadsQueryOptions)
}

export function useUpdateLeadStageMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      stage,
      lostReason,
    }: {
      id: string
      stage: LeadStage
      lostReason?: string | null
    }) => {
      const { data, error, response } = await client.PUT('/api/leads/{id}/stage', {
        params: { path: { id } },
        body: { stage, lostReason: lostReason ?? null },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads'], exact: true }),
  })
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/leads/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads'], exact: true }),
  })
}
