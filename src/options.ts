import { L, type Text } from './i18n.js'

// 질문 선택지와, 각 선택이 프로젝트에 더하는 것(레이어)을 한곳에 둔다.

export const SERVER_IDS = ['tanstack-query', 'swr', 'rtk-query', 'redux-saga', 'apollo', 'urql', 'none'] as const
export const CLIENT_IDS = ['zustand', 'jotai', 'redux-toolkit', 'recoil', 'mobx', 'valtio', 'none'] as const
export const STYLE_IDS = ['tailwind', 'css-modules', 'sass', 'styled-components', 'emotion', 'vanilla-extract', 'panda'] as const
export const REPO_IDS = ['single', 'mono'] as const
export const FRAMEWORK_IDS = ['vite', 'next-app', 'next-pages', 'electron'] as const

export type ServerId = (typeof SERVER_IDS)[number]
export type ClientId = (typeof CLIENT_IDS)[number]
export type StyleId = (typeof STYLE_IDS)[number]
export type RepoId = (typeof REPO_IDS)[number]
export type Framework = (typeof FRAMEWORK_IDS)[number]

/** Next.js(서버 렌더링)인지. Electron 화면은 Vite와 같은 SPA다 */
export const isNext = (f: Framework): boolean => f === 'next-app' || f === 'next-pages'

export interface Answers {
  name: string
  framework: Framework
  ts: boolean
  node: number
  repo: RepoId
  server: ServerId
  client: ClientId
  style: StyleId
  graphqlUrl: string
}

export interface Ctx {
  a: Answers
  /** .ts / .js */
  x: string
  /** .tsx / .jsx */
  jx: string
  /** TS일 때만 s를, JS면 빈 문자열을 돌려준다 */
  t: (s: string) => string
  /** Next.js(App, Pages Router)인가 */
  next: boolean
  /** 브라우저에 노출되는 환경 변수 이름 (VITE_X / NEXT_PUBLIC_X) */
  envKey: (k: string) => string
  /** 그 환경 변수를 읽는 코드 */
  env: (k: string) => string
}

/** '~/'는 src 폴더를 뜻한다. generate가 파일 위치에 맞는 상대 경로로 바꾼다. */
export interface Wrap {
  imports: string[]
  /** Provider에 넘길 인스턴스. Vite는 모듈에서 한 번, Next.js는 요청마다 useState로 만든다 */
  init?: { name: string; make: string }
  open: string
  close: string
}

export interface Layer {
  label: string | Text
  hint: Text
  /** 고르면 한 줄 띄우는 안내 */
  warn?: Text
  deps?: Record<string, string>
  devDeps?: Record<string, string>
  scripts?: Record<string, string>
  /** 앱 루트 기준 경로 → 내용 */
  files?: (c: Ctx) => Record<string, string>
  /** 루트에서 <App />을 감싸는 Provider */
  wrap?: Wrap
  /** 루트에서 부수 효과로 불러올 파일 (전역 CSS 등). '~/'로 시작 */
  sideImports?: string[]
  /** App이 렌더링할 예제 컴포넌트 */
  component?: { name: string; file: string }
  vitePlugin?: { import: string; call: string }
  /** App의 바깥 <main>을 어떻게 꾸밀지 (스타일 레이어 전용) */
  app?: { imports: string[]; decl?: string; open: string; close: string }
  gitignore?: string[]
  /** --detect: 이 패키지 중 하나가 의존성에 있으면 이 선택지로 본다 */
  detect?: string[]
  /** --detect: 패키지만으로 구분이 안 될 때 src 코드에서 찾을 패턴 */
  detectCode?: RegExp
  tsInclude?: string[]
  nextConfig?: { imports: string[]; pre?: string[]; options?: string[]; wrap?: string }
  /** Next.js일 때 덮어쓸 값. nextApp, nextPages가 그 위에 한 번 더 덮어쓴다 */
  next?: Partial<Layer>
  nextApp?: Partial<Layer>
  nextPages?: Partial<Layer>
}

export const FRAMEWORK: Record<Framework, { label: string; hint: Text }> = {
  vite: { label: 'Vite', hint: { ko: 'React SPA', en: 'React SPA' } },
  'next-app': { label: 'Next.js App Router', hint: { ko: 'app/ · 서버 컴포넌트', en: 'app/ · Server Components' } },
  'next-pages': { label: 'Next.js Pages Router', hint: { ko: 'pages/', en: 'pages/' } },
  electron: { label: 'Electron', hint: { ko: '데스크톱 앱 · electron-vite', en: 'desktop app · electron-vite' } },
}

// ponytail: 버전은 0.1.0 작성 시점(2026-11-30) npm 최신값. 템플릿을 고칠 때 같이 올린다.
export const V = {
  react: '^19.3.1',
  'react-dom': '^19.3.1',
  vite: '^8.4.0',
  '@vitejs/plugin-react': '^6.3.0',
  electron: '^45.6.0',
  'electron-vite': '^6.0.0',
  typescript: '^7.0.2',
  // Next.js는 TypeScript 5 API로 타입 검사를 한다 (create-next-app 템플릿도 ^5)
  'typescript-next': '^5.9.3',
  next: '^16.4.6',
  '@types/react': '^19.3.3',
  '@types/react-dom': '^19.3.0',
  turbo: '^2.11.13',
} as const

const API = (c: Ctx): Record<string, string> => ({
  [`src/api/todos.${c.x}`]: `export const API_URL = 'https://jsonplaceholder.typicode.com'
${c.t(`
export interface Todo {
  id: number
  title: string
  completed: boolean
}
`)}
export async function fetchTodos()${c.t(': Promise<Todo[]>')} {
  const res = await fetch(\`\${API_URL}/todos?_limit=5\`)
  if (!res.ok) throw new Error(\`${L('요청 실패', 'Request failed')}: \${res.status}\`)
  return res.json()
}
`,
})

const todoList = (items: string) => `<ul className="todos">
      {${items}.map((todo) => (
        <li key={todo.id}>{todo.title}</li>
      ))}
    </ul>`

const TODOS = { name: 'Todos', file: 'components/Todos' }
const GQL = { name: 'GraphQLStatus', file: 'components/GraphQLStatus' }
const THEME = { name: 'ThemeToggle', file: 'components/ThemeToggle' }

export const SERVER: Record<ServerId, Layer> = {
  'tanstack-query': {
    label: 'TanStack Query',
    detect: ['@tanstack/react-query'],
    hint: { ko: 'QueryClientProvider + 예제 훅', en: 'QueryClientProvider + example hook' },
    deps: { '@tanstack/react-query': '^5.108.4', '@tanstack/react-query-devtools': '^5.108.4' },
    wrap: {
      imports: [
        "import { QueryClient, QueryClientProvider } from '@tanstack/react-query'",
        "import { ReactQueryDevtools } from '@tanstack/react-query-devtools'",
      ],
      init: { name: 'queryClient', make: 'new QueryClient()' },
      open: '<QueryClientProvider client={queryClient}>',
      close: '<ReactQueryDevtools />\n</QueryClientProvider>',
    },
    component: TODOS,
    files: (c) => ({
      ...API(c),
      [`src/queries/useTodos.${c.x}`]: `import { useQuery } from '@tanstack/react-query'
import { fetchTodos } from '../api/todos'

export function useTodos() {
  return useQuery({ queryKey: ['todos'], queryFn: fetchTodos })
}
`,
      [`src/components/Todos.${c.jx}`]: `import { useTodos } from '../queries/useTodos'

export function Todos() {
  const { data, isPending, error } = useTodos()

  if (isPending) return <p>${L('불러오는 중...', 'Loading...')}</p>
  if (error) return <p>${L('에러', 'Error')}: {error.message}</p>
  return (
    ${todoList('data')}
  )
}
`,
    }),
  },

  swr: {
    label: 'SWR',
    detect: ['swr'],
    hint: { ko: 'useSWR 예제 훅', en: 'useSWR example hook' },
    deps: { swr: '^2.5.1' },
    component: TODOS,
    files: (c) => ({
      ...API(c),
      [`src/components/Todos.${c.jx}`]: `import useSWR from 'swr'
import { fetchTodos } from '../api/todos'

export function Todos() {
  const { data, error, isLoading } = useSWR('todos', fetchTodos)

  if (isLoading) return <p>${L('불러오는 중...', 'Loading...')}</p>
  if (error) return <p>${L('에러', 'Error')}: {String(error)}</p>
  return (
    ${todoList('(data ?? [])')}
  )
}
`,
    }),
  },

  'rtk-query': {
    label: 'RTK Query',
    // RTK Query는 @reduxjs/toolkit 안에 들어 있어서 패키지로는 Redux Toolkit과 구분되지 않는다
    detect: ['@reduxjs/toolkit'],
    detectCode: /\bcreateApi\s*\(/,
    hint: { ko: 'Redux store + createApi', en: 'Redux store + createApi' },
    deps: { '@reduxjs/toolkit': '^2.16.0', 'react-redux': '^9.3.1' },
    component: TODOS,
    files: (c) => ({
      ...API(c),
      [`src/services/api.${c.x}`]: `import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { API_URL${c.t(', type Todo')} } from '../api/todos'

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: API_URL }),
  endpoints: (build) => ({
    getTodos: build.query${c.t('<Todo[], void>')}({ query: () => '/todos?_limit=5' }),
  }),
})

export const { useGetTodosQuery } = api
`,
      [`src/components/Todos.${c.jx}`]: `import { useGetTodosQuery } from '../services/api'

export function Todos() {
  const { data, isLoading, error } = useGetTodosQuery()

  if (isLoading) return <p>${L('불러오는 중...', 'Loading...')}</p>
  if (error) return <p>${L('에러가 났어요', 'Something went wrong')}</p>
  return (
    ${todoList('(data ?? [])')}
  )
}
`,
    }),
  },

  'redux-saga': {
    label: 'redux-saga',
    detect: ['redux-saga'],
    hint: { ko: 'Redux store + saga 미들웨어', en: 'Redux store + saga middleware' },
    deps: { '@reduxjs/toolkit': '^2.16.0', 'react-redux': '^9.3.1', 'redux-saga': '^1.6.0' },
    component: TODOS,
    files: (c) => ({
      ...API(c),
      [`src/features/todos/todosSlice.${c.x}`]: `import { createSlice${c.t(', type PayloadAction')} } from '@reduxjs/toolkit'
${c.t(`import type { Todo } from '../../api/todos'

interface TodosState {
  items: Todo[]
  status: 'idle' | 'loading' | 'failed'
}
`)}
const initialState${c.t(': TodosState')} = { items: [], status: 'idle' }

export const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {
    fetchRequested: (state) => {
      state.status = 'loading'
    },
    fetchSucceeded: (state, action${c.t(': PayloadAction<Todo[]>')}) => {
      state.items = action.payload
      state.status = 'idle'
    },
    fetchFailed: (state) => {
      state.status = 'failed'
    },
  },
})

export const { fetchRequested, fetchSucceeded, fetchFailed } = todosSlice.actions
`,
      [`src/sagas/todoSaga.${c.x}`]: `import { call, put, takeLatest } from 'redux-saga/effects'
import { fetchTodos${c.t(', type Todo')} } from '../api/todos'
import { fetchFailed, fetchRequested, fetchSucceeded } from '../features/todos/todosSlice'

function* loadTodos() {
  try {
    const todos${c.t(': Todo[]')} = yield call(fetchTodos)
    yield put(fetchSucceeded(todos))
  } catch {
    yield put(fetchFailed())
  }
}

export function* rootSaga() {
  yield takeLatest(fetchRequested.type, loadTodos)
}
`,
      [`src/components/Todos.${c.jx}`]: `import { useEffect } from 'react'
import { fetchRequested } from '../features/todos/todosSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

export function Todos() {
  const dispatch = useAppDispatch()
  const { items, status } = useAppSelector((state) => state.todos)

  useEffect(() => {
    dispatch(fetchRequested())
  }, [dispatch])

  if (status === 'loading') return <p>${L('불러오는 중...', 'Loading...')}</p>
  if (status === 'failed') return <p>${L('에러가 났어요', 'Something went wrong')}</p>
  return (
    ${todoList('items')}
  )
}
`,
    }),
  },

  apollo: {
    label: 'Apollo Client',
    detect: ['@apollo/client'],
    hint: { ko: 'GraphQL', en: 'GraphQL' },
    deps: { '@apollo/client': '^4.3.8', graphql: '^17.1.0', rxjs: '^7.8.2' },
    wrap: {
      imports: ["import { ApolloProvider } from '@apollo/client/react'", "import { makeClient } from '~/graphql/client'"],
      init: { name: 'client', make: 'makeClient()' },
      open: '<ApolloProvider client={client}>',
      close: '</ApolloProvider>',
    },
    component: GQL,
    files: (c) => ({
      '.env': `${c.envKey('GRAPHQL_URL')}=${c.a.graphqlUrl}\n`,
      [`src/graphql/client.${c.x}`]: `import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client'

export function makeClient() {
  return new ApolloClient({
    link: new HttpLink({ uri: ${c.env('GRAPHQL_URL')} }),
    cache: new InMemoryCache(),
  })
}
`,
      [`src/components/GraphQLStatus.${c.jx}`]: `import { gql } from '@apollo/client'
import { useQuery } from '@apollo/client/react'

const PING = gql\`
  query Ping {
    __typename
  }
\`

export function GraphQLStatus() {
  const { data, loading, error } = useQuery${c.t('<{ __typename: string }>')}(PING, { fetchPolicy: 'network-only' })

  if (loading) return <p>${L('GraphQL 연결 중...', 'Connecting to GraphQL...')}</p>
  if (error) return <p>${L('연결 실패', 'Connection failed')}: {error.message} (${L(`.env의 ${c.envKey('GRAPHQL_URL')}을 확인하세요`, `check ${c.envKey('GRAPHQL_URL')} in .env`)})</p>
  return <p>${L('연결됨', 'Connected')}: {data?.__typename}</p>
}
`,
    }),
  },

  urql: {
    label: 'urql',
    detect: ['urql', '@urql/core'],
    hint: { ko: 'GraphQL, 가벼움', en: 'GraphQL, lightweight' },
    deps: { urql: '^5.0.4' },
    wrap: {
      imports: ["import { Provider as UrqlProvider } from 'urql'", "import { makeClient } from '~/graphql/client'"],
      init: { name: 'client', make: 'makeClient()' },
      open: '<UrqlProvider value={client}>',
      close: '</UrqlProvider>',
    },
    component: GQL,
    files: (c) => ({
      '.env': `${c.envKey('GRAPHQL_URL')}=${c.a.graphqlUrl}\n`,
      [`src/graphql/client.${c.x}`]: `import { Client, cacheExchange, fetchExchange } from 'urql'

export function makeClient() {
  return new Client({
    url: ${c.env('GRAPHQL_URL')},
    exchanges: [cacheExchange, fetchExchange],
  })
}
`,
      [`src/components/GraphQLStatus.${c.jx}`]: `import { useQuery } from 'urql'

export function GraphQLStatus() {
  const [{ data, fetching, error }] = useQuery${c.t('<{ __typename: string }>')}({ query: 'query Ping { __typename }' })

  if (fetching) return <p>${L('GraphQL 연결 중...', 'Connecting to GraphQL...')}</p>
  if (error) return <p>${L('연결 실패', 'Connection failed')}: {error.message} (${L(`.env의 ${c.envKey('GRAPHQL_URL')}을 확인하세요`, `check ${c.envKey('GRAPHQL_URL')} in .env`)})</p>
  return <p>${L('연결됨', 'Connected')}: {data?.__typename}</p>
}
`,
    }),
  },

  none: {
    label: { ko: '없음', en: 'None' },
    hint: { ko: 'fetch + useEffect만', en: 'fetch + useEffect only' },
    component: TODOS,
    files: (c) => ({
      ...API(c),
      [`src/components/Todos.${c.jx}`]: `import { useEffect, useState } from 'react'
import { fetchTodos${c.t(', type Todo')} } from '../api/todos'

export function Todos() {
  const [todos, setTodos] = useState${c.t('<Todo[] | null>')}(null)
  const [error, setError] = useState${c.t('<string | null>')}(null)

  useEffect(() => {
    fetchTodos()
      .then(setTodos)
      .catch((e) => setError(String(e)))
  }, [])

  if (error) return <p>${L('에러', 'Error')}: {error}</p>
  if (!todos) return <p>${L('불러오는 중...', 'Loading...')}</p>
  return (
    ${todoList('todos')}
  )
}
`,
    }),
  },
}

/** 클라이언트 상태로 테마를 들고, 바뀔 때마다 <html data-theme>에 반영하는 버튼 */
function themeComponent(imports: string, body: string[], observer = false, useState = false): string {
  const react = `import { ${useState ? 'useEffect, useState' : 'useEffect'} } from 'react'`
  const fn = [
    `${observer ? 'export const ThemeToggle = observer(function ThemeToggle() {' : 'export function ThemeToggle() {'}`,
    ...body.map((l) => `  ${l}`),
    '',
    '  useEffect(() => {',
    '    document.documentElement.dataset.theme = theme',
    '  }, [theme])',
    '',
    '  return (',
    '    <button type="button" onClick={toggle}>',
    `      {theme === 'dark' ? '${L('라이트 모드로', 'Switch to light')}' : '${L('다크 모드로', 'Switch to dark')}'}`,
    '    </button>',
    '  )',
    observer ? '})' : '}',
  ]
  return [react, ...(imports ? [imports] : []), '', ...fn, ''].join('\n')
}

/** 서버 상태가 이 둘이면 Redux store가 이미 생기므로 클라이언트 상태는 Redux Toolkit으로 정해진다 */
export const FORCES_REDUX: readonly ServerId[] = ['rtk-query', 'redux-saga']

function reduxStore(c: Ctx): string {
  const rtk = c.a.server === 'rtk-query'
  const saga = c.a.server === 'redux-saga'
  const lines = ["import { configureStore } from '@reduxjs/toolkit'"]
  if (saga) lines.push("import createSagaMiddleware from 'redux-saga'")
  lines.push("import { themeSlice } from '../features/theme/themeSlice'")
  if (saga) lines.push("import { todosSlice } from '../features/todos/todosSlice'", "import { rootSaga } from '../sagas/todoSaga'")
  if (rtk) lines.push("import { api } from '../services/api'")
  lines.push('')
  // Next.js는 서버에서 요청마다 store를 새로 만들어야 해서, 어느 프레임워크든 makeStore로 통일한다
  lines.push('export function makeStore() {')
  if (saga) lines.push('  const sagaMiddleware = createSagaMiddleware()')
  lines.push('  const store = configureStore({', '    reducer: {', '      theme: themeSlice.reducer,')
  if (saga) lines.push('      todos: todosSlice.reducer,')
  if (rtk) lines.push('      [api.reducerPath]: api.reducer,')
  lines.push('    },')
  if (rtk) lines.push('    middleware: (getDefault) => getDefault().concat(api.middleware),')
  if (saga) lines.push('    middleware: (getDefault) => getDefault().concat(sagaMiddleware),')
  lines.push('  })')
  if (saga) lines.push('  sagaMiddleware.run(rootSaga)')
  lines.push('  return store', '}', '')
  if (c.a.ts) lines.push('export type AppStore = ReturnType<typeof makeStore>', "export type RootState = ReturnType<AppStore['getState']>", "export type AppDispatch = AppStore['dispatch']", '')
  return lines.join('\n')
}

export const CLIENT: Record<ClientId, Layer> = {
  zustand: {
    label: 'Zustand',
    detect: ['zustand'],
    hint: { ko: '스토어 예제 1개', en: 'one example store' },
    deps: { zustand: '^5.1.0' },
    component: THEME,
    files: (c) => ({
      [`src/stores/useThemeStore.${c.x}`]: `import { create } from 'zustand'
${c.t(`
interface ThemeState {
  theme: 'dark' | 'light'
  toggle: () => void
}
`)}
export const useThemeStore = create${c.t('<ThemeState>()')}((set) => ({
  theme: 'dark',
  toggle: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
}))
`,
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        "import { useThemeStore } from '../stores/useThemeStore'",
        ['const theme = useThemeStore((state) => state.theme)', 'const toggle = useThemeStore((state) => state.toggle)'],
      ),
    }),
  },

  jotai: {
    label: 'Jotai',
    detect: ['jotai'],
    hint: { ko: 'atom 예제 1개', en: 'one example atom' },
    deps: { jotai: '^3.0.2' },
    component: THEME,
    files: (c) => ({
      [`src/atoms/theme.${c.x}`]: `import { atom } from 'jotai'

export const themeAtom = atom${c.t("<'dark' | 'light'>")}('dark')
`,
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        "import { useAtom } from 'jotai'\nimport { themeAtom } from '../atoms/theme'",
        ['const [theme, setTheme] = useAtom(themeAtom)', "const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))"],
      ),
    }),
  },

  'redux-toolkit': {
    label: 'Redux Toolkit',
    detect: ['@reduxjs/toolkit', 'redux'],
    hint: { ko: 'slice 예제 1개', en: 'one example slice' },
    deps: { '@reduxjs/toolkit': '^2.16.0', 'react-redux': '^9.3.1' },
    wrap: {
      imports: ["import { Provider } from 'react-redux'", "import { makeStore } from '~/store'"],
      init: { name: 'store', make: 'makeStore()' },
      open: '<Provider store={store}>',
      close: '</Provider>',
    },
    component: THEME,
    files: (c) => ({
      [`src/store/index.${c.x}`]: reduxStore(c),
      [`src/store/hooks.${c.x}`]: c.a.ts
        ? `import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from './index'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
`
        : `export { useDispatch as useAppDispatch, useSelector as useAppSelector } from 'react-redux'
`,
      [`src/features/theme/themeSlice.${c.x}`]: `import { createSlice } from '@reduxjs/toolkit'

export const themeSlice = createSlice({
  name: 'theme',
  initialState: { value: 'dark'${c.t(" as 'dark' | 'light'")} },
  reducers: {
    toggleTheme: (state) => {
      state.value = state.value === 'dark' ? 'light' : 'dark'
    },
  },
})

export const { toggleTheme } = themeSlice.actions
`,
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        "import { toggleTheme } from '../features/theme/themeSlice'\nimport { useAppDispatch, useAppSelector } from '../store/hooks'",
        ['const theme = useAppSelector((state) => state.theme.value)', 'const dispatch = useAppDispatch()', 'const toggle = () => dispatch(toggleTheme())'],
      ),
    }),
  },

  recoil: {
    label: 'Recoil',
    detect: ['recoil'],
    hint: { ko: '아카이브됨 · 새 프로젝트엔 비추천', en: 'archived · not for new projects' },
    warn: {
      ko: 'Recoil은 2025년 1월에 아카이브됐고 React 19에서 실행되지 않아서, 이 프로젝트는 React 18로 만들어요.',
      en: 'Recoil was archived in January 2025 and does not run on React 19, so this project uses React 18.',
    },
    // ponytail: 아래 react 값이 기본 React 19 버전을 덮어쓴다 (generate의 merge 순서)
    deps: { recoil: '^0.7.7', react: '^18.3.1', 'react-dom': '^18.3.1' },
    devDeps: { '@types/react': '^18.3.32', '@types/react-dom': '^18.3.7' },
    wrap: {
      imports: ["import { RecoilRoot } from 'recoil'"],
      open: '<RecoilRoot>',
      close: '</RecoilRoot>',
    },
    component: THEME,
    files: (c) => ({
      [`src/atoms/theme.${c.x}`]: `import { atom } from 'recoil'

export const themeState = atom${c.t("<'dark' | 'light'>")}({ key: 'theme', default: 'dark' })
`,
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        "import { useRecoilState } from 'recoil'\nimport { themeState } from '../atoms/theme'",
        ['const [theme, setTheme] = useRecoilState(themeState)', "const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))"],
      ),
    }),
  },

  mobx: {
    label: 'MobX',
    detect: ['mobx'],
    hint: { ko: 'observable 스토어', en: 'observable store' },
    deps: { mobx: '^7.1.8', 'mobx-react-lite': '^5.1.4' },
    component: THEME,
    files: (c) => ({
      [`src/stores/themeStore.${c.x}`]: `import { makeAutoObservable } from 'mobx'

class ThemeStore {
  theme${c.t(": 'dark' | 'light'")} = 'dark'

  constructor() {
    makeAutoObservable(this)
  }

  toggle() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark'
  }
}

export const themeStore = new ThemeStore()
`,
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        "import { observer } from 'mobx-react-lite'\nimport { themeStore } from '../stores/themeStore'",
        ['const theme = themeStore.theme', 'const toggle = () => themeStore.toggle()'],
        true,
      ),
    }),
  },

  valtio: {
    label: 'Valtio',
    detect: ['valtio'],
    hint: { ko: 'proxy 상태', en: 'proxy state' },
    deps: { valtio: '^2.3.2' },
    component: THEME,
    files: (c) => ({
      [`src/state/theme.${c.x}`]: `import { proxy } from 'valtio'

export const themeState = proxy${c.t("<{ theme: 'dark' | 'light' }>")}({ theme: 'dark' })

export function toggleTheme() {
  themeState.theme = themeState.theme === 'dark' ? 'light' : 'dark'
}
`,
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        "import { useSnapshot } from 'valtio'\nimport { themeState, toggleTheme } from '../state/theme'",
        ['const { theme } = useSnapshot(themeState)', 'const toggle = toggleTheme'],
      ),
    }),
  },

  none: {
    label: { ko: '없음', en: 'None' },
    hint: { ko: 'useState만', en: 'useState only' },
    component: THEME,
    files: (c) => ({
      [`src/components/ThemeToggle.${c.jx}`]: themeComponent(
        '',
        [`const [theme, setTheme] = useState${c.t("<'dark' | 'light'>")}('dark')`, "const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))"],
        false,
        true,
      ),
    }),
  },
}

// 예제 화면의 기본 모양. 스타일 방식마다 그 방식의 전역 스타일 자리에 같은 규칙을 넣는다
const BODY_CSS = `/* 다크가 기본이고, <html data-theme="light">이면 라이트로 바뀐다 */
:root {
  color-scheme: dark;
  --bg: #14151a;
  --surface: #1d1f26;
  --text: #ececf1;
  --muted: #9a9eab;
  --line: #2c2f38;
  --accent: #8b97ff;
  --accent-ink: #14151a;
}

:root[data-theme='light'] {
  color-scheme: light;
  --bg: #f6f6f3;
  --surface: #ffffff;
  --text: #1e1f24;
  --muted: #6b6f7a;
  --line: #e3e3de;
  --accent: #5b6be8;
  --accent-ink: #ffffff;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  transition: background 0.2s, color 0.2s;
}

code {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.85em;
}

/* 왼쪽: 로고와 파일 지도, 오른쪽: 살아 있는 예제 */
main {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 1.25rem 2.5rem;
  align-items: start;
}

.guide {
  position: sticky;
  top: 2rem;
  display: grid;
  gap: 0.75rem;
}

.logo {
  width: 56px;
  height: 56px;
  color: var(--accent);
}

h1 {
  margin: 0;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.hint {
  margin: 0;
  color: var(--muted);
}

.hint code {
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 1px 6px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.chips li {
  font-size: 0.8rem;
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 2px 10px;
}

.guide h2 {
  margin: 0.75rem 0 0;
}

.map {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0 0 0 0.9rem;
  list-style: none;
  border-left: 2px solid var(--line);
  font-size: 0.85rem;
}

.map b {
  display: block;
  font-size: 0.78rem;
}

.map code,
.file {
  display: block;
  color: var(--accent);
}

.fresh {
  margin: 0;
  overflow-wrap: anywhere;
  font-size: 0.85rem;
  color: var(--muted);
}

.fresh-files {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.8rem;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.demos {
  display: grid;
  gap: 1.25rem;
}

.file {
  display: none;
  overflow-wrap: anywhere;
  margin: -0.35rem 0 0.6rem;
  font-size: 0.78rem;
}

section {
  padding: 1.25rem 1.5rem;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
}

h2 {
  margin: 0 0 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.todos {
  margin: 0;
  padding: 0;
  list-style: none;
}

.todos li {
  padding: 0.5rem 0;
  border-top: 1px solid var(--line);
}

.todos li:first-child {
  border-top: 0;
}

p {
  margin: 0;
}

button {
  font: inherit;
  font-weight: 600;
  margin-right: 0.75rem;
  padding: 0.45rem 1rem;
  color: var(--accent-ink);
  background: var(--accent);
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  transition: filter 0.15s, transform 0.1s;
}

button:hover {
  filter: brightness(1.08);
}

button:active {
  transform: translateY(1px);
}

footer {
  padding: 1.25rem 1.5rem;
  border: 1px dashed var(--accent);
  border-radius: 12px;
  font-size: 0.9rem;
  color: var(--muted);
}

footer p + p {
  margin-top: 0.5rem;
}

a {
  margin-right: 1rem;
  font-weight: 600;
  color: var(--accent);
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

a:focus-visible,
button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* 좁은 화면: 파일 지도를 접고, 각 예제 카드 위에 파일 경로를 보인다 */
@media (max-width: 760px) {
  main {
    grid-template-columns: minmax(0, 1fr);
  }

  .guide {
    position: static;
  }

  .map,
  .guide h2 {
    display: none;
  }

  .file {
    display: block;
  }
}
`

// Tailwind와 Panda는 기본 규칙을 base 레이어에 넣어서 유틸리티 클래스가 이기게 한다
const LAYER_BASE = `@layer base {\n${BODY_CSS.replace(/^(?=.)/gm, '  ')}}\n`
const TW_CSS = `@import "tailwindcss";\n\n${LAYER_BASE}`

const SC_GLOBAL = `import { createGlobalStyle } from 'styled-components'

export const GlobalStyle = createGlobalStyle\`
${BODY_CSS.replace(/^/gm, '  ').trimEnd()}
\`
`

export const STYLE: Record<StyleId, Layer> = {
  tailwind: {
    label: 'Tailwind CSS',
    detect: ['tailwindcss'],
    hint: { ko: 'v4 · 유틸리티 클래스', en: 'v4 · utility classes' },
    devDeps: { tailwindcss: '^4.3.5', '@tailwindcss/vite': '^4.3.5' },
    vitePlugin: { import: "import tailwindcss from '@tailwindcss/vite'", call: 'tailwindcss()' },
    sideImports: ['~/index.css'],
    files: () => ({ 'src/index.css': TW_CSS }),
    app: { imports: [], open: '<main className="mx-auto max-w-5xl p-8">', close: '</main>' },
    // Next.js에는 Vite 플러그인 대신 PostCSS 플러그인
    next: {
      devDeps: { tailwindcss: '^4.3.5', '@tailwindcss/postcss': '^4.3.5' },
      vitePlugin: undefined,
      files: () => ({
        'src/index.css': TW_CSS,
        'postcss.config.mjs': "export default {\n  plugins: {\n    '@tailwindcss/postcss': {},\n  },\n}\n",
      }),
    },
  },

  'css-modules': {
    label: 'CSS Modules',
    hint: { ko: '추가 의존성 없음', en: 'no extra dependencies' },
    sideImports: ['~/index.css'],
    files: () => ({
      'src/index.css': BODY_CSS,
      'src/App.module.css': '.main {\n  max-width: 68rem;\n  margin: 0 auto;\n  padding: 2rem;\n}\n',
    }),
    app: { imports: ["import styles from './App.module.css'"], open: '<main className={styles.main}>', close: '</main>' },
  },

  sass: {
    label: 'Sass',
    detect: ['sass', 'sass-embedded'],
    hint: { ko: 'SCSS 문법', en: 'SCSS syntax' },
    devDeps: { 'sass-embedded': '^1.108.2' },
    sideImports: ['~/styles/global.scss'],
    files: () => ({
      'src/styles/_variables.scss': '$max-width: 68rem;\n$space: 2rem;\n',
      'src/styles/global.scss': `@use 'variables' as *;

${BODY_CSS}
.app {
  max-width: $max-width;
  margin: 0 auto;
  padding: $space;
}
`,
    }),
    app: { imports: [], open: '<main className="app">', close: '</main>' },
    // Next.js가 peerDependency로 받는 건 sass
    next: { devDeps: { sass: '^1.108.2' } },
  },

  'styled-components': {
    label: 'styled-components',
    detect: ['styled-components'],
    hint: { ko: '유지보수 모드 · 기존 코드와 맞출 때', en: 'maintenance mode · for existing code' },
    warn: {
      ko: 'styled-components는 2025년 3월부터 유지보수 모드라 새 기능이 나오지 않아요.',
      en: 'styled-components has been in maintenance mode since March 2025; no new features are coming.',
    },
    deps: { 'styled-components': '^6.7.0' },
    files: (c) => ({ [`src/styles/GlobalStyle.${c.x}`]: SC_GLOBAL }),
    app: {
      imports: ["import styled from 'styled-components'", "import { GlobalStyle } from './styles/GlobalStyle'"],
      decl: 'const Main = styled.main`\n  max-width: 68rem;\n  margin: 0 auto;\n  padding: 2rem;\n`',
      open: '<Main>\n<GlobalStyle />',
      close: '</Main>',
    },
    next: { nextConfig: { imports: [], options: ['compiler: { styledComponents: true },'] } },
    // App Router: 서버 렌더링 때 만든 스타일을 HTML에 넣어 주는 registry
    nextApp: {
      wrap: { imports: ["import { StyledComponentsRegistry } from '~/lib/registry'"], open: '<StyledComponentsRegistry>', close: '</StyledComponentsRegistry>' },
      files: (c) => ({
        [`src/styles/GlobalStyle.${c.x}`]: SC_GLOBAL,
        [`src/lib/registry.${c.jx}`]: `'use client'

import { useServerInsertedHTML } from 'next/navigation'
import { useState${c.t(', type ReactNode')} } from 'react'
import { ServerStyleSheet, StyleSheetManager } from 'styled-components'

export function StyledComponentsRegistry({ children }${c.t(': { children: ReactNode }')}) {
  const [sheet] = useState(() => new ServerStyleSheet())

  useServerInsertedHTML(() => {
    const styles = sheet.getStyleElement()
    sheet.instance.clearTag()
    return <>{styles}</>
  })

  if (typeof window !== 'undefined') return <>{children}</>
  return <StyleSheetManager sheet={sheet.instance}>{children}</StyleSheetManager>
}
`,
      }),
    },
    // Pages Router: _document에서 스타일을 모아 넣는다
    nextPages: {
      files: (c) => ({
        [`src/styles/GlobalStyle.${c.x}`]: SC_GLOBAL,
        [`src/pages/_document.${c.jx}`]: `import Document, { Head, Html, Main, NextScript${c.t(', type DocumentContext, type DocumentInitialProps')} } from 'next/document'
import { ServerStyleSheet } from 'styled-components'

export default class MyDocument extends Document {
  static async getInitialProps(ctx${c.t(': DocumentContext')})${c.t(': Promise<DocumentInitialProps>')} {
    const sheet = new ServerStyleSheet()
    const originalRenderPage = ctx.renderPage
    try {
      ctx.renderPage = () =>
        originalRenderPage({
          enhanceApp: (App) => (props) => sheet.collectStyles(<App {...props} />),
        })
      const initialProps = await Document.getInitialProps(ctx)
      return { ...initialProps, styles: [initialProps.styles, sheet.getStyleElement()] }
    } finally {
      sheet.seal()
    }
  }

  render() {
    return (
      <Html lang="ko">
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}
`,
      }),
    },
  },

  emotion: {
    label: 'Emotion',
    detect: ['@emotion/react', '@emotion/styled'],
    hint: { ko: 'styled + Global', en: 'styled + Global' },
    deps: { '@emotion/react': '^11.14.0', '@emotion/styled': '^11.14.1' },
    app: {
      imports: ["import { Global, css } from '@emotion/react'", "import styled from '@emotion/styled'"],
      decl: `const Main = styled.main\`\n  max-width: 68rem;\n  margin: 0 auto;\n  padding: 2rem;\n\`\n\nconst globalStyles = css\`\n${BODY_CSS.replace(/^(?=.)/gm, '  ')}\``,
      open: '<Main>\n<Global styles={globalStyles} />',
      close: '</Main>',
    },
    // App Router: 서버 렌더링 때 만든 스타일을 HTML에 넣어 주는 registry (MUI가 쓰는 방식)
    nextApp: {
      deps: { '@emotion/react': '^11.14.0', '@emotion/styled': '^11.14.1', '@emotion/cache': '^11.14.0' },
      wrap: { imports: ["import { EmotionRegistry } from '~/lib/emotion-registry'"], open: '<EmotionRegistry>', close: '</EmotionRegistry>' },
      files: (c) => ({
        [`src/lib/emotion-registry.${c.jx}`]: `'use client'

import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { useServerInsertedHTML } from 'next/navigation'
import { useState${c.t(', type ReactNode')} } from 'react'

export function EmotionRegistry({ children }${c.t(': { children: ReactNode }')}) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: 'css' })
    cache.compat = true
    const prevInsert = cache.insert
    let inserted${c.t(': string[]')} = []
    cache.insert = (...args) => {
      const serialized = args[1]
      if (cache.inserted[serialized.name] === undefined) inserted.push(serialized.name)
      return prevInsert(...args)
    }
    const flush = () => {
      const prev = inserted
      inserted = []
      return prev
    }
    return { cache, flush }
  })

  useServerInsertedHTML(() => {
    const names = flush()
    if (names.length === 0) return null
    const styles = names.map((name) => cache.inserted[name]).join('')
    return <style data-emotion={\`\${cache.key} \${names.join(' ')}\`} dangerouslySetInnerHTML={{ __html: styles }} />
  })

  return <CacheProvider value={cache}>{children}</CacheProvider>
}
`,
      }),
    },
  },

  'vanilla-extract': {
    label: 'vanilla-extract',
    detect: ['@vanilla-extract/css'],
    hint: { ko: '빌드 타임 · 타입 안전', en: 'build time · type-safe' },
    deps: { '@vanilla-extract/css': '^1.21.3' },
    devDeps: { '@vanilla-extract/vite-plugin': '^5.2.6' },
    vitePlugin: { import: "import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin'", call: 'vanillaExtractPlugin()' },
    // 요소 선택자 규칙은 globalStyle보다 CSS 파일이 읽기 쉬워서 따로 둔다
    sideImports: ['~/index.css'],
    files: (c) => ({
      'src/index.css': BODY_CSS,
      [`src/App.css.${c.x}`]: `import { style } from '@vanilla-extract/css'

export const main = style({ maxWidth: '68rem', margin: '0 auto', padding: '2rem' })
`,
    }),
    app: { imports: ["import * as styles from './App.css'"], open: '<main className={styles.main}>', close: '</main>' },
    next: {
      devDeps: { '@vanilla-extract/next-plugin': '^2.5.2' },
      // ponytail: vanilla-extract의 Next 플러그인은 webpack 설정이라 Next 16 기본값(Turbopack)에서 빌드가 멈춘다. 플러그인이 Turbopack을 지원하면 뺀다
      scripts: { dev: 'next dev --webpack', build: 'next build --webpack' },
      vitePlugin: undefined,
      nextConfig: {
        imports: ["import { createVanillaExtractPlugin } from '@vanilla-extract/next-plugin'"],
        pre: ['const withVanillaExtract = createVanillaExtractPlugin()'],
        wrap: 'withVanillaExtract',
      },
    },
  },

  panda: {
    label: 'Panda CSS',
    detect: ['@pandacss/dev'],
    hint: { ko: '빌드 타임 CSS-in-JS', en: 'build-time CSS-in-JS' },
    devDeps: { '@pandacss/dev': '^2.6.0' },
    scripts: { prepare: 'panda codegen' },
    sideImports: ['~/index.css'],
    gitignore: ['styled-system'],
    tsInclude: ['styled-system'],
    files: (c) => ({
      [`panda.config.${c.a.ts ? 'ts' : 'mjs'}`]: `import { defineConfig } from '@pandacss/dev'

export default defineConfig({
  preflight: true,
  include: ['./src/**/*.{js,jsx,ts,tsx}'],
  exclude: [],
  outdir: 'styled-system',
})
`,
      'postcss.config.cjs': "module.exports = {\n  plugins: {\n    '@pandacss/dev/postcss': {},\n  },\n}\n",
      'src/index.css': `@layer reset, base, tokens, recipes, utilities;\n\n${LAYER_BASE}`,
    }),
    app: {
      imports: ["import { css } from '../styled-system/css'"],
      open: "<main className={css({ maxWidth: '68rem', margin: '0 auto', padding: '8' })}>",
      close: '</main>',
    },
  },
}

export const DEFAULTS: Omit<Answers, 'name' | 'node'> = {
  framework: 'vite',
  ts: true,
  repo: 'single',
  server: 'tanstack-query',
  client: 'zustand',
  style: 'tailwind',
  graphqlUrl: 'http://localhost:4000/graphql',
}
