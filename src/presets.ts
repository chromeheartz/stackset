import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { L } from './i18n.js'
import { CLIENT_IDS, FRAMEWORK_IDS, REPO_IDS, SERVER_IDS, STYLE_IDS, type Answers } from './options.js'

/** 프리셋은 이름과 폴더를 뺀 답 묶음이다. node가 없으면 실행할 때의 최신 LTS를 쓴다. */
export type Preset = Partial<Omit<Answers, 'name'>>

interface PresetFile {
  version: 1
  presets: Record<string, Preset>
}

// npx 캐시는 지워질 수 있어서 패키지 밖(XDG 설정 폴더)에 둔다
export const PRESET_PATH = join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'stackset', 'presets.json')

const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v)

/** 손으로 고친 파일이나 남이 준 파일일 수 있으니, 아는 필드와 아는 값만 통과시킨다. */
export function parsePreset(raw: unknown): { preset: Preset; problems: string[] } {
  const preset: Preset = {}
  const problems: string[] = []
  if (typeof raw !== 'object' || raw === null) return { preset, problems: [L('프리셋이 객체가 아니에요', 'The preset is not an object')] }
  const r = raw as Record<string, unknown>
  const check = <K extends keyof Preset>(key: K, ok: (v: unknown) => boolean) => {
    if (r[key] === undefined) return
    if (ok(r[key])) preset[key] = r[key] as Preset[K]
    else problems.push(`${key}: ${JSON.stringify(r[key])} ${L('는 모르는 값이라 건너뛰어요', 'is not a known value, skipped')}`)
  }
  check('framework', (v) => oneOf(FRAMEWORK_IDS, v))
  check('ts', (v) => typeof v === 'boolean')
  check('node', (v) => Number.isInteger(v) && (v as number) >= 18)
  check('repo', (v) => oneOf(REPO_IDS, v))
  check('server', (v) => oneOf(SERVER_IDS, v))
  check('client', (v) => oneOf(CLIENT_IDS, v))
  check('style', (v) => oneOf(STYLE_IDS, v))
  check('graphqlUrl', (v) => typeof v === 'string')
  return { preset, problems }
}

async function readJson(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw new Error(`${L(`${path}을 읽지 못했어요`, `Could not read ${path}`)}: ${e instanceof Error ? e.message : String(e)}`)
  }
}

export async function loadPresets(): Promise<Record<string, unknown>> {
  const raw = (await readJson(PRESET_PATH)) as Partial<PresetFile> | undefined
  return raw?.presets ?? {}
}

/** 이름이면 내 프리셋에서, 경로(./team.json)면 그 파일에서 읽는다 */
export async function resolvePreset(ref: string): Promise<unknown> {
  if (ref.endsWith('.json') || ref.includes('/')) {
    const raw = await readJson(resolve(ref))
    if (raw === undefined) throw new Error(`${L('프리셋 파일이 없어요', 'Preset file not found')}: ${ref}`)
    return raw
  }
  const all = await loadPresets()
  if (!(ref in all)) {
    const names = Object.keys(all)
    throw new Error(
      L(`"${ref}" 프리셋이 없어요. `, `No preset named "${ref}". `) +
        (names.length ? `${L('저장된 프리셋', 'Saved presets')}: ${names.join(', ')}` : L('저장된 프리셋이 아직 없어요.', 'No presets saved yet.')),
    )
  }
  return all[ref]
}

export async function savePreset(name: string, a: Answers): Promise<void> {
  const raw = (await readJson(PRESET_PATH)) as Partial<PresetFile> | undefined
  // Node 버전은 저장하지 않는다. 쓸 때마다 그 시점의 최신 LTS로 만든다
  const { name: _name, node: _node, ...preset } = a
  const file: PresetFile = { version: 1, presets: { ...(raw?.presets as PresetFile['presets']), [name]: preset } }
  await mkdir(dirname(PRESET_PATH), { recursive: true })
  await writeFile(PRESET_PATH, JSON.stringify(file, null, 2) + '\n')
}
