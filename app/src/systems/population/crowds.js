// fill4_crowds.js — the world-wide walking crowd layer (더 채워줘 density pass): people everywhere the printed
// tracks and plazas already are. Villagers, children and herders walking the heartland lanes between the hamlets,
// shoppers looping the crossroads market at (-2,-12), sailors working the port quaysides and canal banks, soldiers
// and shell-gatherers on the landing beach, whalers on the NW shore lane, nomads out the desert road and a few
// more pilgrims on the long diagonal. Every walker follows printed ROADS/ROADS_EXT waypoints or open plaza/sand
// loops — never through buildings, fields or water. folk.finish() is called once in scene.js after all zones.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { ROADS, ROADS_EXT, PILGRIM_PATH } from '../../world/map.js';

const PI = Math.PI;

export function buildCrowdsZone(H, rect, folk, ctx) {
  const rng = P2.rng(4470);
  const counts = { village: 0, market: 0, port: 0, beach: 0, whaling: 0, desert: 0, pilgrim: 0 };

  // walk: a walker on a waypoint polyline, each point jittered ±0.35u so parallel walkers don't share the ruts
  const jit = (pts) => pts.map(([x, z]) => [x + (rng() - 0.5) * 0.7, z + (rng() - 0.5) * 0.7]);
  const walk = (pts, kind, speed, pause, area) => {
    folk.add(0, 0, { kind, path: { pts: jit(pts), speed, pause } });
    counts[area]++;
  };
  const sub = (road, i0, i1) => road.slice(i0, i1 + 1);
  // pair: two standers facing each other — the gossip groups
  const pair = (x1, z1, x2, z2, k1, k2, area) => {
    const yaw = Math.atan2(x2 - x1, z2 - z1);
    folk.add(x1, z1, { kind: k1, yaw: yaw + (rng() - 0.5) * 0.4 });
    folk.add(x2, z2, { kind: k2, yaw: yaw + PI + (rng() - 0.5) * 0.4 });
    counts[area] += 2;
  };

  // ==============================================================================================================
  // the village heartland: the lanes between the hamlets, x -20..20 z -20..20 and the wider track network
  // ==============================================================================================================
  const west = ROADS[0], valley = ROADS[1], whalRd = ROADS_EXT[0], beacon = ROADS_EXT[1];
  walk(sub(west, 0, 3), 'town', 1.1, 1.2, 'village');        // the ice-margin run
  walk(sub(west, 2, 5), 'town', 1.0, 0.8, 'village');        // west hamlets to the junction
  walk(sub(west, 3, 6), 'child', 1.2, 0.5, 'village');       // a child running the middle mile
  walk(sub(west, 5, 8), 'town', 0.9, 1.4, 'village');        // junction to the city gate
  walk(sub(west, 4, 7), 'merchant', 1.0, 1.0, 'village');    // a peddler on foot
  walk(sub(valley, 0, 4), 'town', 1.1, 1.1, 'village');      // the valley-mouth road
  walk(sub(valley, 1, 5), 'child', 1.2, 0.7, 'village');
  walk(sub(whalRd, 0, 3), 'herder', 1.0, 1.3, 'village');    // the whaling road, east end
  walk(sub(whalRd, 2, 5), 'town', 0.9, 1.5, 'village');      // the long pasture traverse
  walk([[22, -8], [17, -10], [12, -12], [7, -13.2], [2, -14]], 'town', 1.0, 1.2, 'village');   // gate hamlet to market hamlet lane
  walk([[2, -14], [-2, -15], [-7, -17], [-11, -19.5], [-14, -22]], 'herder', 0.9, 1.6, 'village'); // market to junction hamlet
  pair(-9.3, -20.4, -8.5, -19.6, 'town', 'town', 'village');         // junction hamlet, just east of the cottage ring
  pair(6.3, -13.2, 7.1, -12.5, 'town', 'child', 'village');          // market hamlet, on the lane out
  pair(-43.6, -37.8, -42.8, -38.6, 'town', 'herder', 'village');     // west hamlet edge
  pair(26.4, -7.6, 27.2, -8.3, 'town', 'merchant', 'village');       // the gate hamlet, out along the city road

  // ==============================================================================================================
  // the crossroads market at (-2,-12): shoppers looping the lanes between the five stalls, browsers at the tables.
  // stall centres: (-6.5,-10.5) (-4,-8.8) (0.5,-9.2) (2.8,-11.5) (-0.5,-14.8); signpost stone at (-0.8,-13.5)
  // ==============================================================================================================
  walk([[-8.4, -11.0], [-7.0, -13.4], [-4.6, -13.0], [-5.8, -9.6]], 'town', 0.9, 1.2, 'market');      // west lane loop
  walk([[-8.0, -12.6], [-5.2, -13.6], [-4.9, -10.6], [-7.4, -9.6]], 'child', 1.2, 0.4, 'market');     // a child darting the same lanes
  walk([[-1.6, -10.4], [1.1, -12.0], [-0.9, -13.6], [-2.6, -11.6]], 'town', 0.8, 1.4, 'market');      // round the centre stalls
  walk([[-1.9, -12.4], [0.6, -13.2], [-1.2, -11.2]], 'merchant', 0.7, 1.8, 'market');                 // a merchant inspecting the goods
  walk([[3.6, -13.2], [1.0, -15.6], [-2.6, -15.6], [-4.6, -13.6]], 'town', 0.9, 1.0, 'market');       // the south lane round
  // browsers standing at the stall tables, facing the goods
  folk.add(-5.7, -9.7, { kind: 'town', yaw: 2.6 }); counts.market++;
  folk.add(-3.3, -8.1, { kind: 'child', yaw: 2.9 }); counts.market++;
  folk.add(2.0, -10.6, { kind: 'town', yaw: -0.9 }); counts.market++;
  folk.add(0.3, -13.9, { kind: 'merchant', yaw: 0.5 }); counts.market++;
  pair(-7.6, -12.2, -6.8, -12.9, 'town', 'town', 'market');          // a gossip pair in the west lane

  // ==============================================================================================================
  // the port quays: sailors working the waterfront rows and the canal banks. THE WATER: the canal print cut is
  // x ~42.5-47.5 z -30..+8 and the inlet bay reaches z ~6-8 — every lane stays east/west of the canal and z <= 5.
  // cargo sits z 2.2-3.6 x 50-62, warehouses z -1.7..1.7, houses z <= -12.
  // ==============================================================================================================
  walk([[48, 4.3], [56, 4.5], [63.5, 4.3]], 'sailor', 0.9, 1.2, 'port');           // the long quay row east
  walk([[63, 2.1], [56, 1.9], [48.5, 2.1]], 'sailor', 1.0, 0.9, 'port');           // weaving back through the cargo
  walk([[41.5, 4.2], [38, 4.5], [34.5, 4.2]], 'sailor', 0.85, 1.4, 'port');        // the west quay row
  walk([[48.8, 4.6], [51, 4.9], [53.5, 4.6]], 'sailor', 0.8, 1.6, 'port');         // by the canal mouth
  walk([[57, -12.2], [62.5, -11.6], [66.5, -12.2], [70, -11.8]], 'sailor', 1.0, 1.0, 'port');   // the east town street
  walk([[31.9, -22], [32.2, -14], [31.8, -6.5]], 'sailor', 0.8, 1.5, 'port');      // the west bank row
  walk([[40.5, -26], [40.3, -14], [40.6, -3]], 'sailor', 0.9, 1.1, 'port');        // canal west bank
  walk([[49.9, -2.5], [50.1, -12], [49.8, -24]], 'town', 1.0, 0.8, 'port');        // canal east bank
  pair(48.9, 5.1, 49.8, 4.6, 'sailor', 'sailor', 'port');                          // dockhands chatting by the canal mouth
  pair(61.5, 4.3, 62.4, 4.0, 'sailor', 'town', 'port');                            // a sailor and a girl at the quay edge

  // ==============================================================================================================
  // the landing beach: more soldiers moving along the sand band (z 38-46, clear of the craft lanes z 33-36.5 and
  // the grass-line patrols z 46-48), and civilians gathering shells at the beach corners where fill2_shore put them
  // ==============================================================================================================
  walk([[-24, 42], [-16, 41.4], [-9, 42.2]], 'soldier', 1.0, 1.0, 'beach');
  walk([[-2, 43], [4, 42.4], [10, 43.2]], 'soldier', 0.9, 1.3, 'beach');
  walk([[14, 44], [19, 43.4], [24, 44.2]], 'soldier', 1.1, 0.9, 'beach');
  walk([[-15, 45.2], [-8, 44.6], [-2, 45.3]], 'soldier', 0.85, 1.5, 'beach');
  walk([[-27, 40.2], [-10, 40.6], [8, 40.2], [25, 40.8]], 'soldier', 1.2, 0.6, 'beach');   // the long beach runner
  // shell gatherers: slow, long pauses, bending at the wrack line
  walk([[-33, 40], [-30, 39.2], [-27.5, 40.2]], 'town', 0.7, 2.4, 'beach');
  walk([[21, 39.2], [24, 40.0], [26.5, 39.4]], 'town', 0.65, 2.6, 'beach');
  walk([[-36, 41], [-33, 42], [-30.5, 41.2]], 'child', 1.0, 1.2, 'beach');

  // ==============================================================================================================
  // the whaling village shore lane: whalers between the huts and the west cliff. the rock pools (z 1-4.5 x -104..-95)
  // and the drying racks (-119.5,5.2) (-111.5,4.8) own the low shore — lanes stay west of the pools or up z >= 5.
  walk([[-113.8, 3.5], [-110.5, 3.1], [-107, 3.3]], 'whaler', 0.9, 1.6, 'whaling');
  walk([[-104.8, 5.2], [-100, 5.4], [-95.5, 5.0]], 'whaler', 0.8, 2.0, 'whaling');
  walk([[-113, 6.2], [-109.5, 6.6], [-106, 6.2]], 'whaler', 1.0, 1.2, 'whaling');
  walk(sub(whalRd, 6, 8), 'whaler', 0.9, 1.8, 'whaling');      // the last miles of the whaling road home

  // ==============================================================================================================
  // the desert road east: nomads trailing out toward the dunes (the camel caravan itself is zone_desert's)
  // ==============================================================================================================
  walk(sub(ROADS[2], 1, 4), 'nomad', 0.9, 1.8, 'desert');
  walk(sub(ROADS[2], 2, 4), 'nomad', 0.8, 2.2, 'desert');
  walk(sub(ROADS[2], 0, 2), 'nomad', 1.0, 1.4, 'desert');

  // ==============================================================================================================
  // more pilgrims on the long diagonal (fill_traffic and fill3_pilgrimhills already walk it — these thicken it)
  // ==============================================================================================================
  walk(PILGRIM_PATH, 'robed', 0.65, 3.0, 'pilgrim');
  walk(PILGRIM_PATH, 'monk', 0.6, 3.5, 'pilgrim');
  walk(PILGRIM_PATH.slice(3), 'robed', 0.7, 2.5, 'pilgrim');

  return { stats: { folk: Object.values(counts).reduce((a, b) => a + b, 0), ...counts } };
}
