import { createFileRoute } from '@tanstack/react-router'
import { CopyButton } from '@/components/site/copy-button'
import { Photo } from '@/components/site/photo'
import { bios, introScript, mediaPhotos, techNeeds } from '@/site/content'
import { pageHead, pages } from '@/site/seo'

export const Route = createFileRoute('/_site/media-kit')({
  component: MediaKit,
  head: () => pageHead(pages.mediaKit),
})

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-x-12 gap-y-5 border-t pt-10 md:grid-cols-[14rem_1fr]">
      <h2 id={id} className="text-xl font-bold tracking-tight">
        {title}
      </h2>
      <div>{children}</div>
    </section>
  )
}

function MediaKit() {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-16">
      <h1 className="text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">Media kit</h1>
      <p className="mt-5 max-w-2xl text-stone">
        Everything you need to promote and introduce me at your event. You can copy the bios and the introduction
        as they are.
      </p>

      <div className="mt-16 flex flex-col gap-16">
        <Section id="bios" title="Bios">
          <div className="flex flex-col gap-10">
            <div>
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-semibold">Short bio</h3>
                <CopyButton text={bios.short} label="Copy short bio" />
              </div>
              <p className="mt-3 max-w-[66ch] text-stone">{bios.short}</p>
            </div>
            <div>
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-semibold">Long bio</h3>
                <CopyButton text={bios.long} label="Copy long bio" />
              </div>
              <p className="mt-3 max-w-[66ch] text-stone">{bios.long}</p>
            </div>
          </div>
        </Section>

        <Section id="intro" title="Introduction">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[0.95rem] text-stone">For the host to read before I walk on. About 45 seconds.</p>
            <CopyButton text={introScript} label="Copy introduction" />
          </div>
          <blockquote className="mt-5 max-w-[66ch] border-l-4 border-spruce pl-6 text-xl leading-relaxed">
            {introScript}
          </blockquote>
        </Section>

        <Section id="photos" title="Photos">
          <p className="text-[0.95rem] text-stone">Approved for promoting your event. Please credit Nate Landon.</p>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {mediaPhotos.map((photo) => (
              <li key={photo.src}>
                <Photo
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  sizes="(min-width: 64rem) 23rem, (min-width: 40rem) 67vw, 133vw"
                  className="aspect-square w-full rounded-xl object-cover object-[50%_25%]"
                />
                <div className="mt-3 flex items-center justify-between gap-4">
                  <span className="text-[0.95rem]">{photo.label}</span>
                  <a
                    href={photo.src}
                    download
                    className="text-[0.95rem] font-semibold text-spruce underline-offset-4 hover:underline"
                  >
                    Download<span className="sr-only"> {photo.label}</span>
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="tech" title="Tech and stage needs">
          <ul className="flex max-w-[66ch] flex-col gap-3 text-stone">
            {techNeeds.map((need) => (
              <li key={need} className="border-l-2 border-spruce/40 pl-4">
                {need}
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  )
}
