// map.js — the wide paper world: one printed page carrying every chapter's terrain. The sea is the base wash;
// landmasses are torn-paper shapes printed into the same sheet: the ice shelf NW, the valley N, the desert NE,
// the beach S, the port city's stone coast and the volcano island E. ZONES freezes each region's rect: zone
// builders place their pieces inside these rects (with a ~7 unit inset margin).
import * as P2 from 'papercraft/lib/paperkit-2d.js';

export const PAGE = { x0: -140, x1: 140, z0: -95, z1: 75 };

// zone rects: cx/cz centre, w/h extent. Pieces must stay inside [cx-w/2+7, cx+w/2-7] x [cz-h/2+7, cz-h/2-7].
export const ZONES = {
  arctic:  { cx: -98, cz: -60, w: 80, h: 52 },   // ice shelf NW: the icebreaker channel, convoy, bears, aurora
  train:   { cx: -8,  cz: -66, w: 80, h: 46 },   // valley N: viaduct, steam train, river, meadows
  desert:  { cx: 102, cz: -60, w: 72, h: 52 },   // sand sea NE: dunes, caravan, oasis, the far sandstorm wall
  whales:  { cx: -102, cz: 32, w: 72, h: 66 },   // open sea SW: breathing whales, breaches, spouts, mist
  turtle:  { cx: -42, cz: 6,   w: 58, h: 52 },   // west-central sea: turtle ship and fleets locked in battle
  port:    { cx: 52,  cz: -6,  w: 66, h: 58 },   // central-east coast city: canal locks, boats, harbour fireworks
  volcano: { cx: 122, cz: -2,  w: 34, h: 42 },   // east island: the volcano, lava runs, fleeing sailing ships
  storm:   { cx: 100, cz: 50,  w: 76, h: 46 },   // SE storm water: lighthouse rock, the wreck, the rescue boat
  landing: { cx: -6,  cz: 50,  w: 76, h: 46 },   // south beach: landing craft, soldiers, the shore line
};

// sea lanes stay water: whales/turtle/storm/landing-shore/harbour are sea print; land is everything else.
export const MC = {
  sea: '#41758a', seaDeep: '#2e5a6e', seaLight: '#6699a6', foam: '#f2ebd8', gold: '#eec27c',
  ice: '#dfe8ec', iceDeep: '#b8ccd6', iceShade: '#9db4c2',
  grass: '#7d9a68', grassDeep: '#5d7c50', meadow: '#a8b47e',
  sand: '#dcc493', sandDeep: '#c2a572', duneShade: '#b0905e',
  stone: '#8d8a7e', stoneDeep: '#6c6a60',
  beach: '#e0cfa4',
  ink: '#2a2b30',
};

// the continent's coastline, west to east: land is everything NORTH of this line (smaller z), sea is south of it.
// The village and zone builders use coastAt() to keep pieces off the water.
export const COAST = [
  [-140, 16], [-132, 13], [-122, 9], [-112, 7], [-102, 6], [-92, 5], [-82, 3], [-73, -3],
  [-64, -9], [-55, -14], [-47, -14], [-39, -9], [-30, -5],
  [-22, 8], [-14, 18], [-8, 26],
  [0, 31], [10, 31], [20, 30], [26, 29], [29, 30],
  [31, 36], [33, 43], [35, 46], [37, 41], [37, 34], [36, 28],
  [34, 21], [33, 15],
  [38, 8], [46, 7], [54, 9], [61, 13],
  [65, 20], [70, 26],
  [78, 33], [88, 39], [98, 43],
  [106, 35], [112, 25], [118, 15], [124, 8],
  [130, 2], [136, -6],
];
// coastline z for a given x (piecewise linear): a piece at (x, z) is in the sea when z > coastAt(x)
export function coastAt(x) {
  for (let i = 0; i < COAST.length - 1; i++) {
    const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1];
    if (x >= ax && x <= bx) return az + (bz - az) * ((x - ax) / (bx - ax || 1));
  }
  return COAST[COAST.length - 1][1];
}
// the cart-track network printed on the page (also walked by village folk): west gate to the ice margin,
// the valley-mouth junction, the east gate to the desert, the cape road round the inlet
export const ROADS = [
  [[-92, -54], [-84, -50], [-66, -44], [-48, -38], [-30, -30], [-14, -22], [2, -14], [20, -8], [38, -4]],
  [[38, -4], [34, -8], [22, -14], [8, -24], [-2, -34], [-8, -48]],
  [[60, -10], [74, -20], [86, -30], [96, -42], [102, -52]],
  [[62, -4], [74, 4], [86, 12], [98, 20], [108, 16], [114, 8]],
];
// extended tracks added by the world-fill plan: the whaling road to the NW coast, the beacon hill path,
// the pass road up to the monastery, the pilgrim road east (walked by fill modules)
export const ROADS_EXT = [
  [[20, -8], [4, -14], [-12, -20], [-30, -26], [-52, -30], [-74, -26], [-92, -18], [-106, -8], [-116, 0]],
  [[2, -2], [-2, 6], [-8, 11], [-14, 12], [-18, 10]],
  [[-8, -48], [-10, -56], [-6, -62], [-9, -68], [-8, -74], [-8, -79]],
  [[20, -60], [28, -44], [34, -28], [40, -16], [50, -8], [62, 0], [74, 8], [84, 16], [92, 26], [96, 31]],
];
export const PILGRIM_PATH = ROADS_EXT[3];
// ploughed field patches in the pasture heartland: farms sit on these (fill_pasture reads the same table)
export const FIELD_PATCHES = [
  [-36, -28, 8, 5], [-20, -32, 7, 4], [-8, -16, 8, 5], [10, -10, 7, 4], [28, -16, 7, 4], [-42, -16, 7, 4],
  [14, -28, 8, 4], [30, -4, 6, 4], [-28, -12, 7, 4], [2, -34, 7, 4], [-14, -4, 6, 4], [22, -24, 6, 4],
];
export function printWorldMap(H) {

  H.printGround(({ g, ppu, X, Z, rnd, washes, torn, ribbon, line, drifts }) => {
    const blob = (cx, cz, rx, rz, wob = 2.5, n = 26) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const k = 1 + (rnd() - 0.5) * 0.14 + Math.sin(a * 3 + cx) * 0.06;
        pts.push([cx + Math.cos(a) * rx * k + (rnd() - 0.5) * wob, cz + Math.sin(a) * rz * k + (rnd() - 0.5) * wob]);
      }
      return pts;
    };
    const poly = (pts) => pts;
    // coastline z for a given x (piecewise linear): surf lines hug the shore
    const coastAt = (pts, x) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        if (x >= ax && x <= bx) return az + (bz - az) * ((x - ax) / (bx - ax || 1));
      }
      return pts[pts.length - 1][1];
    };


    // -- base sea: deep teal washes, warmer toward the golden west, broad swell lines, drifting foam
    washes([MC.sea, MC.sea, P2.mix(MC.sea, MC.gold, 0.1), MC.sea, MC.seaLight, P2.mix(MC.sea, MC.ink, 0.08)],
      { scales: [[26, 130, 320, 0.13], [150, 36, 110, 0.1], [950, 7, 28, 0.14]] });

    // depth bands: a cooler deep in the far open sea (SW), a pale shelf near every coast
    torn(poly([[-140, 75], [-140, 20], [-110, 12], [-80, 4], [-52, 18], [-30, 44], [-20, 75]]),
      P2.rgba(P2.mix(MC.seaDeep, MC.ink, 0.2), 0.2), P2.rgba(MC.seaDeep, 0.14));

    // ===== ONE CONTINENT: the ice shelf, the valley, the central plains, the desert, the volcano cape — =====
    // ===== a single landmass whose coastline weaves the west shore, the turtle bay, the landing beach,   =====
    // ===== the port's inlet and the eastern cape. Every biome is printed INSIDE this one silhouette.     =====
    const coast = COAST;
    const continent = [...coast, [140, -12], [140, -95], [-140, -95], [-140, 16]];
    torn(poly(continent), P2.rgba(P2.mix(MC.grass, MC.sand, 0.3), 0.96), P2.rgba(MC.grassDeep, 0.4));
    // the mid-continent heartland: plains and hills tying ice, valley and desert together
    torn(blob(20, -30, 60, 22, 3), P2.rgba(MC.meadow, 0.5), P2.rgba(MC.grassDeep, 0.25));
    torn(blob(-60, -20, 30, 14, 2.5), P2.rgba(P2.mix(MC.grass, MC.iceDeep, 0.35), 0.45), P2.rgba(MC.grassDeep, 0.2));  // cold plain toward the ice
    torn(blob(60, -32, 28, 16, 2.5), P2.rgba(P2.mix(MC.meadow, MC.sand, 0.45), 0.5), P2.rgba(MC.sandDeep, 0.25));     // dry steppe toward the desert
    torn(blob(-10, 6, 18, 10, 2), P2.rgba(MC.grassDeep, 0.3), P2.rgba(P2.mix(MC.grassDeep, MC.ink, 0.15), 0.2));      // hills above the bay jaws
    torn(blob(90, 20, 16, 12, 2), P2.rgba(P2.mix(MC.stone, MC.grass, 0.4), 0.4), P2.rgba(MC.stoneDeep, 0.2));         // the cape shoulder rock

    // ===== the world-fill prints (plan: world/plan/SYSTEMS.md S4) — mountain spine, sand wall, field stripes,
    // ===== steppe grass, the pond, the NW cliffs. Prints cost no pieces: they carry the big empty areas. =====
    torn(poly([[-140, -78], [-110, -80], [-84, -77], [-58, -81], [-30, -77], [-8, -80], [16, -77], [44, -80], [72, -77], [100, -80], [140, -78], [140, -95], [-140, -95]]),
      P2.rgba('#c8d4da', 0.55), P2.rgba(MC.iceShade, 0.3));
    torn(poly([[-140, -82], [-100, -85], [-60, -82], [-20, -86], [20, -82], [60, -85], [100, -82], [140, -84], [140, -95], [-140, -95]]),
      P2.rgba('#e8eef2', 0.5), P2.rgba(MC.iceDeep, 0.25));
    for (const mx of [-104, -52, -4, 38, 84]) {   // little white peak caps
      torn(blob(mx, -84, 9, 4, 1.5, 10), P2.rgba('#f4f8fa', 0.6), P2.rgba(MC.iceShade, 0.2));
    }
    torn(poly([[30, -80], [70, -79], [110, -78], [140, -80], [140, -95], [30, -95]]),
      P2.rgba(P2.mix(MC.sand, '#ffffff', 0.2), 0.4), P2.rgba(MC.sandDeep, 0.2));
    for (const [fx, fz, fw, fh] of FIELD_PATCHES) {
      torn(blob(fx, fz, fw / 2, fh / 2, 1, 10), P2.rgba(P2.mix(MC.meadow, MC.sandDeep, 0.4), 0.5), P2.rgba(MC.grassDeep, 0.3));
      for (let r = 0; r < 3; r++)
        line([[fx - fw / 2 + 1, fz - fh / 3 + r * fh / 3], [fx + fw / 2 - 1, fz - fh / 3 + r * fh / 3 - 0.6]], 0.25, P2.rgba(MC.grassDeep, 0.35));
    }
    drifts((x, y) => {
      const l = (0.4 + rnd() * 0.8) * ppu;
      g.strokeStyle = P2.rgba(P2.mix(MC.sandDeep, MC.ink, 0.15), 0.3); g.lineWidth = 0.04 * ppu; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.3, y - l); g.stroke();
    }, { n: 500, inside: 0.3, outside: 0.02, threshold: 0.78 });
    torn(blob(24, 18, 5.8, 3.9, 1.2, 14), P2.rgba(P2.mix(MC.grassDeep, MC.sand, 0.3), 0.3), P2.rgba(MC.grassDeep, 0.2));
    torn(blob(24, 18, 5, 3.2, 1.2, 14), P2.rgba(MC.sea, 0.85), P2.rgba(MC.seaDeep, 0.3));
    torn(poly([[-136, 10], [-124, 8], [-112, 6], [-100, 6], [-88, 4], [-80, 2], [-84, -2], [-98, 0], [-114, 1], [-130, 4]]),
      P2.rgba(P2.mix(MC.stone, MC.grassDeep, 0.3), 0.55), P2.rgba(MC.stoneDeep, 0.35));
    drifts((x, y) => {
      g.fillStyle = P2.rgba(P2.mix(MC.grassDeep, MC.meadow, 0.3), 0.35);
      g.beginPath(); g.ellipse(x, y, (0.05 + rnd() * 0.08) * ppu, (0.03 + rnd() * 0.05) * ppu, rnd() * 3, 0, 7); g.fill();
    }, { n: 260, inside: 0.35, outside: 0.02, threshold: 0.8 });
    // coastal surf lines hugging the shore
    for (const [x0, x1, k] of [[-138, -24, 0], [-6, 24, 0]]) {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const x = x0 + (x1 - x0) * (i / 14);
        pts.push([x, coastAt(coast, x) + 2.6 + Math.sin(x * 0.13) * 1.4]);
      }
      line(pts, 0.4, P2.rgba(MC.foam, 0.35));
    }

    // -- fill2: open-water texture for the big empty sea — faint glitter strips on the south sea,
    // -- ripple dots in the shallows. Prints cost no pieces.
    for (const [sx0, sx1, sz, k] of [[-30, 60, 52, 0], [10, 110, 62, 1], [-20, 90, 72, 0]]) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const x = sx0 + (sx1 - sx0) * (i / 16);
        pts.push([x, sz + Math.sin(x * 0.09 + k) * 2.2 + Math.sin(x * 0.031) * 1.2]);
      }
      line(pts, 0.32, P2.rgba(MC.foam, 0.16));
      line(pts.map(([x, z]) => [x + 4, z + 3.2]), 0.26, P2.rgba(MC.seaLight, 0.14));
    }
    drifts((x, y) => {
      g.fillStyle = P2.rgba(MC.foam, 0.2);
      g.beginPath(); g.ellipse(x, y, (0.04 + rnd() * 0.06) * ppu, (0.02 + rnd() * 0.03) * ppu, rnd() * 3, 0, 7); g.fill();
    }, { n: 180, inside: 0.3, outside: 0.02, threshold: 0.78 });

    // -- the ice shelf NW: pale blue-white with lilac shadows, a dark water channel cut through it
    torn(blob(-98, -62, 44, 28, 3), P2.rgba(MC.ice, 0.96), P2.rgba(MC.iceDeep, 0.55));
    torn(blob(-98, -62, 38, 23, 2.5), P2.rgba(P2.mix(MC.ice, '#ffffff', 0.4), 0.5), P2.rgba(MC.iceShade, 0.3));
    torn(blob(-80, -38, 26, 12, 2.5), P2.rgba(MC.iceDeep, 0.4), P2.rgba(MC.iceShade, 0.2));   // slush fringe blending into the cold plain
    // the channel: open water the icebreaker ploughs, zigzagging west-east
    {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const x = -134 + i * 4.6; pts.push([x, -60 + Math.sin(x * 0.09) * 5 - 4]); }
      for (let i = 16; i >= 0; i--) { const x = -134 + i * 4.6; pts.push([x, -60 + Math.sin(x * 0.09) * 5 + 4.5]); }
      torn(poly(pts), P2.rgba(MC.seaDeep, 0.85), P2.rgba(P2.mix(MC.seaDeep, MC.ink, 0.3), 0.4));
    }
    // ice cracks and drifted snow lines
    drifts((x, y) => {
      const l = (1 + rnd() * 3) * ppu, a = (rnd() - 0.5) * 0.8;
      g.strokeStyle = P2.rgba(MC.iceShade, 0.3 + rnd() * 0.3); g.lineWidth = 0.05 * ppu; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke();
    }, { n: 700, inside: 0.1, outside: 0.02, threshold: 0.86 });

    // -- the valley N: green meadows, a river glinting through, darker pine masses
    torn(blob(-8, -68, 44, 24, 3), P2.rgba(MC.grass, 0.94), P2.rgba(MC.grassDeep, 0.5));
    torn(blob(-20, -64, 22, 12, 2), P2.rgba(MC.meadow, 0.4), P2.rgba(MC.grassDeep, 0.2));
    torn(blob(14, -72, 18, 10, 2), P2.rgba(MC.grassDeep, 0.35), P2.rgba(P2.mix(MC.grassDeep, MC.ink, 0.2), 0.2));
    torn(blob(-4, -42, 34, 12, 2.5), P2.rgba(MC.grass, 0.45), P2.rgba(MC.grassDeep, 0.2));   // the valley rolling south into the plains
    {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const x = -46 + i * 6; pts.push([x, -78 + Math.sin(x * 0.11) * 4 - 1.6]); }
      for (let i = 14; i >= 0; i--) { const x = -46 + i * 6; pts.push([x, -78 + Math.sin(x * 0.11) * 4 + 1.8]); }
      torn(poly(pts), P2.rgba(P2.mix(MC.seaLight, MC.ice, 0.4), 0.75), P2.rgba(MC.foam, 0.3));
    }

    // -- the desert NE: warm sand, long dune ridges running with the wind, a sparse gravel edge on the steppe
    torn(blob(102, -60, 40, 27, 3), P2.rgba(MC.sand, 0.95), P2.rgba(MC.sandDeep, 0.5));
    torn(blob(78, -48, 18, 12, 2), P2.rgba(P2.mix(MC.sand, MC.meadow, 0.4), 0.45), P2.rgba(MC.sandDeep, 0.25));
    for (let k = 0; k < 8; k++) {
      const z0 = -82 + k * 6.5, pts = [];
      for (let i = 0; i <= 12; i++) { const x = 68 + i * 6; pts.push([x, z0 + Math.sin(x * 0.07 + k * 1.3) * 2.8]); }
      line(pts, 0.55, P2.rgba(MC.duneShade, 0.28));
      line(pts.map(([x, z]) => [x + 0.5, z - 0.9]), 0.3, P2.rgba(P2.mix(MC.sand, '#ffffff', 0.4), 0.22));
    }

    // -- the landing coast: the beach strip IS the shoreline here — sand meeting the surf, grass behind
    torn(poly([[-44, 58], [-40, 42], [-24, 37], [-4, 39], [12, 36], [24, 36], [30, 39], [34, 44], [36, 58]]),
      P2.rgba(MC.beach, 0.92), P2.rgba(MC.sandDeep, 0.35));
    torn(poly([[-42, 66], [-38, 50], [-10, 46], [16, 44], [28, 47], [34, 52], [36, 66]]),
      P2.rgba(MC.grass, 0.55), P2.rgba(MC.grassDeep, 0.3));

    // -- the port city: stone quays on the mainland inside the inlet, the canal cut running north
    torn(blob(54, -8, 32, 25, 2.5), P2.rgba(MC.stone, 0.9), P2.rgba(MC.stoneDeep, 0.45));
    torn(blob(56, -10, 24, 17, 2), P2.rgba(P2.mix(MC.stone, MC.sand, 0.4), 0.45), P2.rgba(MC.stoneDeep, 0.2));
    // the harbour water: the inlet itself — one channel of sea running up the quays to the canal mouth
    torn(poly([[34, 12], [38, 7], [46, 6], [54, 8], [60, 12], [58, 16], [50, 17], [42, 17], [36, 15]]),
      P2.rgba(MC.sea, 0.95), P2.rgba(MC.seaDeep, 0.4));
    // the canal: a straight water cut north from the bay
    torn(poly([[42, 8], [46, 8], [48, -30], [44, -30]]), P2.rgba(P2.mix(MC.sea, MC.ink, 0.15), 0.9), P2.rgba(MC.seaDeep, 0.4));

    // -- the volcano cape E: dark rock rising straight off the mainland's eastern shoulder, ash-grey slopes
    torn(blob(122, -2, 17, 19, 2.5), P2.rgba('#5d5348', 0.95), P2.rgba('#3e382f', 0.5));
    torn(blob(122, -4, 11, 12, 2), P2.rgba('#6e6154', 0.4), P2.rgba('#4a443a', 0.3));
    // -- the roads: dusty cart tracks tying every region into one continuous settled countryside — the port
    //    west gate to the ice margin, the port east gate to the desert, the valley mouth down from the train,
    //    and the cape road round the inlet to the volcano
    const track = (pts) => {
      line(pts, 1.0, P2.rgba(P2.mix(MC.sandDeep, MC.ink, 0.12), 0.42));
      line(pts, 0.5, P2.rgba(MC.sand, 0.55));
      line(pts.map(([x, z]) => [x, z - 0.45]), 0.3, P2.rgba(P2.mix(MC.sand, '#ffffff', 0.35), 0.3));
    };
    track([[-92, -54], [-84, -50], [-66, -44], [-48, -38], [-30, -30], [-14, -22], [2, -14], [20, -8], [38, -4]]);   // ice margin to the west gate
    track([[38, -4], [34, -8], [22, -14], [8, -24], [-2, -34], [-8, -48]]);                                       // the valley mouth junction
    track([[60, -10], [74, -20], [86, -30], [96, -42], [102, -52]]);                                              // the east gate to the desert
    track([[62, -4], [74, 4], [86, 12], [98, 20], [108, 16], [114, 8]]);                                          // round the inlet to the cape
    for (const r of ROADS_EXT) track(r);                                                                          // the world-fill extensions
    // field patches and hedgerow lines along the west road: a farmed plain, not empty grass
    for (const [fx, fz, fw, fh, tone] of [[-56, -26, 16, 8, 0], [-34, -18, 13, 7, 1], [-8, -4, 15, 8, 0], [12, -2, 12, 7, 1], [-74, -34, 12, 6, 1], [4, -26, 12, 6, 0]]) {
      torn(blob(fx, fz, fw / 2, fh / 2, 1.2, 12), P2.rgba(tone ? MC.meadow : P2.mix(MC.meadow, MC.sand, 0.35), 0.4), P2.rgba(MC.grassDeep, 0.25));
      line([[fx - fw / 2, fz + fh / 2], [fx + fw / 2, fz + fh / 2 - 1]], 0.3, P2.rgba(MC.grassDeep, 0.3));
    }

    // -- storm water SE: colder darker sea with hard whitecaps, feathered into the shelf
    torn(poly([[66, 74], [68, 50], [76, 42], [90, 38], [110, 40], [126, 44], [140, 42], [140, 74]]),
      P2.rgba(P2.mix(MC.seaDeep, MC.ink, 0.3), 0.3), P2.rgba(MC.seaDeep, 0.2));
    torn(poly([[72, 74], [74, 54], [84, 48], [98, 46], [116, 50], [130, 52], [140, 50], [140, 74]]),
      P2.rgba(P2.mix(MC.seaDeep, MC.ink, 0.25), 0.14), P2.rgba(MC.seaDeep, 0.1));

    // -- sea texture everywhere water: swell lines, foam shoals, the golden sun-road from the west
    for (let k = 0; k < 10; k++) {
      const z0 = -30 + k * 10 + rnd() * 3, pts = [];
      for (let i = 0; i <= 22; i++) { const x = -138 + i * 13; pts.push([x, z0 + Math.sin(x * 0.045 + k * 1.7) * 2.4]); }
      line(pts, 0.45, P2.rgba(MC.seaLight, 0.08));
    }
    for (const [z0, w, a] of [[-20, 7, 0.13], [-4, 6, 0.15], [12, 5, 0.15], [28, 4.5, 0.13], [44, 4, 0.1]]) {
      const fx = (z) => -100 + (z - z0) * 0.2 + Math.sin(z * 0.05) * 2;
      // sun glitter, not a wash: short broken gold dashes drifting down the lane, dense near the middle
      for (let z = z0 + 0.5; z < z0 + 16; z += 0.55 + rnd() * 0.5) {
        const x = fx(z) + (rnd() - 0.5) * w;
        const spread = 1 - Math.abs(x - fx(z)) / (w * 0.75);
        if (spread < 0.15 || rnd() > spread) continue;
        const l = (0.35 + rnd() * 0.9) * ppu;
        g.strokeStyle = P2.rgba(MC.gold, a * (0.5 + spread * 0.8));
        g.lineWidth = (0.06 + rnd() * 0.05) * ppu; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X(x - l * 0.5 / ppu), Z(z)); g.lineTo(X(x + l * 0.5 / ppu), Z(z + (rnd() - 0.5) * 0.3)); g.stroke();
      }
    }
    drifts((x, y) => {
      const l = (0.5 + rnd() * 1.5) * ppu, a = -0.1 + (rnd() - 0.5) * 0.4;
      g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.quadraticCurveTo(x, y - 0.1 * ppu, x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke();
    }, { n: 2400, inside: 0.4, outside: 0.02, threshold: 0.66 });
    drifts((x, y) => {
      g.fillStyle = rnd() < 0.6 ? P2.rgba(MC.foam, 0.28) : P2.rgba(P2.mix(MC.seaDeep, MC.ink, 0.4), 0.18);
      g.beginPath(); g.ellipse(x, y, (0.07 + rnd() * 0.12) * ppu, (0.035 + rnd() * 0.05) * ppu, rnd() * 3, 0, 7); g.fill();
    }, { n: 1400, inside: 0.22, outside: 0.02, threshold: 0.74 });
  });
}
