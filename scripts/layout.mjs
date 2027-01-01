export const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export function localUrl(slug, lang) {
  const path = slug === 'introduction' ? '' : '/' + slug
  return lang === 'zh' ? '/zh' + path : path || '/'
}

const groups = {
  'Get started': ['开始使用', 'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1ZM12 6v14M6 9l3 .5'],
  Write: [
    '写作与编辑',
    'M14 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M10 14l1-4 7-7a2.1 2.1 0 0 1 3 3l-7 7z',
  ],
  'Connect notes': [
    '关联笔记',
    'M10 14l4-4M11 6l2-2a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-6 1M13 18l-2 2a5 5 0 0 1-7-7l3-3a5 5 0 0 1 6-1',
  ],
  'Manage files': ['文件管理', 'M3 17V6a2 2 0 0 1 2-2h5l2.5 3H19q2 0 2 2v8q0 3-3 3H6q-3 0-3-3ZM3 10h12'],
  Reference: ['使用参考', 'M5 18V5q0-2 2-2h12v18H7a2.5 2.5 0 0 1 0-5h12M9 7h6m-6 4h3'],
}
const icons = {
  search: 'M17.4 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
  menu: 'M3 6h18M3 12h18M3 18h12',
  close: 'M5 5l14 14M5 19 19 5',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v2q0 2 2 2h12q2 0 2-2v-2',
  theme: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3v18m3-17v16m3-14v12',
}
function icon(id) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id] ?? groups[id][1]}"/></svg>`
}

export function layout({ items, index, lang, version, origin }) {
  const page = items[index]
  const zh = lang === 'zh'
  const t = (en, cn) => (zh ? cn : en)
  const title = escape(page.title) + ' · ' + t('doXmind Docs', 'doXmind 使用指南')
  const description = escape(page.description)
  const home = localUrl('introduction', lang)
  const other = localUrl(page.slug, t('zh', 'en'))
  const label = (p) => escape(t(p.label, p.title))
  const group = (g) => t(g, groups[g][0])
  const search = t('Search docs', '搜索文档')
  const close = t('Close', '关闭')
  const nav = Object.keys(groups)
    .map(
      (g) => `
    <section><h2>${icon(g)}${group(g)}</h2>
    ${items
      .filter((p) => p.group === g)
      .map((p) => `<a href="${p.url}"${page === p ? ' aria-current="page"' : ''}>${label(p)}</a>`)
      .join('')}
    </section>`,
    )
    .join('')
  const outline = page.headings
    .filter((h) => h.depth === 2)
    .map((h) => `<a href="#${h.id}">${escape(h.name)}</a>`)
    .join('')
  const sibling = (p, prev) =>
    !p
      ? ''
      : `<a class="${prev ? 'prev' : 'next'}" href="${p.url}"><small>${prev ? t('Previous', '上一篇') : t('Next', '下一篇')}</small><span>${icon('arrow')}${label(p)}</span></a>`
  return `<!doctype html>
<html lang="${t('en', 'zh-CN')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${origin}${page.url}">
<link rel="alternate" hreflang="en" href="${origin}${localUrl(page.slug, 'en')}">
<link rel="alternate" hreflang="zh-CN" href="${origin}${localUrl(page.slug, 'zh')}">
<link rel="alternate" type="text/plain" title="${t('All guides', '全部指南')}" href="${t('/llms-full.txt', '/zh/llms-full.txt')}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${origin}/assets/share.png">
<meta property="og:url" content="${origin}${page.url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo/favicon.svg">
<link rel="apple-touch-icon" href="/logo/icon.png">
<link rel="preload" href="/assets/geist.woff2" as="font" type="font/woff2" crossorigin>
<script>try{document.documentElement.dataset.theme=localStorage.getItem('theme')||''}catch{}</script>
<link rel="stylesheet" href="/assets/docs.css">
<script defer src="/assets/docs.js"></script>
</head>
<body>
<a class="skip" href="#main">${t('Skip to content', '跳至正文')}</a>
<header><div class="bar">
  <button class="square" id="menu" aria-label="${t('Open navigation', '打开导航')}" aria-controls="drawer" aria-expanded="false">${icon('menu')}</button>
  <a href="${home}" class="brand"><img src="/logo/logo-light.svg" width="112" height="28" alt="doXmind"><span>${t('Docs', '文档')}</span></a>
  <button id="search" aria-label="${search}" aria-keyshortcuts="Meta+K Control+K /" aria-haspopup="dialog">${icon('search')}<span>${search}</span><kbd>⌘ K</kbd></button>
  <div class="tools">
    <a class="lang" href="${other}" lang="${t('zh-CN', 'en')}">${t('中文', 'English')}</a>
    <button id="theme" class="square" aria-label="${t('Toggle dark mode', '切换深色模式')}">${icon('theme')}</button>
    <a class="download" href="https://doxmind.com/download/">${t('Download', '下载')}${icon('download')}</a>
  </div>
</div></header>
<div class="grid">
  <noscript><style>#menu,#search,#theme{display:none}.tools{margin-left:auto}</style>
    <details class="local"><summary>${t('All guides', '全部指南')}</summary>${nav}</details>
  </noscript>
  <aside class="rail"><nav id="chapters" aria-label="${t('Documentation', '文档目录')}">${nav}
  <div class="meta">
    <a href="https://doxmind.com/">${t('Website', '官网')} ↗</a>
    <a href="https://github.com/doXmind/doXmind">${t('Source code', '源代码')} ↗</a>
    <a href="https://doxmind.com/download/">${t('Download', '下载')} ↗</a>
  </div>
  </nav></aside>
  <main id="main" tabindex="-1" class="${index === 0 ? 'intro' : ''}">
    <div class="eyebrow">${group(page.group)}${index === 0 ? `<span>v${version}</span>` : ''}</div>
    <h1>${escape(page.title)}</h1>
    <p class="lead">${description}</p>
    ${index !== 0 && outline ? `<details class="local"><summary>${t('On this page', '本页目录')}</summary>${outline}</details>` : ''}
    <article>${page.html}</article>
    <nav class="pager" aria-label="${t('More guides', '更多指南')}">${sibling(items[index - 1], true)}${sibling(items[index + 1], false)}</nav>
  </main>
  <aside class="outline"><nav aria-label="${t('On this page', '本页目录')}"><h2>${t('On this page', '本页目录')}</h2>${outline}</nav>
    <div class="support"><a href="${localUrl('reference/keyboard-shortcuts', lang)}">${t('Keyboard shortcuts', '快捷键')}</a><a href="mailto:support@waxis.org">${t('Email support', '联系支持')} ↗</a></div>
  </aside>
</div>
<dialog id="drawer" aria-label="${t('Navigation', '导航')}"><div class="drawer-top">${t('Documentation', '文档目录')}<button class="square" aria-label="${close}">${icon('close')}</button></div></dialog>
<dialog id="finder" aria-label="${search}">
  <div class="input">${icon('search')}<input type="search" role="combobox" aria-autocomplete="list" aria-controls="results" aria-expanded="false" aria-label="${search}" autofocus autocomplete="off" placeholder="${search}…"><button aria-label="${close}">Esc</button></div>
  <p id="status" role="status"></p><div role="listbox" id="results" aria-label="${t('Results', '搜索结果')}"></div>
</dialog>
</body>
</html>`
}
