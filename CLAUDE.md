# 제때(Jettae) — 프론트엔드

이커머스 셀러를 위한 트렌드 분석 도구. 상품 트렌드 지수를 분석하여 발주 타이밍을 제시.

## 기술 스택
- React + Tailwind CSS (Vite 빌드)
- 저장소: Lemonade-TrendAi/TrendAi-FE (`main` 브랜치 단독 작업)
- 발표일: 12/15

## 화면 구조 (3페이지)
1. **검색** — 자연어 문장 입력 (예: "배터리 손선풍기를 1688에서 구매하고 싶어")
2. **결과 (판정 보드)** — 상품 × 공급 방식 그리드 (최대 10개 비교), 판정(ORDER_NOW/WATCH/TOO_LATE)
3. **상세 분석** — 트렌드 지수, 채널별 신호, 타임라인, 판단 근거

설정 페이지 없음. 문장에서 추출 안 된 값만 모달로 보완.

## 핵심 UX
- AI가 문장에서 추출한 요소를 타입별 칩으로 표시 (클릭하여 변경 가능)
  - 상품(파랑) / 속성(노랑) / 공급처(초록) / 기본값(회색)
- 판정 3종: ORDER_NOW(초록), WATCH(노랑), TOO_LATE(빨강)
- 과거 시점 재현 모드 지원 (`?asOf=YYYY-MM-DD` 쿼리 파라미터)

## 데이터 흐름 및 연동 환경
- AI팀(외부API 수집/계산) → DB → 백엔드(JSON 변환) → 프론트(화면 표시)
- 백엔드 조회 API 9개 구현 완료, EC2에 Docker로 배포 완료 (`TrendAi-BE` `main` 머지됨)
- `VITE_USE_MOCK=false`, `VITE_API_BASE_URL=/api` + `vite.config.js` 프록시(`/api` → EC2 서버)로 실서버 연결 중
- EC2 공인 IP는 서버 재시작 시 바뀔 수 있음 (바뀌면 `vite.config.js`의 proxy target만 수정, 코드는 안 건드림)
- **RDS 연결 완료 (2026-12-05, 목표 12/8보다 앞당겨짐).** 실서버가 데이터팀 45개 상품으로 응답 중. `SUPPORTED_KEYWORD_IDS` 하드코딩은 제거했고, `/api/keywords` 응답의 `poolRole`이 `MONITORING`(시즌 모니터링)·`SHOWCASE`(시연 대표)인 것만 지원 상품으로 필터링해서 씀 (현재 22+3=25개). `BACKTEST`(백테스트용 과거 사례)·`NEXT_SEASON`(다음 시즌)·`CONTROL`(정점 고정 대조군)은 연구/검증용이라 화면에 노출 안 함
- **트렌드 지수(`trendScore`)는 현재 전 상품 `null`.** 점수 공식이 아직 확정 안 돼서 DB 값 자체가 비어 있음 (백엔드 확정되면 자동으로 채워짐, 프론트는 null 방어만 해두면 됨)
- CORS는 `http://localhost:5173`만 허용. 다른 주소로 띄우면 백엔드 팀에 알려야 함
- **주의: 서버의 `jettae-collector`, `jettae-api` 컨테이너는 다른 팀 것과 같이 떠 있음. `docker system prune`, `docker compose down -v`, `systemctl restart docker` 등 전체 영향 주는 명령 금지**

## 데이터팀 변경 사항 (2026-12-05, TrendAi-Data 저장소·진행 현황 문서 기준)
- **방향 전환**: 고정 키워드 풀 + 주간 갱신 → 매일 유튜브 상품 영상에서 후보 발견 + NAVER로 확인. 시즌 상품 45개는 시연·시즌 판정용으로 계속 수집
- **판정 모델 교체**: 기존 판정(작년 곡선 맞추기)이 LightGBM 수요 곡선(p10/p50/p90, 56일) 기반으로 교체됨 → **BE가 V2 API로 구현해서 `main`에 머지 완료.** FE가 반영하고 같이 배포하기 전까지는 아래 "1. 발주 판정 규칙(V1, 현재 적용 중)"이 유효하고, 배포되면 "V2 판정 규칙"으로 교체 (아래 "V2 API" 섹션 참고)
- **단계 이름**: DB는 PRECEDE/SPREAD/CONVERT/SATURATE, API가 LEADING/SPREADING/CONVERTING/SATURATED로 변환 (프론트는 기존 이름 그대로)
- **새 AI 기능**: ①오늘 뜨는 상품 피드, ⑤소싱 도우미, ⑨주간 요약 API가 BE `main`에 머지 완료 (아래 "V2 API" 섹션). ④연관 소싱은 피드 응답에 포함. ②말로 묻는 초기 검색은 아직 처리 위치 팀 결정 대기
- **과거 재현(`?asOf`) 시연**: "2023년까지 데이터로 학습" 같은 표시 권고. 시연 장면은 두바이 초콜릿 2024 + 크리스마스 상품
- **일정**: 12/7 중간발표, 12/8~10 DB 연결·리허설, 12/14 최종 제출, 12/15 발표

## V2 API (BE `main` 머지 완료, FE 준비되면 같이 배포 — 2026-12-05 기준 아직 미배포)
자세한 응답 모양은 BE 저장소 `docs/api-v2-notes.md` 참고. FE 작업 끝나면 BE(민규)에게 알려서 같이 배포.

### 새 API 3개
- **`GET /api/feed`** — 홈 화면 "오늘 뜨는 상품" 피드. 상품마다 근거 문장·확산 채널 수·NAVER 상승 배수·대표 영상·연관 상품 포함. `flags`(배터리 등)는 영상에서 AI가 추출한 값이라 확정 아님 → 화면엔 **"확인 필요"**로 표시
- **`GET /api/sourcing?keywordId=`** (피드 상품은 `?productKey=`) — 판정 화면 공급 방식 옆에 둘 소싱 도우미. `constraints[].confirmed`가 `false`면 **"확인 필요"**로 표시
- **`GET /api/weekly`** — 주간 요약. 첫 요약은 일요일 배치 뒤에 생겨서 그 전엔 `503`이 정상 (에러 아님, 빈 상태 UI로 처리)

### 보드·상세 판정 체계 변경 (V1 → V2, 배포되면 아래로 전면 교체)
- `supplyOptions[].judgment` 값: `ORDER_NOW/WATCH/TOO_LATE` → **`AVAILABLE`(가능) / `RISKY`(위험) / `LATE`(늦음) / `UNKNOWN`(판정 불가) / `NOT_ALLOWED`(못 쓰는 방식, `available: false`)**
- `confidence`(`SURE`/`UNSURE`) 신규 추가. 화면 문구:
  - `AVAILABLE`+`SURE` → "가능(확실)"
  - `AVAILABLE`+`UNSURE` → "가능 — 늦어질 수 있음"
  - `LATE`+`SURE` → "늦음(확실)"
  - `LATE`+`UNSURE` → "늦음 — 아직 가능성 있음"
  - `RISKY`·`UNKNOWN`이면 `confidence`는 `null` (위 문구 매핑 안 씀)
- **`marginDays`는 이제 항상 `null`.** "N일 여유" 같은 숫자는 화면에서 더 이상 못 씀 — 위 판정+확신도 문구로만 설명
- `keyDates.orderDeadline` 의미 변경: "추천 공급 방식으로 이 날짜까지 발주하면 계속 `AVAILABLE` 상태 유지"인 마지막 날

## 프로젝트 구조
- `mock/` — JSON 샘플 9개 (백엔드 응답 예시, 프론트 개발용)
- `docs/backend-guide.md` — 백엔드 API 명세 (9개 엔드포인트)
- `docs/json-data-map.md` — 화면별 JSON 매핑표
- `docs/api-notes.md` — 백엔드 B 확정 규칙 및 변경사항

## 비즈니스 로직 및 API 확정 규칙 (`api-notes.md` 최신 반영)

> 아래 1~5번은 **V1(현재 실서버에 적용 중인) 규칙**이다. V2 API 배포되면 "V2 API" 섹션 내용으로 교체.

### 1. 발주 판정 규칙 (V1, 발표 슬라이드 기준 통일)
- **여유일 계산:** `marginDays = peakDaysLeft.used - (리드타임 + prepDays)`
- **경계값:** 여유일 **`0일`은 부족(`<= 0`)으로 간주**하며 UI에는 `"여유 없음"`으로 표시. `peakDaysLeft.used`가 `null`이면 `marginDays: null`, 판정은 `WATCH`.
- **단계(`stage`)별 판정:**
  - `LEADING` (선행): 항상 `WATCH`
  - `SPREADING` (확산): `marginDays > 0` → `ORDER_NOW`, 아니면 `WATCH`
  - `CONVERTING` (구매전환): `marginDays > 0` → `ORDER_NOW`, 아니면 `TOO_LATE`
  - `SATURATED` (포화): 항상 `TOO_LATE`

### 2. 공급 방식 및 직접 입력(CUSTOM) 리드타임 계산
- **고정 리드타임:** 국내(`DOMESTIC`) 4일 / 항공(`AIR`) 10일 / 해운(`SEA`) 21일 (`prepDays`: 0~30일)
- **추천 우선순위(`bestOption`):** `DOMESTIC` → `SEA` → `AIR`
- **직접 입력(CUSTOM) 리드타임:** 백엔드는 고정 3종만 계산하므로, 셀러가 배송 리드타임을 직접 숫자로 타이핑한 경우 API 재호출 없이 응답의 `peakDaysLeft.used`를 사용해 **프론트엔드에서 직접 여유일과 판정을 연산**하여 즉시 반영.

### 3. 액체·배터리 항공 불가 통합 처리
- 실서버는 배터리·액체 사유를 구분하지 않고 **`unavailableReason: "AIR_BANNED"` 하나만** 내려줌 (코드도 이 값 하나만 체크하도록 수정 완료):
  - 해당 화면에서 일시적으로 공급 방식을 **해운(`SEA`)으로 자동 전환**하여 계산 (`localStorage` 기본 설정은 유지)
  - **`"액체/배터리류는 항공 운송이 불가합니다."`** 단일 경고 팝업 또는 경고 텍스트 표시

### 4. AI 전략 API (`⑦ /api/analysis/{id}/strategy`) 응답 처리
- 판정이 `WATCH` 또는 `TOO_LATE`처럼 발주 가능한 공급 방식이 없을 때는 날짜 없이 안내 문장만 내려옴:
  - `orderAdvice.supplyType`은 **`null`**, 판매 일정표(`salePlan`)는 **빈 배열 `[]`**로 응답.
  - 이 경우 날짜/판매 단계 표를 렌더링하지 않고 안내 문장만 안전하게 출력.
- AI 전략 `status: UNAVAILABLE`이나 영상 목록 `[]`은 에러가 아닌 정상 `200 OK` 응답이므로 빈 상태 안내 UI 표시.

### 5. 그래프·`null` 방어 및 에러 규격
- **그래프 기준선 완전 제거:** mock 데이터 존재 여부와 무관하게 트렌드 지수 그래프에 70점/50점 가로 기준선(점선)을 아예 그리지 않음.
- **`null` 조건부 렌더링:** `scoreThresholds`, `scoreComposition`, `keyDates.expectedSaturation` 등 `null`로 내려오는 필드는 화면이 깨지지 않게 조건부 렌더링 처리.
- **에러 응답 형식:** `{ "error": { "code", "message", "retryable" } }` 규격에 맞춰 안내 UI 처리.

## 지원 상품 (2026-12-05 기준, 실서버 `/api/keywords` 응답)
*(상품 페이지 `/products`는 로컬 45개 카탈로그 `src/constants/products.js` + 이미지 `src/assets/products/` 그대로 사용. 상세 페이지(`/detail/:id`)는 `poolRole`이 `MONITORING`·`SHOWCASE`인 25개만 지원 — `src/utils/supportedProducts.js` 참고)*
- `SHOWCASE`(시연 대표, 3개): 2 후드 경량패딩 / 6 발열조끼 / 10 퍼 머플러
- `MONITORING`(시즌 모니터링, 22개): 16~37번 (귀마개·터치장갑·수면양말·핫팩·USB 미니 가습기 등)
- 나머지 20개(`BACKTEST` 7 / `NEXT_SEASON` 8 / `CONTROL` 5)는 연구·대조군이라 화면 노출 안 함
- 트렌드 지수는 전부 `null` (공식 미확정). `/trending`(TOP6)은 실서버가 지원 안 하는 상품을 섞어 줘서, BE가 고쳐주기 전까지 `mock/trending-top6.json`(지원 상품 6개로 재구성)을 임시로 고정해서 씀 (`src/api/index.js`의 `getTrendingTop6`)

## 작업 규칙
- Figma 링크 → 디자인 분석 → 코드 작성
- 파일 생성 전 폴더/파일 구조 + 코드를 먼저 보여주고 승인 받기
- GitHub 커밋/푸시는 요청할 때만 진행 (단독 작업이므로 별도 브랜치 없이 `main` 브랜치에 바로 커밋/푸시)
- 설명은 쉽게