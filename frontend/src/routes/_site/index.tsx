import { createFileRoute, Link } from '@tanstack/react-router'
import { BookCta } from '@/components/site/book-cta'
import { Photo } from '@/components/site/photo'
import { formats, hero, talks } from '@/site/content'
import { pageHead, pages } from '@/site/seo'

export const Route = createFileRoute('/_site/')({
  component: Home,
  head: () => pageHead(pages.home),
})

function Home() {
  return (
    <>
      <section aria-label="Introduction" className="mx-auto grid max-w-6xl items-center gap-10 px-6 pt-6 md:grid-cols-[1.1fr_1fr] md:gap-14 md:pt-10">
        <div className="md:py-10">
          <h1 className="text-balance text-[clamp(2.6rem,6.2vw,5.25rem)] font-extrabold leading-[0.98] tracking-[-0.035em]">
            {hero.lines.map((line) => (
              <span key={line} className="hero-line block">
                {/* The space keeps the lines apart where the text is read without styling (search engines). */}
                {line}{' '}
              </span>
            ))}
          </h1>
          <p className="mt-7 max-w-md text-stone">{hero.subline}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to="/contact"
              className="rounded-md bg-spruce px-6 py-3 font-semibold text-white transition-colors hover:bg-spruce-deep"
            >
              Book me
            </Link>
            <Link to="/talks" className="font-semibold text-spruce underline-offset-4 hover:underline">
              See the talks
            </Link>
          </div>
        </div>
        <Photo
          src="/images/ranger.jpg"
          alt="Nate smiling in his National Park Service ranger uniform and flat hat, beside a marsh"
          className="aspect-[4/5] w-full rounded-xl object-cover object-[46%_40%] md:aspect-auto md:h-[min(78svh,42rem)]"
          sizes="(min-width: 48rem) 42rem, 125vw"
          fetchPriority="high"
        />
      </section>

      <section aria-labelledby="intro-heading" className="mx-auto mt-24 grid max-w-6xl gap-10 px-6 md:grid-cols-[1.1fr_1fr]">
        <h2 id="intro-heading" className="text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">
          How I rebuilt a life I didn&apos;t plan.
        </h2>
        <div className="flex flex-col gap-5 text-stone">
          <p>
            At 24, a sudden illness put me in a coma for nine days. I woke up to amputations, kidney failure and a
            long fight with depression. Four years later I was wearing the flat hat as a National Park Ranger, and
            I later worked in Yellowstone.
          </p>
          <p>
            I speak with honesty and humor about recovery, about the people who helped me, and about what it means to
            really ask someone how they are.
          </p>
          <Link to="/about" className="self-start font-semibold text-spruce underline-offset-4 hover:underline">
            Read my story
          </Link>
        </div>
      </section>

      <section aria-labelledby="talks-heading" className="mx-auto mt-28 max-w-6xl px-6">
        <h2 id="talks-heading" className="text-3xl font-bold tracking-tight">
          Talks
        </h2>
        <div className="mt-10 flex flex-col gap-16">
          {talks.map((talk, i) => (
            <article key={talk.slug} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <Photo
                src={talk.photo.src}
                alt={talk.photo.alt}
                loading="lazy"
                sizes="(min-width: 72rem) 33rem, (min-width: 48rem) 50vw, 100vw"
                style={{ objectPosition: talk.photo.focus }}
                className={`aspect-[4/3] w-full rounded-xl object-cover ${i % 2 === 1 ? 'md:order-2' : ''}`}
              />
              <div>
                <p className="text-[0.95rem] font-semibold text-spruce">{talk.theme}</p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{talk.title}</h3>
                <p className="mt-4 text-stone">{talk.summary}</p>
                <Link
                  to="/talks"
                  hash={talk.slug}
                  className="mt-5 inline-block font-semibold text-spruce underline-offset-4 hover:underline"
                >
                  About this talk
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="formats-heading" className="mt-28 bg-lichen">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h2 id="formats-heading" className="text-xl font-bold tracking-tight">
            Formats
          </h2>
          <dl className="mt-6 grid gap-8 sm:grid-cols-3">
            {formats.map((f) => (
              <div key={f.name}>
                <dt className="font-semibold">{f.name}</dt>
                <dd className="mt-1 text-stone">{f.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <BookCta />
    </>
  )
}
