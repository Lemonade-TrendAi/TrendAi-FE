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
- 2026-11-28부터 실제 백엔드 연동 가능: `VITE_USE_MOCK=false`, `VITE_API_BASE_URL=/api` + `vite.config.js` 프록시(`/api` → EC2 서버)로 연결
- EC2 공인 IP는 서버 재시작 시 바뀔 수 있음 (바뀌면 `vite.config.js`의 proxy target만 수정, 코드는 안 건드림)
- 현재(2026-12-05) 서버 백엔드는 11/28 견본 데이터 버전이라 mock과 동일 6개 상품만 응답. RDS 연결 목표는 12/8 (BE PR #5 스키마 병합 → RDS 적용 → PR #6 조회 API가 DB 읽기 → 재배포). 연결되면 상품이 6개에서 데이터팀 45개(id 1~10, 16~50)로 통째로 바뀜
- **EC2 IP 최신: `13.209.12.136`** (12/5 갱신). 서버가 매일 02·05·18·23시에 자동 종료되고 켤 때마다 IP가 바뀜. 새 IP는 디스코드 "서버 켜짐" 알림에 올라옴
- 연결되면 FE 할 일: `SUPPORTED_KEYWORD_IDS`(1~6 하드코딩)를 `/api/keywords` 목록 사용으로 교체
- CORS는 `http://localhost:5173`만 허용. 다른 주소로 띄우면 백엔드 팀에 알려야 함
- **주의: 서버의 `jettae-collector`, `jettae-api` 컨테이너는 다른 팀 것과 같이 떠 있음. `docker system prune`, `docker compose down -v`, `systemctl restart docker` 등 전체 영향 주는 명령 금지**

## 데이터팀 변경 사항 (2026-12-05, TrendAi-Data 저장소·진행 현황 문서 기준)
- **방향 전환**: 고정 키워드 풀 + 주간 갱신 → 매일 유튜브 상품 영상에서 후보 발견 + NAVER로 확인. 시즌 상품 45개는 시연·시즌 판정용으로 계속 수집
- **판정 모델 교체 중**: 기존 판정(작년 곡선 맞추기)은 은퇴 예정, LightGBM 수요 곡선(p10/p50/p90, 56일)으로 교체. 백엔드가 요청 때 도착일(오늘+리드타임+준비일)의 수요 비율로 계산 (정점의 50%↑ 가능 / 20~50% 위험 / 20% 미만 늦음, 임계값은 팀 결정 대기). 아래 판정 규칙은 BE `api-notes.md` 확정 전까지 현행 유지
- **단계 이름**: DB는 PRECEDE/SPREAD/CONVERT/SATURATE, API가 LEADING/SPREADING/CONVERTING/SATURATED로 변환 (프론트는 기존 이름 그대로). 준비일 기본값은 미확정(데이터 7일 vs BE 3일, 추천 3일+셀러 변경 가능)
- **새 AI 기능 (백엔드 API 생기면 화면 검토)**: ①오늘 뜨는 상품 피드(근거 문장), ⑤소싱 도우미(공급 제약·해외 검색어·공급처 확인 사항), ④연관 소싱, ⑨주간 요약. ②말로 묻는 초기 검색은 처리 위치 팀 결정 대기
- **과거 재현(`?asOf`) 시연**: "2023년까지 데이터로 학습" 같은 표시 권고. 시연 장면은 두바이 초콜릿 2024 + 크리스마스 상품
- **일정**: 12/7 중간발표, 12/8~10 DB 연결·리허설, 12/14 최종 제출, 12/15 발표

## 프로젝트 구조
- `mock/` — JSON 샘플 9개 (백엔드 응답 예시, 프론트 개발용)
- `docs/backend-guide.md` — 백엔드 API 명세 (9개 엔드포인트)
- `docs/json-data-map.md` — 화면별 JSON 매핑표
- `docs/api-notes.md` — 백엔드 B 확정 규칙 및 변경사항

## 비즈니스 로직 및 API 확정 규칙 (`api-notes.md` 최신 반영)

### 1. 발주 판정 규칙 (발표 슬라이드 기준 통일)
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
- `unavailableReason`이 `BATTERY_AIR_BANNED` 또는 `LIQUID_AIR_BANNED`인 경우 두 사유를 구분하지 않고 동일 처리:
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

## mock 상품 6개 (모든 JSON에서 통일, 현재 백엔드 견본과도 동일 — DB 연결 후엔 45개로 바뀜)
*(상품 페이지는 이미 로컬 45개 카탈로그 `src/constants/products.js` + 이미지 `src/assets/products/`를 사용. 상세 페이지만 id 1~6 지원)*
*(※ 슬라이드 판정 기준 적용으로 실제 API 응답 시 여유 0일 이하 상품의 judgment 값은 일부 달라질 수 있음)*
1. 전기요 (id:1, 92점, ORDER_NOW)
2. 발열 내의 (id:2, 88점, ORDER_NOW)
3. 가습기 (id:3, 85점, ORDER_NOW)
4. 미니 크리스마스 트리 (id:4, 79점, WATCH)
5. 온풍기 (id:5, 76점, WATCH)
6. 휴대용 손난로 (id:6, 64점, TOO_LATE)

## 작업 규칙
- Figma 링크 → 디자인 분석 → 코드 작성
- 파일 생성 전 폴더/파일 구조 + 코드를 먼저 보여주고 승인 받기
- GitHub 커밋/푸시는 요청할 때만 진행 (단독 작업이므로 별도 브랜치 없이 `main` 브랜치에 바로 커밋/푸시)
- 설명은 쉽게