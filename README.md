<p align="center">
  <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/brand/final/lockup.svg" alt="stackset" height="80">
</p>

<p align="center">Pick your stack. Get a project.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/create-stackset"><img src="https://img.shields.io/npm/v/create-stackset?color=6C7CF5" alt="npm version"></a>
  <a href="https://github.com/chromeheartz/stackset/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/create-stackset?color=6C7CF5" alt="license"></a>
  <a href="https://github.com/chromeheartz/stackset"><img src="https://img.shields.io/badge/GitHub-chromeheartz%2Fstackset-1e1f24?logo=github" alt="GitHub"></a>
</p>

<p align="center"><b>English</b> · <a href="https://github.com/chromeheartz/stackset/blob/main/README.ko.md">한국어</a></p>

# create-stackset

A scaffolding CLI that builds a React project (Vite or Next.js) from a few answers: framework, server state, client state and styling, wired together and ready to run.

- **Framework:** Vite, Next.js App Router, Next.js Pages Router
- **Server state:** TanStack Query, SWR, RTK Query, redux-saga, Apollo Client, urql
- **Client state:** Zustand, Jotai, Redux Toolkit, Recoil, MobX, Valtio
- **Styling:** Tailwind CSS, CSS Modules, Sass, styled-components, Emotion, vanilla-extract, Panda CSS
- **Repo layout:** single repo, or a turbo monorepo (pnpm or npm workspaces)

Save the stack you always use as a preset, send a one-line command to a teammate, or read the stack of an existing project with `--detect`.

## Quick start

```bash
npx create-stackset@latest
```

```
┌   stackset  v0.1.1 · pick your stack, get a project
│
◇  Project name?
│  my-app
◇  Framework?
│  Next.js App Router
◇  Use TypeScript?
│  Yes
◇  Repo layout?
│  Single repo
◇  Server state?
│  RTK Query
◇  Client state? Redux Toolkit ← shares the store with RTK Query
◇  Styling?
│  Tailwind CSS
│
◇  About to create ───────────────────────────────────────────╮
│  Name             my-app                                   │
│  Framework        Next.js App Router                       │
│  TypeScript       yes                                      │
│  Node             26 (.nvmrc · engines >=26 · latest LTS)  │
│  Repo             single repo                              │
│  Server state     RTK Query                                │
│  Client state     Redux Toolkit                            │
│  Styling          Tailwind CSS                             │
├────────────────────────────────────────────────────────────╯
◇  Create it?
│  Yes
◇  Wrote 18 files
◇  Install dependencies with pnpm?
│  Yes
│
└  Done! Next steps

   cd my-app
   pnpm dev

   To send this stack to someone else:
   npx create-stackset@latest --framework next-app --repo single --server rtk-query --style tailwind
```

`npm create stackset@latest` and `pnpm create stackset` work too. It installs with the package manager you ran it with. With `npm create`, put `--` before flags: `npm create stackset@latest my-app -- --server swr`.

The prompts follow your system language (English or Korean). Force one with `--lang en` or the `STACKSET_LANG` environment variable. Text inside the generated app follows the same language.

## What you get

Each choice adds working example code, not just a dependency: a todo list fetched with your server-state library, a counter on your client-state library, and the page styled with your styling choice.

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
│  ├─ stores/useCounterStore.ts
│  └─ components/
│     ├─ Todos.tsx
│     └─ Counter.tsx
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
│  ├─ features/counter/counterSlice.ts
│  ├─ App.tsx
│  └─ components/
├─ .nvmrc
└─ package.json
```

</td></tr>
</table>

### Rules it follows for you

- **One Redux store:** picking RTK Query or redux-saga sets client state to Redux Toolkit, so the app never ends up with two stores.
- **Server-safe Next.js:** the TanStack Query client, the Redux store and the Apollo/urql clients are created once per request, so cached data never leaks between users. styled-components and Emotion come with the server-rendering setup they need: a style registry for the App Router, `_document` for the Pages Router.
- **Recoil:** it does not run on React 19. With Vite you get a React 18 project; with Next.js (built on React 19) it is not offered.
- **vanilla-extract on Next.js:** its plugin is webpack-only, so `dev` and `build` run with `--webpack`.
- **Node version:** not asked. The latest LTS at run time goes into `.nvmrc`, `engines` and `@types/node`. If your current Node is older, the last screen tells you to run `nvm install`.

## Your own presets

```bash
# save while creating
npx create-stackset@latest my-app --save-preset my-stack
# reuse it next time (in interactive mode it also shows up as the first question)
npx create-stackset@latest other-app --preset my-stack
# share with your team as a file
npx create-stackset@latest other-app --preset ./team.json
```

Presets live in `~/.config/stackset/presets.json` (honours `XDG_CONFIG_HOME`). The Node version is not saved, so a preset always uses the latest LTS. Unknown values in a preset file are skipped with a warning.

## Share a stack

The last screen prints a one-liner that recreates the same stack. Send it as is; the other person just pastes it.

To get that line from an existing project, even one not created with stackset:

```bash
cd company-project
npx create-stackset@latest --detect                         # the stack, the evidence, and the one-liner
npx create-stackset@latest --detect --save-preset company   # also save it as a preset
```

```
◇  Stack of this project ─────────────────────────────────────╮
│  Framework        Next.js App Router  (next + app/ folder)  │
│  TypeScript       yes  (typescript dependency)              │
│  Repo             single repo  (no workspaces)              │
│  Server state     TanStack Query  (@tanstack/react-query)   │
│  Client state     Zustand  (zustand)                        │
│  Styling          Emotion  (@emotion/react)                 │
│  Node             26  (.nvmrc)                              │
├─────────────────────────────────────────────────────────────╯
└  Send this line as is to recreate the stack:
   npx create-stackset@latest --framework next-app --repo single --server tanstack-query --client zustand --style emotion --node 26
```

Detection reads `package.json` dependencies. RTK Query ships inside `@reduxjs/toolkit`, so it is told apart by looking for `createApi(` under `src`. In a monorepo, the first app under `apps/*` or `packages/*` that uses React is read.

## Flags

Every question has a flag, so the CLI also runs without prompts (CI, scripts).

| Flag | Values | Default |
|---|---|---|
| `[name]` | project folder and package name | asked, or `my-app` with `--yes` |
| `--framework` | `vite` · `next-app` · `next-pages` | `vite` |
| `--js` | JavaScript instead of TypeScript | TypeScript |
| `--repo` | `single` · `mono` | `single` |
| `--server` | `tanstack-query` · `swr` · `rtk-query` · `redux-saga` · `apollo` · `urql` · `none` | `tanstack-query` |
| `--client` | `zustand` · `jotai` · `redux-toolkit` · `recoil` · `mobx` · `valtio` · `none` | `zustand` |
| `--style` | `tailwind` · `css-modules` · `sass` · `styled-components` · `emotion` · `vanilla-extract` · `panda` | `tailwind` |
| `--node` | Node major version, 18 or higher | latest LTS |
| `--graphql-url` | endpoint for `apollo` / `urql` | `http://localhost:4000/graphql` |
| `--preset` | preset name or `./file.json` | |
| `--save-preset` | name to save this stack under | |
| `--detect [dir]` | read an existing project instead of creating one | |
| `--lang` | `en` · `ko` | system language |
| `-y`, `--yes` | fill missing values with defaults, answer yes to every confirm | |
| `--skip-install` | do not install dependencies | |

Priority: flags > preset > prompts. Without an interactive terminal and without `--yes`, missing values are never prompted for: the CLI lists the missing flags and exits with code 1.

```bash
npx create-stackset@latest my-app --yes --framework next-app --server swr --client jotai --style tailwind --repo mono
```

## Development

```bash
git clone https://github.com/chromeheartz/stackset && cd stackset
pnpm install
pnpm test        # builds, then checks all 2,828 stacks: every import resolves to a file or dependency, and --detect reads back the same answers
npm link         # run create-stackset from anywhere
```

Issues and ideas: [github.com/chromeheartz/stackset/issues](https://github.com/chromeheartz/stackset/issues)

## License

MIT
