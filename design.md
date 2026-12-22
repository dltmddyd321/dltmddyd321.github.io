# design.md — dltmddyd321.log

## Product

이승용의 기술 인사이트 · 구현 과정 · 알고리즘 · 기술 서적 기록 · 코딩 아카이브 · AI 활용기를
기록하는 개인 기술 블로그.
기존 1페이지 포트폴리오(dltmddyd321.github.io)를 대체한다. 콘텐츠는 필자 1인이 Markdown으로
직접 작성하는 정적 아카이브이며, 폼 제출·로그인·대시보드 등 앱 상호작용은 없다.

## Audience & scope (assumption)

대상 독자는 (1) 필자 본인의 미래 참고용, (2) Android/모바일 개발 커뮤니티, (3) 이력서를 함께
보는 채용 관계자로 가정한다. 이 가정에 따라 정보 밀도가 높은 레퍼런스/저널 톤을 우선하고,
전환율을 노리는 마케팅형 UI(히어로 CTA, 뉴스레터 구독 등)는 넣지 않는다.

## Visual direction

**2026-12-15 전면 개편: [Glass News](https://glass.ramp.com/news)의 배치·타이포·모션을 기준으로 다시 짰다.**
이전의 "Editorial x Terminal"(다크 전용, 격자 배경, 모노 라벨, 앰버 accent, crop-mark 박스)은 걷어냈다.

방향은 흰 바탕에 검정 잉크 한 색이다. 계층은 색이 아니라 잉크 농도(100/72/60/30%)와 1px 선으로 나눈다.
카드와 패널은 모서리를 깎지 않고 `--surface` 면 하나로만 구분한다. 둥근 모서리는 pill 컨트롤과 떠 있는 요소(공유 바, 토스트)에만 쓴다.
강조색은 형광 라임 `--signal`(#e4f222) 하나이며, AI Preview 점·검색 하이라이트·새로고침 버튼처럼 "지금 봐야 하는 것"에만 쓴다.

참고 사이트에서 가져오지 않은 것:
- 서체 Lausanne(상용 폰트) — Pretendard로 대체
- 커버 아트 이미지 — 글의 첫 첨부 이미지를 쓰고, 이미지가 없는 글만 같은 구조의 생성형 SVG 커버(`Cover.astro`)로 그린다

## Typography

- `--font-sans`: Pretendard Variable 자체 호스팅. 한글 전체가 든 2MB 파일 대신 92조각으로 나눈 dynamic subset(`src/styles/pretendard.css`, `public/fonts/pretendard/`)을 써서 화면에 나온 글자의 조각만 받는다. 굵기는 본문·메타 300, 제목·라벨 400, `strong` 500만 쓴다. 굵은 헤드라인(700~800)은 쓰지 않는다.
- `--font-mono`: 코드 전용. 내비·메타·날짜에 쓰던 모노 라벨은 없앴다(`.mono` 클래스 삭제).
- 루트 16px 고정, `body` 0.9375rem(15px) / line-height 1.25rem. 산문(`.prose`)만 line-height 1.6.
- 한글은 `word-break: keep-all`. 이게 없으면 "있었습니/다"처럼 어절 중간에서 끊긴다.

| 용도 | 크기 / 행간 |
| --- | --- |
| 페이지 제목(`.hero h1`, 섹션 제목) | 2rem / 2.25rem, letter-spacing -0.01em |
| 대표 글 제목 | 2.25rem → 64rem 이상 3rem |
| 글 제목(h1) | 2.25rem → 48rem 이상 3rem |
| 본문 h2 / h3 | 1.5rem / 1.25rem |
| 목록 행 제목 | 1.25rem |
| 카드 제목 | 0.9375rem, 2줄 clamp |
| 메타·내비·라벨 | 0.875rem |
| 코드 | 0.8125rem / 1.25rem |

## Color tokens

기본은 `prefers-color-scheme`를 따른다. 상단 내비의 해/달 버튼으로 바꾸면 `html[data-theme]`과 `localStorage.theme`에 저장되고, 그 뒤로는 시스템 설정보다 우선한다. 색 토큰은 `:root[data-theme='dark']`와 미디어 쿼리 두 곳에 같은 값으로 둔다. Mermaid는 전환 시 다시 그리고, giscus에는 `postMessage`로 테마를 넘긴다.

| Token | Light | Dark | 용도 |
| --- | --- | --- | --- |
| `--bg` | `#fff` | `#000` | 페이지 |
| `--surface` | `#f7f7f7` | `#101010` | 카드·코드·패널 면 |
| `--text` | `#000` | `#fff` | 제목, 링크 |
| `--text-body` | 잉크 72% | 잉크 72% | 산문 본문 |
| `--text-muted` | 잉크 60% | 잉크 60% | 메타, 보조 |
| `--text-faint` | 잉크 30% | 잉크 30% | 태그, 구분점 |
| `--border` | 잉크 10% | 잉크 10% | 1px 선 |
| `--signal` | `#e4f222` | 같음 | 단일 강조 |
| `--beam-1…6` | 라임·블루·핑크·오렌지·퍼플·민트 | 같음 | 커버 라벨/선 |

`--accent`, `--accent-soft`, `--accent-line`, `--surface-2`는 예전 이름이다. 본문 HTML을 직접 넣은 글 두 편이 이 이름을 쓰고 있어서, 새 토큰을 가리키는 별칭으로만 남겼다.

## Layout & spacing

| 토큰 | 값 | 역할 |
| --- | --- | --- |
| `--shell-max` | 90rem | 내비·글 페이지 3단 레이아웃 |
| `--max-width` | 72rem | 목록 페이지 `.container` |
| `--prose-max` | 45rem | 본문 폭 (15px 한글 약 47자/줄) |
| `--rail-width` | 15.75rem | 목차·메타 레일, 목록 사이드바 |
| `--nav-height` | 5.75rem → 48rem 이상 4rem | sticky 내비, sticky 레일 기준선 |
| `--gutter` | 1.125rem → 48rem 이상 1.5rem | 좌우 여백 |

- `.container` 여백: 2rem / 6rem, 64rem 이상 3rem / 8rem
- 카드 그리드(`.card-grid`): 1열 → 48rem 2열(행 간격 3.5rem) → 64rem 3열(5rem × 2rem)
- 글 페이지: 64rem 이상에서 `[목차 15.75rem][본문 45rem][메타 15.75rem]` 3단 grid이고, 목차와 메타는 `top: 4rem` sticky.
  모바일에서는 제목 → 커버 → 메타 → 본문 순서로 쌓인다. 390×844에서 본문 첫 줄이 첫 화면에 보이도록 메타는 날짜·카테고리·태그 두 줄로 줄이고 AI Preview는 3줄에서 접는다(`더 보기`). 메타를 DOM에 한 번만 두려고 grid area 대신 행·열 번호로 배치했다.
- 넘침 방지: grid 컬럼은 `minmax(0, …)`, `pre`·`table`은 자체 스크롤. 390px에서 10개 페이지 모두 가로 넘침 0을 확인했다.

## Motion

전부 `prefers-reduced-motion: reduce`이면 꺼진다.

| 요소 | 동작 | 값 |
| --- | --- | --- |
| 커버 hover | 아트 확대 | scale 1.035, 0.38s `cubic-bezier(0.2, 0.7, 0.2, 1)` |
| 커버 포인터 | 마우스 반대 방향 parallax | ±1.5%, 0.6s |
| 커버 drift | 천천히 흔들림 | 24s ease-in-out, ±1% / ±0.6% |
| 커버 light | soft-light 빛 띠가 지나감 | 16s, opacity 0.08 ↔ 0.3 |
| 커버 pulse | 선 위로 짧은 대시가 흐름 | 3.2s linear, 선마다 0.6s 엇갈림 |
| 궤도 회전 | 태그가 동심원 궤도를 따라 돎, 라벨은 똑바로 유지 | 42s / 62s / 82s linear, 궤도마다 방향 교차 |
| Notes 티커 | 메모 카드가 왼쪽으로 흐름, hover·focus 시 정지, 드래그 후 관성 | 24px/s, 관성 감쇠 3%/s |
| 혜성 비행 | 혜성이 대각선으로 가로지른 뒤 잠시 비었다가 반복 | 7s 한 주기(비행 80%), 각도 14~30°와 시작 시점은 slug 시드 |
| 별 깜빡임 | 별 1/3이 천천히 흐려졌다 밝아짐 | 4.5s ease-in-out, 별마다 엇갈림 |
| 궤도 파동 | 중심에서 원이 퍼져 나감 | 6s ease-out, 두 개가 3s 엇갈림 |
| 스크롤 reveal | 아래에서 떠오르며 등장 | 480ms, 카드 70ms stagger |
| 공유 바 | 제목이 화면 밖으로 나가면 등장 | 320ms spring `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| 배포 토스트 | 회전하는 빛 테두리 | conic-gradient `@property --beam-angle`, 10s |
| 목차·링크·pill | 색·밑줄 전환 | 150–200ms ease-out, 누르면 scale 0.96 |

reveal은 `<head>`의 inline 스크립트가 `html[data-reveal]`을 붙였을 때만 숨긴다. JS가 없거나 3초 안에 observer가 준비되지 않으면 속성을 떼서 내용이 계속 보이게 한다.

## Component inventory

- `BaseLayout` — sticky blur 내비, `.container` / 사이드바 / `article` 세 가지 본문 모드, 푸터, 배포 토스트, reveal·parallax 스크립트
- `Cover` — 글 본문에 첨부 이미지가 있으면 첫 이미지(`lib/postThumbnail.ts`)를 꽉 채워 쓰고, 없으면 생성형 커버를 그린다. 생성형은 세 가지다. lanes는 왼쪽 카테고리 라벨에서 오른쪽 태그(최대 5개)로 곡선이 갈라지고, orbit은 가운데 카테고리를 중심으로 태그가 동심원 궤도를 돈다. 태그가 2개 미만이면 둘 다 그릴 게 없어서 comet을 쓴다. 별 70개(slug 시드로 배치, 1/3은 깜빡임)가 깔린 하늘을 혜성이 빛무리와 두 갈래 꼬리를 끌며 대각선으로 가로지르고, 카테고리와 태그(있으면)는 왼쪽 아래에 둔다. 태그 2개 이상일 때 lanes/orbit 선택과 색은 slug 해시로 정해져 글마다 고정된다
- `FeaturedPost` — 홈 최상단 2단 대표 글 카드
- `PostCard` — 카드 그리드 항목(카테고리·날짜 / 커버 22:15 / 제목 / 시리즈 / 설명)
- `PostRow` / `ExternalRow` — `/posts` 피드의 표 형태 행. 위쪽 1px 선만 둔다. 본문에 첨부 이미지가 있는 글은 오른쪽에 썸네일(데스크톱 12rem 16:10, 모바일 6rem 정사각)을 붙인다
- `PostLayout` — 3단 글 페이지, 코드 복사 버튼, 하단 공유 바(목록·목차·링크 복사·공유·맨 위로)
- `RelatedPosts` — 글 끝의 `이어서 읽기` 3편. 드문 태그를 공유할수록, 같은 카테고리일수록, 비슷한 시기에 쓴 글일수록 앞선다(`lib/related.ts`). 같은 시리즈 글은 빼고 시리즈 내비에 맡긴다
- `NoteBlock` — surface 패널 메모. 터미널 프롬프트와 깜빡이는 커서는 없앴다
- `Sidebar` — `/posts`·시리즈 목록 전용. 프로필, 메모, 태그(왼쪽 선 목록), 방문자, 아카이브
- 공용 클래스(`global.css`): `.hero`, `.kicker`, `.section-title`, `.chip`, `.pill`(`-solid`, `-signal`, `[aria-pressed]`), `.icon-btn`, `.field`, `.card-grid`, `.prose`, `.beam-border`

### 홈 구성

`Win-Dev Log` 제목과 한 줄 소개 → 최신 글 대표 카드 → `Latest posts` 3열 카드 6개 → `Notes` 티커. 최근 메모 6개가 스크롤바 없이 오른쪽에서 왼쪽으로 천천히 흐르고(초당 24px, 두 벌을 이어 붙여 끊김 없이 반복), 마우스를 올리거나 포커스가 들어가면 멈춘다. 마우스·터치로 좌우로 끌어 넘길 수 있고 놓으면 관성으로 미끄러진다. 트랙패드 가로 스와이프도 받는다. 6px 넘게 끌면 클릭으로 치지 않는다. 위치는 `requestAnimationFrame` 한 곳에서 관리한다. 양 끝은 마스크로 흐려지고(모바일 3rem, 데스크톱 8rem), 카드 본문은 6줄에서 아래로 흐려진다. 모션 줄이기 설정에서는 자동 흐름만 멈추고 드래그는 그대로 된다.
외부 글은 홈에서 빠지고 `/posts` 피드에만 남는다. 카테고리·태그 페이지도 같은 카드 그리드를 쓴다.

### 이미지

`public/uploads` 원본은 그대로 두고, 빌드 때 480·960·1440px WebP를 `/media`에 만든다(`lib/media.mjs`, `pages/media/[file].ts`). 본문 이미지는 rehype 플러그인이, 커버와 썸네일은 `stillImage()`가 `srcset`과 크기를 붙인다. GIF는 움직이는 WebP로 바꾸되 더 커지면 원본을 쓴다. 썸네일은 첫 프레임만 쓴다. 홈 대표 글 이미지만 지연 로딩과 reveal에서 뺀다.

### 정보 구조 — nav는 계층, 나머지는 사이드바

nav에 카테고리·태그·About이 뒤섞여 있으면 "무엇이 글의 분류인지"가 흐려진다. 그래서 역할을
분리했다.

**전체 글 피드(`/posts`)는 이 블로그 글 + 외부 글을 날짜순으로 합친다** (`src/lib/feed.ts`). 두 종류를
같은 줄로 그리면 뭐가 원본 글인지 흐려지므로 형태를 달리했다.

- 이 블로그 글 → `PostRow`: 날짜 열 + 카테고리 + 제목 + 설명 + 태그
- 외부 글 → `ExternalRow`: 날짜 + 출처 + 제목 한 줄 + `↗` (muted 톤)

정렬은 `sortKey`(`YYYY-MM-DD`)로 두 날짜 포맷(`Date` / `2026.05.07`)을 맞춰 비교한다.

**페이지네이션**: 30개씩, Astro `paginate()`로 `/`, `/2` … `/11`을 생성한다. 308개를 한 페이지에
쏟으면 무겁고, 외부 항목이 한 줄짜리라 30개는 스크롤 한두 번에 훑을 수 있는 양이다.
**2페이지부터는 `noindex`** — 원본 콘텐츠 없이 링크만 있는 목록이라 검색 색인 가치가 없다.
사이트맵에서도 같은 기준으로 제외해 Search Console 경고를 피한다.

주의: `getStaticPaths`는 컴포넌트 스코프 밖으로 hoist되므로 프론트매터에 선언한 상수를 참조할 수
없다 (`PAGE_SIZE`를 함수 안에 둔 이유).

- **헤더 nav** = Posts + 카테고리 6종, 간격을 두고 Series·Notes, 오른쪽에 검색·테마 전환(해/달)·GitHub 아이콘.
  현재 위치는 `aria-current="page"`로 잉크 100%가 된다(나머지는 60%). 글이 0편인 카테고리는 숨긴다.
  48rem 미만에서는 두 줄이다. 첫 줄에 로고와 검색·테마·GitHub가 고정되고, 둘째 줄의 메뉴만 가로로 스크롤된다
- **사이드바** = 프로필, 최근 메모, 태그 위젯, 외부 글 아카이브 카운트. `/posts`와 시리즈 목록에만 붙는다
- **푸터** = About / Tags / 외부 글 / Search + 외부 프로필. 사이드바가 없는 읽기 페이지에서도
  이 페이지들에 닿을 수 있어야 해서 넣었다 (nav에서 뺀 뒤 글 페이지가 막다른 길이 되는 걸 발견해
  추가한 것)

**사이드바는 `/posts`와 시리즈 목록에만** 붙인다 — `BaseLayout`의 `withSidebar` prop.
홈·카테고리·태그는 카드 그리드가 전체 폭을 쓰고, 글 페이지는 자체 3단 레이아웃(`article` prop)을 쓴다.

**태그 위젯**은 글 수 기준 정렬로 12개까지 보여주고, 넘치면 `더보기 +N` 버튼으로 펼친다
(`aria-expanded` 토글, 펼치면 라벨이 `접기`로 바뀜). 전체 목록은 `/tags`로 연결한다.

레이아웃은 64rem 이하에서 1단으로 스택되고 sticky도 해제된다 — 그 아래로는 2단을 유지하면 양쪽
다 읽기 어려운 폭이 된다.

### 카테고리

**단일 소스: `src/lib/categories.ts`.** 여기에 항목을 추가하면 nav, 콘텐츠 스키마의 enum,
카테고리 페이지, 사이트맵이 전부 따라온다 (nav는 `CATEGORY_KEYS`를 순회해 렌더링하고, 스키마는
`z.enum(CATEGORY_KEYS)`로 파생시킨다). 객체의 키 순서가 곧 nav 순서다.

| slug | 라벨 | 설명 |
| --- | --- | --- |
| `insight` | Insight | 개념을 파고들어 정리한 기술 인사이트 |
| `dev-log` | Dev_Log | 기능을 만들며 겪은 문제와 해결 과정 |
| `algorithm` | Algorithm | 알고리즘 기본기와 코딩테스트 풀이 기록 |
| `read` | Read | 읽은 기술 서적의 정리와 후기 |
| `archive` | Archive | 다시 꺼내 쓸 코드와 설정 스니펫 모음 |
| `ai-lab` | AI_Lab | AI 도구를 실제로 써보고 남긴 활용기 |

**표기 규칙**: 화면에 보이는 라벨은 영문으로 통일했다 — nav가 이미 영문이었는데 카테고리 페이지
제목만 한글이라 섞여 있었고, 터미널 톤과도 영문이 맞는다. 띄어쓰기 대신 언더바를 써서
(`Dev_Log`, `AI_Lab`) 식별자처럼 읽히게 했다. **slug는 그대로 하이픈**(`dev-log`, `ai-lab`)이라
URL과 글의 frontmatter 값은 바뀌지 않는다.

위 표의 한글 `description`은 **화면에 렌더링하지 않는다**. 한때 카테고리 페이지 제목 아래
부제목으로 보여줬으나 설명문이 붙는 게 어색해서 걷어냈고, 지금은 각 카테고리 페이지의 meta
description으로만 쓴다 — 안 그러면 카테고리 페이지들이 검색 결과에서 전부 같은 설명을 달게 된다.

`ai-news`(AI 기술·뉴스)는 성격을 "직접 써본 활용기"로 좁히면서 `ai-lab`(AI Lab)으로 slug까지
바꿨다. 해당 카테고리에 글이 없었고 색인도 되기 전이라 리다이렉트는 불필요했다.

카테고리는 글당 1개(스키마 enum으로 고정 — 오타나 없는 값이면 빌드 실패), 태그는 자유 어휘다.

### 태그

`posts` 컬렉션의 기존 `tags` 필드를 실제로 연결했다. `PostRow`(목록)와 `PostLayout` 사이드바에서
태그가 `/tag/[tag]`로 링크되고, `/tags`는 전체 태그를 글 수 기준으로 정렬해 보여주는 인덱스다.
카테고리(6종 고정)와 달리 태그는 자유 어휘라 별도 스키마 enum 없이 문자열 그대로 사용한다.

### 검색 — Pagefind

빌드 시점에 정적으로 색인하는 [Pagefind](https://pagefind.app)를 붙였다. 제목만 찾는 게 아니라
본문 전체를 검색해야 실용적이라고 판단해, `/archives`처럼 클라이언트 사이드 문자열 매칭 대신
이 방식을 택했다.

- `package.json`의 `postbuild` 스크립트(`pagefind --site dist`)가 `astro build` 직후 자동 실행되어
  `dist/pagefind/`에 색인을 만든다 (npm이 `build` 실행 시 `postbuild`를 자동으로 이어서 실행하는
  라이프사이클 훅을 사용 — CI 워크플로우 수정 불필요)
- `PostLayout`의 `<article>`에 `data-pagefind-body`를 달아 **포스트 본문만** 색인 대상으로
  한정했다 (nav, about, 아카이브 307개 링크 같은 노이즈 제외). 사이드바는
  `data-pagefind-ignore`로 제외
- `/search` 페이지는 Pagefind의 저수준 JS API(`pagefind.search()`)를 직접 호출해 터미널 톤에
  맞춘 커스텀 결과 UI를 그린다 (Pagefind 기본 제공 UI 위젯은 쓰지 않음)
- **주의 — Vite 빌드 이슈**: `import('/pagefind/pagefind.js')`를 그냥 쓰면 Vite가
  `@vite-ignore`를 붙여도 여전히 프리로드 헬퍼로 감싸면서 `__VITE_PRELOAD__` 참조 오류를 낸다
  (해당 파일은 `postbuild`가 끝나야 생기므로 Vite가 정적 분석할 수 없는데, 그 사실과 무관하게
  래핑만 실행되는 Vite의 알려진 동작). `new Function('specifier', 'return import(specifier)')`로
  import 호출을 문자열 함수 본문 안에 숨겨 Vite의 정적 분석 자체를 우회해서 해결했다
  (`src/pages/search.astro`)
- **주의 — Astro 스코프드 스타일**: 검색 결과 DOM은 `innerHTML`로 런타임에 삽입되므로 Astro가
  붙이는 `data-astro-cid-*` 스코프 속성이 적용되지 않는다. 결과 관련 스타일(`.result`, `mark`
  하이라이트 등)은 반드시 `<style is:global>` 블록에 둬야 한다 — 처음엔 일반 스코프드
  `<style>`에 넣었다가 브라우저 기본 `<mark>` 노란색이 그대로 나오는 걸 보고 발견/수정했다
- `npm run dev`에서는 색인이 없어 검색이 "프로덕션 빌드에서만 생성됩니다" 안내만 뜬다 — 로컬
  검증은 `npm run build && npm run preview`로 한다

### `/archives` — 외부 글 아카이브

다른 플랫폼에 쓴 글 307편의 색인. 본문을 옮기지 않고 **제목·날짜·원문 링크만** 정적 데이터로
두고, 연도별로 묶어 보여준 뒤 클릭하면 원문으로 보낸다. 본문을 복제하지 않으므로 중복 콘텐츠
문제가 없고, 원문 수정에 따라 갱신할 필요도 없다.

| 출처 | 편수 | 데이터 | 수집 방법 |
| --- | --- | --- | --- |
| [Tistory (Win-Dev)](https://yongdragon9819.tistory.com) | 302 | `src/data/tistory-archive.json` | `/category?page=N`의 JSON-LD(`ListItem`) 파싱 |
| [KeyFlow (@win-dr)](https://www.keyflow.me/ko/@win-dr) | 5 | `src/data/keyflow-archive.json` | 아래 참고 |

둘 다 **빌드 시점 정적 스냅샷**이다. 자동 동기화는 없다 — 새 글은 이 블로그에 쓰므로 목록이
자라지 않고, 크롤링을 CI에 넣으면 외부 사이트 개편에 빌드가 깨진다.

**탐색**: `$ grep -i` 스타일 제목 검색 + 출처 필터(전체 / Tistory / KeyFlow). 둘은 AND로 결합된다.

**KeyFlow 수집이 까다로웠던 이유**: Next.js SPA라 목록이 무한 스크롤로 클라이언트에서 그려지고,
글 카드가 `<a>`가 아니라 `cursor-pointer` `<div>`(JS 라우터)라 HTML에 URL이 없다. JSON-LD에도
프로필 정보만 있었다. 결국 브라우저로 페이지를 끝까지 스크롤한 뒤 카드의 **React fiber
(`__reactFiber$`)** 를 거슬러 올라가 `slug`/`createdAt`을 꺼냈고, 카드 하나를 실제로 클릭해
URL 형식이 `/ko/@win-dr/post/<slug>`임을 확인한 뒤 5개 전부 200 OK로 검증했다.

**URL 변경 이력**: 원래 `/tistory`였으나 KeyFlow가 추가되며 이름이 맞지 않아 `/archives`로 옮겼다.
이미 사이트맵에 제출된 경로라 `astro.config.mjs`의 `redirects`로 `/tistory → /archives` 스텁을
남겼다 (`noindex` + canonical이 자동으로 붙는다). 스텁은 사이트맵에서 제외한다.
`/category/archive`와 헷갈리지 않도록 복수형 `/archives`를 썼다.

## SEO (검색 유입)

기술적 SEO만 담당한다 — 순위·유입의 크기는 결국 콘텐츠가 결정하고, 새 도메인은 색인에 몇 주
이상 걸린다는 전제를 깔고 "크롤러가 제대로 읽고 색인할 수 있는 상태"를 목표로 했다.

- **사이트 정체성 단일화**: `src/lib/site.ts`의 `SITE` 상수(사이트명, 설명, 저자, OG 이미지)를
  레이아웃·RSS·구조화 데이터가 공유한다. 사이트명(`SITE.name`)은 두 번 바뀌었다 — 처음
  `dltmddyd321`(계정 ID)을 사람이 검색할 법한 "이승용 개발 블로그"로 바꿨다가, 카테고리가
  Insight·Algorithm·Read·AI_Lab까지 넓어진 뒤 "Android·Kotlin 개발 기록"이라는 태그라인이
  좁아 보여서 최종적으로 **"Win-Dev Log"**로 정리했다. 저자의 기존 채널명(Tistory "Win-Dev",
  KeyFlow "@win-dr")과 파비콘 이니셜(당시 "WDr", 지금 "W.")에 맞춘 짧은 영문 브랜드명이라, `<title>`·
  `og:site_name`·RSS·JSON-LD `Blog.name`에 전부 이 값이 쓰인다. 저자 개인 이름(`SITE.author`,
  "이승용")과는 별개 값 — 사람 이름은 About 페이지의 `Person` 구조화 데이터에서만 쓴다.
- **파비콘**: 디자인 개편 후 검정 바탕에 흰 `W`와 시그널 라임 점을 둔 `W.` 마크로 바꿨다. 탭 제목에 나오는 사이트명 "Win-Dev Log"의 첫 글자와 Log의 점이다. 16px에서도 뭉개지지 않게 글꼴 없이 도형으로만 그린다(`public/favicon.svg`, 32px `favicon.ico`, 180px `apple-touch-icon.png`)
- **`<head>` 메타**(`BaseLayout.astro`): 페이지별 `<title>`/`description`, `canonical`,
  Open Graph, Twitter Card(`summary_large_image`), 포스트의 `article:published_time`·`article:tag`
- **중복 description 제거**: 모든 페이지가 같은 설명을 쓰면 감점이라, 카테고리/태그/아카이브/
  About 각각에 글 수·주제가 들어간 고유 설명을 넣었다
- **구조화 데이터(JSON-LD)**: 포스트 `BlogPosting`, 홈 `Blog`, About `Person`(경력/기술 스택/
  GitHub·Tistory `sameAs` 포함 — 이름 검색 대응)
- **사이트맵**: `@astrojs/sitemap`. `robots.txt`에서 사이트맵 위치를 알린다
- **thin content 제외**: 글이 0편인 카테고리, 글이 한 편뿐인 태그, `/search`, `/posts` 2페이지부터는 `noindex`다.
  사이트맵은 빌드된 HTML에 `noindex`가 있는지 보고 걸러서(`astro.config.mjs`의 `isIndexable`) 둘이 어긋나지 않는다
- **수정 날짜**: 콘텐츠 파일의 마지막 git 커밋 날짜(`lib/contentDates.mjs`)를 사이트맵 `lastmod`, JSON-LD `dateModified`,
  `article:modified_time`에 쓴다. 그래서 CI는 전체 이력을 받는다(`fetch-depth: 0`)
- **IndexNow**: 배포가 끝나면 지난 배포 뒤 바뀐 글·메모·카드뉴스 주소를 Bing·네이버 등에 알린다(`scripts/indexnow.mjs`).
  구글은 참여하지 않으므로 Search Console의 사이트맵으로 챙긴다
- **내부 링크는 `/`로 끝낸다**: GitHub Pages는 `/posts/x`를 `/posts/x/`로 301 리다이렉트한다. 개발 서버는 `trailingSlash: 'always'`로 막는다
- **OG 이미지**: 글마다 `/og/<slug>.jpg`(1200×630)를 빌드 때 만든다(`lib/shareImage.ts`, satori). 왼쪽에 카테고리와 제목,
  오른쪽에 글의 첫 이미지나 태그 곡선을 둔다. 글이 아닌 페이지는 `public/og-image.png`를 쓴다
- **외부 프로필 연결**: GitHub·YouTube·Instagram·이전 Tistory 블로그를 `SITE.links`에 모아
  푸터에 노출하고, 같은 목록을 `SAME_AS`로 재사용해 schema.org `sameAs`에 넣었다 — 검색엔진이
  흩어진 프로필을 같은 인물로 묶는 데 쓰는 신호다

### 배포 후 남은 수동 작업 (사람이 해야 함)

기술적 준비는 끝났지만, 아래는 계정 소유자 인증이 필요해 코드로 대신할 수 없다.

1. [Google Search Console](https://search.google.com/search-console) 등록 → 소유권 확인 →
   `https://dltmddyd321.github.io/sitemap-index.xml` 제출
2. [네이버 서치어드바이저](https://searchadvisor.naver.com) 등록 + 사이트맵 제출 (국내 유입에는
   네이버 색인이 특히 중요)
3. 기존 Tistory 블로그(302편)에서 새 블로그로 링크를 걸어두면 크롤러 발견이 빨라진다

## Responsive rules

- 48rem(768px): 카드 그리드 2열, 내비·여백 확대, 목록 행에 날짜 열 생김
- 64rem(1024px): 카드 그리드 3열, 대표 글 2단, 글 페이지 3단(목차·메타 레일), 사이드바 2단
- 64rem 미만: 글 페이지 목차는 하단 바의 목차 버튼으로 여는 popover가 되고 메타는 본문 위 두 줄로 들어간다
- 모든 그리드는 `auto-fill`/`minmax` 또는 명시적 breakpoint 전환만 사용 — 고정 px 그리드로
  좁은 화면에서 가로 스크롤이 생기지 않도록 함

## Anti-pattern self-check

- 제네릭 SaaS 랜딩 아님 — 홈은 바로 글 목록
- 히어로에 스톡 이미지 없음 — 커버는 글의 카테고리·태그로 그린 생성형 SVG
- 플레이스홀더/가짜 카피 없음 — About 페이지는 실제 경력·프로젝트·성과 데이터 그대로 이전
- 중첩 카드 없음 — About의 성과 카드는 섹션당 1레벨
- 칩은 전부 구체적 정보(카테고리명, 기술 스택명, 날짜)를 담음 — "AI-powered"류 장식 배지 없음

## Assumptions

- 라이트/다크는 시스템 설정을 따르되, 해/달 버튼으로 고른 값이 있으면 그것을 우선한다
- 콘텐츠 관리: Markdown 파일 직접 작성, 별도 CMS 없음
- 배포: GitHub Pages + GitHub Actions (기존 legacy 브랜치 서빙 방식에서 전환)
- 댓글/다국어/커스텀 도메인은 1차 범위 밖 — 필요 시 후속 논의 (태그, 검색은 구현 완료)

## Verification run

- `npm run build` — 성공, `postbuild`(Pagefind 색인)까지 정상 실행
- 로컬 프리뷰로 `/`, `/posts/blog-launch`, `/about`, `/category/dev-log`, `/tags`, `/tag/astro`,
  `/search`, `/archives` 브라우저 렌더링 확인 — 데스크톱(1200px)과 모바일(375px) 두 뷰포트 모두
  확인, 모든 페이지에서 가로 스크롤 없음(scrollWidth === clientWidth) 확인
- 검색: `npm run build && npm run preview`로 "Markdown" 검색 시 실제 결과 1건, 하이라이트·볼드
  타이틀 등 스타일 정상 적용 확인. `npm run dev`(색인 없음)에서는 안내 메시지로 정상 대체됨 확인
- 반응형: 320 / 390 / 768 / 1280 / 1900 / 2560px에서 본문 줄당 글자 수를 실측하고(위 표),
  전 요소 순회로 뷰포트를 넘는 요소가 0개임을 확인 (`/`, `/posts/*`, `/archives` 기준)
- 사이드바: 태그 `더보기` 토글은 임시로 임계값을 12→1로 낮춰 빌드해 실제 클릭으로 펼침/접힘,
  라벨 전환(`더보기 +N` ↔ `접기`), `aria-expanded` 변화까지 확인한 뒤 임계값을 되돌렸다
  (글이 1편뿐이라 태그가 2개여서 기본 상태로는 버튼이 렌더링되지 않음). 목록/글/About 페이지의
  사이드바 유무와 900px 스택 전환, 390px 가로 스크롤 없음도 확인
- 홈 피드: 11페이지 생성 확인, 1페이지 30행 / 마지막 8행(308 = 30×10+8), 이전·다음 링크가 양
  끝에서 알맞게 사라지는지 확인, 2페이지 이상 `noindex` + 사이트맵 제외 확인. 모바일에서 외부
  행의 `↗`가 홀로 세 번째 줄에 떨어지던 것을 발견해 ≤560px에서 숨김 처리
- 검색 버튼: `$ /`가 검색으로 안 읽힌다는 지적에 돋보기 SVG + "검색" 라벨로 교체, 실제 렌더
  크기(13×13)와 링크 대상 확인
- 아카이브: `/archives`에서 출처 필터(KeyFlow 5/307)와 제목 검색이 AND로 결합되는지 확인
  (`plove` + KeyFlow → 2건), `/tistory` → `/archives` 리다이렉트 동작 확인, 390px에서 전 요소
  순회로 넘침 0개 확인 (`.count`의 `width:100%`가 패딩과 겹쳐 1px 넘치던 것을 `flex-basis`로 수정)
- SEO: 빌드 산출물에서 직접 검증 — 사이트맵 URL 목록(빈 카테고리·`/search` 제외 확인), 페이지별
  canonical이 서로 다름, meta description이 페이지마다 고유함, 빈 카테고리에만 `noindex` 적용,
  JSON-LD 3종(`BlogPosting`/`Blog`/`Person`)이 유효한 JSON으로 파싱되는지 확인. OG 이미지는
  1200×630 렌더링 결과를 눈으로 확인
- 폰트 로드 확인: `document.fonts`에서 `Pretendard Variable` status `loaded` 확인
- 색상 대비 계산: 위 표 참고, 전부 AA 통과
- 미검증/리스크: 코드 하이라이팅이 들어간 실제 포스트에서의 `pre`/`code` 가독성(현재는 샘플
  포스트에 코드 블록 없음), 스크린리더 대상 접근성 점검, 실기기(비-에뮬레이션) 렌더링, 글이
  많아졌을 때 Pagefind 다국어(한국어 stemming 미지원) 검색 품질은 아직 검증하지 않음
