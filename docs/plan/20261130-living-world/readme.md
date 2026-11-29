# Living World — 마스터 개발 계획

상태: R0 저장소 정리 및 R1 소스 재분류·핵심 공통화 적용. R2–R5 일부 구현 진행 중. 9차 신규 정착지 후보 14개, 주택 164개, 시설 60개, 주민 492명, 농경지 50개, 잠정 활용률 65.85%. 비정형 농경지 생성 CPU 중앙값 57.8% 단축(동일 계획). 안전 도로망 5개 분리 및 실제 GPU 성능 검증 미완료. 세부 결과는 [생활권 QA 기록](../../qa/20261130-living-world/iteration-09.md) 및 [기존 공통화 QA](../../qa/20261130-source-refactor/readme.md) 참조.
기준 커밋: ba99375e2414858b34fadb781ba0c78a41e74b7a (2026-11-29 KST, 이동 전 원본).
대상: https://github.com/dextune/papercraft-world (main).
작성일: 2026-11-30 KST.

## 목표
기존의 280×170u 단일 종이 세계, 열 개 테마, 해안선, 인쇄·접힘 스타일을 유지한다. 휑한 개발 가능 육지를 작은 장식물의 무작위 산포가 아니라 사람이 거주하고 일하고 거래하는 밀집 생활권으로 재구성한다. 기존의 상징적인 설산·사막·화산·해상 연출은 보존하고, 그 사이를 거주지·산업·농업·상업·공공시설과 교통으로 연결한다.

## 현황과 기술적 병목
- scene.js: 약 36개 빌더 호출을 직접 조립하고 매 프레임 모든 update를 순회. 실패한 빌더를 로그하고 건너뛰므로 누락이 시각적으로만 드러날 수 있음. 기존 ZONES는 모든 fill 레이어를 정의하지 않음.
- map.js: PAGE, COAST, ROADS, ROADS_EXT, FIELD_PATCHES와 지면 인쇄를 제공. 도로 인쇄와 경로 데이터가 일부 중복. coastAt 단일 함수는 운하 및 되돌아가는 해안선에 대한 완전한 점유 모델이 아님.
- fill_traffic.js: landBlocked(), follower(), batchCards(), batchFlat(), mergeGeoms(), stripShadows()가 교통과 공간·렌더링 유틸을 혼합.
- village.js, fill_pasture.js, fill_outskirts.js, zone_port.js 등은 boxShared/cardM과 개별 캐시를 반복 보유. 여러 fill 파일은 segDist/pathDist/nearRoad/ellipse/ground-card/alphaMat를 복제.
- folk.js: 두 silhouette family의 InstancedMesh로 효율적인 draw call을 구현하지만 frustumCulled=false이며 모든 주민의 행렬을 매 프레임 다시 작성. 경로는 왕복 웨이포인트 중심.
- fill5_meadow.js: 850개 풀과 330개 꽃을 목표로 산포하고 풀 행렬을 반복 업데이트. 큰 지도에서 읽히는 건축물이나 시설 밀도가 해결되지 않음.
- 저장된 전체 스크린샷에서는 중앙~동부의 대형 빈 초원과 운하 배후, 철도 주변의 빈 여백이 특히 도드라짐. 최신 라이브 렌더 및 실측 점유율·FPS는 미검증.
- 기존 plan/plan2/plan3의 지역별 아이디어와 시각 규칙은 활용하되 추가 fill6/fill7 방식은 금지. 의미 기반 지역·시설·공유 시스템 구조로 전환.

## 범위 및 목표 (초기 목표, R0 실측 후 조정)
| 항목 | 신규 목표 |
|---|---:|
| 주거 건물 | 180–270 |
| 상업/공공/산업 시설 | 60–100 |
| 신규·확장 정착지 | 12–18 |
| 실제 농경지/목장 | 40–60 |
| 주민 NPC | 400–700 |
| 육상 운송수단 | 25–50 |
| 구별 가능한 건축 아키타입·변형 | 60+ |
| 생활 소품·변형 | 100+ |
목표 수량은 기존 대비 신규이며 중복 집계하지 않는다. 개별 오브젝트의 미세 장식으로 건물 수를 채우지 않는다. footprint 수용량, 주거·일자리 균형, 시각 품질과 프레임타임을 우선하며 조정 근거를 기록한다. 목표는 현실적이고 풍성한 시각 연출이지 풀스케일 경제 게임이 아니다.

## 설계 문서
| 문서 | 내용 |
|---|---|
| [repository-layout.md](repository-layout.md) | 루트 정책, 현행 이동, 최종 디렉터리 및 마이그레이션 |
| [commonization.md](commonization.md) | 중복 코드 감사, 공용 팩토리 및 렌더링·공간·경로 API |
| [world-layout.md](world-layout.md) | 공간 분석, 지역별 콘텐츠, 도로·필지·건물 생성 |
| [population-and-logistics.md](population-and-logistics.md) | 주민, 직업, 목적지, 스케줄, 물류 |
| [verification.md](verification.md) | 품질·성능 예산, 자동화, 단계별 회귀 및 완료 기준 |
| [tasklist.md](tasklist.md) | 작업 분해, 의존성, 완료 체크리스트 |

## 단계
R0 정리/기준선 → R1 기능 보존 이동 및 공통화 → R2 점유·정착지 생성 엔진 → R3 중앙 및 동부 항구 시범 → R4 전 지역 확장 → R5 주민·물류 통합 → R6 최적화·반복 검증. 기존 작동 상태를 유지하면서 작은 커밋을 진행한다. R1의 공통 API와 R2 공간 계약을 먼저 안정화하며, 그 전 대규모 콘텐츠 복제를 금지한다.

## 제외
기존 바다를 매립해 도시를 만드는 작업, 지형의 무분별한 평탄화, 현대식 초고층 건물, 실제 경제 게임 수준의 생산 시뮬레이션, 외부 텍스처/이미지 의존 증가, 사용자의 별도 요구 없는 프레임워크 전환. 시대적 스타일은 현존하는 증기기관·마차·운하 중심의 종이 세계에 맞춘다.

최종 완료는 [검증 기준](verification.md)을 충족하고 [태스크 목록](tasklist.md)의 검증 결과를 남긴 경우만 인정한다.
