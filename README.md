<p align="center">
  <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/brand/final/lockup.svg" alt="stackset" height="80">
</p>

<p align="center">Pick your stack. Get a project.</p>

<p align="center"><b>English</b> · <a href="https://github.com/chromeheartz/stackset/blob/main/README.ko.md">한국어</a></p>

# create-stackset

A scaffolding CLI that builds a React project (Vite or Next.js) from a few answers.

```bash
npx create-stackset@latest
npm create stackset@latest
pnpm create stackset
```

All three run the same `create-stackset` package. When you pass flags, only `npm create` needs a `--` in front of them.

```bash
npx create-stackset@latest my-app --server swr
npm create stackset@latest my-app -- --server swr
pnpm create stackset my-app --server swr
```

The prompts follow your system language (Korean or English). Force one with `--lang en` / `--lang ko` or the `STACKSET_LANG` environment variable. The text inside the generated app follows the same language.

## What it asks

| Question | Options |
|---|---|
| Framework | Vite, Next.js App Router, Next.js Pages Router |
| TypeScript | yes / no |
| Repo layout | single repo / monorepo (turbo) |
| Server state | TanStack Query, SWR, RTK Query, redux-saga, Apollo Client, urql, none |
| Client state | Zustand, Jotai, Redux Toolkit, Recoil, MobX, Valtio, none |
| Styling | Tailwind CSS, CSS Modules, Sass, styled-components, Emotion, vanilla-extract, Panda CSS |

- If you pick RTK Query or redux-saga, client state is set to Redux Toolkit so the app has a single store.
- Recoil does not run on React 19. With Vite, picking it gives you a React 18 project. With Next.js (built on React 19) it is not offered.
- On Next.js, the TanStack Query client, the Redux store and the Apollo/urql clients are created once per request, so cached data never leaks between users on the server. styled-components and Emotion come with the server-rendering setup they need: a style registry for the App Router, `_document` for the Pages Router.
- Node version is not asked. The latest LTS at run time goes into `.nvmrc`, `engines` and `@types/node`. Use `--node 24` to pick another.

## Your own presets

```bash
# save while creating
npm create stackset@latest my-app -- --save-preset my-stack
# reuse it next time
npm create stackset@latest other-app -- --preset my-stack
# share with your team as a file
npm create stackset@latest other-app -- --preset ./team.json
```

Presets live in `~/.config/stackset/presets.json` (honours `XDG_CONFIG_HOME`). In interactive mode, saved presets show up as the first question.

## Share a stack

When a project is created, the last screen prints a one-liner that recreates the same stack. Send it as is, and the other person just pastes it.

```
To send this stack to someone else:
npx create-stackset@latest --framework vite --repo single --server rtk-query --style tailwind
```

You can also read the stack of an existing project, even one not created with stackset.

```bash
cd company-project
npx create-stackset@latest --detect                         # shows the stack, the evidence, and the one-liner
npx create-stackset@latest --detect --save-preset company   # also saves it as a preset
```

Detection reads `package.json` dependencies. RTK Query ships inside `@reduxjs/toolkit`, so it is told apart by looking for `createApi(` under `src`. Next.js projects with an `app/` folder are read as App Router, otherwise Pages Router. In a monorepo, the first app under `apps/*` or `packages/*` that uses React is read. With no styling library, the project is treated as CSS Modules.

## Flags (CI)

```bash
npm create stackset@latest my-app -- --yes --framework next-app --server swr --client jotai --style tailwind --repo mono
```

Without an interactive terminal, missing values are never prompted for: the CLI lists the missing flags and exits with code 1. Add `--yes` to fill them with defaults. Run `--help` for every option.

## Development

```bash
pnpm install
pnpm test        # builds, then checks all 2,828 stacks: every import resolves to a file or dependency, and --detect reads back the same answers
npm link         # run create-stackset from anywhere
```

## License

MIT
