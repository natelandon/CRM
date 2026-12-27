// Last step of `npm run build`: writes each public page as finished HTML, so search engines and
// link previews get its text, title and description without running JavaScript.
//   dist/index.html, about.html, …  the public pages
//   dist/404.html                   sent, with a 404 status, for unknown addresses
//   dist/app-shell.html             an empty page for /admin, which renders in the browser
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const { paths, render } = await import(path.join(root, 'dist-ssr/entry-server.js'))

const template = readFileSync(path.join(dist, 'index.html'), 'utf8')
const emptyRoot = '<div id="root"></div>'
if (!template.includes(emptyRoot) || !template.includes('</head>')) throw new Error('Unexpected dist/index.html')

// React puts a page's <title>, <meta> and <link> tags ahead of its markup. They belong in <head>.
const leadingHeadTags = /^(?:<title[^>]*>[^<]*<\/title>|<meta[^>]*>|<link[^>]*>)+/

async function writePage(url, file, marker) {
  const html = await render(url)
  const tags = html.match(leadingHeadTags)?.[0]
  const body = tags && html.slice(tags.length)
  if (!tags?.includes('<title') || !body.includes('<h1') || /<title|<meta/.test(body)) {
    throw new Error(`${url} did not prerender correctly`)
  }
  writeFileSync(
    path.join(dist, file),
    template
      .replace('</head>', () => `  ${tags}\n  </head>`)
      .replace(emptyRoot, () => `<div id="root" data-prerendered="${marker}">${body}</div>`),
  )
  console.log(`prerendered ${url} -> dist/${file}`)
}

writeFileSync(path.join(dist, 'app-shell.html'), template)
for (const url of paths) await writePage(url, url === '/' ? 'index.html' : `${url.slice(1)}.html`, url)
await writePage('/page-that-does-not-exist', '404.html', '404')

rmSync(path.join(root, 'dist-ssr'), { recursive: true })
