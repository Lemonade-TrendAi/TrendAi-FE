# Mock JSON 샘플

백엔드 API가 완성되기 전까지 프론트가 화면 개발에 쓰는 가짜 데이터입니다.
**백엔드는 이 JSON과 동일한 형태로 응답을 만들어주세요.**

| 파일 | API 주소 | 뭘 보여주는 데이터인지 |
|------|----------|----------------------|
| `keywords.json` | GET `/api/keywords` | 우리가 추적하는 키워드 50개 목록. 이름·별명·카테고리·배터리 여부 포함. 프론트 검색창 자동완성에 씀 |
| `trending-top6.json` | GET `/api/trending/top6` | 지금 가장 뜨는 키워드 6개. 메인 홈 첫 화면에 카드로 보여줌. 미니 그래프(sparkline) 데이터 포함 |
| `input-parse.json` | POST `/api/input/parse` | 셀러가 쓴 문장("1688에서 손난로 사입할래")을 분석한 결과. 매칭된 키워드·공급방식·준비기간을 칩으로 보여줌 |
| `board.json` | GET `/api/board` | 후보 보드. 여러 상품을 한 번에 "지금 발주해도 되는지" 판정한 결과. **서비스의 핵심 화면** |
| `analysis.json` | GET `/api/analysis/{id}` | 특정 키워드의 상세 분석. 트렌드 지수·채널별 신호 그래프(28일치)·주요 날짜·공급방식별 판정 |
| `videos.json` | GET `/api/analysis/{id}/videos` | 해당 키워드의 유튜브 리뷰 영상 TOP 3. 제목·채널명·조회수·성장 속도 포함 |
| `strategy.json` | GET `/api/analysis/{id}/strategy` | AI가 만든 판매 전략 카드. 발주 조언 + 4단계 판매 계획(오픈→정점→할인→정리) + 추천 제목 키워드 |
| `replay.json` | GET `/api/analysis/{id}/replay` | 작년 같은 시기 쇼핑 클릭 곡선(50일치). 올해 그래프 위에 점선으로 겹쳐 그림 |
| `meta.json` | GET `/api/meta` | 데이터 기준일, 마지막 배치 시각, 배치 상태. 화면 상단 "OO일 기준" 표시와 에러 판단에 씀 |

## 참고

- 각 JSON의 구조는 [API 명세 원본](../docs/backend-guide.md)에서 자세히 확인할 수 있습니다.
- `board.json`에는 다양한 케이스가 들어있습니다:
  - 발주 가능 (ORDER_NOW) — 충전식 손난로, 크리스마스 트리, 어드벤트 캘린더
  - 전부 늦음 (TOO_LATE) — 극세사 담요 (이미 정점 지남)
  - 항공 불가 (BATTERY_AIR_BANNED) — 충전식 손난로 (배터리 상품)
