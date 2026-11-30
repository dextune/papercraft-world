# AGENTS.md — Papercraft World

## 작업 시작
- [README.md](README.md), [문서 색인](docs/readme.md), [현재 실행 계획](docs/plan/20261130-content-redesign/readme.md), [태스크 목록](docs/plan/20261130-content-redesign/tasklist.md)을 먼저 읽는다. 각 작업 전 main HEAD를 확인한다.
- 이 프로젝트는 빌드 없이 브라우저에서 실행하는 Three.js 기반 종이 디오라마다. 기존 지형, 랜드마크, 종이 재질, 카메라 투어 및 URL 플래그의 기능을 보존한다.
- 루트의 일반 파일은 AGENTS.md와 README.md만 허용한다. HTML/JS는 app/, 문서는 docs/, 실행·검증 도구는 tools/, 테스트는 tests/에 둔다. 생성 캡처와 로그는 docs/qa/의 필요한 검증 자료만 선별 저장하고 임시 출력은 커밋하지 않는다.
- 새 계획은 docs/plan/YYYYMMDD-lower-kebab-title/에 readme.md, tasklist.md 및 목적별 문서를 둔다. 날짜는 계획 생성일(KST). 기존 계획은 이력으로 보존한다. 제목 변경 시 링크와 색인을 함께 갱신한다.
- 파일/디렉터리는 lower-kebab-case. AGENTS.md/README.md 및 외부 라이선스·도구 표준 파일명은 예외. app/src/ 바로 아래에는 JS 파일을 두지 않는다. 기능별 core/world/assets/systems/shared 하위 경로를 사용하며 외부 키트는 app/vendor/에 둔다.
- [활성 존 계약](docs/architecture/zone-contract.md)을 따른다. 기존 archive/legacy 계획의 경로 및 공유 파일 수정 금지 조항보다 이 문서와 활성 계획이 우선한다.

## 구현 원칙
- 콘텐츠 품질 계획이 기존 90% 토지 활용률 목표를 대체한다. 반복 채우기 대신 지역 정체성·건축 실루엣·의도적인 여백·랜드마크를 우선한다. 실제 화면·독립 평가 없이는 9점 달성으로 기록하지 않는다.
- 콘텐츠 품질 계획이 기존 90% 토지 활용률 목표를 대체한다. 반복 채우기 대신 지역 정체성·건축 실루엣·의도적인 여백·랜드마크를 우선한다. 실제 화면·독립 평가 없이는 9점 달성으로 기록하지 않는다.
- 지역별로 공통 팩토리를 복제하지 않는다. geometry/material/print cache, seeded RNG, 공간 점유·도로·경로 검사, batch/LOD, 동작 시스템은 공용 모듈로 이동한다. 단, 실질적으로 다른 시각적 설계까지 하나로 억지 통합하지 않는다.
- 계획된 시설의 필지, 접근도로, 주민 활동, 기존 시설 점유를 먼저 등록하고 생성한다. 물·운하·철도·랜드마크·보존 자연을 침범하지 않는다. 전체 footprint 검증 없이 점 하나로 안전 판정하지 않는다.
- 지형/정착지/교통/인구 데이터는 렌더링보다 먼저 계산하는 단일 진실 공급원이다. 지역 모듈은 콘텐츠 데이터와 고유 연출만 소유한다. 공유 라이브러리 의존은 단방향, 순환 import 금지.
- 성능 기준선을 확보한 뒤 작업한다. 정적 배칭, 공유 인쇄, 청크 단위 culling, 활성 거리별 갱신을 우선한다. 새로운 대규모 풀·꽃 산포만으로 밀도 목표를 달성했다고 판단하지 않는다.
- 파일 소유권: 통합자는 scene/map/공통 API/태스크리스트를 담당한다. 지역 작업자는 할당된 지역·데이터만 수정하며 공통 API 변경은 합의 후 진행한다.
- 코드 이동과 행위 변경을 분리하고, 커밋은 작고 회귀 검증 가능한 단위로 나눈다. 같은 커밋에 관련 문서/체크리스트를 갱신한다. 검증되지 않은 태스크를 완료 표시하지 않는다.

## 검증·완료
- 로컬: `python -m http.server 8642 --directory app`; http://127.0.0.1:8642/에서 실행.
- JS 구문 검사: `find app -name '*.js' -exec sh -c 'node --input-type=module --check < "$1"' _ {} \;`
- 정적 검사: `python3 tools/qa/check-modules.py`; 단위 테스트: `node --test tests/unit/*.test.mjs`; 선택적 브라우저 검사: `python3 tools/qa/browser-smoke.py --tour` (Playwright/Chromium 필요).
- 전체 브라우저 스모크, 150초 투어, walk/still/roam/mood, 화면 크기별 확인, 콘솔 오류·NaN·404 검사. 브라우저/성능 테스트가 불가능하면 명시하고 완료로 표시하지 않는다.
- 성능·시각 비교는 동일 환경, seed, viewport, DPR, 플래그, 카메라, 시간대에서 수행. 수치·캡처·기준 커밋·실패 원인을 기록한다.
- 기존 지형이나 기능의 회귀, 비의도적 충돌 또는 주요 FPS 악화가 있으면 수정·재측정한다. 최종 목표는 [검증 기준](docs/plan/20261130-content-redesign/verification.md) 참조.
- 사용자 요청에 따라 main에 커밋·푸시하되 원격 HEAD를 확인하고 강제 푸시하지 않는다.
