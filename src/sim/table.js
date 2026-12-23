// Table geometry in metres. The origin is the centre of the cloth, x runs along the length, y is up, z across.
export const SPECS = {
  pool: { L: 2.54, W: 1.27, R: 0.028575, corner: 0.0655, side: 0.069, cornerIn: 0.012, sideIn: 0.042, head: -0.635, foot: 0.635 },
  snooker: { L: 2.84, W: 1.42, R: 0.0258, corner: 0.0545, side: 0.0575, cornerIn: 0.012, sideIn: 0.038, head: -0.84, foot: 0.92 },
};

/** Builds cushions (segments with an inward normal), jaw points and pockets for one table spec. */
export function buildTable(kind = "pool") {
  const S = SPECS[kind], { L, W, R } = S, hx = L / 2, hz = W / 2;
  const cg = S.corner * 1.36, sg = S.side * 0.98; // where the straight cushions stop: along the rail from the corner / the middle
  const pockets = [
    [-hx - S.cornerIn, -hz - S.cornerIn, S.corner], [0, -hz - S.sideIn, S.side], [hx + S.cornerIn, -hz - S.cornerIn, S.corner],
    [-hx - S.cornerIn, hz + S.cornerIn, S.corner], [0, hz + S.sideIn, S.side], [hx + S.cornerIn, hz + S.cornerIn, S.corner],
  ].map(([x, z, r], i) => ({ i, x, z, r, corner: i % 3 !== 1 }));
  const segs = [], points = [];
  const add = (x1, z1, x2, z2, nx, nz, jaw) => segs.push({ x1, z1, x2, z2, nx, nz, len: Math.hypot(x2 - x1, z2 - z1), tx: (x2 - x1) / Math.hypot(x2 - x1, z2 - z1), tz: (z2 - z1) / Math.hypot(x2 - x1, z2 - z1), jaw: !!jaw });
  const jaw = (x, z, dx, dz, inx, inz) => { // short angled facing behind each cushion nose
    const l = Math.hypot(dx, dz), tx = dx / l, tz = dz / l, D = 0.075; let nx = -tz, nz = tx; if (nx * inx + nz * inz < 0) { nx = -nx; nz = -nz; }
    add(x, z, x + tx * D, z + tz * D, nx, nz, true); points.push({ x, z });
  };
  for (const s of [-1, 1]) {
    add(-hx + cg, s * hz, -sg, s * hz, 0, -s); add(sg, s * hz, hx - cg, s * hz, 0, -s); // long rails, two halves
    add(s * hx, -hz + cg, s * hx, hz - cg, -s, 0); // short rails
    for (const e of [-1, 1]) {
      jaw(e * (hx - cg), s * hz, e * 1, s * 1.18, e, -s); jaw(e * sg, s * hz, -e * 0.3, s * 1, -e, 0);
      jaw(s * hx, e * (hz - cg), s * 1.18, e * 1, -s, e);
    }
  }
  return { kind, ...S, hx, hz, cg, sg, pockets, segs, points };
}
