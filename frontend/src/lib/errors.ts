// Turns an API failure (ASP.NET ProblemDetails / ValidationProblemDetails, or a thrown Error)
// into a single human-readable line for display.
export function errorMessage(error: unknown): string {
  if (!error) return ''
  if (typeof error === 'string') return error
  if (typeof error === 'object') {
    const e = error as { errors?: Record<string, string[]>; detail?: string; title?: string; message?: string }
    if (e.errors) return Object.values(e.errors).flat().join(' ')
    if (e.detail) return e.detail
    if (e.message) return e.message
    if (e.title) return e.title
  }
  return 'Something went wrong.'
}
