import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'
import { targetLinks, type ActivityTarget } from './followups'

export type Note = components['schemas']['NoteDto']

export function notesForQueryOptions(target: ActivityTarget) {
  return queryOptions({
    queryKey: ['notes', target],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/notes', { params: { query: target } })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function useNotesForQuery(target: ActivityTarget) {
  return useQuery(notesForQueryOptions(target))
}

export function useCreateNoteMutation(target: ActivityTarget) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: string) => {
      const { data, error, response } = await client.POST('/api/notes', { body: { body, ...targetLinks(target) } })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notes', target] }),
  })
}

export function useDeleteNoteMutation(target: ActivityTarget) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await client.DELETE('/api/notes/{id}', { params: { path: { id } } })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notes', target] }),
  })
}
