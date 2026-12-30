const $ = (selector) => document.querySelector(selector)
const zh = document.documentElement.lang === 'zh-CN'
const t = (en, cn) => (zh ? cn : en)
const root = document.documentElement
const color = matchMedia('(prefers-color-scheme: dark)')
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : color.matches)
function updateTheme() {
  const dark = isDark()
  $('#theme').setAttribute('aria-pressed', String(dark))
  for (const image of document.querySelectorAll('.shot img[data-dark]')) {
    const src = dark ? image.dataset.dark : image.dataset.light
    if (image.getAttribute('src') !== src) image.src = src
    image.parentElement.href = src
  }
}
color.addEventListener('change', updateTheme)
updateTheme()
$('#theme').onclick = () => {
  root.dataset.theme = isDark() ? 'light' : 'dark'
  try {
    localStorage.setItem('theme', root.dataset.theme)
  } catch {}
  updateTheme()
}

const chapters = $('#chapters'),
  drawer = $('#drawer'),
  menu = $('#menu')
const rail = $('.rail')
const showCurrent = () => {
  const current = chapters.querySelector('[aria-current]')
  const area = chapters.parentElement
  if (current.getBoundingClientRect().bottom > area.getBoundingClientRect().bottom - 15)
    area.scrollTop = current.offsetTop - area.clientHeight * 0.65
}
showCurrent()
menu.onclick = () => {
  drawer.append(chapters)
  drawer.showModal()
  menu.setAttribute('aria-expanded', 'true')
  showCurrent()
}
drawer.onclose = () => {
  rail.append(chapters)
  menu.setAttribute('aria-expanded', 'false')
  showCurrent()
}
matchMedia('(max-width: 880px)').onchange = () => drawer.close()
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('button').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('a')) dialog.close()
    if (e.target !== dialog) return
    const bounds = dialog.getBoundingClientRect()
    if (
      e.clientX < bounds.left ||
      e.clientX > bounds.right ||
      e.clientY < bounds.top ||
      e.clientY > bounds.bottom
    )
      dialog.close()
  })
}

const sections = [...document.querySelectorAll('article h2')]
const outline = [...document.querySelectorAll('.outline nav a')]
function indicate() {
  const active = sections.findLastIndex((h) => h.getBoundingClientRect().top < 140)
  const last = window.innerHeight + scrollY >= document.body.scrollHeight - 1
  outline.forEach((a, i) => {
    if (i === (last ? sections.length - 1 : active)) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}
indicate()
addEventListener('scroll', indicate, { passive: true })

for (const pre of document.querySelectorAll('pre')) {
  const copy = document.createElement('button')
  copy.className = 'copy'
  copy.textContent = t('Copy', '复制')
  copy.onclick = async () => {
    const code = pre.querySelector('code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      copy.textContent = t('Copied', '已复制')
    } catch {
      window.getSelection().selectAllChildren(code)
      copy.textContent = t('Press ⌘C', '请按 ⌘C')
    }
    setTimeout(() => (copy.textContent = t('Copy', '复制')), 1800)
  }
  pre.prepend(copy)
}

const finder = $('#finder'),
  input = $('#finder input'),
  results = $('#results'),
  message = $('#status')
let index, cursor
const normalize = (s) => s.toLowerCase().normalize('NFKC')
function select(i) {
  cursor = i
  const nodes = [...results.children]
  nodes.forEach((a, j) => a.setAttribute('aria-selected', String(i === j)))
  if (nodes[i]) {
    input.setAttribute('aria-activedescendant', nodes[i].id)
    nodes[i].scrollIntoView({ block: 'nearest' })
  } else input.removeAttribute('aria-activedescendant')
}
function query() {
  if (!index) return
  const terms = normalize(input.value).split(/\s+/).filter(Boolean)
  const matches = []
  for (const entry of index) {
    if (!terms.length && entry.heading) continue
    const title = normalize(entry.title),
      heading = normalize(entry.heading || ''),
      body = normalize(entry.body)
    const scores = terms.map((word) =>
      heading.includes(word)
        ? 10
        : title.includes(word)
          ? entry.heading
            ? 3
            : 12
          : body.includes(word)
            ? 1
            : 0,
    )
    if (entry.heading && !terms.some((word) => heading.includes(word) || body.includes(word))) continue
    if (scores.every(Boolean)) matches.push({ entry, score: scores.reduce((a, b) => a + b, 0) })
  }
  matches.sort((a, b) => b.score - a.score)
  message.textContent = !terms.length
    ? t('All guides', '全部指南')
    : matches.length
      ? t(matches.length === 1 ? '1 result' : `${matches.length} results`, `${matches.length} 条结果`)
      : t('No matches. Try “PDF” or “shortcut”.', '没有找到相关内容。试试“PDF”或“快捷键”。')
  results.replaceChildren()
  for (const { entry } of matches) {
    const a = document.createElement('a'),
      detail = document.createElement('span')
    a.id = 'match-' + results.childElementCount
    a.href = entry.url
    a.setAttribute('role', 'option')
    a.tabIndex = -1
    a.textContent = entry.heading || entry.title
    detail.textContent = entry.heading ? entry.title : entry.body
    a.append(detail)
    a.onpointermove = (e) => {
      if (e.pointerType === 'mouse' && a.getAttribute('aria-selected') !== 'true')
        select([...results.children].indexOf(a))
    }
    results.append(a)
  }
  input.setAttribute('aria-expanded', String(!!matches.length))
  select(0)
}
async function openSearch() {
  if (finder.open || drawer.open) return
  finder.showModal()
  input.value = ''
  input.focus()
  if (!index) {
    message.textContent = t('Loading…', '正在加载…')
    try {
      const response = await fetch(t('/search.json', '/zh/search.json'))
      if (!response.ok) throw Error()
      index = await response.json()
    } catch {
      message.textContent = t('Couldn’t load search. Reopen to try again.', '搜索加载失败，请重新打开再试。')
      return
    }
  }
  query()
}
$('#search').onclick = openSearch
input.oninput = query
input.onkeydown = (e) => {
  const n = results.childElementCount
  if (e.isComposing) return
  if (e.key === 'Escape') {
    e.preventDefault()
    finder.close()
    return
  }
  if (!n) return
  if (e.key === 'Enter') results.children[cursor].click()
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    select((cursor + n + (e.key === 'ArrowDown' ? 1 : -1)) % n)
  }
}
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || e.target.matches('input,textarea,[contenteditable]')) return
  if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || e.key === '/') {
    e.preventDefault()
    openSearch()
  }
})
