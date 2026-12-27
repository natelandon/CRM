import { createFileRoute } from '@tanstack/react-router'
import { BookCta } from '@/components/site/book-cta'
import { Photo } from '@/components/site/photo'
import { story } from '@/site/content'
import { pageHead, pages } from '@/site/seo'

export const Route = createFileRoute('/_site/about')({
  component: About,
  head: () => pageHead(pages.about),
})

// Photos placed next to specific chapters of the story. `wide` photos run full width under
// the chapter text instead of beside it (for landscapes where Nate is small in the frame).
const chapterPhotos: Record<string, { src: string; alt: string; wide?: boolean }> = {
  'The flat hat': { src: '/images/little-league.jpg', alt: 'Nate as a boy in a Little League uniform, holding a bat' },
  'Two steps, then forty-two': { src: '/images/first-steps.jpg', alt: 'Nate walking with forearm crutches and a prosthetic leg outside a visitor center' },
  Ranger: { src: '/images/ranger.jpg', alt: 'Nate in his National Park Service ranger uniform and flat hat' },
  'Still here': {
    src: '/images/mountain-overlook.jpg',
    alt: 'Nate standing at a mountain overlook above valleys of fall color',
    wide: true,
  },
}

function About() {
  return (
    <>
      <div className="mx-auto grid max-w-6xl items-end gap-10 px-6 pt-16 md:grid-cols-[1fr_20rem]">
        <h1 className="max-w-3xl text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
          I wanted to be a park ranger from the time I was six. At 24, I almost didn&apos;t live to try.
        </h1>
        <Photo
          src="/images/headshot-relaxed.jpg"
          alt="Nate today, smiling in a patterned shirt"
          sizes="22rem"
          className="aspect-[4/5] w-full max-w-xs rounded-xl object-cover object-[50%_30%]"
        />
      </div>

      <ol className="mx-auto mt-20 flex max-w-6xl flex-col gap-20 px-6">
        {story.map((m, i) => {
          const photo = chapterPhotos[m.title]
          // Show the year only where it changes, so 2005's three chapters read as one stretch.
          const showYear = i === 0 || story[i - 1].year !== m.year
          return (
            <li key={m.title} className="grid gap-x-12 gap-y-4 md:grid-cols-[8rem_1fr]">
              <p className="text-[0.95rem] font-semibold tabular-nums text-spruce md:pt-1.5">
                {showYear ? m.year : <span className="sr-only">{m.year}</span>}
              </p>
              <div className={photo && !photo.wide ? 'grid items-start gap-10 lg:grid-cols-[1fr_18rem]' : ''}>
                <div className="prose-site">
                  <h2 className="text-2xl font-bold tracking-tight">{m.title}</h2>
                  <p>{m.body}</p>
                </div>
                {photo && !photo.wide && (
                  <Photo
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    sizes="20rem"
                    className="w-full max-w-xs rounded-xl object-cover"
                  />
                )}
                {photo?.wide && (
                  <Photo
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    sizes="(min-width: 72rem) 58rem, 100vw"
                    className="mt-10 aspect-[16/9] w-full rounded-xl object-cover"
                  />
                )}
              </div>
            </li>
          )
        })}
      </ol>

      <BookCta />
    </>
  )
}
