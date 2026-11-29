# TASKLIST3 — 밀집 밀도 실행 체크리스트 (단일 진실 공급원)

검증 캡처: `python ../papercraft-skill/skills/papercraft/scripts/capture.py . <이름>:time=<T> --page world/index.html --out world/qa --size 1280x720`

## P0 준비 (메인)

- [x] 아웃포커스 제거 (focusBand 1.4 / maxBlur 0 / ramp 0.02 — `dof_wide.png` 전 프레임 선명 확인)
- [x] 플랜 세트 작성 (`WORLD_FILL3_PLAN.md` + `world/plan3/*`)
- [x] 기준선 기록: fps 21.0 / pieces 777 / meshes 3342 / casters 1225 / build 4.9s

## P1 빌드 (3 에이전트 병렬 — swe2-high)

### NeGapFill (`NE_GAP.md` — 최우선)
- [x] `fill3_pilgrimhills.js` — 메사 4~5 / 와디+석교 / 수로교 아치 / 표지석·우물·쉼터·신 / 순례자 행렬 / 관목 60~80 / 돌무더기 / 산양·독수리 / 황록 프린트 패치
- [x] `fill3_fringe.js` — 기둥 잔해 12~16 / 케언 10~14 / 가시 관목 40+ (전부 인스턴스 2~3드로우)
- [x] `fill3_wildgrass.js` — 야생마 8~10 / 유목 캠프 / 토끼·매 / 풀 패치·바위 노두
- [x] 자체 검증: `g3_wide:time=3` `g3_desert:time=123` + 클로즈업; 콘솔 0

### SeaSouthFill (`SEA_SOUTH.md`)
- [x] `fill3_fishingfleet.js` — 쌍끌이 2조 / 단독 어선 4~5 / 부표 줄 2열 / 해조 패치 / 돌고래·갈매기
- [x] `fill3_tidalflat.js` — 조수 웅덩이 / 조개 캐는 사람 / 말뚝길 / 선착장+돛단배 / 물떼새 / 게
- [x] 자체 검증: `g3_port:time=78` `g3_landing:time=48`; 콘솔 0

### NorthFringeFill (`NORTH_FRINGE.md`)
- [x] `fill3_icesea.js` — 유빙 60~90 인스턴스 / 물개 / 쇄빙 물길 / 쇄빙선+얼음 트레일 / 바다새
- [x] `fill3_highmeadow.js` — 야생화 패치 / 바위 노두 / 산양 / 돌울타리 / 목동 오두막
- [x] 자체 검증: `g3_whales:time=33` `g3_arctic:time=18` `g3_train:time=139`; 콘솔 0

## P2 통합 (메인)

- [x] scene.js 와이어링 + 라이브 빌드 에러 0
- [x] 성능 게이트: fps ≥ 18 / pieces ≤ 1700 / meshes ≤ 3950
- [x] 필요 시 튜닝 (인스턴스 밀도, 캐스터 박탈)

## P3 검증 (메인)

- [x] 투어 10컷 회귀 (`F_*` 대비 — 기존 존 무변경)
- [x] 드래그/줌 회귀
- [x] 틈 채움 확인: 와이드에서 N1/S1/V1/M1 빈색 사라짐

## P4 문서

- [x] FILM_PLAN.md 갱신 + 최종 리포트
