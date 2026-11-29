# 검증·성능·완료 기준

## 기준선
현재 기준 커밋 ba99375e2414858b34fadb781ba0c78a41e74b7a, 기존 README의 ~26fps 및 plan3의 21fps는 서로 다른 과거 기록이며 현행 런타임 실측값이 아니다. R0에서 실제로 측정한다. 환경: 브라우저/버전, OS, CPU/GPU, WebGL renderer, viewport(1280×720 및 1920×1080), DPR, flags, seed, 화면 크기, 동일 카메라/시각, warmup, 측정 구간을 기록. GPU 없는 환경 결과는 별도 라벨. 원본 및 이동 후 버전을 같은 환경에서 비교한다.

## 지표 및 수용 게이트
| 지표 | 목표 및 정의 |
|---|---|
| 개발 가능 육지 커버리지 | ≥90%: 보호 자연·수면·전용 교통 회랑을 사전에 제외한 8u grid 셀의 유효 개발 가능 면적 중 의미 있는 토지 활용의 면적 가중 비율. 건물/농경지/기능시설/마당/정식 공원/연결 보행로가 등록된 셀만 인정. 단순 풀·꽃 산포나 도로 한 줄로 전 셀을 인정하지 않음. 제외 면적/분모와 실제 footprint 점유율도 공개하여 지표 조작 금지. |
| 대형 공백 | 중앙·동부 핵심 개발권의 비의도적 빈 연결 셀 군집 4셀 이상을 전수 검토. 남은 공백은 보존 목적 또는 기술 제약 기록. |
| 생활권 연결 | 100% 주요 hub가 적법한 도로·철도·항로 graph에 연결. 시설 entrance 접근 가능. |
| 인구 | 신규 주민 400–700 목표, 신규 주민 목적지/역할 연결률 100%, 기존 NPC 동작 유지. |
| 배칭 | 신규 반복 렌더 오브젝트 중 배칭 가능 인스턴스 ≥95% (고유 랜드마크·필수 개별 애니메이션은 별도 집계). |
| 기존 랜드마크/기능 | 100% 유지. 지형/투어/조명/걷기/캡처/해상 연출 등 회귀 0. |
| 충돌 및 오류 | 의도하지 않은 footprint/통행 충돌 0, 물 위 육지 시설 0, NaN/404/console error/빌더 실패 0. |
| 성능 | 동일 환경에서 baseline FPS의 ≥90%; median/P95 frame time 각각 ≤1.11배/≤1.20배. 목표는 P95 안정성 우선. 로딩·print 시간·peak memory는 초기 ≤1.25배 목표, 초과 시 근거와 개선 계획. |
| 공통화 | 신규 공용 기능 복사 0, 순환 import 0, 이전 공용 중복은 제거/예외 기록, 공통 API 테스트 통과. |
상대 FPS와 프레임 시간은 동일 카메라·부하 기준. 저사양 GPU에서도 튜닝 가능한 품질 설정을 제공하되 기본 품질을 낮춰 수치만 맞추지 않는다. 목표치 재조정은 실측 근거 및 사용자 승인/명시적 문서 변경으로 관리한다.

## 테스트 및 도구
- tests/unit: coast/terrain mask, spatial hash, polygon overlap, road clearance, route graph, deterministic RNG, parcel subdivision, geometry attributes/index offsets/UV, cache key, schedule state/reset. 순수 JS에 Node 내장 test 사용 가능. ESM 테스트 설정은 tests 또는 app 안에 유지.
- tests/integration: 월드 build registry, required zone list, population/facility references, path segment clearance, import graph cycle 및 대소문자, asset map/relative href. fixture seed와 occupancy snapshot. 모든 코드에서 독립 실행 가능한 정적 syntax 검사.
- tools/qa: 선택적으로 Playwright + 브라우저 실행 스크립트(개발 도구; 앱 자체는 빌드 없음). CDN 접근을 확인. static server app/ 경로, 화면 리사이즈, 드래그/줌/walk, ?still, ?roam, ?mood=golden|dusk|night, ?capture, ?size, ?aspect, WebGL context loss/restore 및 여러 reset.
- renderer.info.render.calls/triangles, memory.geometries/textures, 활성 chunk, 캐시 hit/miss, 총 주민/갱신 주민, scene mesh/instance/hinge/print counts. H.__papercraft 관련 진단과 window.__world 활용(실제 노출 필드 확인). RAF frame time 3회 이상 측정, median/P95 및 worst shot 보고. CPU/GPU 병목 분리. GPU 메모리는 추정치와 실제 측정치 분리.
- 150초 투어 기존 shot t=3, 18, 33, 48, 63, 78, 93, 108, 123, 139에서 스냅샷. 전체 top-down 및 신규 권역별 가까운 샷 추가, day/golden/night 비교. 정적 기준선 비교는 동일 시각/seed, 시각 변화 허용 구역 외 기존 랜드마크의 diff 검토. 기존 capture.py는 레포 외부 경로로 존재 미확인; 재현 가능한 내부 QA 도구를 구축한다.
- docs/qa/YYYYMMDD-title/ 아래 readme.md(커밋, 명령, 장비, 결과), metrics.json, 필요한 캡처만 저장. 전체 임시 로그/스크린샷 대량 커밋 금지.

## 반복 최적화
1. 실제 공백·병목 탐지 → 가설 → 하나의 개선 → 정확성·시각·성능 비교 → 채택/되돌림 및 기록.
2. CPU: chunk active update, dirty transforms, pooled geometry/matrix, schedule path cache. GPU: shared prints/materials, instancing, chunk frustum culling, shadow budget, 거리 LOD, texture atlas/packing. 장식보다 시설을 우선.
3. 보존 자연·수역·기존 랜드마크를 희생하지 않으며 FPS를 위해 주민/건축물을 무조건 제거하지 않는다. 낮은 가치의 미세 소품과 중복 인쇄부터 최적화.
4. 신규 밀도 지표와 성능 게이트가 모두 만족될 때까지 반복. QA 불가능한 경우 실패/미검증으로 남김.
