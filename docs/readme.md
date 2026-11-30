# 문서 색인

- [활성 계획: Content Redesign](plan/20261130-content-redesign/readme.md) — 건축 다양성, 지역 정체성, 공간 구성, 미술 및 성능
- [현재 태스크 목록](plan/20261130-content-redesign/tasklist.md) — 진행 상태의 단일 진실 공급원
- [존 빌더 계약](architecture/zone-contract.md)
- [소스 공통화 QA](qa/20261130-source-refactor/readme.md)
- [저장소 구조 및 마이그레이션](plan/20261130-living-world/repository-layout.md)
- [라이선스](legal/LICENSE)
- [기존 전체 맵 캡처](assets/screenshots/world-overview.jpg)

## 이전 계획 (이력, 수정하지 않음)
- [Living World](plan/20261130-living-world/readme.md) — 이전 양적 확장 목표 및 검증 이력
- [Living World](plan/20261130-living-world/readme.md) — 이전 양적 확장 목표 및 검증 이력
- [1차 콘텐츠 채우기](plan/20261129-legacy-world-fill-01/readme.md)
- [2차 콘텐츠 채우기](plan/20261129-legacy-world-fill-02/readme.md)
- [3차 콘텐츠 채우기](plan/20261129-legacy-world-fill-03/readme.md)
- [기존 존 계약](archive/20261129-zone-contract.md)

20261129는 기존 문서가 이 저장소의 최초 커밋에 포함된 날짜(KST)이며 각 계획의 실제 최초 작성일을 의미하지 않는다. 이전 계획의 본문은 그대로 보존하되 파일명은 lower-kebab-case로 정리했다. 본문에 등장하는 world/plan, world/index.html, 과거 capture.py 등은 당시 경로이며 현행 실행 명령이 아니다. 이전 문서의 작업 지시·기준선은 새 활성 계획에서 재검증한다.

## 문서 규칙
- plan/YYYYMMDD-title/readme.md: 목표, 범위, 상태, 하위 문서 색인
- plan/YYYYMMDD-title/tasklist.md: 작업 ID, 의존성, 검증, 체크박스
- architecture/: 지속적으로 유지하는 아키텍처·계약
- decisions/YYYYMMDD-title.md: 설계 의사결정 및 트레이드오프
- qa/YYYYMMDD-title/: 재현 명령, 측정 결과, 선별 캡처
- assets/screenshots/: README 및 문서에서 참조하는 이미지
- archive/: 대체된 계약/참고 자료; legal/: 라이선스
- 새 문서·폴더는 lower-kebab-case, 날짜는 KST YYYYMMDD, 상대 링크 사용. 원본 이력과 활성 작업을 섞지 않는다.
