# 월드 채우기 2차 — 문서 세트 (밀도 증가, 지형 불변)

목표: 대륙과 바다의 **크기는 그대로** 두고 비어 보이는 곳을 콘텐츠로 채운다. 1차(정착 촌락) 위에 생활사·생태·항해 레이어를 올린다.

## 문서 목록

| 파일 | 내용 |
|---|---|
| `world/plan2/README.md` | 이 파일 — 공통 규칙·좌표·예산 |
| `world/plan2/SEA.md` | 바다 팩: 상선 항로, 돌고래, 어선단, 인렛, 전투 잔해, 물개 |
| `world/plan2/LAND_WESTCENTRAL.md` | 육지 서쪽+중앙: 헤저로우, 농장 디테일, 낙엽수 숲, 고산(봉우리·산양·독수리) |
| `world/plan2/LAND_EASTSOUTH.md` | 육지 동쪽+남쪽: 사막 가장자리, 해안 디테일, 강변, 하늘 레이어(연 포함) |
| `world/plan2/SYSTEMS.md` | fauna 알파 실루엣 업그레이드, birds 편대 시스템, 신종 목록 |
| `world/plan2/TASKLIST.md` | 페이즈별 체크박스 실행 목록 |

## 공통 규칙 (1차와 동일 + 추가)

- **지형 불변**: `world/map.js`의 coast/육지 인쇄는 건드리지 않는다. 바다 콘텐츠는 수면 위(y≈0.05-0.3), 육지 콘텐츠는 `coastAt(x) - 1.5` 북쪽.
- **바다 위 조각은 허용** — 배·부표·잔해·동물은 물 위에 있는 게 맞다. 단 수평선 인쇄 스트립은 map.js에 얕게.
- 모듈 계약: `export function buildXxxZone(H, rect, folk, ctx) -> { update(dt, t), reset() }`, 파일 `world/fill2_*.js`.
- 공유 인쇄: 같은 종류는 한 인쇄로 모든 개체 찍기. 인스턴싱(`fauna`) 또는 병합(`batchFlat`, fill_traffic.js export) 의무.
- 성능: 팩당 비인스턴스 신규 메쉬 ≤ 100. 전체 순증 +300 이내.
- 기존 존 침범 금지(1차와 동일한 타원 제외 목록) + **1차 fill 콘텐츠와의 충돌도 피할 것** — 1차 모듈들의 좌표는 각 모듈 파일 상단 주석 참조.
- 검증: `python ../papercraft-skill/skills/papercraft/scripts/capture.py . <shot>:time=<T> --page world/index.html --out world/qa --size 1280x720` 후 PNG를 읽어 확인. 라이브 페이지 직접 확인 필수.

## 좌표 기준 (해안선 함수)

`import { coastAt, ROADS, ROADS_EXT, MC } from './map.js'` — 육지는 `z <= coastAt(x) - 1.5`, 바다는 `z > coastAt(x) + 1`.

주요 빈 영역 (2차 대상):
- 남쪽 바다: x -40..130, z 42..80 — 상선 항로의 본무대
- 동쪽 바다: x 100..140, z -10..40 — 화산 곶 앞
- 거북이 만 내부: x -64..-14, z -14..16 (전투 존과 공존 — 잔해·새만)
- 내륙 빈 초원: (x -45..-15, z -25..-5), (x 30..65, z -25..0), (x -10..25, z -35..-15) 사이 패치
- 고산 띠: z -95..-75 전역 — 1차는 인쇄만 있고 입체 콘텐츠 없음
- 하늘: 고도 8-14 전역 — 비어 있음

## 페이즈와 역할

1. **P0 인프라** (메인): fauna 알파 컷아웃, birds 시스템, 신종 8종, 기준선 측정
2. **P1 빌드** (서브에이전트 3): SEA / LAND_WESTCENTRAL / LAND_EASTSOUTH
3. **P2 통합** (메인): 와이어링, 충돌 감사, 성능
4. **P3 검증** (메인): 투어 10샷, 회귀, 문서 마무리
