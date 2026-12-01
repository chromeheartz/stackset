import { mkdir, rm, writeFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { L, say } from './i18n.js'
import { CLIENT, SERVER, STYLE, V, type Answers, type Ctx, type Layer, type Wrap } from './options.js'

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
  if (a.framework === 'vite') return l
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

/** Provider를 바깥부터 순서대로 감싼 JSX */
function wrapTree(wraps: Wrap[], inner: string): string {
  let tree = inner
  for (const w of [...wraps].reverse()) tree = enclose(w.open, w.close, tree)
  return tree
}

/** 답을 받아 "경로 → 내용" 목록을 만든다. 디스크에는 아무것도 쓰지 않는다. */
export function buildFiles(a: Answers, pm: PackageManager): Record<string, string> {
  const next = a.framework !== 'vite'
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

  // App: 세 프레임워크가 같은 파일을 쓴다. App Router에서는 hook을 쓰므로 클라이언트 컴포넌트로 둔다
  const useClient = a.framework === 'next-app' ? "'use client'\n\n" : ''
  const look = style.app!
  const sc = server.component!
  const cc = client.component!
  app[`src/App.${ctx.jx}`] =
    useClient +
    [
      ...look.imports,
      `import { ${cc.name} } from './${cc.file}'`,
      `import { ${sc.name} } from './${sc.file}'`,
      ...(look.decl ? ['', look.decl] : []),
      '',
      'export default function App() {',
      '  return (',
      indent(
        enclose(
          look.open,
          look.close,
          [
            `<h1>${a.name}</h1>`,
            '<section>',
            `  <h2>${L('서버 상태', 'Server state')}: ${say(server.label)}</h2>`,
            `  <${sc.name} />`,
            '</section>',
            '<section>',
            `  <h2>${L('클라이언트 상태', 'Client state')}: ${say(client.label)}</h2>`,
            `  <${cc.name} />`,
            '</section>',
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

  if (a.framework === 'vite') Object.assign(app, viteEntry(a, ctx, layers, wraps, wrapImports(0), sides(0)))
  else Object.assign(app, nextEntry(a, ctx, layers, wraps, wrapImports(1), sides(1)))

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
              types: ['vite/client'],
            },
            include: ['src', ...include],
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
    scripts: {
      ...(next
        ? { dev: 'next dev', build: 'next build', start: 'next start' }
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
      ...(a.ts ? tsDeps : {}),
      // JS 프로젝트에는 타입 패키지를 넣지 않는다
      ...Object.fromEntries(Object.entries(merge('devDeps')).filter(([k]) => a.ts || !k.startsWith('@types/'))),
    }),
  })

  const ignore = [
    'node_modules',
    ...(next ? ['.next', 'out', 'next-env.d.ts', '*.tsbuildinfo'] : ['dist']),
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
      build: { dependsOn: ['^build'], outputs: next ? ['.next/**', '!.next/cache/**'] : ['dist/**'] },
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
  files[`vite.config.${ctx.x}`] = [
    "import { defineConfig } from 'vite'",
    "import react from '@vitejs/plugin-react'",
    ...plugins.map((p) => p.import),
    '',
    'export default defineConfig({',
    `  plugins: [${['react()', ...plugins.map((p) => p.call)].join(', ')}],`,
    '})',
    '',
  ].join('\n')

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
