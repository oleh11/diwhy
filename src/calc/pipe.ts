export interface FittingEnd {
  /** Fitting center-to-end dimension, inches (from the manufacturer spec sheet). */
  centerToEnd: number;
  /** How far the pipe goes into the fitting, inches (stab / insertion depth). */
  insertion: number;
}

/** Take-off: the length of the fitting that counts toward the run. */
export function takeoff(end: FittingEnd): number {
  return end.centerToEnd - end.insertion;
}

/**
 * Cut length of a pipe between two fittings.
 * centerToCenter: distance between the fitting centers.
 * Cut = centerToCenter - takeoff(A) - takeoff(B).
 * The amount to deduct is what you "cut shorter" than the center-to-center run.
 */
export function pipeCutLength(centerToCenter: number, a: FittingEnd, b: FittingEnd) {
  const deduction = takeoff(a) + takeoff(b);
  return { cut: centerToCenter - deduction, deduction };
}

/** Pipe needed when you measure end-to-end of the fittings (face to face). */
export function pipeCutFromFaceToFace(faceToFace: number, a: FittingEnd, b: FittingEnd) {
  // Pipe enters each fitting by its insertion depth.
  return { cut: faceToFace + a.insertion + b.insertion, addition: a.insertion + b.insertion };
}
