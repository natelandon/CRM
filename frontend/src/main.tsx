import { createRoot, hydrateRoot } from 'react-dom/client'
import { QueryClient } from '@tanstack/react-query'
import { App } from './app'
import { createAppRouter } from './router'
import './index.css'

const queryClient = new QueryClient()
const router = createAppRouter(queryClient)
const app = <App router={router} queryClient={queryClient} />
const root = document.getElementById('root')!

// Public pages arrive as finished HTML (see scripts/prerender.mjs), which React takes over in place.
// Admin pages and the dev server start from an empty root.
const prerenderedPath = root.dataset.prerendered
const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'

if (prerenderedPath === currentPath || prerenderedPath === '404') {
  // Tells the router the HTML came from the server, so it renders the same markup.
  router.ssr = { manifest: undefined }
  // Load this page's code first; otherwise React would find a blank where the page already is.
  await router.load()
  hydrateRoot(root, app)
} else {
  root.replaceChildren()
  createRoot(root).render(app)
}
