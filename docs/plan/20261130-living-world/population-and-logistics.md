# 주민 생활 및 교통·물류

## 목표
기존 folk.add/finish/update 및 scripted zone 애니메이션을 보존한다. 신규 주민 400~700명을 통합 스케줄에 연결하되 복잡한 경제 시뮬레이션보다 가시적이고 설득력 있는 일상에 집중한다.

## 엔티티 데이터
resident: id, kind, homeId, jobId?, districtId, scheduleId, routeId, speed, phase, seed, position, state. facility: id, type, footprint, entranceNodeId, capacity, workSlots, serviceSlots, openHours. roadNode/edge: id, point, permittedMode, width, cost, connectedFacilityIds. vehicle: id, kind, route, origin, destination, cargo, schedule. ID와 seed를 고정하고 중복·고아 참조 검사. 시각 인구와 실제 모델링 인구를 별도 집계하고 숫자를 과장하지 않는다.

## 생활 상태 머신
Home → Commute → Work/School → Market/Leisure → Return → Home. 휴식, 정차, 상호작용, 장보기, 날씨/행사 변형을 단순 상태로 구현. 스케줄은 world clock와 seed offset 기반, 모든 주민이 동시에 출발하지 않도록 분산. pause/resume/reset 시 상태와 위치 일관성 유지.
| 직종 | 목적지/행동 |
|---|---|
| 농부·목동 | 농가→경작지/축사→창고→시장, 수확·급이 |
| 상인·손님 | 집/창고→시장·상점, 하역·대화·구매 |
| 철도·운하 노동자 | 관사→역/부두/정비창, 화물·정비 |
| 어부·조선공 | 집→부두→선박/어시장/수리소, 어망·짐 운반 |
| 목수·대장장이·광부 | 작업장·광산·제재소→창고, 재료 운반 |
| 학생·주민 | 집→학교/광장/정원/상점, 그룹 교류 |
| 순례자·상단 | 여관→사원/우물/시장, 지역 간 이동 |
주민 목적지는 실제 등록된 entrance에 연결. 실내 활동은 진입/퇴장·창문/연기 등으로 표현하고 불필요한 실내 모델은 만들지 않는다.

## 경로·물류
- roadGraph에 기존 ROADS/ROADS_EXT와 신규 지선·골목을 통합, A* 또는 Dijkstra를 정적 graph에서 경로 사전 계산. 보행/마차/철도/항로 mode 분리; 운하 및 철도 횡단은 합법적 교량·건널목.
- 주요 모든 생활권을 지형상 연결 가능한 교통망에 연결. 외딴 섬은 항로로 연결. 노드가 분리되면 이유와 경로를 보고한다.
- 25~50 신규 육상 운송: 농장→제분소→빵집/시장, 산림→제재소→조선소, 어장→어시장→식당, 채석장→도시 작업장, 사막 상단→교역시장. 화물 외형·정차·하역 표현. 철도/선박은 기존 애니메이션과 충돌하지 않는 스케줄.
- 좁은 골목 보행 흐름: 방향별 lane offset, 간격·정차 용량, 간단한 local separation. 초기에는 예약/회피만, 모든 NPC 상호 최단거리 재계산은 금지. 지속적 deadlock, 벽·물 통과, 갑작스러운 위치 이동 금지.
- 이동 경로의 세그먼트 전체를 검증한다. 시작/끝이 땅에 있더라도 중간에 수로·건물·보호 지형을 가로지르지 않음.

## 시간·활동·성능
기존 mood=day/golden/dusk/night 플래그는 그대로 보존. 선택적 world-clock 연동으로 아침 출근, 낮 작업, 저녁 시장, 밤 점등을 보여 주되 사용자 지정 mood 우선. 동일 시각 캡처의 결정성을 지킨다.
인구는 chunk+silhouette별 instance batch. 가까운 주민 30~60Hz, 중거리 10~15Hz, 원거리 2~5Hz(보간), 화면 밖 상태는 이벤트 또는 저빈도 진행. 실제 프레임 예산에 맞춰 조정. 정적 주민은 dirty update, 군집 표시/간소화는 원거리 LOD에서만. 주민 카메라 위치에 따른 pop-in 최소화. O(N²) 충돌 검사 금지, spatial hash. 방문하지 않는 구역의 시간은 논리적으로 연속 유지.
