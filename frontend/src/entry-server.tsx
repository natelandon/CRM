// Used only at build time, by scripts/prerender.mjs.
import { renderToString } from 'react-dom/server'
import { QueryClient } from '@tanstack/react-query'
import { createMemoryHistory } from '@tanstack/react-router'
import { App } from './app'
import { createAppRouter } from './router'
import { pages } from './site/seo'

export const paths = Object.values(pages).map((page) => page.path)

export async function render(path: string) {
  const queryClient = new QueryClient()
  const router = createAppRouter(queryClient, createMemoryHistory({ initialEntries: [path] }))
  await router.load()
  return renderToString(<App router={router} queryClient={queryClient} />)
}
