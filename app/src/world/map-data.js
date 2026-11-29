// Shared immutable coordinate data; independent of rendering.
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
