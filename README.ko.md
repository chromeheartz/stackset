<p align="center">
  <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/brand/final/lockup.svg" alt="stackset" height="80">
</p>

<p align="center">스택을 고르면 프로젝트가 된다.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/create-stackset"><img src="https://img.shields.io/npm/v/create-stackset?color=6C7CF5" alt="npm version"></a>
  <a href="https://github.com/chromeheartz/stackset/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/create-stackset?color=6C7CF5" alt="license"></a>
  <a href="https://github.com/chromeheartz/stackset"><img src="https://img.shields.io/badge/GitHub-chromeheartz%2Fstackset-1e1f24?logo=github" alt="GitHub"></a>
</p>

<p align="center"><a href="https://github.com/chromeheartz/stackset/blob/main/README.md">English</a> · <b>한국어</b></p>

# create-stackset

질문 몇 개에 답하면 React 프로젝트(Vite, Next.js, Electron)를 만들어 주는 스캐폴딩 CLI. 프레임워크, 서버 상태, 클라이언트 상태, 스타일을 고르면 서로 연결된 채로 바로 실행되는 프로젝트가 나온다.

| 레이어 | 선택지 |
|---|---|
| **프레임워크** | <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/vite.svg" width="20" height="20" alt=""> Vite &nbsp; <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/nextdotjs-dark.svg"><img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/nextdotjs.svg" width="20" height="20" alt=""></picture> Next.js App Router &nbsp; <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/nextdotjs-dark.svg"><img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/nextdotjs.svg" width="20" height="20" alt=""></picture> Next.js Pages Router &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/electron.svg" width="20" height="20" alt=""> Electron |
| **서버 상태** | <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/reactquery.svg" width="20" height="20" alt=""> TanStack Query &nbsp; <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/swr-dark.svg"><img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/swr.svg" width="20" height="20" alt=""></picture> SWR &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/redux.svg" width="20" height="20" alt=""> RTK Query &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/reduxsaga.svg" width="20" height="20" alt=""> redux-saga &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/apollographql.svg" width="20" height="20" alt=""> Apollo Client &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/urql.svg" width="20" height="20" alt=""> urql |
| **클라이언트 상태** | <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/zustand.svg" width="20" height="20" alt=""> Zustand &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/jotai.svg" width="20" height="20" alt=""> Jotai &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/redux.svg" width="20" height="20" alt=""> Redux Toolkit &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/recoil.svg" width="20" height="20" alt=""> Recoil &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/mobx.svg" width="20" height="20" alt=""> MobX &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/valtio.svg" width="20" height="20" alt=""> Valtio |
| **스타일** | <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/tailwindcss.svg" width="20" height="20" alt=""> Tailwind CSS &nbsp; <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/cssmodules-dark.svg"><img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/cssmodules.svg" width="20" height="20" alt=""></picture> CSS Modules &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/sass.svg" width="20" height="20" alt=""> Sass &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/styledcomponents.svg" width="20" height="20" alt=""> styled-components &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/emotion.svg" width="20" height="20" alt=""> Emotion &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/vanillaextract.svg" width="20" height="20" alt=""> vanilla-extract &nbsp; <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/pandacss.svg" width="20" height="20" alt=""> Panda CSS |
| **레포 구조** | <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/icons/turborepo.svg" width="20" height="20" alt=""> 단일 레포 또는 turbo 모노레포 (pnpm, npm 워크스페이스) |

자주 쓰는 조합은 프리셋으로 저장하고, 팀원에게는 한 줄 명령으로 보내고, 이미 있는 프로젝트의 조합은 `--detect`로 읽어 낼 수 있다.

## 빠른 시작

```bash
npx create-stackset@latest
```

<p align="center"><a href="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/terminal-ko.png"><img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/docs/terminal-ko.png" alt="터미널에서 실행한 stackset" width="600"></a></p>

`npm create stackset@latest`, `pnpm create stackset`으로 실행해도 된다. 실행한 패키지 매니저로 설치까지 한다. `npm create`로 플래그를 줄 때만 앞에 `--`가 필요하다: `npm create stackset@latest my-app -- --server swr`.

질문 화면은 기본이 영어다. 한국어로 보려면 `--lang ko`를 붙이거나 환경 변수 `STACKSET_LANG=ko`를 설정한다. 생성되는 앱 화면의 문구도 같은 언어로 만들어진다.

## 만들어지는 것

선택마다 의존성만 넣는 게 아니라 동작하는 예제 코드를 넣는다. 서버 상태 라이브러리로 불러오는 할 일 목록, 클라이언트 상태 라이브러리로 만든 다크/라이트 테마 전환, 고른 스타일 방식으로 꾸민 화면이 들어 있다. 화면에는 예제마다 파일 위치와, 처음부터 시작할 때 지울 파일 목록도 나온다.

<table>
<tr><th>Vite + TanStack Query + Zustand + Tailwind</th><th>Next.js App Router + RTK Query + styled-components</th></tr>
<tr><td valign="top">

```
my-app/
├─ index.html
├─ vite.config.ts
├─ src/
│  ├─ main.tsx         providers
│  ├─ App.tsx
│  ├─ index.css        @import "tailwindcss"
│  ├─ api/todos.ts
│  ├─ queries/useTodos.ts
│  ├─ stores/useThemeStore.ts
│  └─ components/
│     ├─ Todos.tsx
│     └─ ThemeToggle.tsx
├─ .nvmrc
└─ package.json
```

</td><td valign="top">

```
my-app/
├─ next.config.ts      styledComponents
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx
│  │  ├─ page.tsx
│  │  └─ providers.tsx store per request
│  ├─ lib/registry.tsx SSR styles
│  ├─ store/index.ts   makeStore()
│  ├─ services/api.ts  createApi
│  ├─ features/theme/themeSlice.ts
│  ├─ App.tsx
│  └─ components/
├─ .nvmrc
└─ package.json
```

</td></tr>
</table>

### 알아서 지켜 주는 규칙

- **Redux store는 하나:** RTK Query나 redux-saga를 고르면 클라이언트 상태는 Redux Toolkit으로 정해진다. store가 두 개로 갈라지지 않게 하기 위해서다.
- **서버에서 안전한 Next.js:** TanStack Query 클라이언트, Redux store, Apollo·urql 클라이언트를 요청마다 새로 만든다. 서버에서 사용자끼리 캐시가 섞이지 않는다. styled-components와 Emotion은 서버 렌더링에 필요한 설정까지 넣어 준다(App Router는 스타일 registry, Pages Router는 `_document`).
- **Recoil:** React 19에서 실행되지 않는다. Vite나 Electron에서 고르면 React 18로 만들고, Next.js(React 19 기준)에서는 고를 수 없다.
- **Electron:** electron-vite로 만든다. 화면은 Vite 프로젝트처럼 `index.html`과 `src/`에 있고, `electron/main`과 `electron/preload`에 main 프로세스와 `ping` IPC 예제가 들어 있다.
- **Next.js의 vanilla-extract:** 플러그인이 webpack 전용이라 `dev`와 `build`에 `--webpack`을 붙인다.
- **Node 버전:** 묻지 않는다. 실행 시점의 최신 LTS를 `.nvmrc`, `engines`, `@types/node`에 적는다. 지금 쓰는 Node가 더 낮으면 끝 화면에서 `nvm install`을 안내한다.

## 내 프리셋

```bash
# 만들면서 저장
npx create-stackset@latest my-app --save-preset my-stack
# 다음부터 (대화형으로 실행하면 첫 질문에도 나온다)
npx create-stackset@latest other-app --preset my-stack
# 팀과 공유: 파일로 넘기기
npx create-stackset@latest other-app --preset ./team.json
```

프리셋은 `~/.config/stackset/presets.json`에 저장된다(`XDG_CONFIG_HOME`을 따른다). Node 버전은 저장하지 않아서 프리셋으로 만들 때도 늘 최신 LTS를 쓴다. 프리셋 파일에 모르는 값이 있으면 경고하고 건너뛴다.

## 조합 공유하기

끝 화면에 같은 조합을 다시 만드는 한 줄이 나온다. 그대로 보내면 받은 사람은 붙여 넣기만 하면 된다.

이미 있는 프로젝트(stackset으로 만들지 않은 것도)에서 그 한 줄을 뽑아낼 수도 있다.

```bash
cd company-project
npx create-stackset@latest --detect                         # 조합, 판단 근거, 공유할 한 줄
npx create-stackset@latest --detect --save-preset company   # 내 프리셋으로도 저장
```

```
◇  이 프로젝트의 조합 ────────────────────────────────────────────────╮
│  프레임워크       Next.js App Router  (next + app/ 폴더)            │
│  TypeScript       예  (typescript 의존성)                           │
│  레포             단일 레포  (워크스페이스 없음)                    │
│  서버 상태        RTK Query  (@reduxjs/toolkit + 코드에 createApi)  │
│  클라이언트 상태  Redux Toolkit  (RTK Query와 같은 store)           │
│  스타일           Tailwind CSS  (tailwindcss)                       │
│  Node             26  (.nvmrc)                                      │
├─────────────────────────────────────────────────────────────────────╯
└  이 줄을 그대로 보내면 같은 조합으로 만들어져요:
   npx create-stackset@latest --framework next-app --repo single --server rtk-query --style tailwind --node 26
```

`package.json` 의존성으로 판단한다. RTK Query는 `@reduxjs/toolkit` 안에 들어 있어서 `src`에서 `createApi(`를 찾아 구분한다. Next.js는 `app/` 폴더가 있으면 App Router, 없으면 Pages Router로 본다. 모노레포면 `apps/*`, `packages/*` 중 React를 쓰는 첫 앱을 읽는다. 스타일 라이브러리가 없으면 CSS Modules로 본다.

## 플래그

모든 질문에 플래그가 있어서 질문 없이도 실행할 수 있다(CI, 스크립트).

| 플래그 | 값 | 기본값 |
|---|---|---|
| `[이름]` | 프로젝트 폴더이자 패키지 이름 | 질문, `--yes`면 `my-app` |
| `--framework` | `vite` · `next-app` · `next-pages` · `electron` | `vite` |
| `--js` | TypeScript 대신 JavaScript | TypeScript |
| `--repo` | `single` · `mono` | `single` |
| `--server` | `tanstack-query` · `swr` · `rtk-query` · `redux-saga` · `apollo` · `urql` · `none` | `tanstack-query` |
| `--client` | `zustand` · `jotai` · `redux-toolkit` · `recoil` · `mobx` · `valtio` · `none` | `zustand` |
| `--style` | `tailwind` · `css-modules` · `sass` · `styled-components` · `emotion` · `vanilla-extract` · `panda` | `tailwind` |
| `--node` | 18 이상의 Node 메이저 버전 | 최신 LTS |
| `--graphql-url` | `apollo` / `urql` 엔드포인트 | `http://localhost:4000/graphql` |
| `--preset` | 프리셋 이름 또는 `./파일.json` | |
| `--save-preset` | 이번 조합을 저장할 이름 | |
| `--detect [폴더]` | 만드는 대신 기존 프로젝트를 읽음 | |
| `--lang` | `ko` · `en` | `en` |
| `-y`, `--yes` | 빠진 값은 기본값으로, 확인은 모두 예로 | |
| `--skip-install` | 의존성 설치 건너뛰기 | |
| `-h`, `--help` | 모든 플래그를 보여 주고 끝내기 | |
| `-v`, `--version` | 버전을 보여 주고 끝내기 | |

우선순위는 플래그 > 프리셋 > 질문. 대화형 터미널이 아니고 `--yes`도 없으면 빠진 값을 묻지 않고, 빠진 플래그를 알려 준 뒤 종료 코드 1로 끝난다.

```bash
npx create-stackset@latest my-app --yes --framework next-app --server swr --client jotai --style tailwind --repo mono
```

## 개발

```bash
git clone https://github.com/chromeheartz/stackset && cd stackset
pnpm install
pnpm test        # 빌드 후 3,864개 조합 검사: import가 파일·의존성으로 이어지는지, --detect로 다시 읽으면 같은 답인지
npm link         # 어디서든 create-stackset 으로 실행
```

이슈와 제안: [github.com/chromeheartz/stackset/issues](https://github.com/chromeheartz/stackset/issues)

## 라이선스

MIT
