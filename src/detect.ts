import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { L, say } from './i18n.js'
import { CLIENT, DEFAULTS, FORCES_REDUX, FRAMEWORK, SERVER, STYLE, isNext, type Answers, type Framework, type Layer } from './options.js'

export type Shareable = Omit<Answers, 'name' | 'node' | 'graphqlUrl'> & { node?: number; graphqlUrl?: string }

export interface Detected {
  answers: Shareable
  /** [항목, 고른 값, 근거] */
  evidence: [string, string, string][]
  notes: string[]
  /** 앱 package.json이 있는 폴더 (모노레포면 apps/web 등) */
  appDir: string
}

const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.git', '.turbo', '.next', 'styled-system'])

async function readJson(path: string): Promise<Record<string, unknown> | undefined> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return undefined
  }
}

async function dirExists(path: string): Promise<boolean> {
  return readdir(path).then(
    () => true,
    () => false,
  )
}

async function exists(path: string): Promise<boolean> {
  return readFile(path).then(
    () => true,
    () => false,
  )
}

// ponytail: src 아래 소스 파일을 전부 읽는다. 아주 큰 레포에서 느리면 파일 수 상한을 둔다.
async function sourceFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  const walk = async (d: string) => {
    const entries = await readdir(d, { withFileTypes: true }).catch(() => [])
    for (const e of entries) {
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) await walk(join(d, e.name))
      } else if (/\.[cm]?[jt]sx?$/.test(e.name)) out.push(join(d, e.name))
    }
  }
  await walk(join(dir, 'src'))
  return out
}

const depsOf = (pkg: Record<string, unknown> | undefined): Record<string, string> => ({
  ...(pkg?.dependencies as Record<string, string> | undefined),
  ...(pkg?.devDependencies as Record<string, string> | undefined),
})

/** 모노레포면 React를 쓰는 첫 번째 앱을 찾는다 */
async function findApp(root: string): Promise<{ dir: string; mono: boolean; others: string[] }> {
  const rootPkg = await readJson(join(root, 'package.json'))
  const mono = Boolean(rootPkg?.workspaces) || (await exists(join(root, 'pnpm-workspace.yaml'))) || (await exists(join(root, 'turbo.json')))
  if (!mono) return { dir: root, mono, others: [] }
  const apps: string[] = []
  for (const group of ['apps', 'packages']) {
    const entries = await readdir(join(root, group), { withFileTypes: true }).catch(() => [])
    for (const e of entries) {
      if (!e.isDirectory()) continue
      const dir = join(root, group, e.name)
      if ('react' in depsOf(await readJson(join(dir, 'package.json')))) apps.push(dir)
    }
  }
  return { dir: apps[0] ?? root, mono, others: apps.slice(1) }
}

/** 프로젝트의 package.json과 소스를 보고 stackset의 답으로 바꾼다 */
export async function detect(root: string): Promise<Detected> {
  const rootPkg = await readJson(join(root, 'package.json'))
  if (!rootPkg) throw new Error(L(`${root}에 package.json이 없어요. 프로젝트 폴더에서 실행해 주세요.`, `No package.json in ${root}. Run this inside a project folder.`))

  const app = await findApp(root)
  const deps = { ...depsOf(rootPkg), ...depsOf(await readJson(join(app.dir, 'package.json'))) }
  if (!('react' in deps)) throw new Error(L('react 의존성이 없어요. stackset은 React 프로젝트만 읽을 수 있어요.', 'No react dependency. stackset can only read React projects.'))

  const evidence: Detected['evidence'] = []
  const notes: string[] = []
  if (app.others.length) notes.push(L(`React 앱이 여러 개라 ${app.dir.slice(root.length + 1)}를 기준으로 읽었어요.`, `Found several React apps; read ${app.dir.slice(root.length + 1)}.`))

  let code: string | undefined
  const codeMatches = async (re: RegExp) => {
    code ??= (await Promise.all((await sourceFiles(app.dir)).map((f) => readFile(f, 'utf8')))).join('\n')
    return re.test(code)
  }

  async function pick<Id extends string>(field: string, table: Record<Id, Layer>, fallback: NoInfer<Id>, fallbackWhy: string): Promise<Id> {
    const hits: Id[] = []
    const why: Partial<Record<Id, string>> = {}
    for (const id of Object.keys(table) as Id[]) {
      const l = table[id]
      const pkg = l.detect?.find((d) => d in deps)
      if (!pkg) continue
      if (l.detectCode && !(await codeMatches(l.detectCode))) continue
      hits.push(id)
      why[id] = l.detectCode ? `${pkg} + ${L('코드에', 'code has')} ${l.detectCode.source.replace(/\\[bs]\*?|\\\(|\\/g, '')}` : pkg
    }
    if (!hits.length) {
      evidence.push([field, say(table[fallback].label), fallbackWhy])
      return fallback
    }
    evidence.push([field, say(table[hits[0]].label), why[hits[0]]!])
    if (hits.length > 1) notes.push(
        `${field}: ` +
          L(
            `${hits.map((h) => say(table[h].label)).join(', ')}가 함께 있어서 ${say(table[hits[0]].label)}로 골랐어요.`,
            `found ${hits.map((h) => say(table[h].label)).join(', ')}; picked ${say(table[hits[0]].label)}.`,
          ),
      )
    return hits[0]
  }

  // Next.js면 app/ 폴더가 있는지로 App Router와 Pages Router를 가른다 (둘 다 있으면 App Router)
  let framework: Framework = 'vite'
  if ('next' in deps) {
    const hasApp = (await exists(join(app.dir, 'src/app/layout.tsx'))) || (await exists(join(app.dir, 'src/app/layout.jsx'))) || (await dirExists(join(app.dir, 'app'))) || (await dirExists(join(app.dir, 'src/app')))
    framework = hasApp ? 'next-app' : 'next-pages'
  } else if ('electron' in deps) framework = 'electron'
  evidence.push([
    L('프레임워크', 'Framework'),
    FRAMEWORK[framework].label,
    framework === 'vite' ? L('next 없음', 'no next') : framework === 'electron' ? 'electron' : framework === 'next-app' ? L('next + app/ 폴더', 'next + app/ folder') : L('next + pages/ 폴더', 'next + pages/ folder'),
  ])
  if (isNext(framework) && !(await dirExists(join(app.dir, 'src')))) notes.push(L('src/ 폴더 없이 루트에 app/, pages/를 둔 구조예요. 새 프로젝트는 src/ 아래에 만들어져요.', 'app/ or pages/ sits at the root without src/. New projects are created under src/.'))

  const ts = 'typescript' in deps || (await exists(join(app.dir, 'tsconfig.json')))
  evidence.push(['TypeScript', ts ? L('예', 'yes') : L('아니오', 'no'), ts ? L('typescript 의존성', 'typescript dependency') : L('typescript 없음', 'no typescript')])
  evidence.push([L('레포', 'Repo'), app.mono ? L('모노레포', 'monorepo') : L('단일 레포', 'single repo'), app.mono ? L('워크스페이스 설정', 'workspaces config') : L('워크스페이스 없음', 'no workspaces')])

  const server = await pick(L('서버 상태', 'Server state'), SERVER, 'none', L('해당 라이브러리 없음', 'none of the libraries'))
  let client: Answers['client']
  if (FORCES_REDUX.includes(server)) {
    client = 'redux-toolkit'
    evidence.push([L('클라이언트 상태', 'Client state'), say(CLIENT[client].label), L(`${say(SERVER[server].label)}와 같은 store`, `same store as ${say(SERVER[server].label)}`)])
  } else {
    client = await pick(L('클라이언트 상태', 'Client state'), CLIENT, 'none', L('해당 라이브러리 없음', 'none of the libraries'))
  }
  if (isNext(framework) && client === 'recoil') notes.push(L('Recoil은 React 19에서 실행되지 않아서 Next.js와 함께 만들 수 없어요. 공유 명령의 --client를 바꿔 주세요.', 'Recoil does not run on React 19, so it cannot be created with Next.js. Change --client in the shared command.'))
  const style = await pick(L('스타일', 'Styling'), STYLE, 'css-modules', L('해당 라이브러리 없음, 기본 CSS로 봄', 'no styling library, treated as plain CSS'))

  const answers: Shareable = { framework, ts, repo: app.mono ? 'mono' : 'single', server, client, style }

  const nvmrc = await readFile(join(root, '.nvmrc'), 'utf8').catch(() => '')
  const engines = (rootPkg.engines as Record<string, string> | undefined)?.node ?? ''
  const node = Number(/(\d+)/.exec(nvmrc.trim() || engines)?.[1])
  if (node >= 18) {
    answers.node = node
    evidence.push(['Node', String(node), nvmrc ? '.nvmrc' : 'engines.node'])
  }

  if (server === 'apollo' || server === 'urql') {
    const env = await readFile(join(app.dir, '.env'), 'utf8').catch(() => '')
    // Vite는 VITE_, Next.js는 NEXT_PUBLIC_ 접두어를 쓴다
    const url = /^(?:VITE|NEXT_PUBLIC)_GRAPHQL_URL=(.+)$/m.exec(env)?.[1]?.trim()
    if (url && url !== DEFAULTS.graphqlUrl) answers.graphqlUrl = url
  }

  return { answers, evidence, notes, appDir: app.dir }
}

const shellQuote = (s: string): string => (/^[\w./:@-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)

/** 받은 사람이 붙여 넣으면 같은 조합으로 만들어지는 한 줄 명령. 이름은 받는 사람이 정하도록 비운다. */
export function shareCommand(a: Shareable): string {
  const flags = [
    `--framework ${a.framework}`,
    ...(a.ts ? [] : ['--js']),
    `--repo ${a.repo}`,
    `--server ${a.server}`,
    // RTK Query, redux-saga면 CLI가 Redux Toolkit으로 정하므로 적지 않는다
    ...(FORCES_REDUX.includes(a.server) ? [] : [`--client ${a.client}`]),
    `--style ${a.style}`,
    ...(a.node ? [`--node ${a.node}`] : []),
    ...(a.graphqlUrl && a.graphqlUrl !== DEFAULTS.graphqlUrl ? [`--graphql-url ${shellQuote(a.graphqlUrl)}`] : []),
  ]
  return `npx create-stackset@latest ${flags.join(' ')}`
}
