import { createFileRoute, Link } from '@tanstack/react-router'
import { BookCta } from '@/components/site/book-cta'
import { formats, talks } from '@/site/content'

export const Route = createFileRoute('/_site/')({
  component: Home,
  head: () => ({ meta: [{ title: 'Nate Landon, speaker on resilience and mental health' }] }),
})

function Home() {
  return (
    <>
      <section aria-label="Introduction" className="mx-auto grid max-w-6xl items-center gap-10 px-6 pt-6 md:grid-cols-[1.1fr_1fr] md:gap-14 md:pt-10">
        <div className="md:py-10">
          <h1 className="text-[clamp(2.6rem,6.2vw,5.25rem)] font-extrabold leading-[0.98] tracking-[-0.035em]">
            <span className="hero-line block">Wall Arch fell.</span>
            <span className="hero-line block">I lost my leg.</span>
            <span className="hero-line block">The park and I are still here.</span>
          </h1>
          <p className="mt-7 max-w-md text-stone">
            Nate Landon is a former National Park Ranger who speaks about resilience and mental health.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to="/contact"
              className="rounded-md bg-spruce px-6 py-3 font-semibold text-white transition-colors hover:bg-spruce-deep"
            >
              Book Nate
            </Link>
            <Link to="/talks" className="font-semibold text-spruce underline-offset-4 hover:underline">
              See the talks
            </Link>
          </div>
        </div>
        <img
          src="/images/delicate-arch.jpg"
          alt="Nate smiling in front of Delicate Arch in Arches National Park"
          className="aspect-[4/5] w-full rounded-xl object-cover object-[22%_50%] md:aspect-auto md:object-[42%_50%] md:h-[min(78svh,42rem)]"
          fetchPriority="high"
        />
      </section>

      <section aria-labelledby="intro-heading" className="mx-auto mt-24 grid max-w-6xl gap-10 px-6 md:grid-cols-[1.1fr_1fr]">
        <h2 id="intro-heading" className="text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">
          A ranger&apos;s story about rebuilding a life you didn&apos;t plan.
        </h2>
        <div className="flex flex-col gap-5 text-stone">
          <p>
            At 24, a sudden illness put Nate in a coma for nine days. He woke up to amputations, kidney failure and a
            long fight with depression. Four years later he was wearing the flat hat as a National Park Ranger, and
            later worked in Yellowstone.
          </p>
          <p>
            He speaks with honesty and humor about recovery, about the people who helped, and about what it means to
            really ask someone how they are.
          </p>
          <Link to="/about" className="self-start font-semibold text-spruce underline-offset-4 hover:underline">
            Read Nate&apos;s story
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
              <img
                src={talk.photo.src}
                alt={talk.photo.alt}
                loading="lazy"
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
