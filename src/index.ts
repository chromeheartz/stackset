#!/usr/bin/env node
import * as p from '@clack/prompts'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs, styleText } from 'node:util'
import { detect, shareCommand } from './detect.js'
import { detectLang, L, LANGS, say, setLang } from './i18n.js'
import { buildFiles, writeProject, type PackageManager } from './generate.js'
import {
  CLIENT,
  CLIENT_IDS,
  DEFAULTS,
  FORCES_REDUX,
  REPO_IDS,
  FRAMEWORK,
  FRAMEWORK_IDS,
  isNext,
  SERVER,
  SERVER_IDS,
  STYLE,
  STYLE_IDS,
  type Answers,
  type Layer,
} from './options.js'
import { loadPresets, parsePreset, PRESET_PATH, resolvePreset, savePreset, type Preset } from './presets.js'

const VERSION: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
const NAME_RE = /^[a-z0-9][a-z0-9._~-]*$/
const FALLBACK_NODE = 24

const help = (): string => `create-stackset v${VERSION}

${L('사용법: npm create stackset@latest [이름] -- [옵션]', 'Usage: npm create stackset@latest [name] -- [options]')}

  ${L('--preset <이름|파일>    저장한 프리셋 또는 ./team.json 으로 시작', '--preset <name|file>    start from a saved preset or ./team.json')}
  ${L('--save-preset <이름>    이번 조합을 내 프리셋으로 저장', '--save-preset <name>    save this stack as a preset')}
  ${L('--detect [폴더]         기존 프로젝트를 읽어 같은 조합을 만드는 명령 출력', '--detect [dir]          read an existing project and print the command for its stack')}
  --framework ${FRAMEWORK_IDS.join(' | ')}
  ${L('--js                    TypeScript 대신 JavaScript', '--js                    JavaScript instead of TypeScript')}
  ${L('--node <버전>           Node 메이저 버전 (기본: 최신 LTS)', '--node <major>          Node major version (default: latest LTS)')}
  --repo      ${REPO_IDS.join(' | ')}
  --server    ${SERVER_IDS.join(' | ')}
  --client    ${CLIENT_IDS.join(' | ')}
  --style     ${STYLE_IDS.join(' | ')}
  ${L('--graphql-url <url>     apollo, urql 엔드포인트', '--graphql-url <url>     endpoint for apollo, urql')}
  ${L('-y, --yes               빠진 값은 기본값으로, 확인은 모두 예로', '-y, --yes               fill missing values with defaults, answer yes to every confirm')}
  ${L('--skip-install          의존성 설치 건너뛰기', '--skip-install          do not install dependencies')}
  --lang      ${LANGS.join(' | ')}  ${L('(기본: en, STACKSET_LANG)', '(default: en, STACKSET_LANG)')}

${L('프리셋 파일', 'Preset file')}: ${PRESET_PATH}`

class UserError extends Error {}

function bail(msg: string): never {
  throw new UserError(msg)
}

function cancelled(): never {
  p.cancel(L('취소했어요. 파일은 하나도 만들지 않았어요.', 'Cancelled. No files were written.'))
  process.exit(130)
}

async function ask<T>(prompt: Promise<T>): Promise<Exclude<T, symbol>> {
  const v = await prompt
  if (p.isCancel(v)) cancelled()
  return v as Exclude<T, symbol>
}

/** 한글은 터미널에서 두 칸을 차지하므로 그만큼 덜 채운다 */
const padWide = (s: string, width: number): string => s + ' '.repeat(Math.max(1, width - [...s].reduce((w, c) => w + (c.charCodeAt(0) < 128 ? 1 : 2), 0)))

function detectPm(): PackageManager {
  // "pnpm/10.31.0 npm/? node/v22.22.2 darwin arm64"
  const m = /^(npm|pnpm|yarn|bun)\/(\S+)/.exec(process.env.npm_config_user_agent ?? '')
  return m ? { name: m[1] as PackageManager['name'], version: m[2] } : { name: 'npm' }
}

/** nodejs.org 목록에서 최신 LTS 메이저를 읽는다. 오프라인이면 내장값. */
async function latestLts(): Promise<number> {
  try {
    const res = await fetch('https://nodejs.org/dist/index.json', { signal: AbortSignal.timeout(3000) })
    const list = (await res.json()) as { version: string; lts: string | false }[]
    const lts = list.find((r) => r.lts)
    return lts ? Number(lts.version.slice(1).split('.')[0]) : FALLBACK_NODE
  } catch {
    return FALLBACK_NODE
  }
}

async function isEmptyOrMissing(dir: string): Promise<boolean> {
  try {
    return (await readdir(dir)).length === 0
  } catch {
    return true
  }
}

function pick<T extends string>(flag: string, list: readonly T[], v: string | undefined): T | undefined {
  if (v === undefined) return undefined
  if ((list as readonly string[]).includes(v)) return v as T
  return bail(`${L('쓸 수 없는 값이에요', 'Unknown value')}: --${flag} ${v}\n${L('가능한 값', 'Allowed')}: ${list.join(', ')}`)
}

const options = <Id extends string>(table: Record<Id, Layer>) =>
  (Object.keys(table) as Id[]).map((id) => ({ value: id, label: say(table[id].label), hint: say(table[id].hint) }))

function run(cmd: string, args: string[], cwd: string): Promise<{ code: number; out: string }> {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, shell: process.platform === 'win32' })
    let out = ''
    child.stdout.on('data', (d: Buffer) => (out += d))
    child.stderr.on('data', (d: Buffer) => (out += d))
    child.on('error', (e) => done({ code: 1, out: e.message }))
    child.on('close', (code) => done({ code: code ?? 1, out }))
  })
}

async function main(): Promise<void> {
  const { values: f, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      preset: { type: 'string' },
      'save-preset': { type: 'string' },
      detect: { type: 'boolean' },
      js: { type: 'boolean' },
      node: { type: 'string' },
      framework: { type: 'string' },
      repo: { type: 'string' },
      server: { type: 'string' },
      client: { type: 'string' },
      style: { type: 'string' },
      'graphql-url': { type: 'string' },
      yes: { type: 'boolean', short: 'y' },
      'skip-install': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      lang: { type: 'string' },
    },
  })
  setLang(detectLang(pick('lang', LANGS, f.lang)))
  if (f.help) return void console.log(help())
  if (f.version) return void console.log(VERSION)
  if (f.detect) return runDetect(resolve(positionals[0] ?? '.'), f['save-preset'])

  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY && !f.yes)
  const pm = detectPm()

  // 우선순위: 플래그 > 프리셋 > 질문
  let preset: Preset = {}
  if (f.preset) {
    const { preset: pr, problems } = parsePreset(await resolvePreset(f.preset))
    problems.forEach((m) => p.log.warn(m))
    preset = pr
  }
  const nodeFlag = f.node === undefined ? undefined : Number(f.node)
  if (nodeFlag !== undefined && !(Number.isInteger(nodeFlag) && nodeFlag >= 18)) bail(`--node ${f.node}: ${L('18 이상의 메이저 버전 숫자를 주세요 (예: --node 24)', 'give a major version number of 18 or higher (e.g. --node 24)')}`)
  const given: Partial<Answers> = {
    ...preset,
    ...(f.js ? { ts: false } : {}),
    ...(nodeFlag ? { node: nodeFlag } : {}),
    ...(f['graphql-url'] ? { graphqlUrl: f['graphql-url'] } : {}),
  }
  const framework = pick('framework', FRAMEWORK_IDS, f.framework)
  if (framework) given.framework = framework
  const repo = pick('repo', REPO_IDS, f.repo)
  const server = pick('server', SERVER_IDS, f.server)
  const client = pick('client', CLIENT_IDS, f.client)
  const style = pick('style', STYLE_IDS, f.style)
  if (repo) given.repo = repo
  if (server) given.server = server
  if (client) given.client = client
  if (style) given.style = style
  if (positionals[0]) given.name = positionals[0]

  p.intro(`${styleText(['bgYellow', 'black'], ' stackset ')} ${styleText('dim', `v${VERSION} · ${L('스택을 고르면 프로젝트가 된다', 'pick your stack, get a project')}`)}`)

  // 질문 없이 끝내야 하는 경우: 빠진 값이 있으면 묻지 않고 알려 준 뒤 종료
  if (!interactive && !f.yes) {
    const missing = (['name', 'framework', 'repo', 'server', 'client', 'style'] as const).filter((k) => given[k] === undefined)
    if (missing.length) {
      bail(
        `${L('대화형 터미널이 아니라서 물어볼 수 없어요. 빠진 값', 'Not an interactive terminal, so nothing can be asked. Missing')}: ${missing.map((k) => (k === 'name' ? L('[이름]', '[name]') : `--${k}`)).join(', ')}\n${L('--yes 를 붙이면 기본값으로 채워요.', 'Add --yes to fill them with defaults.')}`,
      )
    }
  }

  const name =
    given.name ??
    (interactive
      ? await ask(
          p.text({
            message: L('프로젝트 이름은?', 'Project name?'),
            placeholder: 'my-app',
            defaultValue: 'my-app',
            validate: (v) => (v && !NAME_RE.test(v) ? L('소문자, 숫자, - . _ ~ 만 쓸 수 있어요', 'Use lowercase letters, digits, - . _ ~ only') : undefined),
          }),
        )
      : 'my-app')
  if (!NAME_RE.test(name)) bail(L(`"${name}"은 패키지 이름으로 쓸 수 없어요. 소문자, 숫자, - . _ ~ 만 쓸 수 있어요.`, `"${name}" is not a valid package name. Use lowercase letters, digits, - . _ ~ only.`))
  const dir = resolve(name)
  if (!(await isEmptyOrMissing(dir))) bail(L(`${name} 폴더가 이미 있고 비어 있지 않아요. 다른 이름을 쓰거나 폴더를 비워 주세요.`, `${name} already exists and is not empty. Pick another name or empty the folder.`))

  // 저장한 프리셋이 있으면 먼저 고르게 한다
  let fromSaved = Boolean(f.preset)
  if (interactive && !f.preset) {
    const saved = await loadPresets()
    const names = Object.keys(saved)
    if (names.length) {
      const start = await ask(
        p.select({
          message: L('어떻게 시작할까요?', 'How do you want to start?'),
          options: [
            { value: '', label: L('직접 고르기', 'Pick step by step'), hint: L('단계별로 질문', 'answer each question') },
            ...names.map((n) => ({ value: n, label: n, hint: L('내 프리셋', 'my preset') })),
          ],
        }),
      )
      if (start) {
        fromSaved = true
        const { preset: pr, problems } = parsePreset(saved[start])
        problems.forEach((m) => p.log.warn(m))
        Object.assign(given, { ...pr, ...given })
      }
    }
  }

  const q = async <T>(key: keyof Answers, prompt: () => Promise<T>, fallback: Exclude<T, symbol>): Promise<Exclude<T, symbol>> =>
    (given[key] as Exclude<T, symbol> | undefined) ?? (interactive ? ask(prompt()) : fallback)

  const fw = await q(
    'framework',
    () => p.select({ message: L('프레임워크는?', 'Framework?'), options: FRAMEWORK_IDS.map((id) => ({ value: id, label: FRAMEWORK[id].label, hint: say(FRAMEWORK[id].hint) })) }),
    DEFAULTS.framework,
  )
  const ts = await q('ts', () => p.confirm({ message: L('TypeScript를 쓸까요?', 'Use TypeScript?') }), DEFAULTS.ts)
  const repoA = await q(
    'repo',
    () =>
      p.select({
        message: L('레포 구조는?', 'Repo layout?'),
        options: [
          { value: 'single' as const, label: L('단일 레포', 'Single repo'), hint: L('앱 하나', 'one app') },
          { value: 'mono' as const, label: L('모노레포', 'Monorepo'), hint: `${pm.name === 'pnpm' ? 'pnpm workspace' : `${pm.name} workspaces`} + turbo` },
        ],
      }),
    DEFAULTS.repo,
  )
  const serverA = await q('server', () => p.select({ message: L('서버 상태 관리는?', 'Server state?'), options: options(SERVER) }), DEFAULTS.server)

  let clientA: Answers['client']
  if (FORCES_REDUX.includes(serverA)) {
    if (given.client && given.client !== 'redux-toolkit') p.log.warn(L(`${say(SERVER[serverA].label)}는 Redux store를 쓰므로 클라이언트 상태를 Redux Toolkit으로 바꿨어요.`, `${say(SERVER[serverA].label)} uses a Redux store, so client state was switched to Redux Toolkit.`))
    clientA = 'redux-toolkit'
    p.log.step(
      `${L('클라이언트 상태 관리는?', 'Client state?')} ${styleText('dim', 'Redux Toolkit')} ${styleText('yellow', `← ${L(`${say(SERVER[serverA].label)}와 같은 store를 써요`, `shares the store with ${say(SERVER[serverA].label)}`)}`)}`,
    )
  } else {
    // Next.js는 React 19 기준이라 React 19에서 실행되지 않는 Recoil은 고를 수 없다
    const allowed = options(CLIENT).filter((o) => !isNext(fw) || o.value !== 'recoil')
    clientA = await q('client', () => p.select({ message: L('클라이언트 상태 관리는?', 'Client state?'), options: allowed }), DEFAULTS.client)
    if (isNext(fw) && clientA === 'recoil') bail(L('Recoil은 React 19에서 실행되지 않아서 Next.js와 함께 쓸 수 없어요. --framework vite·electron 으로 만들거나 다른 클라이언트 상태를 골라 주세요.', 'Recoil does not run on React 19, so it cannot be used with Next.js. Use --framework vite or electron, or pick another client state.'))
  }
  if (CLIENT[clientA].warn) p.log.warn(say(CLIENT[clientA].warn!))

  const graphqlUrl =
    serverA === 'apollo' || serverA === 'urql'
      ? await q('graphqlUrl', () => p.text({ message: L('GraphQL 엔드포인트는?', 'GraphQL endpoint?'), placeholder: DEFAULTS.graphqlUrl, defaultValue: DEFAULTS.graphqlUrl }), DEFAULTS.graphqlUrl)
      : DEFAULTS.graphqlUrl

  const styleA = await q('style', () => p.select({ message: L('스타일링은?', 'Styling?'), options: options(STYLE) }), DEFAULTS.style)
  if (STYLE[styleA].warn) p.log.warn(say(STYLE[styleA].warn!))

  const node = given.node ?? (await latestLts())
  const a: Answers = { name, framework: fw, ts, node, repo: repoA, server: serverA, client: clientA, style: styleA, graphqlUrl }

  const files = buildFiles(a, pm)
  p.note(
    [
      [L('이름', 'Name'), name],
      [L('프레임워크', 'Framework'), FRAMEWORK[fw].label],
      ['TypeScript', ts ? L('예', 'yes') : L('아니오', 'no')],
      ['Node', `${node} ${styleText('dim', `(.nvmrc · engines >=${node}${given.node ? '' : L(' · 최신 LTS', ' · latest LTS')})`)}`],
      [L('레포', 'Repo'), repoA === 'mono' ? L('모노레포 (turbo)', 'monorepo (turbo)') : L('단일 레포', 'single repo')],
      [L('서버 상태', 'Server state'), say(SERVER[serverA].label)],
      [L('클라이언트 상태', 'Client state'), say(CLIENT[clientA].label)],
      [L('스타일', 'Styling'), say(STYLE[styleA].label)],
    ]
      .map(([k, v]) => `${styleText('dim', padWide(k, 16))} ${v}`)
      .join('\n'),
    L('이렇게 만들게요', 'About to create'),
  )
  if (interactive && !(await ask(p.confirm({ message: L('이대로 만들까요?', 'Create it?') })))) cancelled()

  const s = p.spinner()
  s.start(L('파일 만드는 중', 'Writing files'))
  await writeProject(dir, files)
  s.stop(L(`파일 ${Object.keys(files).length}개 생성`, `Wrote ${Object.keys(files).length} files`))

  let installed = false
  const skip = f['skip-install'] || (interactive && !(await ask(p.confirm({ message: L(`${pm.name}으로 의존성을 설치할까요?`, `Install dependencies with ${pm.name}?`) }))))
  if (!skip) {
    s.start(`${pm.name} install`)
    const t0 = Date.now()
    const r = await run(pm.name, ['install'], dir)
    if (r.code === 0) {
      installed = true
      s.stop(L(`설치 완료 (${((Date.now() - t0) / 1000).toFixed(1)}초)`, `Installed (${((Date.now() - t0) / 1000).toFixed(1)}s)`))
    } else {
      s.error(L('설치에 실패했어요. 파일은 그대로 두었어요.', 'Install failed. The files were kept.'))
      p.log.message(r.out.trim().split('\n').slice(-15).join('\n'))
    }
  }

  const current = Number(process.versions.node.split('.')[0])
  if (current < node) p.log.warn(L(`지금 Node ${process.versions.node}로 실행 중인데 이 프로젝트는 Node ${node} 기준이에요.`, `You are running Node ${process.versions.node}, but this project targets Node ${node}.`))

  let saveName = f['save-preset']
  if (!saveName && interactive && !fromSaved && (await ask(p.confirm({ message: L('이 조합을 내 프리셋으로 저장할까요?', 'Save this stack as a preset?'), initialValue: false })))) {
    saveName = await ask(p.text({ message: L('프리셋 이름은?', 'Preset name?'), placeholder: 'my-stack', defaultValue: 'my-stack' }))
  }
  if (saveName) {
    await savePreset(saveName, a)
    p.log.success(L(`프리셋 "${saveName}" 저장 → 다음엔 --preset ${saveName}`, `Saved preset "${saveName}" → next time: --preset ${saveName}`))
  }

  const run1 = pm.name === 'npm' ? 'npm run' : pm.name
  const next = [
    `cd ${name}`,
    ...(current < node ? [`nvm install   ${styleText('dim', L(`# .nvmrc에 적힌 Node ${node} 버전으로 전환`, `# switch to Node ${node} from .nvmrc`))}`] : []),
    ...(installed ? [] : [`${pm.name} install`]),
    `${run1} dev`,
  ]
  const share = shareCommand({ ...a, node: given.node })
  p.outro(
    `${styleText('green', L('완료!', 'Done!'))} ${L('다음 순서로 시작하세요', 'Next steps')}\n\n${next.map((c) => `   ${styleText('cyan', c)}`).join('\n')}` +
      `\n\n   ${styleText('dim', L('같은 조합을 다른 사람에게 보내려면:', 'To send this stack to someone else:'))}\n   ${share}`,
  )
}

async function runDetect(dir: string, saveName: string | undefined): Promise<void> {
  p.intro(`${styleText(['bgYellow', 'black'], ' stackset ')} ${styleText('dim', `v${VERSION} · ${L('프로젝트 읽기', 'reading project')}`)}`)
  // detect가 던지는 건 사용자가 고칠 수 있는 문제(package.json 없음 등)라 스택 없이 보여 준다
  const d = await detect(dir).catch((e: unknown) => bail(e instanceof Error ? e.message : String(e)))
  p.note(d.evidence.map(([k, v, why]) => `${styleText('dim', padWide(k, 16))} ${v}  ${styleText('dim', `(${why})`)}`).join('\n'), L('이 프로젝트의 조합', 'Stack of this project'))
  d.notes.forEach((n) => p.log.warn(n))
  if (saveName) {
    await savePreset(saveName, { ...DEFAULTS, ...d.answers, name: '', node: 0 })
    p.log.success(L(`프리셋 "${saveName}" 저장 → 다음엔 --preset ${saveName}`, `Saved preset "${saveName}" → next time: --preset ${saveName}`))
  }
  p.outro(`${styleText('dim', L('이 줄을 그대로 보내면 같은 조합으로 만들어져요:', 'Send this line as is to recreate the stack:'))}\n\n   ${shareCommand(d.answers)}`)
}

main().catch((e: unknown) => {
  if (e instanceof UserError) {
    p.log.error(e.message)
    process.exit(1)
  }
  p.log.error(e instanceof Error ? (e.stack ?? e.message) : String(e))
  process.exit(1)
})
