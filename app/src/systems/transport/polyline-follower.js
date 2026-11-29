const PI = Math.PI;

export function follower(pts, { speed = 1, pause = 1.5, u0 = 0 } = {}) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az) || 0.001;
    segs.push({ ax, az, bx, bz, len, start: total });
    total += len;
  }
  const st = { s: u0 * total, dir: 1, wait: 0, moving: true, total };
  function at(s) {
    s = Math.max(0, Math.min(total, s));
    let seg = segs[segs.length - 1];
    for (const sg of segs) { if (s >= sg.start && s <= sg.start + sg.len) { seg = sg; break; } }
    const u = (s - seg.start) / seg.len;
    return {
      x: seg.ax + (seg.bx - seg.ax) * u, z: seg.az + (seg.bz - seg.az) * u,
      dx: (seg.bx - seg.ax) / seg.len, dz: (seg.bz - seg.az) / seg.len,
    };
  }
  return {
    st,
    advance(dt) {
      if (st.wait > 0) { st.wait -= dt; st.moving = false; return; }
      st.moving = true;
      st.s += speed * dt * st.dir;
      if (st.s >= total) { st.s = total; st.dir = -1; st.wait = pause; }
      else if (st.s <= 0) { st.s = 0; st.dir = 1; st.wait = pause; }
    },
    pose() {
      const p = at(st.s);
      const dirSign = st.dir;   // facing travel direction: flip the tangent when running backward along the line
      return { x: p.x, z: p.z, yaw: Math.atan2(p.dx * dirSign, p.dz * dirSign) - PI / 2, moving: st.moving };
    },
  };
}
