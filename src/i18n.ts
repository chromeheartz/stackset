// CLI 화면과 생성되는 앱 문구의 언어. 한 번 실행에 한 언어라 모듈 상태 하나로 둔다.

export type Lang = 'ko' | 'en'
export const LANGS: readonly Lang[] = ['ko', 'en']

/** 표처럼 모듈을 불러올 때 만들어지는 문구는 언어가 정해지기 전이라 두 언어를 함께 들고 있다 */
export interface Text {
  ko: string
  en: string
}

let current: Lang = 'en'

export function setLang(l: Lang): void {
  current = l
}

export function lang(): Lang {
  return current
}

/** 지금 언어의 문구 */
export const L = (ko: string, en: string): string => (current === 'ko' ? ko : en)

/** Text면 지금 언어로 고르고, 문자열이면 그대로 */
export const say = (s: string | Text): string => (typeof s === 'string' ? s : s[current])

/** --lang > STACKSET_LANG > 영어. 시스템 언어는 따르지 않는다 (기본은 늘 영어) */
export function detectLang(flag?: string): Lang {
  const v = flag ?? process.env.STACKSET_LANG
  if (!v) return 'en'
  if (!(LANGS as readonly string[]).includes(v)) throw new Error(`--lang ${v}: ko | en`)
  return v as Lang
}
