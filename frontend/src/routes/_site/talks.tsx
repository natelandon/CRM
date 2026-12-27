import { createFileRoute } from '@tanstack/react-router'
import { BookCta } from '@/components/site/book-cta'
import { Photo } from '@/components/site/photo'
import { formats, pastTalks, pastTalksIntro, talks } from '@/site/content'
import { pageHead, pages } from '@/site/seo'

export const Route = createFileRoute('/_site/talks')({
  component: Talks,
  head: () => pageHead(pages.talks),
})

function Talks() {
  return (
    <>
      <div className="mx-auto max-w-6xl px-6 pt-16">
        <h1 className="text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">Talks</h1>
        <p className="mt-5 max-w-2xl text-stone">
          I give three talks, all drawn from my own recovery. Each can be a keynote or a longer workshop, in person or
          virtual, and I tailor every one to your audience.
        </p>
      </div>

      <div className="mx-auto mt-16 flex max-w-6xl flex-col gap-24 px-6">
        {talks.map((talk, i) => (
          <article key={talk.slug} id={talk.slug} aria-labelledby={`${talk.slug}-title`} className="scroll-mt-8">
            <Photo
              src={talk.photo.src}
              alt={talk.photo.alt}
              // The first photo is on screen when the page opens, so it loads right away.
              loading={i === 0 ? undefined : 'lazy'}
              fetchPriority={i === 0 ? 'high' : undefined}
              sizes="(min-width: 72rem) 69rem, 100vw"
              style={{ objectPosition: talk.photo.focus }}
              className="aspect-[4/3] w-full rounded-xl object-cover md:aspect-[16/9]"
            />
            <div className="mt-10 grid gap-12 lg:grid-cols-[1.2fr_1fr]">
              <div className="prose-site">
                <p className="text-[0.95rem] font-semibold text-spruce">{talk.theme}</p>
                <h2 id={`${talk.slug}-title`} className="!mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                  {talk.title}
                </h2>
                <p className="text-xl leading-relaxed">{talk.summary}</p>
                <p className="text-stone">{talk.story}</p>
              </div>
              <div className="flex flex-col gap-8">
                <div>
                  <h3 className="font-bold">Your audience will leave with</h3>
                  <ul className="mt-3 flex flex-col gap-3 text-stone">
                    {talk.takeaways.map((t) => (
                      <li key={t} className="border-l-2 border-spruce/40 pl-4">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold">A good fit for</h3>
                  <p className="mt-2 text-stone">{talk.audiences}</p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section aria-labelledby="formats-heading" className="mx-auto mt-24 max-w-6xl px-6">
        <h2 id="formats-heading" className="text-2xl font-bold tracking-tight">
          Formats
        </h2>
        <dl className="mt-6 grid gap-8 sm:grid-cols-3">
          {formats.map((f) => (
            <div key={f.name} className="border-t-2 border-ink pt-4">
              <dt className="font-semibold">{f.name}</dt>
              <dd className="mt-1 text-stone">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="past-talks-heading" className="mx-auto mt-24 max-w-6xl px-6">
        <h2 id="past-talks-heading" className="text-2xl font-bold tracking-tight">
          Past talks
        </h2>
        <p className="mt-3 max-w-2xl text-stone">{pastTalksIntro}</p>
        <ul className="mt-6 grid gap-8 sm:grid-cols-3">
          {pastTalks.map((t) => (
            <li key={t.event} className="border-t-2 border-ink pt-4">
              <p className="font-semibold">{t.event}</p>
              {t.detail && <p className="mt-1 text-stone">{t.detail}</p>}
            </li>
          ))}
        </ul>
      </section>

      <BookCta />
    </>
  )
}
