import { DurableObject } from 'cloudflare:workers'

const PORT = 8080
// Keep the API warm for 15 minutes after the last request, then let it sleep (saves cost).
const IDLE_MS = 15 * 60 * 1000

export interface Env {
  ASSETS: Fetcher
  SPEAKER_API: DurableObjectNamespace<SpeakerApi>
  DATABASE_URL: string
  DATABASE_URL_UNPOOLED: string
  ADMIN_EMAIL: string
  ADMIN_PASSWORD: string
  ANTHROPIC_API_KEY?: string
}

/**
 * Runs the .NET API container. There's a single instance ("api"), which keeps the
 * in-memory rate limiter and the contract-drafting queue consistent.
 */
export class SpeakerApi extends DurableObject<Env> {
  private starting: Promise<void> | null = null

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    if (ctx.container?.running) {
      void ctx.container.setInactivityTimeout(IDLE_MS)
    }
  }

  async fetch(request: Request): Promise<Response> {
    this.starting ??= this.startAndWaitForPort().finally(() => {
      this.starting = null
    })
    await this.starting

    const url = new URL(request.url)
    url.protocol = 'http:'
    url.host = 'container'
    const forwarded = new Request(url, request)
    forwarded.headers.delete('host')
    // Tell ASP.NET the visitor used HTTPS (Cloudflare terminated TLS).
    forwarded.headers.set('X-Forwarded-Proto', 'https')
    return this.ctx.container!.getTcpPort(PORT).fetch(forwarded)
  }

  private async startAndWaitForPort(): Promise<void> {
    const container = this.ctx.container!
    if (!container.running) {
      container.start({
        image: container.images.base,
        // 1 GiB: the 256 MiB "lite" size is too small for ASP.NET Core with EF Core.
        instance: 'basic',
        // Needed to reach the Neon Postgres database and the Anthropic API.
        enableInternet: true,
        env: {
          ASPNETCORE_ENVIRONMENT: 'Production',
          ASPNETCORE_URLS: `http://0.0.0.0:${PORT}`,
          // Neon URLs, exactly as `neon env pull` writes them: pooled for app traffic,
          // direct for migrations. The API converts them (see DatabaseConnection.cs).
          DATABASE_URL: this.env.DATABASE_URL,
          DATABASE_URL_UNPOOLED: this.env.DATABASE_URL_UNPOOLED,
          Admin__Email: this.env.ADMIN_EMAIL,
          Admin__Password: this.env.ADMIN_PASSWORD,
          Database__MigrateOnStartup: 'true',
          // ADMIN_PASSWORD is the source of truth: to reset the admin password, update the
          // secret and redeploy (see DbSeeder.SyncPasswordAsync).
          Admin__SyncPasswordOnStartup: 'true',
          ...(this.env.ANTHROPIC_API_KEY ? { Anthropic__ApiKey: this.env.ANTHROPIC_API_KEY } : {}),
        },
      })
    }
    await container.setInactivityTimeout(IDLE_MS)

    // .NET needs a few seconds on a cold start: poll the health endpoint for up to ~30 s.
    const port = container.getTcpPort(PORT)
    for (let attempt = 0; attempt < 150; attempt++) {
      try {
        const res = await port.fetch('http://container/api/health', { signal: AbortSignal.timeout(1000) })
        if (res.ok) return
      } catch {
        // not listening yet
      }
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    throw new Error('API container did not become ready in time')
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // One address for the site: https://natelandon.com.
    const isWww = url.hostname === 'www.natelandon.com'
    if (isWww || (url.hostname === 'natelandon.com' && url.protocol === 'http:')) {
      url.hostname = 'natelandon.com'
      url.protocol = 'https:'
      return Response.redirect(url.toString(), 301)
    }

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      try {
        return await env.SPEAKER_API.getByName('api').fetch(request)
      } catch (err) {
        console.error('API unavailable', err)
        return Response.json({ title: 'The service is starting up. Please try again in a moment.' }, { status: 503 })
      }
    }

    // Admin pages render in the browser from an empty page, and stay out of search results.
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/') || url.pathname === '/app-shell') {
      const shell = await env.ASSETS.fetch(new Request(new URL('/app-shell', url), request))
      const response = new Response(shell.body, shell)
      response.headers.set('X-Robots-Tag', 'noindex')
      return response
    }

    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
