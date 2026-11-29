# TASKLIST2 — 월드 채우기 2차 실행 체크박스

검증: `python ../papercraft-skill/skills/papercraft/scripts/capture.py . <샷:time=T> ... --page world/index.html --out world/qa --size 1280x720`

---

## 페이즈 0 — 인프라 (Main 직접)

### fauna 알파 실루엣 + 신종
- [x] FAUNA 테이블에 종별 실루엣 다각형 `shape` 추가 (기존 8종)
- [x] 카드 생성을 다각형 shape로 교체 (API 불변, 크로스 양면)
- [x] 신종 8종 추가: dolphin/seabird/seal/chicken/ibex/eagle/crab/fox
- [x] 1차 회귀 확인: 격리 테스트에서 실루엣 렌더 확인(f2_fauna_test.png), 라이브 페이지 에러 없음

### birds 시스템
- [x] `makeBirds(H)` 구현 — flock v/cloud/pairs, 인스턴스드 크로스 카드
- [x] 격리 테스트 페이지로 검증 후 삭제

### map.js 수면 인쇄
- [x] 남쪽 바다 물결 반사 스트립 3-4줄
- [x] 해안 잔물결 타원 drifts

### 기준선
- [x] 성능 기준선 기록 (이 파일 하단)

## 페이즈 1 — 팩 빌드 (서브에이전트 3, 병렬)

### SEA 팩 — `world/fill2_sea.js`
- [x] S1 상선 항로 3본 (갈레온+범선 남쪽 루프, 코그선 인렛 셔틀, 범선 고래 바다)
- [x] S2 돌고래 무리 + 바다새
- [x] S3 어선 6-8척 + 부표 + 갈매기
- [x] S4 인렛 등불 부표 + 나룻배 + 물새
- [x] S5 거북이 만 잔해 + 안개 + 갈매기
- [x] S7 물개 2-3마리
- [x] 캡처 검증: s_wide:3 s_south:48 s_whales:33 s_inlet:78 s_turtle:63

### LAND-서중앙 팩 — `fill2_hedgerow.js`/`fill2_grove.js`/`fill2_alpine.js`
- [x] L1 헤저로우 그물망 + 경계석 (FIELD_PATCHES 연동)
- [x] L2 헛간 3동 + 건초 옷걸이 + 닭 + 개집 + 농기구
- [x] L3 낙엽수 40-60 + 덤불 + 가로수
- [x] L4 눈봉우리 8-10 + 산양 + 독수리 + 산악 오두막
- [x] 캡처 검증: w2_meadow:72 w2_grove:45 w2_alpine:139 w2_wide:3

### LAND-동남 팩 — `fill2_desertedge.js`/`fill2_shore.js`/`fill2_sky.js`
- [x] L5 반다 유적 + 말린 우물 + 관목 + 길손 쉼터
- [x] L6 해변 조개/해초/표류목 + 게 + 바위 풀 + 갈매기 서식지
- [x] L7 버드나무 + 세탁 주민 + 오리 + 낚시꾼
- [x] L8 V자 편대 3떼 + 종이 연 2개 + 제비
- [x] 캡처 검증: e2_sky:3 e2_kite:45 e2_shore:48 e2_desertedge:120 e2_river:139

## 페이즈 2 — 통합 (Main)

- [x] scene.js 와이어링 (fill2 모듈 5개)
- [x] 경계 충돌 감사: 바다 배들이 해안 침범 안 하는지, 새가 존 콘텐츠와 안 겹치는지
- [x] 성능 계측: fps ≥ 18 유지 확인, 메쉬 순증 ≤ +300 확인
- [x] 필요시 트리아주: 추가 병합/그림자 조정

## 페이즈 3 — 검증/마무리 (Main)

- [x] 전 투어 샷 10장 재캡처 육안 검수
- [x] 와이드 샷에서 바다·하늘이 더 이상 비어 보이지 않음 확인
- [x] 드래그/줌 회귀
- [x] FILM_PLAN.md 갱신 + 최종 리포트

---

## 기준선 기록 (페이즈 0에서 채울 것)

```
2차 시작 전: fps 19.5 / meshes 3164 / casters 1162 / build 4728ms — P0 완료: fauna 실루엣 16종(신규 8종), makeBirds(v/cloud/pairs), 수면 반사 인쇄
```
