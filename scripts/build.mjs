import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { marked } from 'marked'
import { layout, escape, localUrl } from './layout.mjs'

const origin = 'https://docs.doxmind.com'
const read = (path) => readFileSync(path, 'utf8')
const { version } = JSON.parse(read('package.json'))
const { navigation, redirects } = JSON.parse(read('docs.json'))
const [english, chinese] = navigation.languages
const pages = english.groups.flatMap(({ group, pages }, i) => {
  const translated = chinese.groups[i]
  if (
    translated.pages.length !== pages.length ||
    pages.some((slug, j) => translated.pages[j] !== 'zh/' + slug)
  )
    throw Error('Mismatched translations in ' + group)
  return pages.map((slug) => ({ group, slug }))
})
const aliases = Object.fromEntries(
  redirects.map(({ source, destination }) => [source.slice(1), destination.slice(1)]),
)
const slugs = new Set(pages.map((p) => p.slug))
if (slugs.size !== pages.length) throw Error('Duplicate guide in docs.json')
for (const [alias, target] of Object.entries(aliases)) {
  if (slugs.has(alias) || !slugs.has(target)) throw Error('Invalid alias ' + alias)
}
const languages = ['en', 'zh']
const pagesByUrl = new Map()
const canonical = []
const text = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()

function emit(file, data) {
  mkdirSync(dirname('dist/' + file), { recursive: true })
  writeFileSync('dist/' + file, data)
}

rmSync('dist', { recursive: true, force: true })
for (const name of ['assets', 'logo', 'robots.txt']) cpSync(name, 'dist/' + name, { recursive: true })
mkdirSync('dist/examples')
execFileSync(
  'zip',
  [
    '-Xq',
    '../dist/examples/Orchard.zip',
    'Orchard/Field notes.md',
    'Orchard/Orchard.md',
    'Orchard/Visits.md',
  ],
  { cwd: 'examples' },
)

function compile(page, lang, search) {
  const file = (lang === 'zh' ? 'zh/' : '') + page.slug + '.mdx'
  const source = read(file).trim().replaceAll('\r\n', '\n')
  const match = source.match(
    /^---\ntitle: (".+")\n(?:sidebarTitle: (".+")\n)?description: (".+")\n---\n+([\s\S]+)$/,
  )
  if (!match) throw Error('Missing title, description or body in ' + file)
  const title = JSON.parse(match[1]),
    label = JSON.parse(match[2] || match[1]),
    description = JSON.parse(match[3])
  const url = localUrl(page.slug, lang)
  const body = match[4].replaceAll(origin + '/examples/Orchard.zip', '/examples/Orchard.zip')
  const headings = []
  const renderer = new marked.Renderer()
  renderer.heading = function ({ depth, tokens }) {
    if (![2, 3].includes(depth)) throw Error('Unexpected heading level in ' + file)
    const line = this.parser.parseInline(tokens)
    const name = text(line)
    const id = name
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '')
    if (!id || headings.some((item) => item.id === id)) throw Error('Invalid heading ' + name + ' in ' + file)
    headings.push({ name, id, depth })
    return `<h${depth} id="${id}"><a href="#${id}">${line}</a></h${depth}>\n`
  }
  renderer.image = ({ href, text: alt }) => {
    if (!/^\/assets\/[\w.-]+\.png$/.test(href) || !alt) throw Error('Check image in ' + file)
    const png = readFileSync('dist' + href)
    const w = png.readUInt32BE(16),
      h = png.readUInt32BE(20)
    const dark = href.replace('.png', '-dark.png')
    const variants = existsSync('dist' + dark) ? ` data-light="${href}" data-dark="${dark}"` : ''
    return `<a class="shot" href="${href}"><img src="${href}"${variants} alt="${escape(alt)}" width="${w}" height="${h}" style="max-width:${Math.max(w / 2, 320)}px"></a>`
  }
  const html = marked
    .parse(body, { renderer })
    .replaceAll('<table>', '<div class="table"><table>')
    .replaceAll('</table>', '</table></div>')
  if (!headings.some((h) => h.depth === 2)) throw Error('Missing sections in ' + file)
  const parts = html.split(/(?=<h[23] id=")/)
  if (parts[0].startsWith('<h')) parts.unshift('')
  search.push({ url, title, body: description + ' ' + text(parts[0]) })
  headings.forEach(({ id, name }, i) =>
    search.push({ url: url + '#' + id, title, heading: name, body: text(parts[i + 1]) }),
  )
  return { ...page, title, label, description, url, body, html, headings }
}

for (const lang of languages) {
  const search = []
  const items = pages.map((page) => compile(page, lang, search))
  for (const [index, item] of items.entries()) {
    const html = layout({ items, index, lang, version, origin })
    pagesByUrl.set(item.url, html)
    canonical.push(item.url)
    if (item.slug === 'introduction') pagesByUrl.set((lang === 'zh' ? '/zh' : '') + '/introduction', html)
    for (const [alias, target] of Object.entries(aliases)) {
      if (target === item.slug) pagesByUrl.set(localUrl(alias, lang), html)
    }
  }
  const prefix = lang === 'zh' ? 'zh/' : ''
  emit(prefix + 'search.json', JSON.stringify(search))
  const lead = `# doXmind ${version} · ${lang === 'en' ? 'Documentation' : '使用指南'}\n\n`
  emit(
    prefix + 'llms.txt',
    lead + items.map((p) => `- [${p.title}](${origin}${p.url}) — ${p.description}`).join('\n') + '\n',
  )
  emit(
    prefix + 'llms-full.txt',
    lead +
      items.map((p) => `# ${p.title}\n\n${origin}${p.url}\n\n${p.description}\n\n${p.body}`).join('\n\n') +
      '\n',
  )
}

emit(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${canonical.map((url) => `  <url><loc>${origin}${url}</loc></url>`).join('\n')}
</urlset>\n`,
)

let links = 0
for (const [url, html] of pagesByUrl) {
  emit(url === '/' ? 'index.html' : url.slice(1) + '/index.html', html)
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https:\/\/|mailto:)/.test(href) && !href.startsWith(origin)) continue
    const [path, hash] = href.replace(origin, '').split('#')
    const target = pagesByUrl.get(path || url)
    if (
      target
        ? hash && !target.includes('id="' + hash + '"')
        : !path.startsWith('/') || !existsSync('dist' + path)
    ) {
      throw Error(`Broken link on ${url} to ${href}`)
    }
    links++
  }
}
console.log(
  `Built ${canonical.length} pages and ${pagesByUrl.size - canonical.length} aliases. Checked ${links} links and assets.`,
)
