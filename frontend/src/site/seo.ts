// What search engines and link previews show for each public page.
// Voice: written about Nate (third person), because it appears away from the site.
// Facts must already be on the site. The unbranded rule in content.ts applies here too.
import { bios, site } from './content'

export const siteUrl = 'https://natelandon.com'

type PageSeo = { path: string; title: string; description: string; structuredData?: object }

const person = {
  '@type': 'Person',
  '@id': `${siteUrl}/#nate`,
  name: site.name,
  url: `${siteUrl}/`,
  image: `${siteUrl}/images/headshot-relaxed.jpg`,
  jobTitle: 'Public speaker',
  description: bios.short,
  homeLocation: { '@type': 'Place', name: 'Dallas, Texas' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Stephen F. Austin State University' },
  knowsAbout: ['Resilience', 'Mental health', 'Recovery'],
}

export const pages = {
  home: {
    path: '/',
    title: 'Nate Landon - Public Speaker on Resilience and Mental Health',
    description:
      'Former National Park Ranger Nate Landon speaks about resilience, mental health and recovery. Based in Dallas, Texas, he gives keynotes and workshops in person and virtually.',
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          name: 'Nate Landon - Public Speaker',
          alternateName: site.name,
          url: `${siteUrl}/`,
          about: { '@id': person['@id'] },
        },
        person,
      ],
    },
  },
  about: {
    path: '/about',
    title: 'My Story: From a Coma to Park Ranger | Nate Landon',
    description:
      'At 24, a sudden illness put Nate Landon in a coma and cost him his left leg. Four years later he became a National Park Ranger. Read his story.',
    structuredData: { '@context': 'https://schema.org', '@type': 'ProfilePage', url: `${siteUrl}/about`, mainEntity: person },
  },
  talks: {
    path: '/talks',
    title: 'Keynote Talks on Resilience and Mental Health | Nate Landon',
    description:
      'Three talks by former park ranger Nate Landon: rebuilding a life after loss, asking how people really are, and a patient’s view of meningococcal disease.',
  },
  mediaKit: {
    path: '/media-kit',
    title: 'Speaker Media Kit: Bios, Photos and Introduction | Nate Landon',
    description:
      'For event organizers: short and long bios, a ready-to-read introduction, approved photos, and tech and stage needs for speaker Nate Landon.',
  },
  contact: {
    path: '/contact',
    title: 'Book a Resilience and Mental Health Speaker | Nate Landon',
    description:
      'Ask about booking Nate Landon for a keynote, workshop or virtual event. Share your audience, date and format, and he will reply with availability and a quote.',
  },
} satisfies Record<string, PageSeo>

/** Builds a route's `head`. Tags shared by every page (image, site name) are in index.html. */
export function pageHead({ path, title, description, structuredData }: PageSeo) {
  const url = siteUrl + path
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      ...(structuredData ? [{ 'script:ld+json': structuredData }] : []),
    ],
    links: [{ rel: 'canonical', href: url }],
  }
}
