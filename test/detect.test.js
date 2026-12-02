// 만든 프로젝트를 --detect로 다시 읽으면 같은 답이 나와야 한다 (모든 조합)
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { detect, shareCommand } from '../dist/detect.js'
import { buildFiles, writeProject } from '../dist/generate.js'
import { CLIENT_IDS, DEFAULTS, FORCES_REDUX, SERVER_IDS, STYLE_IDS } from '../dist/options.js'

test('만든 프로젝트를 다시 읽으면 같은 조합이 나온다', async () => {
  const base = await mkdtemp(join(tmpdir(), 'stackset-detect-'))
  try {
    let i = 0
    for (const ts of [true, false])
      for (const framework of ['vite', 'next-app', 'next-pages', 'electron'])
    for (const repo of ['single', 'mono'])
        for (const server of SERVER_IDS)
          for (const client of CLIENT_IDS)
            for (const style of STYLE_IDS) {
              if (FORCES_REDUX.includes(server) && client !== 'redux-toolkit') continue
              if (framework.startsWith('next') && client === 'recoil') continue
              const a = { ...DEFAULTS, name: 'app', node: 24, framework, ts, repo, server, client, style }
              const dir = join(base, String(i++))
              await writeProject(dir, buildFiles(a, { name: 'pnpm', version: '10.0.0' }))
              const d = await detect(dir)
              assert.deepEqual(d.answers, { framework, ts, repo, server, client, style, node: 24 }, JSON.stringify(a))
            }
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('공유 명령', () => {
  const a = { framework: 'vite', ts: true, repo: 'single', server: 'rtk-query', client: 'redux-toolkit', style: 'tailwind' }
  assert.equal(shareCommand(a), 'npx create-stackset@latest --framework vite --repo single --server rtk-query --style tailwind')
  assert.equal(
    shareCommand({ ...a, ts: false, server: 'apollo', client: 'jotai', node: 24, graphqlUrl: "https://api.example.com/graphql?x=1&y='2'" }),
    `npx create-stackset@latest --framework vite --js --repo single --server apollo --client jotai --style tailwind --node 24 --graphql-url 'https://api.example.com/graphql?x=1&y='\\''2'\\'''`,
  )
})

test('GraphQL 주소는 Vite, Next.js 모두 다시 읽힌다', async () => {
  const base = await mkdtemp(join(tmpdir(), 'stackset-gql-'))
  try {
    for (const framework of ['vite', 'next-app', 'next-pages', 'electron'])
      for (const server of ['apollo', 'urql']) {
        const dir = join(base, `${framework}-${server}`)
        const a = { ...DEFAULTS, name: 'app', node: 24, framework, server, graphqlUrl: 'https://api.example.com/graphql' }
        await writeProject(dir, buildFiles(a, { name: 'pnpm' }))
        assert.equal((await detect(dir)).answers.graphqlUrl, 'https://api.example.com/graphql', `${framework} ${server}`)
      }
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})
