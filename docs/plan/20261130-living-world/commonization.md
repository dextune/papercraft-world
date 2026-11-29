# 공통화 및 리팩터링 상세 설계

## 원칙
공통화는 코드 길이 축소만이 아니라 공유 인쇄·GPU 자원·좌표 일관성·확장성 확보가 목적이다. 이동→공통 모듈 추출→기존 어댑터 전환→대조 검증→중복 삭제 순으로 진행한다. 전면 재작성, 무분별한 단일 유틸 파일, 지역 고유 비주얼의 획일화를 금지한다.

## 중복 감사 및 목표
| 현행 근거 | 추출 대상 | 검증 |
|---|---|---|
| village.js, fill_pasture.js, fill_outskirts.js, zone_port.js의 MATS/cardM/boxShared; port prismShared | assets/buildings/folded-box.js, folded-prism.js, shared/materials/print-cache.js | 동일 fold, cut, material, geometry, openAt 및 캡처 |
| fill_shared.js / fill_traffic.js / fill_pasture.js / folk.js의 mergeGeoms 등 | shared/geometry/merge.js, card-geometry.js | index offset, UV/normal, groups, Uint16/Uint32, winding |
| fill_traffic.js batchCards/batchFlat/stripShadows 및 여러 레이어의 수제 batch | shared/rendering/batch.js, shadow-policy.js, chunk-manager.js | 재질 그룹, world transform, visibility, instance bounds |
| fill3_pilgrimhills.js, fill3_fringe.js 등 segDist/pathDist/nearRoad, fill5_meadow roadDist | shared/spatial/polyline.js, shapes.js | 거리, degenerate segment, endpoint, clearance |
| fill_traffic landBlocked, 각 레이어의 개별 exclusion | world/terrain.js, occupancy.js | 바다/운하/철도/도로/랜드마크, footprint |
| 여러 fill의 alphaMat/flatGeo/flatGeoUV | shared/materials/ground-print.js | alpha·색공간·UV·깊이 순서 |
| fill_shared fauna/tree/cart/smoke/flap, follower | assets/{fauna,vehicles,props}, systems/transport, shared/animation | 경로·reset·phase·프린트 동일성 |
| folk.js / fill4_crowds.js / 각 지역 folk.add | systems/population/* | legacy 동작, 2종 silhouette, 스케줄 확장 |
| scene.js 직접 safe() 배열 및 매 프레임 순회 | core/zone-registry.js, lifecycle.js | 초기화 순서, build errors, update/reset |

## API 계약 (설계, 아직 구현 아님)
```js
// 순수 공간 함수, 렌더러 의존 금지
distanceToPolyline(point, points)
intersectsFootprint(a, b, clearance)
occupancy.reserve({ id, type, polygon, priority, owner })
occupancy.canPlace({ polygon, layer, clearance, allowedLandUse })
roadGraph.addEdge({ id, from, to, points, mode, width })
roadGraph.findRoute(fromId, toId, { mode })

// asset registry: geometry/material + 프린트 변형
assetRegistry.getOrCreate({ family, variant, lod, style, seed, resolution })
buildingFactory.create({ archetype, footprint, wallH, roofH, style, seed })
batchRegistry.add({ assetKey, transform, chunkId, lod, castsShadow })
batchRegistry.flush()
batchRegistry.dispose()

// content generation: 데이터가 먼저, 렌더링은 뒤에
settlementPlanner.plan({ terrain, roads, occupancy, seed, densityProfile })
regionRegistry.register({ id, stage, bounds, dependencies, build })
population.spawn({ id, homeId, jobId, kind, schedule, seed })
```
기존 H.popup/H.printed 및 paperkit 2d/3d는 어댑터로 사용한다. 함수명은 예시이며 계약 테스트를 먼저 확정한다.

## 캐시·메시·수명
- 캐시 키는 family/geometry signature/paint variant/seed/resolution/color space/material flags를 모두 포함. 의미가 다른 paint가 같은 key를 사용하지 않도록 충돌 검사. 캐시는 world/harness 인스턴스별; 전역 MATS를 무조건 공유하지 않는다.
- instance 색/scale/yaw 변형으로 스타일 다양성을 확보하되 종이 두께/UV/면 그룹이 달라지면 다른 geometry key. makeCard의 전면/후면/엣지와 알파 컷·그림자 보존.
- 정적 오브젝트는 재질·청크·LOD 단위 InstancedMesh 또는 merge. 개별 경첩 애니메이션·대표 랜드마크만 독립 노드; 펼쳐진 뒤 필요하면 정적 배치로 전환. 인덱스가 65535 정점을 초과하면 Uint32 또는 분할.
- 레퍼런스 카운팅 또는 world lifecycle로 geometry/material/texture 소유권과 dispose 책임 지정. 캐시 hit/miss, 중복 texture, GPU 메모리 추정, draw calls를 노출.
- 초기화용 RNG와 runtime RNG를 분리하고 entity ID로 seed derivation. Math.random 기반 yaw 등 결정성 저해 요소는 별도 호환 검증 후 교체.
- 프레임별 임시 Vector/Matrix/Array 할당 회피, typed array 및 dirty chunk 사용. 멀리 있는 군중/잔디는 저주기 또는 shader 기반 바람; 정적 카드 행렬은 한 번만 쓰기.

## 의존성 방향
core → world/systems/assets → shared → vendor. world의 순수 layout/occupancy는 Three.js 의존 금지. assets는 지역 모듈을 import하지 않는다. systems는 공유 데이터와 인터페이스에 의존한다. vendor는 프로젝트 코드 역참조 금지. scene 통합자가 등록 및 lifecycle을 조립. 순환 import 0. 모듈 공개 API와 내부 구현 분리.

## 이행 순서 및 게이트
C1: 코드 중복·호출부·현재 결과와 단위 테스트 기록. C2: 순수 거리/geometry 유틸 우선 추출. C3: print-cache/box/prism factory 추출, village와 port 시범 이동. C4: 다른 레이어 전환, legacy adapter 제거. C5: chunk 배칭과 lifecycle 정리. C6: folk, traffic, activity 분리 및 호환.
각 단계마다 syntax/import 검사, 동일 seed/시각 스크린샷, 빌드/프레임시간, counts 및 자원 검사. 시각 스타일 차이가 의도된 경우 근거와 캡처 기록. 신규 공유 팩토리 호출률 100%, 이전 중복 공용 기능은 제거 완료 또는 근거 있는 예외 등록. 신규 중복 구현 0, 순환 의존 0.
