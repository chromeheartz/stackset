import { mkdir, rm, writeFile, stat } from 'node:fs/promises'
import { dirname, join, posix } from 'node:path'
import { L, say } from './i18n.js'
import { CLIENT, FRAMEWORK, SERVER, STYLE, V, isNext, type Answers, type Ctx, type Layer, type Wrap } from './options.js'

export interface PackageManager {
  name: 'npm' | 'pnpm' | 'yarn' | 'bun'
  version?: string
}

const json = (v: unknown): string => JSON.stringify(v, null, 2) + '\n'
const indent = (s: string, n: number): string => s.replace(/^(?=.)/gm, ' '.repeat(n))
const sortKeys = (o: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))

/** Next.js면 next, 그 위에 nextApp/nextPages 값을 덮어쓴다 */
function resolve(l: Layer, a: Answers): Layer {
  if (!isNext(a.framework)) return l
  return { ...l, ...l.next, ...(a.framework === 'next-app' ? l.nextApp : l.nextPages) }
}

/** '~/x'(src 기준)를 src 안 깊이 depth에 있는 파일에서 쓰는 상대 경로로 바꾼다 */
const fromSrc = (spec: string, depth: number) => spec.replace(/'~\//g, depth === 0 ? "'./" : `'${'../'.repeat(depth)}`)

/** open과 close로 inner를 감싼다. open의 둘째 줄부터, close의 마지막 줄 전까지는 안쪽 내용이라 들여 쓴다 */
function enclose(open: string, close: string, inner: string): string {
  const [o0, ...oRest] = open.split('\n')
  const cLines = close.split('\n')
  const cLast = cLines.pop()!
  return [o0, ...[...oRest, inner, ...cLines].map((l) => indent(l, 2)), cLast].join('\n')
}

const BRACE = 'M94 50 C70 50 72 70 72 92 L72 106 C72 119 66 126 52 128 C66 130 72 137 72 150 L72 164 C72 186 70 206 94 206'

const IMPORT = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+'([^']+)'|(?:^|\n)import\s+'([^']+)'/g
const stem = (p: string) => p.replace(/\.(t|j)sx?$/, '').replace(/\/index$/, '')

/** 예제(components와 서버·클라이언트 예제 파일) 중에서, App을 빼고 남는 파일이 하나도 불러오지 않는 것. 지워도 import가 깨지지 않는다 */
export function deletable(files: Record<string, string>): string[] {
  const isApp = (p: string) => /^src\/App\.(t|j)sx$/.test(p)
  const imports = (p: string) =>
    [...files[p].matchAll(IMPORT)]
      .map((m) => m[1] ?? m[2])
      .filter((spec) => spec.startsWith('.') || spec.startsWith('~/'))
      .map((spec) => stem(spec.startsWith('~/') ? 'src/' + spec.slice(2) : posix.normalize(posix.join(posix.dirname(p), spec))))
  const safe = new Set(Object.keys(files).filter((p) => /^src\/(components|api|queries|hooks|graphql|features|atoms|stores|state|sagas|services)\//.test(p) && /\.(t|j)sx?$/.test(p)))
  for (let changed = true; changed; ) {
    changed = false
    for (const f of safe) {
      const used = Object.keys(files).some((g) => !safe.has(g) && !isApp(g) && /\.(t|j)sx?$/.test(g) && imports(g).includes(stem(f)))
      if (used) {
        safe.delete(f)
        changed = true
      }
    }
  }
  return [...safe].sort()
}

/** Provider를 바깥부터 순서대로 감싼 JSX */
function wrapTree(wraps: Wrap[], inner: string): string {
  let tree = inner
  for (const w of [...wraps].reverse()) tree = enclose(w.open, w.close, tree)
  return tree
}

/** 답을 받아 "경로 → 내용" 목록을 만든다. 디스크에는 아무것도 쓰지 않는다. */
export function buildFiles(a: Answers, pm: PackageManager): Record<string, string> {
  const next = isNext(a.framework)
  const electron = a.framework === 'electron'
  const ctx: Ctx = {
    a,
    x: a.ts ? 'ts' : 'js',
    jx: a.ts ? 'tsx' : 'jsx',
    t: (s) => (a.ts ? s : ''),
    next,
    envKey: (k) => (next ? `NEXT_PUBLIC_${k}` : `VITE_${k}`),
    env: (k) => (next ? `process.env.NEXT_PUBLIC_${k} ?? ''` : `import.meta.env.VITE_${k}`),
  }
  const server = resolve(SERVER[a.server], a)
  const client = resolve(CLIENT[a.client], a)
  const style = resolve(STYLE[a.style], a)
  const layers: Layer[] = [server, client, style]

  const app: Record<string, string> = {}
  for (const l of layers) Object.assign(app, l.files?.(ctx))

  const merge = (k: 'deps' | 'devDeps' | 'scripts') => Object.assign({}, ...layers.map((l) => l[k] ?? {}))

  // Provider: 스타일 registry가 가장 바깥, 그 안에 서버 상태, 가장 안쪽이 클라이언트 상태
  const wraps = [style, server, client].flatMap((l) => (l.wrap ? [l.wrap] : []))
  const sideImports = layers.flatMap((l) => l.sideImports ?? [])
  const wrapImports = (depth: number) => wraps.flatMap((w) => w.imports.map((i) => fromSrc(i, depth)))
  const sides = (depth: number) => sideImports.map((p) => fromSrc(`import '${p}'`, depth))

  if (electron) Object.assign(app, electronFiles(ctx))
  // App보다 진입 파일을 먼저 만든다. "지워도 되는 파일"을 계산하려면 App 말고 누가 무엇을 불러오는지 알아야 해서다
  if (!next) Object.assign(app, viteEntry(a, ctx, layers, wraps, wrapImports(0), sides(0)))
  if (next) Object.assign(app, nextEntry(a, ctx, layers, wraps, wrapImports(1), sides(1)))

  // App: 세 프레임워크가 같은 파일을 쓴다. App Router에서는 hook을 쓰므로 클라이언트 컴포넌트로 둔다
  const useClient = a.framework === 'next-app' ? "'use client'\n\n" : ''
  const look = style.app!
  const sc = server.component!
  const cc = client.component!
  const own = (l: Layer) => Object.keys(l.files?.(ctx) ?? {}).filter((p) => p.startsWith('src/') && !p.startsWith('src/components/'))
  const code = (p: string) => `<code>${p}</code>`
  const where: [string, string[]][] = [
    [L('서버 상태', 'Server state'), [`src/${sc.file}.${ctx.jx}`, ...own(server)]],
    [L('클라이언트 상태', 'Client state'), [`src/${cc.file}.${ctx.jx}`, ...own(client)]],
    [L('스타일', 'Styling'), Object.keys(style.files?.(ctx) ?? {})],
    ...(electron ? [['Electron', [`electron/main.${ctx.x}`, `electron/preload.${ctx.x}`]] as [string, string[]]] : []),
  ]
  const fresh = deletable(app)
  const logo = [
    '<svg className="logo" viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" aria-label="stackset">',
    `  <path d="${BRACE}" />`,
    `  <path d="${BRACE}" transform="matrix(-1 0 0 1 256 0)" />`,
    '  <path d="M102 98 H154 M102 128 H154 M102 158 H154" />',
    '</svg>',
  ]
  const card = (title: string, file: string, inner: string[]) => [
    '<section>',
    `  <h2>${title}</h2>`,
    `  <code className="file">${file}</code>`,
    ...inner.map((l) => `  ${l}`),
    '</section>',
  ]
  app[`src/App.${ctx.jx}`] =
    useClient +
    [
      ...look.imports,
      `import { ${cc.name} } from './${cc.file}'`,
      `import { ${sc.name} } from './${sc.file}'`,
      ...(electron ? ["import { Ping } from './components/Ping'"] : []),
      ...(look.decl ? ['', look.decl] : []),
      '',
      'export default function App() {',
      '  return (',
      indent(
        enclose(
          look.open,
          look.close,
          [
            '<header className="guide">',
            ...logo.map((l) => `  ${l}`),
            `  <h1>${a.name}</h1>`,
            `  <p className="hint">Edit ${code(`src/App.${ctx.jx}`)} and save to reload.</p>`,
            '  <ul className="chips">',
            ...[FRAMEWORK[a.framework].label, say(server.label), say(client.label), say(style.label)].map((t) => `    <li>${t}</li>`),
            '  </ul>',
            `  <h2>${L('파일 위치', 'Where things live')}</h2>`,
            '  <ul className="map">',
            ...where.map(([t, files]) => `    <li><b>${t}</b>${files.map(code).join('')}</li>`),
            '  </ul>',
            `  <h2>${L('처음부터 시작하기', 'Start from scratch')}</h2>`,
            `  <p className="fresh">${L('예제를 걷어 내려면 이 App을 비우고 아래 파일을 지우세요. Provider와 설정 파일은 그대로 두면 됩니다.', 'To drop the examples, empty this App and delete the files below. Providers and config stay as they are.')}</p>`,
            '  <ul className="fresh-files">',
            ...fresh.map((f) => `    <li>${code(f)}</li>`),
            '  </ul>',
            '</header>',
            '<div className="demos">',
            ...[
              ...card(`${L('서버 상태', 'Server state')} · ${say(server.label)}`, `src/${sc.file}.${ctx.jx}`, [`<${sc.name} />`]),
              ...card(`${L('클라이언트 상태', 'Client state')} · ${say(client.label)}`, `src/${cc.file}.${ctx.jx}`, [`<${cc.name} />`]),
              ...(electron ? card('Electron IPC', `electron/main.${ctx.x}`, ['<Ping />']) : []),
              // 만든 도구를 알리는 카드. 어느 언어로 만들어도 영어로 둔다. 필요 없으면 이 footer만 지우면 된다
              '<footer>',
              '  <p>Made with stackset. If it helped, a ⭐ on GitHub means a lot!</p>',
              '  <p>Found a bug or want another library? Issues and PRs are welcome.</p>',
              '  <p>',
              '    <a href="https://github.com/chromeheartz/stackset" target="_blank" rel="noreferrer">⭐ GitHub</a>',
              '    <a href="https://github.com/chromeheartz/stackset/issues" target="_blank" rel="noreferrer">Open an issue</a>',
              '  </p>',
              '</footer>',
            ].map((l) => `  ${l}`),
            '</div>',
          ].join('\n'),
        ),
        4,
      ),
      '  )',
      '}',
      '',
    ].join('\n')
  if (useClient) {
    for (const p of Object.keys(app)) if (p.startsWith('src/components/')) app[p] = useClient + app[p]
  }

  if (a.ts) {
    const include = layers.flatMap((l) => l.tsInclude ?? [])
    app['tsconfig.json'] = json(
      next
        ? {
            // create-next-app 16 템플릿과 같은 설정. next build가 필요하면 스스로 고친다
            compilerOptions: {
              target: 'ES2017',
              lib: ['dom', 'dom.iterable', 'esnext'],
              allowJs: true,
              skipLibCheck: true,
              strict: true,
              noEmit: true,
              esModuleInterop: true,
              module: 'esnext',
              moduleResolution: 'bundler',
              resolveJsonModule: true,
              isolatedModules: true,
              jsx: 'react-jsx',
              incremental: true,
              plugins: [{ name: 'next' }],
            },
            include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts', '.next/dev/types/**/*.ts', ...include],
            exclude: ['node_modules'],
          }
        : {
            compilerOptions: {
              target: 'ES2022',
              lib: ['ES2022', 'DOM', 'DOM.Iterable'],
              module: 'ESNext',
              moduleResolution: 'bundler',
              jsx: 'react-jsx',
              strict: true,
              noEmit: true,
              skipLibCheck: true,
              isolatedModules: true,
              types: ['vite/client', ...(electron ? ['node'] : [])],
            },
            include: ['src', ...(electron ? ['electron'] : []), ...include],
          },
    )
  }

  const mono = a.repo === 'mono'
  const engines = { node: `>=${a.node}` }
  const tsDeps = {
    typescript: next ? V['typescript-next'] : V.typescript,
    '@types/react': V['@types/react'],
    '@types/react-dom': V['@types/react-dom'],
    '@types/node': `^${a.node}`,
  }
  app['package.json'] = json({
    name: mono ? 'web' : a.name,
    private: true,
    version: '0.0.0',
    type: 'module',
    ...(electron ? { main: './out/main/main.js' } : {}),
    scripts: {
      ...(next
        ? { dev: 'next dev', build: 'next build', start: 'next start' }
        : electron
          ? // ponytail: Electron 45부터 설치 때 실행 파일을 받지 않아서, electron-vite가 찾기 전에 install-electron으로 받아 둔다 (이미 있으면 바로 끝난다)
            { dev: 'install-electron && electron-vite dev', build: a.ts ? 'tsc && electron-vite build' : 'electron-vite build', preview: 'install-electron && electron-vite preview' }
          : { dev: 'vite', build: a.ts ? 'tsc && vite build' : 'vite build', preview: 'vite preview' }),
      ...merge('scripts'),
    },
    ...(mono ? {} : { engines }),
    dependencies: sortKeys({
      react: V.react,
      'react-dom': V['react-dom'],
      ...(next ? { next: V.next } : {}),
      ...merge('deps'),
    }),
    devDependencies: sortKeys({
      ...(next ? {} : { vite: V.vite, '@vitejs/plugin-react': V['@vitejs/plugin-react'] }),
      ...(electron ? { electron: V.electron, 'electron-vite': V['electron-vite'] } : {}),
      ...(a.ts ? tsDeps : {}),
      // JS 프로젝트에는 타입 패키지를 넣지 않는다
      ...Object.fromEntries(Object.entries(merge('devDeps')).filter(([k]) => a.ts || !k.startsWith('@types/'))),
    }),
  })

  const ignore = [
    'node_modules',
    ...(next ? ['.next', 'out', 'next-env.d.ts', '*.tsbuildinfo'] : electron ? ['out'] : ['dist']),
    '.env*.local',
    ...layers.flatMap((l) => l.gitignore ?? []),
  ]
  if (!mono) {
    return { ...app, '.gitignore': ignore.join('\n') + '\n', '.nvmrc': `${a.node}\n` }
  }

  const out: Record<string, string> = {}
  for (const [p, c] of Object.entries(app)) out[`apps/web/${p}`] = c
  out['apps/web/.gitignore'] = ignore.join('\n') + '\n'
  out['.gitignore'] = 'node_modules\n.turbo\n'
  out['.nvmrc'] = `${a.node}\n`
  out['turbo.json'] = json({
    $schema: 'https://turborepo.com/schema.json',
    tasks: {
      build: { dependsOn: ['^build'], outputs: next ? ['.next/**', '!.next/cache/**'] : electron ? ['out/**'] : ['dist/**'] },
      dev: { cache: false, persistent: true },
    },
  })
  if (pm.name === 'pnpm') out['pnpm-workspace.yaml'] = "packages:\n  - 'apps/*'\n  - 'packages/*'\n"
  out['package.json'] = json({
    name: a.name,
    private: true,
    scripts: { dev: 'turbo run dev', build: 'turbo run build' },
    ...(pm.name === 'pnpm' ? {} : { workspaces: ['apps/*', 'packages/*'] }),
    // turbo 2는 packageManager 필드가 있어야 워크스페이스를 읽는다
    ...(pm.version ? { packageManager: `${pm.name}@${pm.version}` } : {}),
    engines,
    devDependencies: { turbo: V.turbo },
  })
  return out
}

function viteEntry(a: Answers, ctx: Ctx, layers: Layer[], wraps: Wrap[], imports: string[], sides: string[]): Record<string, string> {
  const files: Record<string, string> = {}
  files[`src/main.${ctx.jx}`] = [
    "import { StrictMode } from 'react'",
    "import { createRoot } from 'react-dom/client'",
    ...imports,
    ...sides,
    "import App from './App'",
    '',
    // Vite는 브라우저에서만 돌아서 모듈에서 한 번 만들면 된다
    ...wraps.flatMap((w) => (w.init ? [`const ${w.init.name} = ${w.init.make}`] : [])),
    ...(wraps.some((w) => w.init) ? [''] : []),
    `createRoot(document.getElementById('root')${ctx.t('!')}).render(`,
    '  <StrictMode>',
    indent(wrapTree(wraps, '<App />'), 4),
    '  </StrictMode>,',
    ')',
    '',
  ].join('\n')

  const plugins = layers.flatMap((l) => (l.vitePlugin ? [l.vitePlugin] : []))
  const pluginList = `plugins: [${['react()', ...plugins.map((p) => p.call)].join(', ')}],`
  const head = ["import react from '@vitejs/plugin-react'", ...plugins.map((p) => p.import), '']
  files[a.framework === 'electron' ? `electron.vite.config.${ctx.x}` : `vite.config.${ctx.x}`] = (
    a.framework === 'electron'
      ? [
          "import { defineConfig } from 'electron-vite'",
          ...head,
          // 화면(renderer)은 Vite 프로젝트와 같은 자리(index.html, src/)에 두고, main과 preload만 electron/에 둔다
          'export default defineConfig({',
          `  main: { build: { rollupOptions: { input: 'electron/main.${ctx.x}' } } },`,
          `  preload: { build: { rollupOptions: { input: 'electron/preload.${ctx.x}' } } },`,
          "  renderer: {",
          "    root: '.',",
          "    build: { rollupOptions: { input: 'index.html' } },",
          `    ${pluginList}`,
          '  },',
          '})',
          '',
        ]
      : ["import { defineConfig } from 'vite'", ...head, 'export default defineConfig({', `  ${pluginList}`, '})', '']
  ).join('\n')

  files['index.html'] = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${a.name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.${ctx.jx}"></script>
  </body>
</html>
`
  return files
}

/** main 프로세스, preload, 그리고 preload가 연 API를 화면에서 부르는 예제 */
function electronFiles(ctx: Ctx): Record<string, string> {
  const files: Record<string, string> = {}
  files[`electron/main.${ctx.x}`] = `import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'node:path'

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 760,
    // ESM preload(.mjs)는 sandbox를 끈 창에서만 불러올 수 있다
    webPreferences: { preload: join(import.meta.dirname, '../preload/preload.mjs'), sandbox: false },
  })
  // dev에서는 electron-vite가 띄운 개발 서버, build 뒤에는 만들어진 파일을 연다
  // target="_blank" 링크는 앱 창이 아니라 기본 브라우저로 연다
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(import.meta.dirname, '../renderer/index.html'))
}

ipcMain.handle('ping', () => \`pong from Electron \${process.versions.electron}\`)

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
`
  files[`electron/preload.${ctx.x}`] = `import { contextBridge, ipcRenderer } from 'electron'

// 화면에는 ipcRenderer를 통째로 주지 않고 필요한 함수만 연다
contextBridge.exposeInMainWorld('api', {
  ping: () => ipcRenderer.invoke('ping'),
})
`
  if (ctx.a.ts) files['src/electron.d.ts'] = 'interface Window {\n  api: { ping: () => Promise<string> }\n}\n'
  files[`src/components/Ping.${ctx.jx}`] = `import { useState } from 'react'

export function Ping() {
  const [reply, setReply] = useState${ctx.t('<string | null>')}(null)
  return (
    <p>
      <button onClick={() => window.api.ping().then(setReply)}>ping</button> {reply}
    </p>
  )
}
`
  return files
}

function nextEntry(a: Answers, ctx: Ctx, layers: Layer[], wraps: Wrap[], imports: string[], sides: string[]): Record<string, string> {
  const files: Record<string, string> = {}
  // Next.js는 서버에서도 렌더링하므로 요청마다 새 인스턴스를 만든다 (모듈에서 만들면 사용자끼리 캐시가 섞인다)
  const inits = wraps.flatMap((w) => (w.init ? [`  const [${w.init.name}] = useState(() => ${w.init.make})`] : []))
  const reactImport = (extra: string) => {
    const names = [...(inits.length ? ['useState'] : []), ...(a.ts && extra ? [extra] : [])]
    return names.length ? [`import { ${names.join(', ')} } from 'react'`] : []
  }

  if (a.framework === 'next-app') {
    const hasProviders = wraps.length > 0
    if (hasProviders) {
      files[`src/app/providers.${ctx.jx}`] = [
        "'use client'",
        '',
        ...reactImport('type ReactNode'),
        ...imports,
        '',
        `export function Providers({ children }${ctx.t(': { children: ReactNode }')}) {`,
        ...inits,
        '  return (',
        indent(wrapTree(wraps, '{children}'), 4),
        '  )',
        '}',
        '',
      ].join('\n')
    }
    files[`src/app/layout.${ctx.jx}`] = [
      ...(a.ts ? ["import type { Metadata } from 'next'", "import type { ReactNode } from 'react'"] : []),
      ...sides,
      ...(hasProviders ? ["import { Providers } from './providers'"] : []),
      '',
      `export const metadata${ctx.t(': Metadata')} = { title: '${a.name}' }`,
      '',
      `export default function RootLayout({ children }${ctx.t(': { children: ReactNode }')}) {`,
      '  return (',
      '    <html lang="ko">',
      `      <body>${hasProviders ? '\n        <Providers>{children}</Providers>\n      ' : '{children}'}</body>`,
      '    </html>',
      '  )',
      '}',
      '',
    ].join('\n')
    files[`src/app/page.${ctx.jx}`] = "import App from '../App'\n\nexport default function Page() {\n  return <App />\n}\n"
  } else {
    files[`src/pages/_app.${ctx.jx}`] = [
      ...(a.ts ? ["import type { AppProps } from 'next/app'"] : []),
      ...reactImport(''),
      ...imports,
      ...sides,
      '',
      `export default function MyApp({ Component, pageProps }${ctx.t(': AppProps')}) {`,
      ...inits,
      '  return (',
      indent(wrapTree(wraps, '<Component {...pageProps} />'), 4),
      '  )',
      '}',
      '',
    ].join('\n')
    files[`src/pages/index.${ctx.jx}`] =
      `import Head from 'next/head'\nimport App from '../App'\n\nexport default function Home() {\n  return (\n    <>\n      <Head>\n        <title>${a.name}</title>\n      </Head>\n      <App />\n    </>\n  )\n}\n`
  }

  const cfgs = layers.flatMap((l) => (l.nextConfig ? [l.nextConfig] : []))
  const wrap = cfgs.find((c) => c.wrap)?.wrap
  const options = cfgs.flatMap((c) => c.options ?? [])
  files[`next.config.${a.ts ? 'ts' : 'mjs'}`] = [
    ...(a.ts ? ["import type { NextConfig } from 'next'"] : []),
    ...cfgs.flatMap((c) => c.imports),
    '',
    ...cfgs.flatMap((c) => c.pre ?? []),
    ...(cfgs.some((c) => c.pre) ? [''] : []),
    `const nextConfig${ctx.t(': NextConfig')} = {${options.length ? '\n' + options.map((o) => `  ${o}`).join('\n') + '\n' : ''}}`,
    '',
    `export default ${wrap ? `${wrap}(nextConfig)` : 'nextConfig'}`,
    '',
  ].join('\n')
  return files
}

/** 폴더가 없거나 비어 있을 때만 쓴다. 쓰다가 실패하면 이번에 만든 폴더만 지운다. */
export async function writeProject(dir: string, files: Record<string, string>): Promise<void> {
  const existed = await stat(dir).then(
    () => true,
    () => false,
  )
  try {
    for (const [p, content] of Object.entries(files)) {
      const full = join(dir, p)
      await mkdir(dirname(full), { recursive: true })
      await writeFile(full, content)
    }
  } catch (e) {
    if (!existed) await rm(dir, { recursive: true, force: true })
    throw e
  }
}
