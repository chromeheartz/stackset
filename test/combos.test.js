// 모든 조합(TS 2 × 레포 2 × 서버 7 × 클라 7 × 스타일 7)을 메모리에서 만들어
// 상대 import는 실제 파일로, 패키지 import는 package.json 의존성으로 이어지는지 본다.
import assert from 'node:assert/strict'
import { posix } from 'node:path'
import { test } from 'node:test'
import { buildFiles } from '../dist/generate.js'
import { CLIENT_IDS, DEFAULTS, FORCES_REDUX, SERVER_IDS, STYLE_IDS } from '../dist/options.js'

const EXT = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js']
const IMPORT = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+'([^']+)'|(?:^|\n)import\s+'([^']+)'/g

function* combos() {
  for (const ts of [true, false])
    for (const framework of ['vite', 'next-app', 'next-pages'])
    for (const repo of ['single', 'mono'])
      for (const server of SERVER_IDS)
        for (const client of CLIENT_IDS)
          for (const style of STYLE_IDS) {
            if (FORCES_REDUX.includes(server) && client !== 'redux-toolkit') continue
            if (framework !== 'vite' && client === 'recoil') continue
            yield { ...DEFAULTS, name: 'app', node: 24, framework, ts, repo, server, client, style }
          }
}

test('모든 조합의 import가 파일과 의존성으로 이어진다', () => {
  let n = 0
  for (const a of combos()) {
    n++
    for (const pm of [{ name: 'pnpm', version: '10.0.0' }, { name: 'npm', version: '11.0.0' }]) {
      const files = buildFiles(a, pm)
      const root = a.repo === 'mono' ? 'apps/web/' : ''
      const pkg = JSON.parse(files[root + 'package.json'])
      const deps = { ...pkg.dependencies, ...pkg.devDependencies }
      for (const [path, content] of Object.entries(files)) {
        if (!/\.(t|j)sx?$/.test(path) || !path.startsWith(root + 'src/')) continue
        if (!a.ts) assert.doesNotMatch(path, /\.tsx?$/, `${path}: JS 프로젝트에 TS 파일`)
        for (const m of content.matchAll(IMPORT)) {
          const spec = m[1] ?? m[2]
          const where = `${JSON.stringify(a)} ${path} → ${spec}`
          if (spec.startsWith('.')) {
            const target = posix.normalize(posix.join(posix.dirname(path), spec))
            if (target.startsWith(root + 'styled-system/')) continue // panda codegen이 설치 때 만든다
            assert.ok(EXT.some((e) => target + e in files), `깨진 상대 import: ${where}`)
          } else {
            const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
            assert.ok(name in deps, `package.json에 없는 패키지: ${where}`)
          }
        }
      }
    }
  }
  assert.equal(n, 2 * 2 * (5 * 7 + 2) * 7 + 2 * 2 * 2 * (5 * 6 + 2) * 7)
})

test('Recoil을 고르면 React 18로 만든다', () => {
  for (const ts of [true, false]) {
    const files = buildFiles({ ...DEFAULTS, name: 'app', node: 24, ts, client: 'recoil' }, { name: 'pnpm' })
    const pkg = JSON.parse(files['package.json'])
    assert.equal(pkg.dependencies.react, '^18.3.1')
    assert.equal(pkg.dependencies['react-dom'], '^18.3.1')
    assert.equal(pkg.devDependencies['@types/react'], ts ? '^18.3.32' : undefined)
  }
})
