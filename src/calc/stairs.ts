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
