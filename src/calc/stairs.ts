/** US residential code (IRC R311.7.5) limits: riser at most 7-3/4 in, tread at least 10 in. Local code may differ. */
export const MAX_RISER_IN = 7.75;
export const MIN_TREAD_IN = 10;

export interface StairInput {
  /** Floor-to-floor height, inches. */
  totalRiseIn: number;
  /** The riser height you would like, inches; the real one is evened out. */
  targetRiserIn: number;
  treadIn: number;
}

export function stairsNeeded(i: StairInput) {
  const risers = Math.max(1, Math.round(i.totalRiseIn / i.targetRiserIn));
  const riser = i.totalRiseIn / risers;
  // The top step is the floor above, so there is one less tread than risers.
  const treads = risers - 1;
  const runIn = treads * i.treadIn;
  const stringerIn = Math.hypot(i.totalRiseIn, runIn);
  const angleDeg = (Math.atan2(riser, i.treadIn) * 180) / Math.PI;
  const comfort = 2 * riser + i.treadIn; // common rule of thumb: 24 to 25 in
  return {
    risers, treads, riser, runIn, stringerIn, angleDeg, comfort,
    riserOk: riser <= MAX_RISER_IN + 1e-9,
    treadOk: i.treadIn >= MIN_TREAD_IN - 1e-9,
    comfortOk: comfort >= 24 - 1e-9 && comfort <= 25.5 + 1e-9,
  };
}

/** A 2x12 is 11-1/4 in wide; keep at least 3-1/2 in of wood under the notches (the "throat"). */
export const MIN_THROAT_IN = 3.5;

export interface StringerInput extends StairInput {
  /** Thickness of the tread boards; the bottom riser is cut shorter by this much. */
  thicknessIn: number;
  /** Width of the stringer board. */
  boardWidthIn: number;
}

/**
 * The shape of one stringer, in inches with the lower floor at y = 0 and y pointing up. Notch levels are
 * the tread surfaces minus the tread thickness, so the bottom riser is cut short and every finished riser comes
 * out even.
 */
export function stringerLayout(i: StringerInput) {
  const s = stairsNeeded(i);
  const { risers: n, riser } = s;
  const tread = i.treadIn, t = i.thicknessIn;
  const hyp = Math.hypot(riser, tread);
  const level = (k: number) => k * riser - t;
  const notch: [number, number][] = [[0, 0]];
  for (let k = 1; k <= n; k++) {
    notch.push([(k - 1) * tread, level(k)]);
    if (k < n) notch.push([k * tread, level(k)]);
  }
  const run = (n - 1) * tread;
  const topY = level(n);

  const throat = i.boardWidthIn - (riser * tread) / hyp;
  // The lower edge of the board runs parallel to the slope, `throat` below the inner corners of the notches.
  const ax = tread, ay = level(1);
  const bx = ax + (riser / hyp) * throat, by = ay - (tread / hyp) * throat;
  const s0 = ((0 - by) * hyp) / riser;
  const footX = bx + (s0 * tread) / hyp;
  const s1 = ((run - bx) * hyp) / tread;
  const topBottomY = by + (s1 * riser) / hyp;
  const poly: [number, number][] = [...notch, [run, topBottomY], [footX, 0]];

  const proj = poly.map(([x, y]) => (x * tread + y * riser) / hyp);
  const boardLenIn = Math.max(...proj) - Math.min(...proj);
  const stockFt = Math.ceil(boardLenIn / 12 / 2 - 1e-9) * 2;
  return {
    ...s, treadIn: tread, hyp, firstRiser: riser - t, thicknessIn: t, throat, throatOk: throat >= MIN_THROAT_IN - 1e-9,
    notch, poly, run, topY, footX, topBottomY, boardLenIn, stockFt,
    plumbAngleDeg: 90 - s.angleDeg,
  };
}
