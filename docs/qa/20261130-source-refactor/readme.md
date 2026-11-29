# 2026-11-30 소스 구조 및 공통화 QA

기준 main: 7a18ab8271d7efc852bd3df9c03cc2edff54b04c. 대상: 이 문서와 같은 커밋.
기존 44개 최상위 JS 중 43개는 역할별로 재분류, fill_shared는 제거하고 공통 기능을 분리. 신규 공유/도메인 모듈 14개. 외부 키트 6개 파일을 app/vendor/papercraft/lib로 변경 없이 이동. app/src 최상위 JS 0개, app/ 전체 63개 JS. root 일반 파일 2개.

## 구현
- 11개 지역 카드 캐시를 공용 createCardFactory로 이동(서로 다른 지역의 cache key 충돌 방지를 위해 기존 namespace 분리 유지). 10개 folded-box 생성기를 공용 옵션 기반 팩토리로 전환. 기존 storm의 rebuild-on-miss, port의 parts/ridge 메타데이터, rimLight·back 차이 보존.
- indexed geometry는 material group fallback 옵션으로 통합. material별 재정렬, non-indexed, cross-plane, folk merge는 기존 semantics를 보존한 명시적 함수로 분리. indexed static batch, non-indexed batch, shadow 정책, shape UV, ground alpha/flat geometry 공통 모듈 도입.
- road distance/ellipse, terrain landBlocked, follower, fauna/birds, cart/rider, smoke/flap 모듈 분리. 교통 콘텐츠로부터 공통 유틸을 직접 참조하지 않도록 import 전환.
- 기존 실행 오류 두 건: pasture의 미정의 TREE_MATS2를 동일한 기존 TREE_MATS로 통합 배칭; port의 미정의 TAU를 2π로 수정. 두 존이 빌드 중 중단되던 오류 제거.

## 검증
Python Playwright + 설치된 Chromium headless shell, SwiftShader, 960×540, ?test&capture&size=960x540, restart 및 step(3,10). 동일 머신에서 1회 비교. 초기 frame 캡처 생성, 콘솔/요청 실패 수집. [before.json](before.json), [after.json](after.json).
| 항목 | 기존 | 개선 |
|---|---:|---:|
| 빌드 실패/콘솔 오류 | 2 | 0 |
| 요청 실패 | 0 | 0 |
| hinge pieces | 603 | 675 |
| mesh | 2874 | 3236 |
| instance 수 | 2798 | 2876 |
| shadow casters | 1065 | 1271 |
| build ms (단일 샷) | 9397 | 9658 |
| prints | 1221 | 1486 |

기존 두 존이 정상 생성되면서 개체 수가 증가했으므로 수치의 변화는 순수 리팩터링 성능 비교가 아니다. FPS/150초 전체 투어, 모든 플래그, 캡처 시각 판독, GPU 성능 및 반복 실험은 미검증. 기존 Canvas2D readback 및 fromDrawing 경고, 6초 초과 build 경고가 남아 있다. 보존된 지역별 시각 특화 prism 및 기타 팩토리의 추가 공통화와 world-local 캐시 수명/LOD/정착지 생성은 후속 계획에 둔다.

재현:
- python3 tools/qa/check-modules.py
- node --test tests/unit/*.test.mjs
- python3 tools/qa/browser-smoke.py --browser-executable /path/to/chrome-headless-shell --capture /tmp/world.png
- python3 tools/qa/browser-smoke.py --tour (전체 샷 후속 검증)
