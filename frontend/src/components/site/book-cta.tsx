import { Link } from '@tanstack/react-router'

export function BookCta() {
  return (
    <section aria-labelledby="book-heading" className="mx-auto mt-28 max-w-6xl px-6">
      <div className="flex flex-col gap-6 rounded-xl bg-spruce px-8 py-12 text-white sm:px-12 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h2 id="book-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
            Planning an event?
          </h2>
          <p className="mt-3 text-white/85">
            Tell Nate about your audience, date and format, and he&apos;ll reply with availability and a quote.
          </p>
        </div>
        <Link
          to="/contact"
          className="self-start rounded-md bg-white px-6 py-3 font-semibold text-spruce transition-colors hover:bg-lichen md:self-auto"
        >
          Book Nate
        </Link>
      </div>
    </section>
  )
}
