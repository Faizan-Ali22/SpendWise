// Checks wiki/ against the repo: every page is in the index and every index line has a page,
// frontmatter is complete, links resolve, and file paths the pages name still exist.
// Run: npm run check:wiki   (no dependencies; also runs in .github/workflows/wiki.yml)
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, normalize, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const wiki = join(root, 'wiki')
const pagesDir = join(wiki, 'pages')
const FIELDS = ['title', 'category', 'summary', 'sources', 'related', 'updated']
const CATEGORIES = ['architecture', 'systems', 'key-files', 'known-bugs', 'decisions']
// a backticked path is checked when it starts with one of these; lib/, components/ and views/ are under src/
const ROOTS = ['src/', 'docs/', 'wiki/', 'scripts/', 'sw/', 'public/', '.github/', '.claude/']
const SRC_ROOTS = ['lib/', 'components/', 'views/', 'test/']

const problems = []
const fail = (file, msg) => problems.push(`${relative(root, file)}: ${msg}`)

function frontmatter(file, text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) return fail(file, 'no frontmatter'), null
  const fm = {}
  let key = null
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (kv) {
      key = kv[1]
      fm[key] = kv[2] === '' ? [] : kv[2] === '[]' ? [] : kv[2]
    } else if (key && /^\s+-\s+/.test(line)) {
      if (!Array.isArray(fm[key])) fm[key] = []
      fm[key].push(line.replace(/^\s+-\s+/, ''))
    }
  }
  for (const f of FIELDS) if (!(f in fm)) fail(file, `frontmatter is missing "${f}"`)
  if (fm.category && !CATEGORIES.includes(fm.category)) fail(file, `unknown category "${fm.category}" (use ${CATEGORIES.join(', ')})`)
  if (fm.updated && !/^\d{4}-\d{2}-\d{2}$/.test(fm.updated)) fail(file, `"updated" should be YYYY-MM-DD`)
  if (Array.isArray(fm.sources) && !fm.sources.length) fail(file, '"sources" is empty')
  for (const r of Array.isArray(fm.related) ? fm.related : []) {
    if (!existsSync(join(pagesDir, r.endsWith('.md') ? r : `${r}.md`))) fail(file, `related page "${r}" doesn't exist`)
  }
  return fm
}

function checkLinks(file, text) {
  const body = text.replace(/```[\s\S]*?```/g, '')
  for (const [, target] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue
    const path = normalize(join(dirname(file), target.split('#')[0]))
    if (!existsSync(path)) fail(file, `link to missing file ${target}`)
  }
  for (const [, code] of body.matchAll(/`([^`\n]+)`/g)) {
    if (/[*<>{}\s]|\.\.\./.test(code)) continue
    const base = code.replace(/[:#].*$/, '').replace(/\/$/, '')
    let path
    if (ROOTS.some((r) => base.startsWith(r))) path = join(root, base)
    else if (SRC_ROOTS.some((r) => base.startsWith(r))) path = join(root, 'src', base)
    else if (/^[\w.-]+\.(md|json|ya?ml|mjs)$/.test(base) && /^[A-Z]/.test(base)) path = join(root, base)
    else continue
    if (!existsSync(path)) fail(file, `names ${code}, which doesn't exist`)
  }
}

const pages = existsSync(pagesDir) ? readdirSync(pagesDir).filter((f) => f.endsWith('.md')) : []
const index = readFileSync(join(wiki, 'index.md'), 'utf8')
const listed = new Set([...index.matchAll(/\]\(pages\/([^)#]+)\)/g)].map((m) => m[1]))

for (const p of pages) {
  const file = join(pagesDir, p)
  const text = readFileSync(file, 'utf8')
  frontmatter(file, text)
  checkLinks(file, text)
  if (!listed.has(p)) fail(join(wiki, 'index.md'), `doesn't list pages/${p}`)
}
for (const l of listed) if (!pages.includes(l)) fail(join(wiki, 'index.md'), `lists pages/${l}, which doesn't exist`)
checkLinks(join(wiki, 'index.md'), index)

const log = readFileSync(join(wiki, 'log.md'), 'utf8')
for (const line of log.split('\n').filter((l) => l.startsWith('## '))) {
  if (!/^## \[\d{4}-\d{2}-\d{2}\] [\w-]+ \| .+/.test(line)) fail(join(wiki, 'log.md'), `heading should be "## [YYYY-MM-DD] action | title": ${line}`)
}
checkLinks(join(wiki, 'log.md'), log)

const adrDir = join(root, 'docs', 'adr')
if (existsSync(adrDir)) for (const a of readdirSync(adrDir).filter((f) => f.endsWith('.md'))) checkLinks(join(adrDir, a), readFileSync(join(adrDir, a), 'utf8'))
if (existsSync(join(root, 'GLOSSARY.md'))) checkLinks(join(root, 'GLOSSARY.md'), readFileSync(join(root, 'GLOSSARY.md'), 'utf8'))

if (problems.length) {
  console.error(`Wiki check found ${problems.length} problem${problems.length > 1 ? 's' : ''}:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(`Wiki check passed: ${pages.length} pages, index, log${existsSync(adrDir) ? ', decision records' : ''}.`)
