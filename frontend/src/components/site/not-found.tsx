import { Link } from '@tanstack/react-router'
import { SiteShell } from './site-shell'

export function NotFound() {
  return (
    <SiteShell>
      <title>Page not found | Nate Landon</title>
      <meta name="robots" content="noindex" />
      <div className="mx-auto max-w-6xl px-6 pt-16">
        <h1 className="text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          Page not found
        </h1>
        <p className="mt-5 max-w-2xl text-stone">There&apos;s nothing at this address. Try one of these instead.</p>
        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 font-semibold text-spruce">
          <li>
            <Link to="/" className="underline-offset-4 hover:underline">
              Home
            </Link>
          </li>
          <li>
            <Link to="/talks" className="underline-offset-4 hover:underline">
              Talks
            </Link>
          </li>
          <li>
            <Link to="/contact" className="underline-offset-4 hover:underline">
              Book me
            </Link>
          </li>
        </ul>
      </div>
    </SiteShell>
  )
}
