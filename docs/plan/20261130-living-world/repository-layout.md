# 저장소 구조 및 마이그레이션

## R0 현재 커밋의 실제 정리
루트의 일반 파일은 AGENTS.md, README.md 두 개만 남긴다. 기존 index.html → app/index.html, 나머지 런타임 JS와 papercraft/ → app/src/로 이동하고 HTML의 module entry와 import map만 변경한다. 모든 런타임 JS의 상대 위치와 내용은 보존하여 행위 변경을 최소화한다. 스크린샷은 docs/assets/screenshots/world-overview.jpg, 라이선스는 docs/legal/LICENSE, ZONES.md 원본은 docs/archive/20261129-zone-contract.md로 이동한다. 기존 plan, plan2, plan3은 docs/plan/20261129-legacy-world-fill-01~03으로 보존한다. 역사 문서 본문은 보존하며 당시 경로는 현행 실행 지침이 아니다.

실행: `python -m http.server 8642 --directory app`. 기존 명령으로 루트 전체를 서빙한 경우 /app/로 접근 가능하지만 공개 서비스의 정적 publish directory는 app으로 설정해야 한다. 저장소 API에서 기존 GitHub Pages가 활성화되지 않은 것으로 확인했으나 외부 호스팅은 검증되지 않았다. 루트 LICENSE 제거로 GitHub 자동 라이선스 탐지가 달라질 수 있으므로 README에서 원문을 명시적으로 링크한다. 기존 MIT 문구는 삭제하지 않는다.

## R1 구조 개편 진행 상황
현재 app/src 최상위 JS 파일 0개. core, world/regions, world/content/{land,sea,ambient}, assets/{buildings,fauna,vehicles}, systems/{population,transport}, shared/{geometry,materials,rendering,spatial,animation}, app/vendor/papercraft로 재분류 완료. 기존 fill_shared와 fill_traffic의 공용 기능을 직접 import하는 모듈로 분해했다. 아래 최종 목표 구조의 미구현 모듈은 후속 작업이다.

## R1 최종 목표 구조 (일부 적용, 일부 후속 작업)
```text
/
  AGENTS.md
  README.md
  app/
    index.html
    src/
      core/
        scene.js
        harness.js
        camera-tour.js
        zone-registry.js
      world/
        map.js
        terrain.js
        occupancy.js
        road-network.js
        settlement-planner.js
        parcels.js
        density.js
        regions/
          arctic.js
          train-valley.js
          desert.js
          whale-sea.js
          heartland.js
          port-city.js
          turtle-bay.js
          volcano.js
          storm-coast.js
          landing-beach.js
        content/
          land/       # pasture, orchard, taiga, steppe, terrace, etc.
          sea/        # fishing-fleet, tidal-flat, surf, etc.
          ambient/    # meadow, sky, wildlife, etc.
        data/         # 지역·시설·교통·필지 정의
      assets/
        buildings/    # dwelling, commercial, public, industrial
        props/        # furnishings, crops, fences, signage
        vehicles/
        fauna/
      systems/
        population/
        transport/
        activity/
      shared/
        geometry/
        materials/
        spatial/
        animation/
        rendering/
        math/
    vendor/
      papercraft/lib/
  docs/
    readme.md
    architecture/
    decisions/
    plan/
      YYYYMMDD-title/
        readme.md
        tasklist.md
        repository-layout.md
        ...
    qa/
    assets/screenshots/
    archive/
    legal/
  tests/
    unit/
    integration/
  tools/
    qa/
```
빈 디렉터리를 만들기 위한 placeholder는 추가하지 않는다. 실제 역할이 생길 때 디렉터리를 만든다. 외부 키트 파일의 이름 및 라이선스 원문은 유지한다. 빌드 도구가 필요한 경우 app 또는 tools 아래에 설정을 두고 브라우저 실행에 필수 빌드 단계를 강제하지 않는다.

## 파일 이동 매핑
| 기존 app/src 파일군 | R1 목적지 |
|---|---|
| scene, harness | core/ |
| map | world/ |
| zone_*.js, village.js | world/regions/ (의미 기반 lower-kebab) |
| fill_*, fill2_*, fill3_*, fill4_*, fill5_* | world/content/{land,sea,ambient}/ |
| fill_shared | assets/ 및 shared/ 역할별 분해 |
| fill_traffic | systems/transport/ 및 shared/spatial, rendering |
| folk, fill4_crowds | systems/population/ 및 지역별 인구 데이터 |
| papercraft/lib | app/vendor/papercraft/lib (import map 갱신) |
대표 예: fill2_desertedge.js→world/content/land/desert-edge.js, fill3_fishingfleet.js→world/content/sea/fishing-fleet.js, fill5_meadow.js→world/content/ambient/meadow.js, zone_train.js→world/regions/train-valley.js. 중복 이름이면 domain/의미로 구분한다. 코드에는 세대별 숫자 접두사를 추가하지 않는다.

## 이동 절차
1. 기준선의 import 그래프와 동적 import/URL/asset 참조를 추출. 모든 경로, 대소문자, import map, 실행 명령 및 캡처 스크립트 목록을 저장한다.
2. 파일 이동 전용 커밋에서 상대 import와 entry만 수정하고 알고리즘·생성 순서·seed·재질 키는 그대로 둔다. ESM bare specifier는 import map으로 유지.
3. 이전 import와 중복 모듈이 남지 않았는지 정적 검사. 브라우저 네트워크 404, 콘솔, 150초 투어, 플래그, 캡처 검증. 하위 경로 및 app publish root 모두 확인.
4. 공유 API 추출은 개별 후속 커밋. 기존 시그니처용 어댑터가 필요하면 기한과 제거 작업을 명시하고 나중에 삭제한다.
5. 테스트·문서·배포 경로를 함께 갱신한다. 확인되지 않은 외부 배포 설정을 임의 수정하지 않는다.

## 네이밍과 유지관리
폴더와 파일은 lower-kebab-case, JS export 함수는 camelCase, 클래스 PascalCase, 상수 UPPER_SNAKE_CASE, 안정 ID는 region-id/facility-id 형태. 문서 파일은 의미 중심 이름; 날짜는 계획 폴더/결정/QA 이력에만 붙인다. README/AGENTS 및 LICENSE 같은 관례 파일명 예외. 버전별 fill 숫자는 삭제하되 Git history로 추적한다. 기능 확장 시 새 디렉터리를 루트에 바로 만들지 말고 해당 domain에 배치한다.
