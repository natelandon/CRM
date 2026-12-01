import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { client } from './client'
import type { components } from './schema'

export type Invoice = components['schemas']['InvoiceDto']
export type InvoiceStatus = components['schemas']['InvoiceStatus']
export type SaveInvoiceRequest = components['schemas']['SaveInvoiceRequest']
export type NatureOfPayment = NonNullable<components['schemas']['NullableOfNatureOfPayment']>
export type RecordPaymentRequest = components['schemas']['RecordPaymentRequest']

export const NATURE_OF_PAYMENT_LABELS: Record<NatureOfPayment, string> = {
  SpeakerFeeNonAccredited: 'Speaker fee (non-accredited program)',
  SpeakerFeeAccreditedCe: 'Speaker fee (accredited CE program)',
  Honoraria: 'Honoraria',
  ConsultingFee: 'Consulting fee',
  TravelAndLodging: 'Travel and lodging',
  FoodAndBeverage: 'Food and beverage',
  Other: 'Other',
}

export const INVOICE_STATUSES: InvoiceStatus[] = ['Draft', 'Sent', 'PartiallyPaid', 'Paid', 'Void']

export function invoicesByEventQueryOptions(eventId: string) {
  return queryOptions({
    queryKey: ['invoices', 'byEvent', eventId],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/invoices', {
        params: { query: { eventId } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function invoiceQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['invoices', id],
    queryFn: async () => {
      const { data, error, response } = await client.GET('/api/invoices/{id}', {
        params: { path: { id } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
  })
}

export function useInvoicesByEventQuery(eventId: string) {
  return useQuery(invoicesByEventQueryOptions(eventId))
}

export function useCreateInvoiceMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveInvoiceRequest) => {
      const { data, error, response } = await client.POST('/api/invoices', {
        params: { query: { eventId } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['invoices', 'byEvent', eventId], exact: true }),
  })
}

export function useUpdateInvoiceMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveInvoiceRequest) => {
      const { data, error, response } = await client.PUT('/api/invoices/{id}', {
        params: { path: { id } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices', id], exact: true })
      if (data) {
        queryClient.invalidateQueries({
          queryKey: ['invoices', 'byEvent', data.eventId],
          exact: true,
        })
      }
    },
  })
}

export function useRecordPaymentMutation(invoiceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: RecordPaymentRequest) => {
      const { data, error, response } = await client.POST('/api/invoices/{id}/payments', {
        params: { path: { id: invoiceId } },
        body,
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices', invoiceId], exact: true })
      if (data) {
        queryClient.invalidateQueries({
          queryKey: ['invoices', 'byEvent', data.eventId],
          exact: true,
        })
      }
    },
  })
}

export function useDeletePaymentMutation(invoiceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (paymentId: string) => {
      const { data, error, response } = await client.DELETE('/api/invoices/{id}/payments/{paymentId}', {
        params: { path: { id: invoiceId, paymentId } },
      })
      if (!response.ok) throw error ?? new Error(`Request failed: ${response.status}`)
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices', invoiceId], exact: true })
      if (data) {
        queryClient.invalidateQueries({
          queryKey: ['invoices', 'byEvent', data.eventId],
          exact: true,
        })
      }
    },
  })
}
