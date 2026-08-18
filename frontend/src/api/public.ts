import { useMutation } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type SubmitInquiryRequest = components['schemas']['SubmitInquiryRequest']

export function useSubmitInquiryMutation() {
  return useMutation({
    mutationFn: async (body: SubmitInquiryRequest) => {
      const { error, response } = await client.POST('/api/public/inquiries', { body })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
    },
  })
}
