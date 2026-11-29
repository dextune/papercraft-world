# 실행 태스크 목록

상태 표기: [ ] 미착수, [x] 검증 후 완료. 체크 전 기준 커밋·검증 결과·후속 이슈를 기록한다. 기준선 ba99375e2414858b34fadb781ba0c78a41e74b7a. 최초 정리 커밋의 내용은 R0-01~03 범위이며 브라우저 검증은 별도.

## R0 — 저장소·기준선
- [x] R0-01 루트 AGENTS.md/README.md 정책 도입, docs 색인 및 활성 계획 문서 작성.
- [x] R0-02 기존 plan/plan2/plan3, ZONES.md, 스크린샷, 라이선스 보존 이동 및 날짜/이름 규칙 정리.
- [x] R0-03 런타임 app/ 이동, import map/entry/README 실행법 갱신. JS 기존 상대 구조 유지.
- [ ] R0-04 (R0-03) 이동 전후 static ESM import 및 브라우저 스모크 검증. 배포 publish dir 점검.
- [ ] R0-05 (R0-04) 실제 장비/해상도별 150초 tour FPS·P95·build·draw calls·print·메모리 기준선, 캡처 및 기존 시설 인벤토리.
- [ ] R0-06 (R0-05) 개발 가능 면적, 자연 보존지, 현재 의미 있는 토지 활용 면적 측정. 기존 지형/랜드마크 목록 확정.

## R1 — 구조 정리 및 코드 공통화 (R0-04, R0-05 선행)
- [ ] R1-01 JS import graph/중복 심볼·material cache 목록 및 테스트 fixture.
- [x] R1-02a core/world/regions/content/assets/systems/shared/vendor 재분류, lower-kebab 파일명·import 갱신, 초기 브라우저 로드 및 모듈 검사 완료.
- [ ] R1-02b 전체 150초 투어/모드별 시각 회귀 및 성능 동일성 검증.
- [x] R1-03a polyline/geometry 유틸 추출, 공간·이동 단위 테스트.
- [ ] R1-03b 추가 math/seed 유틸, 전체 geometry 계약 테스트.
- [x] R1-04a 11개 지역의 카드 캐시와 10개 folded-box 구현을 공용 팩토리로 전환(지역별 캐시 namespace 보존).
- [ ] R1-04b prism 변형·세계 수명 기반 캐시 추가 공통화, 전체 기준선 비교.
- [x] R1-05a 중복 geometry merge, alphaMat, flatGeoUV, batchCrosses/Flats, shapeUVs, road distance의 동일 구현 추출 및 직접 import 전환.
- [ ] R1-05b 나머지 variant/region 특화 유틸, 캐시 수명 및 회귀 감사.
- [x] R1-06a fauna/cart/rider/paper-effects 공용 모듈 분리, fill_shared 제거.
- [ ] R1-06b tree/props/boat 및 남은 공용 API 통합.
- [x] R1-07a 기존 batch/shadow 유틸을 교통 모듈에서 독립시킴.
- [ ] R1-07b chunk/LOD 및 GPU 자원 수명 테스트.
- [ ] R1-08 zone registry/lifecycle 및 실패 감지 도입, scene의 조립 책임 분리. 순환 import 0.
- [x] R1-09a folk/crowds/traffic/follower/terrain 역할 분리, 초기 브라우저 검증.
- [ ] R1-09b 신규 인구 인터페이스 및 전체 visual/perf gate.

## R2 — 생활권 생성 기반 (R1-03, R1-07, R1-08)
- [x] R2-01a 지형 분류, 점유 그리드, 기존 도로/필지 예약 및 단위 테스트.
- [ ] R2-01b 기존 시설의 전체 점유·보존 영역 감사 및 정밀 footprint 등록.
- [ ] R2-02 디버그 heatmap, 영역별 밀도/공백 보고서 및 분모 고정.
- [x] R2-03a 점유 그리드 기반 기존 도로 연결 경로 탐색 및 단위 테스트.
- [ ] R2-03b 교차로/교량/철도·항로 graph와 신규 지면 인쇄 통합.
- [ ] R2-04 hub/settlement planner, land-use zoning, parcel generator. 안정 ID/seed, 실패 보고.
- [ ] R2-05 건축물 및 시설 registry, 기본 6개 계열, 소품 카탈로그/배칭. 핵심 20종 프로토타입.
- [ ] R2-06 경로·footprint·충돌 자동 테스트. 신규 건물 생성의 시범 검증.

## R3 — 중앙·동부 시범 (R2)
- [ ] R3-01 중앙 주거·시청·시장·학교·진료소·공방·광장·농가 복합 블록.
- [ ] R3-02 항구 운하 양측 주거·창고·조선소·상업가, 수상 교통 clearance.
- [ ] R3-03 농경·목장과 길·마당·정원, 시설 입구 및 점유 연결.
- [ ] R3-04 원거리 전체 지도와 근거리 투어 비교, 2개 생활권의 가용 수량/성능 산정.
- [ ] R3-05 시범 회귀 통과 후 전체 확대 목표 확정, 필요 시 근거 기록.

## R4 — 전 지역 확장 (R3-05)
- [ ] R4-01 서부 산림·어촌 및 목재 산업 생활권.
- [ ] R4-02 북부 철도역/관사/정비창/산악 정착지.
- [ ] R4-03 남부 농촌·농업시설 및 해안 마을.
- [ ] R4-04 북동 순례 교역 및 석조 주거.
- [ ] R4-05 사막 관문·오아시스·낙타시장.
- [ ] R4-06 남동 어시장·해안·포도밭·수리소.
- [ ] R4-07 건물 60+ / 소품 100+ 카탈로그 변형 및 수량·중복 감사.
- [ ] R4-08 정착지 12–18, 주택 180–270, 시설 60–100, 농경지/목장 40–60 추가 목표 재검증 및 지역별 밀도 테스트.

## R5 — 살아 있는 인구와 물류 (R2-03, R1-09; 지역 완성 순으로 적용)
- [ ] R5-01 resident/facility/entrance schema 및 직업·용량·경로 데이터.
- [ ] R5-02 스케줄/FSM, 정차·작업·쇼핑·귀가, 시간 분산, reset.
- [ ] R5-03 신규 주민 400–700, 목적지 연결 100%, chunk population 및 가변 갱신.
- [ ] R5-04 운송 25–50, 농업/목재/어업/교역 물류 루프, 철도·선박 연계.
- [ ] R5-05 낮·밤 활동과 조명, 기존 mood 플래그 보존, 교통·충돌 검증.

## R6 — 통합 및 지속 최적화 (R4, R5)
- [ ] R6-01 전체 top-down heatmap 및 8권역 시각 감사, 비의도적 공백 반복 제거.
- [ ] R6-02 투어의 신규 생활권 shot 설계, 기존 랜드마크 및 연속성 확인.
- [ ] R6-03 배칭/LOD/동적 갱신·자원·그림자 최적화 반복, 기준선 대비 FPS≥90%.
- [ ] R6-04 모든 검증 지표 통과: coverage≥90%, 주요 연결 100%, 충돌·console error 0, 기존 기능 보존, 신규 배칭≥95%.
- [ ] R6-05 README, architecture, QA 기록 및 최종 태스크 검토. 커밋/푸시.

## 작업 보고 형식
작업 ID / commit / 변경 파일 / 개선 이유 / before→after / 자동 테스트 / visual 캡처 / 미검증·실패 원인 / 다음 작업. 기존 실패를 숨기지 않는다. 동시에 공통 코드 수정하지 않으며 통합자는 각 권역의 데이터 계약과 회귀를 검토한다.
