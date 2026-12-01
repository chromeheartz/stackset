<p align="center">
  <img src="https://raw.githubusercontent.com/chromeheartz/stackset/main/brand/final/lockup.svg" alt="stackset" height="80">
</p>

<p align="center">스택을 고르면 프로젝트가 된다.</p>

<p align="center"><a href="https://github.com/chromeheartz/stackset/blob/main/README.md">English</a> · <b>한국어</b></p>

# create-stackset

질문 몇 개에 답하면 React 프로젝트(Vite, Next.js)를 만들어 주는 스캐폴딩 CLI.

```bash
npx create-stackset@latest
npm create stackset@latest
pnpm create stackset
```

셋 다 같은 `create-stackset` 패키지를 실행한다. 플래그를 줄 때 `npm create`만 앞에 `--`가 필요하다.

```bash
npx create-stackset@latest my-app --server swr
npm create stackset@latest my-app -- --server swr
pnpm create stackset my-app --server swr
```

질문 화면은 시스템 언어(한국어 또는 영어)를 따른다. `--lang ko` / `--lang en` 이나 환경 변수 `STACKSET_LANG`으로 고정할 수 있다. 생성되는 앱 화면의 문구도 같은 언어로 만들어진다.

## 묻는 것

| 질문 | 선택지 |
|---|---|
| 프레임워크 | Vite, Next.js App Router, Next.js Pages Router |
| TypeScript | 예 / 아니오 |
| 레포 구조 | 단일 레포 / 모노레포 (turbo) |
| 서버 상태 | TanStack Query, SWR, RTK Query, redux-saga, Apollo Client, urql, 없음 |
| 클라이언트 상태 | Zustand, Jotai, Redux Toolkit, Recoil, MobX, Valtio, 없음 |
| 스타일 | Tailwind CSS, CSS Modules, Sass, styled-components, Emotion, vanilla-extract, Panda CSS |

- RTK Query나 redux-saga를 고르면 클라이언트 상태는 Redux Toolkit으로 정해진다 (store를 하나만 쓰기 위해).
- Recoil은 React 19에서 실행되지 않는다. Vite에서 고르면 React 18로 만들고, Next.js(React 19 기준)에서는 고를 수 없다.
- Next.js에서는 TanStack Query, Redux store, Apollo·urql 클라이언트를 요청마다 새로 만든다 (서버에서 사용자끼리 캐시가 섞이지 않게). styled-components와 Emotion은 서버 렌더링용 registry(App Router)나 `_document`(Pages Router)까지 넣어 준다.
- Node 버전은 묻지 않는다. 실행 시점의 최신 LTS를 `.nvmrc`, `engines`, `@types/node`에 적는다. 바꾸려면 `--node 24`.

## 내 프리셋

```bash
# 만들면서 저장
npm create stackset@latest my-app -- --save-preset my-stack
# 다음부터
npm create stackset@latest other-app -- --preset my-stack
# 팀과 공유: 파일로 넘기기
npm create stackset@latest other-app -- --preset ./team.json
```

프리셋은 `~/.config/stackset/presets.json`에 저장된다 (`XDG_CONFIG_HOME`을 따른다). 대화형으로 실행하면 저장된 프리셋이 첫 질문에 나온다.

## 조합 공유하기

프로젝트를 다 만들면 끝 화면에 같은 조합을 만드는 한 줄이 나온다. 그대로 보내면 받은 사람은 붙여 넣기만 하면 된다.

```
같은 조합을 다른 사람에게 보내려면:
npx create-stackset@latest --framework vite --repo single --server rtk-query --style tailwind
```

이미 있는 프로젝트(stackset으로 만들지 않은 것도)에서 뽑아낼 수도 있다.

```bash
cd company-project
npx create-stackset@latest --detect              # 조합과 근거, 공유할 한 줄을 보여 준다
npx create-stackset@latest --detect --save-preset company   # 내 프리셋으로도 저장
```

`package.json` 의존성으로 판단한다. RTK Query는 `@reduxjs/toolkit` 안에 들어 있어서 `src`에서 `createApi(`를 찾아 구분한다. Next.js는 `app/` 폴더가 있으면 App Router, 없으면 Pages Router로 본다. 모노레포면 `apps/*`, `packages/*` 중 React를 쓰는 첫 앱을 읽는다. 스타일 라이브러리가 없으면 CSS Modules로 본다.

## 플래그로 한 번에 (CI)

```bash
npm create stackset@latest my-app -- --yes --framework next-app --server swr --client jotai --style tailwind --repo mono
```

대화형 터미널이 아닌데 값이 빠져 있으면 묻지 않고 빠진 플래그를 알려 준 뒤 종료 코드 1로 끝난다. `--yes`를 붙이면 빠진 값은 기본값으로 채운다. 전체 옵션은 `--help`.

## 개발

```bash
pnpm install
pnpm test        # 빌드 후 2,828개 조합 검사: import가 파일·의존성으로 이어지는지, --detect로 다시 읽으면 같은 답인지
npm link         # 어디서든 create-stackset 으로 실행
```

## 라이선스

MIT
