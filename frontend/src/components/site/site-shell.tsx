import { useSyncExternalStore, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { site } from '@/site/content'

const navLink =
  'rounded-sm px-1 py-1 text-[0.95rem] text-stone transition-colors hover:text-ink data-[status=active]:text-ink data-[status=active]:font-semibold'

const noSubscription = () => () => {}

/** Pages are built ahead of time, so the year is filled in by the browser, not frozen at build. */
function useCurrentYear() {
  return useSyncExternalStore<number | null>(noSubscription, () => new Date().getFullYear(), () => null)
}

/** Header, footer and page frame for every public page. */
export function SiteShell({ children }: { children: ReactNode }) {
  const year = useCurrentYear()
  return (
    <div className="site flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      {/* Phones: name and "Book me" on one row, page links on the row below.
          Wider screens: one row, with the page links before the button. */}
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-5">
        <Link to="/" className="text-lg font-bold tracking-tight text-ink">
          {site.name}
        </Link>
        <nav
          aria-label="Main"
          className="order-last flex w-full items-center gap-x-6 sm:order-none sm:ml-auto sm:w-auto"
        >
          <Link to="/about" className={navLink}>
            About
          </Link>
          <Link to="/talks" className={navLink}>
            Talks
          </Link>
          <Link to="/media-kit" className={navLink}>
            Media kit
          </Link>
        </nav>
        <Link
          to="/contact"
          className="rounded-md bg-spruce px-4 py-2 text-[0.95rem] font-semibold text-white transition-colors hover:bg-spruce-deep"
        >
          Book me
        </Link>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="mt-24 border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-10 text-[0.95rem] text-stone sm:flex-row sm:justify-between">
          <p>{site.basedIn}</p>
          <p>
            © {year} {site.name}
          </p>
        </div>
      </footer>
    </div>
  )
}
