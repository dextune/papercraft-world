# plan3 — 밀집 밀도 3차 채우기 문서 세트

마스터: 루트 `WORLD_FILL3_PLAN.md`. 실행 체크리스트(단일 진실): `TASKLIST.md`.

| 문서 | 영역 | 빌더 |
|---|---|---|
| `NE_GAP.md` | N1 순례길 언덕 + N2 사막 전이대 + E1 야생 초지 | NeGapFill |
| `SEA_SOUTH.md` | S1 남동어장 + S2 갯벌 연안 | SeaSouthFill |
| `NORTH_FRINGE.md` | V1 유빙바다 + M1 고산 초원 | NorthFringeFill |

## 모듈 계약 (fill1/fill2와 동일)

- 파일 `world/fill3_<name>.js`, export `build<Name>Zone(H, rect, folk, ctx)`; scene.js가 `safe('<name>', build<Name>Zone)`로 와이어링(메인이 수행).
- 공용 팩토리는 `world/fill_shared.js`: `makeFauna`/`makeBirds`/`makeCart`/`smokePlume`/`makeFlap`/`treeFactory`/`mergeGeoms`/`mergeGeomsLocal`. 배칭 유틸은 `fill_traffic.js`의 `batchCards`/`batchFlat`/`stripShadows`.
- 좌표 테이블은 `map.js` 익스포트(ROADS_EXT, PILGRIM_PATH, FIELD_PATCHES)를 import — 숫자 하드코딩 금지(새 테이블은 map.js에 추가하고 문서에 기록).
- **인스턴스/병합 강제**: 반복 소품은 kind당 1개 인스턴스드 드로우 또는 머티리얼별 1개 병합 메시. 모듈당 비인스턴스 메시 ≤30, castShadow는 건물/큰 나무/큰 바위만.
- 배치 금지: 물/해안선(`z > coastAt(x)-1.5`), 도로 위(ROADS 모든 track에서 ±2u), 기존 존의 하드 배제 타원, 순례길 구조물은 길 가장자리 ±2.5u 바깥.
- 팝업은 `H.popup`/`hinge`로 경첩 위에 세운다. 납작 프린트 소품은 `batchFlat`(땅에 붙는 카드) 또는 그라운드 프린트로.
- 검증: 라이브 `world/index.html`에서만. 격리 테스트 페이지는 사용 후 삭제. 콘솔 에러 0, NaN 경고 0.
- 지형 고도는 평탄(세계는 평면 페이지) — 언덕/산/빙하는 "카드 조각"으로 표현한다. 물 위의 것은 수면 y≈0.02-0.3.

## 카메라/투어 참고

투어는 그대로 유지. 단 각 존의 상세 시간대 캡처 키: `g3_wide:time=3`(전체), `g3_train:time=139`(계곡/산맥), `g3_desert:time=123`(사막/N1 남쪽), `g3_port:time=78`(항구/S1), `g3_landing:time=48`(남부 연안), `g3_whales:time=33`(V1 쪽), `g3_volcano:time=103`(동측). 캡처 키는 capture.py의 `이름:time=T` 문법 — 카메라는 투어 시각 T의 뷰를 사용.

## 성능 회귀 게이트

빌드 후: fps ≥ 18, pieces ≤ 1700, meshes ≤ 3950, 콘솔 에러 0. 기준선 측정(빌드 전): fps 21.0 / pieces 777 / meshes 3342 / casters 1225 / build 4.9s.
