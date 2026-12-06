# 제때(Jettae) — 프론트엔드

이커머스 셀러를 위한 트렌드 분석 도구. 상품 트렌드 지수를 분석하여 발주 타이밍을 제시.

## 기술 스택
- React + Tailwind CSS (Vite 빌드)
- 저장소: Lemonade-TrendAi/TrendAi-FE (`main` 브랜치 단독 작업)
- 발표일: 12/15

## 화면 구조 (3페이지)
1. **검색** — 자연어 문장 입력 (예: "배터리 손선풍기를 1688에서 구매하고 싶어")
2. **결과 (판정 보드)** — 상품 × 공급 방식 그리드 (최대 10개 비교), 판정(`AVAILABLE`/`RISKY`/`LATE`/`UNKNOWN`/`NOT_ALLOWED`, 아래 "V2 API" 섹션 참고. 화면 문구는 "가능/위험/늦음/판정 불가/쓸 수 없음")
3. **상세 분석** — 수요 곡선(⑬ 타임라인), 채널별 신호, 판단 근거 (트렌드 지수는 더 이상 안 씀, 아래 참고)

설정 페이지 없음. 문장에서 추출 안 된 값만 모달로 보완.

## 핵심 UX
- AI가 문장에서 추출한 요소를 타입별 칩으로 표시 (클릭하여 변경 가능)
  - 상품(파랑) / 속성(노랑) / 공급처(초록) / 기본값(회색)
- 판정 5종(V2): `AVAILABLE`(가능, 초록) / `RISKY`(위험, 노랑) / `LATE`(늦음, 빨강) / `UNKNOWN`(판정 불가, 회색) / `NOT_ALLOWED`(쓸 수 없음, 회색). `confidence`(SURE/UNSURE)에 따라 "가능(확실)"/"가능 — 늦어질 수 있음" 등으로 문구가 더 세분화됨
- 과거 시점 재현 모드 지원 (`?asOf=YYYY-MM-DD` 쿼리 파라미터)

## 데이터 흐름 및 연동 환경
- AI팀(외부API 수집/계산) → DB → 백엔드(JSON 변환) → 프론트(화면 표시)
- 백엔드 조회 API 9개 구현 완료, EC2에 Docker로 배포 완료 (`TrendAi-BE` `main` 머지됨)
- `VITE_USE_MOCK=false`, `VITE_API_BASE_URL=/api` + `vite.config.js` 프록시(`/api` → EC2 서버)로 실서버 연결 중
- EC2 공인 IP는 서버 재시작 시 바뀔 수 있음. **바뀌면 두 곳 다 고쳐야 함** — 로컬 개발용 `vite.config.js`의 proxy target, 그리고 **Vercel 배포용 `vercel.json`의 rewrites destination** (하나만 고치면 로컬은 되는데 Vercel 배포 사이트만 안 되는 식으로 헷갈릴 수 있음, 2026-12-06에 실제로 겪음). 둘 다 IP만 바꾸고 코드는 안 건드림
- **RDS 연결 완료 (2026-12-05, 목표 12/8보다 앞당겨짐).** 실서버가 데이터팀 45개 상품으로 응답 중. `SUPPORTED_KEYWORD_IDS` 하드코딩은 제거했고, `/api/keywords` 응답의 `poolRole`이 `MONITORING`(시즌 모니터링)·`SHOWCASE`(시연 대표)인 것만 지원 상품으로 필터링해서 씀 (현재 22+3=25개). `BACKTEST`(백테스트용 과거 사례)·`NEXT_SEASON`(다음 시즌)·`CONTROL`(정점 고정 대조군)은 연구/검증용이라 화면에 노출 안 함
- **트렌드 지수(`trendScore`)는 "나중에 채워질 예정"이 아니라, 아예 안 쓰기로 함 (2026-12-06 BE 확인).** 모델이 주는 건 점수 한 개가 아니라 **56일치 수요 곡선**(q10/q50/q90, ⑬ 타임라인 API)이고, 판정(가능/위험/늦음)도 BE가 그 곡선 + 사용자 입력(prepDays 등)으로 **요청 때마다 계산**하는 거라 트렌드 지수를 거치지 않음. 즉 `trendScore`·`trendScoreHistory`는 앞으로도 계속 `null`일 걸로 보임 → 화면에서 빼는 작업 진행 중
- CORS는 `http://localhost:5173`만 허용. 다른 주소로 띄우면 백엔드 팀에 알려야 함
- **주의: 서버의 `jettae-collector`, `jettae-api` 컨테이너는 다른 팀 것과 같이 떠 있음. `docker system prune`, `docker compose down -v`, `systemctl restart docker` 등 전체 영향 주는 명령 금지**

## 데이터팀 변경 사항 (2026-12-05, TrendAi-Data 저장소·진행 현황 문서 기준)
- **방향 전환**: 고정 키워드 풀 + 주간 갱신 → 매일 유튜브 상품 영상에서 후보 발견 + NAVER로 확인. 시즌 상품 45개는 시연·시즌 판정용으로 계속 수집
- **판정 모델 교체 완료 (2026-12-06 EC2 배포됨, PR #12~14)**: 판정이 더 이상 FE/옛 규칙 계산이 아니라, **서버가 LightGBM 수요 곡선(q10/q50/q90, 56일)으로 요청 시점에 직접 계산**해서 `AVAILABLE/RISKY/LATE/UNKNOWN/NOT_ALLOWED`를 내려줌 (아래 "V2 API" 섹션 참고). 더 이상 "V1 규칙 유지 중"이 아니라 **지금 실서버가 이 값을 바로 줌**
- **단계 이름**: DB는 PRECEDE/SPREAD/CONVERT/SATURATE, API가 LEADING/SPREADING/CONVERTING/SATURATED로 변환 (프론트는 기존 이름 그대로)
- **새 AI 기능**: ⑩오늘 뜨는 상품 피드, ⑪소싱 도우미, ⑫주간 요약, ⑬발주 타임라인 API가 BE `main`에 머지 + **EC2 배포 완료** (아래 "V2 API" 섹션). `/api/feed`는 **아직 쌓인 데이터가 없어서 503** (영환님께 언제부터 쌓이는지 확인 중, 에러 아님). ④연관 소싱은 피드 응답에 포함. ②말로 묻는 초기 검색은 아직 처리 위치 팀 결정 대기
- **과거 재현(`?asOf`) 시연**: "2023년까지 데이터로 학습" 같은 표시 권고. 시연 장면은 두바이 초콜릿 2024 + 크리스마스 상품
- **일정**: 12/7 중간발표, 12/8~10 DB 연결·리허설, 12/14 최종 제출, 12/15 발표

## V2 API (BE `main` 머지 + **EC2 배포 완료, 2026-12-06, PR #12·#13·#14**)
자세한 응답 모양은 BE 저장소 `docs/api-v2-notes.md` 참고. FE 쪼에서 `getFeed`/`getSourcing`/`getWeekly`는 이미 반영됨(`src/api/index.js`). **⑬ 발주 타임라인(`/api/analysis/{id}/timeline`)은 아직 FE 미반영** — 상세 화면 그래프용 신규 API라 별도 작업 필요.

### 새 API
- **`GET /api/feed`** (⑩) — 홈 화면 "오늘 뜨는 상품" 피드. **아직 쌓인 데이터가 없어서 지금은 항상 503**(정상, 에러 아님). `flags`(배터리 등)는 영상에서 AI가 추출한 값이라 확정 아님 → 화면엔 **"확인 필요"**로 표시
- **`GET /api/sourcing?keywordId=`** (⑪, 피드 상품은 `?productKey=`) — 판정 화면 공급 방식 옆에 둘 소싱 도우미. `constraints[].confirmed`가 `false`면 **"확인 필요"**로 표시
- **`GET /api/weekly`** (⑫) — 주간 요약. 첫 요약은 일요일 배치 뒤에 생겨서 그 전엔 `503`이 정상 (에러 아님, 빈 상태 UI로 처리)
- **`GET /api/analysis/{keywordId}/timeline?prepDays=&asOf=`** (⑬, **FE 미반영**) — 상세 화면 그래프용. 앞으로 56일 수요 곡선(`curve.q10/q50/q90`, 정점 대비 값)과 기준선(`thresholds.go`=0.4, `thresholds.risk`=0.2), 도착 마감(`deadline.goDate/goDays`, `riskDate/riskDays`, `goDaysSure`), 공급 방식별 판매 시작일(`options[].arrivalDate`)·판정구간(`windowStart~windowEnd`)·판정/신뢰도. 곡선 없으면 `200`+`curve`/`deadline` null(`curveStatus`/`judgeable`로 구분), `prepDays` 범위 밖 `400`, 없는 키워드 `404`

### 보드·상세 판정 체계 — **이미 실서버가 이 값을 직접 반환 중** (서버가 매 요청마다 수요 곡선으로 계산, FE는 계산 안 함)
- `supplyOptions[].judgment` 값: `AVAILABLE`(가능) / `RISKY`(위험) / `LATE`(늦음) / `UNKNOWN`(판정 불가) / `NOT_ALLOWED`(못 쓰는 방식, `available: false`) — `src/utils/boardRules.js`가 혹시 남아있는 구버전 값(`ORDER_NOW`/`WATCH`/`TOO_LATE`)도 호환 매핑으로 받아줌(`LEGACY_JUDGMENT`)
- `confidence`(`SURE`/`UNSURE`, `AVAILABLE`·`LATE`에만) 화면 문구:
  - `AVAILABLE`+`SURE` → "가능(확실)"
  - `AVAILABLE`+`UNSURE` → "가능 — 늦어질 수 있음"
  - `LATE`+`SURE` → "늦음(확실)"
  - `LATE`+`UNSURE` → "늦음 — 아직 가능성 있음"
  - `RISKY`·`UNKNOWN`이면 `confidence`는 `null` (위 문구 매핑 안 씀)
- **`marginDays`는 이제 항상 `null`.** "N일 여유" 같은 숫자는 화면에서 더 이상 못 씀 — 위 판정+확신도 문구로만 설명
- `unavailableReason`: `AIR_BANNED`(항공 불가) / `DOMESTIC_ONLY`(국내 도매만 가능) / `SOURCING_LIMIT`(소싱 조건상 제한) — `src/utils/boardRules.js`의 `NOT_ALLOWED_NOTE`에 3개 다 반영됨
- `keyDates.orderDeadline` 의미: "추천 공급 방식(`bestOption`)으로 이 날짜까지 발주하면 계속 `AVAILABLE` 상태 유지"인 마지막 날, 기준일부터 최대 30일. `bestOption` 없으면 `null`
- `asOf` 없으면 기준일은 오늘(KST). 예측이 7일보다 오래되면(배치 멈춤) `UNKNOWN`
- **`stage`/`trendScore`/`scoreChangeRate`/`peakDaysLeft`는 V1(`judgment_daily`) 값이라, 그 표가 없는 상품(승격 상품 등)은 이 4개만 `null`이고 곡선 판정(`judgment`/`confidence`)은 그대로 나옴** — 이미 null 방어는 되어 있음(`trendScore ?? "-"` 등)

### 시연 전 주의사항 (석현 12/6 공지, EC2 PR #12~14 배포 확인)
- **`#3·#6·#17·#26·#38·#39·#40`번 상품은 데이터가 적어서 판정이 항상 `UNKNOWN`("판정 불가")** — 버그 아님, 정상 동작
- **시연·테스트에 쓰기 좋은 상품**: `#49`(다이어리), `#35`(온열 안대), `#44`(졸업 풍선), `#48`(산타 코스튬) — 화면이 자연스러움
- **당분간 피할 상품**: `#43`(바람막이), `#45`(피크닉 매트), `#46`(크리스마스트리), `#47`(크리스마스 전구) — 단계·판정이 반대로 나오는 BE 쪽 버그. **원인(2026-12-06 BE 확인)**: `stage`는 옛 V1(`judgment_daily`) 계산, `judgment`는 새 V2 수요곡선 계산이라 서로 독립된 모델인데, 이 상품들은 둘의 결론이 안 맞음 (예: `#46/#47`은 `stage: SATURATED`인데 `judgment: AVAILABLE`, `#43/#45`는 `stage: LEADING`인데 `judgment: LATE`). BE가 공지로 수정 요청 올릴 예정 — FE가 고칠 부분 아님, BE 수정 확인 후 재검증만 하면 됨
- **`#50`(탁상달력)**: 전략(⑦) 날짜가 안 맞는 문제 있음, 병호님 수정 후 사용
- ⚠️ **FE-BE 불일치 발견**: 위 시연 추천 상품 중 `#43~#50`은 모두 `poolRole`이 `NEXT_SEASON`/`CONTROL`이라, 지금 FE의 `VISIBLE_POOL_ROLES`(`MONITORING`/`SHOWCASE`만 허용) 필터에 걸려서 **`/detail/43` 등으로 들어가면 바로 "미지원 상품" 안내로 리다이렉트됨**. `#35`는 `MONITORING`이라 문제없음. 크리스마스 상품(#46~50)을 실제 화면 시연에 넣으려면 **이 필터를 풀어줄지(어떤 기준으로) 먼저 정해야 함** — 아직 미해결, 사용자 확인 필요

### 판정 근거를 forecast_daily로 통일 (BE 요청, 2026-12-06 — **아직 미배포**, FE는 미리 방어 작업 진행)
BE가 "한 화면에 V1(옛 규칙)과 V2(수요곡선) 판정 근거가 같이 떠서 서로 모순된다"는 문제를 확인하고(위 `#43~#47` 사례가 그 예시) 아래처럼 고치기로 함. 원칙: **판정·날짜는 forecast_daily(수요곡선)로만 내고, judgment_daily(V1) 쪽 값은 키는 남기되 값만 `null`로 내려줌.**
- `GET /api/board`: `stage`/`trendScore`/`scoreChangeRate`/`peakDaysLeft` → `null`. `summaryLine`도 V1 `reason`으로 fallback하던 걸 빼고, 판정 불가 땐 고정 문구로 바뀜
- `GET /api/analysis/{id}`: `stage`/`stageReason`/`trendScore`/`scoreChangeRate`/`scoreComposition`/`trendScoreHistory`/`peakDaysLeft` → `null`. `keyDates.expectedPeakDate`/`recommendedSaleStart` → `null` (`orderDeadline`은 그대로). `judgmentReasons` 3번째 줄도 V1 `reason` fallback 제거
- `GET /api/analysis/{id}/strategy`: 12/5 팀 합의("AI 판매 전략 빼고 피드→소싱 도우미 순")대로 **항상 `status: UNAVAILABLE`** (엔드포인트는 남음)
- `GET /api/trending/top6`: `stage` → `null` (증가율 순위 자체는 관측값이라 그대로)
- `supplyOptions`/`keyDates.orderDeadline`/`⑬ /timeline` 응답은 **이번 변경 대상 아님**, 그대로 유지
- `dataAsOf` 관련은 열린 PR #15(`fix/data-as-of`)와 겹침. 판정 값에 `EARLY`(아직 시즌 전) 같은 게 나중에 추가될 수 있음 — **모르는 판정 값이 와도 에러 안 나게 방어만 해두면 됨**
- **FE 할 일(진행 중)**: ①`StageCurveCard`(단계 카드) — `stage` null이면 숨김, ②`TrendScoreChart` — DetailPage에서 완전 제거(컴포넌트 삭제), ③`OrderSummary`의 "예상 정점까지 남은 일수" 칸 — 숨길지 안내 문구 유지할지 레이아웃 시안 필요, ④`StrategyAdvice`(AI 전략 카드) — 항상 UNAVAILABLE이니 빈 상태 안내 대신 카드째 숨김, ⑤`GuidePage.jsx` 트렌드 지수/수요 4단계 설명을 가능/위험/늦음 체계 설명으로 재작성, ⑥`StrategyCarousel.jsx`(홈 캐러셀)의 "지금 발주/지켜보기/너무 늦음" 알약과 "판매 일정" 슬라이드(AI 전략 기능 광고) 교체

## 프로젝트 구조
- `mock/` — JSON 샘플 9개 (백엔드 응답 예시, 프론트 개발용)
- `docs/backend-guide.md` — 백엔드 API 명세 (9개 엔드포인트)
- `docs/json-data-map.md` — 화면별 JSON 매핑표
- `docs/api-notes.md` — 백엔드 B 확정 규칙 및 변경사항

## 비즈니스 로직 및 API 확정 규칙

> ⚠️ 아래 1~2번은 **V1 시절 규칙이라 지금은 쓰지 않음** (실서버가 2026-12-06부터 곡선 판정을 직접 내려줘서, FE가 마진/판정을 계산하지 않음). 기록용으로만 남겨둠 — 실제 동작 기준은 위 "V2 API" 섹션.

### 1. (폐기됨, 기록용) 발주 판정 규칙 V1
- **여유일 계산:** `marginDays = peakDaysLeft.used - (리드타임 + prepDays)`
- **경계값:** 여유일 **`0일`은 부족(`<= 0`)으로 간주**하며 UI에는 `"여유 없음"`으로 표시. `peakDaysLeft.used`가 `null`이면 `marginDays: null`, 판정은 `WATCH`.
- **단계(`stage`)별 판정:**
  - `LEADING` (선행): 항상 `WATCH`
  - `SPREADING` (확산): `marginDays > 0` → `ORDER_NOW`, 아니면 `WATCH`
  - `CONVERTING` (구매전환): `marginDays > 0` → `ORDER_NOW`, 아니면 `TOO_LATE`
  - `SATURATED` (포화): 항상 `TOO_LATE`

### 2. 공급 방식 및 직접 입력(CUSTOM) 리드타임
- **고정 리드타임:** 국내(`DOMESTIC`) 4일 / 항공(`AIR`) 10일 / 해운(`SEA`) 21일 (`prepDays`: 0~30일)
- **추천 우선순위(`bestOption`):** 쓸 수 있고 `AVAILABLE`인 것 중 국내 → 해운 → 항공 순 가장 저렴
- **직접 입력(CUSTOM) 리드타임:** 서버는 고정 3종만 판정해줘서, CUSTOM은 `judgment: "UNKNOWN"`(`customUnsupported: true`)으로 처리 — V1 때처럼 FE가 직접 마진을 계산해서 판정을 내릴 수 없음 (곡선 판정은 서버만 할 수 있음)

### 3. 항공 불가(`NOT_ALLOWED`) 사유
- `unavailableReason` 3가지: **`AIR_BANNED`**(배터리·액체 구분 없이 하나로 내려옴) / **`DOMESTIC_ONLY`**(국내 도매만 가능) / **`SOURCING_LIMIT`**(소싱 조건 제한) — `boardRules.js`의 `NOT_ALLOWED_NOTE`에 문구 반영됨
- `AIR_BANNED`일 때는 해당 화면에서 일시적으로 공급 방식을 **해운(`SEA`)으로 자동 전환**하여 계산 (`localStorage` 기본 설정은 유지), **`"액체/배터리류는 항공 운송이 불가합니다."`** 경고 표시

### 4. AI 전략 API (`⑦ /api/analysis/{id}/strategy`) 응답 처리
- 보드·상세와 같은 곡선 판정을 쓰므로, 추천 방식·발주 마감일이 보드·상세와 항상 같음 (PR #13)
- 발주 가능한 공급 방식이 없을 때는 날짜 없이 안내 문장만 내려옴:
  - `orderAdvice.supplyType`은 **`null`**, 판매 일정표(`salePlan`)는 **빈 배열 `[]`**로 응답.
  - 이 경우 날짜/판매 단계 표를 렌더링하지 않고 안내 문장만 안전하게 출력.
- AI 전략 `status: UNAVAILABLE`이나 영상 목록 `[]`은 에러가 아닌 정상 `200 OK` 응답이므로 빈 상태 안내 UI 표시.
- `#50`(탁상달력)은 전략 날짜가 안 맞는 BE 버그 있음, 병호님 수정 전까지 시연에서 피할 것

### 5. 그래프·`null` 방어 및 에러 규격
- **그래프 기준선 완전 제거:** mock 데이터 존재 여부와 무관하게 트렌드 지수 그래프에 70점/50점 가로 기준선(점선)을 아예 그리지 않음.
- **`null` 조건부 렌더링:** `scoreThresholds`, `scoreComposition`, `keyDates.expectedSaturation` 등 `null`로 내려오는 필드는 화면이 깨지지 않게 조건부 렌더링 처리.
- **에러 응답 형식:** `{ "error": { "code", "message", "retryable" } }` 규격에 맞춰 안내 UI 처리.

## 지원 상품 (2026-12-05 기준, 실서버 `/api/keywords` 응답)
*(상품 페이지 `/products`는 로컬 45개 카탈로그 `src/constants/products.js` + 이미지 `src/assets/products/` 그대로 사용. 상세 페이지(`/detail/:id`)는 `poolRole`이 `MONITORING`·`SHOWCASE`인 25개만 지원 — `src/utils/supportedProducts.js` 참고)*
- `SHOWCASE`(시연 대표, 3개): 2 후드 경량패딩 / 6 발열조끼 / 10 퍼 머플러
- `MONITORING`(시즌 모니터링, 22개): 16~37번 (귀마개·터치장갑·수면양말·핫팩·USB 미니 가습기 등)
- 나머지 20개(`BACKTEST` 7 / `NEXT_SEASON` 8 / `CONTROL` 5)는 연구·대조군이라 화면 노출 안 함
- 트렌드 지수는 전부 `null` (안 쓰기로 확정, 위 참고). `/trending`(TOP6)은 실서버가 지원 안 하는 상품을 섞어 줘서, BE가 고쳐주기 전까지 `mock/trending-top6.json`(지원 상품 6개로 재구성)을 임시로 고정해서 씀 (`src/api/index.js`의 `getTrendingTop6`, 2026-12-06 기준 아직 안 고쳐짐)

## 작업 규칙
- Figma 링크 → 디자인 분석 → 코드 작성
- 파일 생성 전 폴더/파일 구조 + 코드를 먼저 보여주고 승인 받기
- GitHub 커밋/푸시는 요청할 때만 진행 (단독 작업이므로 별도 브랜치 없이 `main` 브랜치에 바로 커밋/푸시)
- 설명은 쉽게