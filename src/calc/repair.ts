import { COUPLING_L, SizeId, insertionDepth } from '../data/propress';

/**
 * Replacing a cut-out section of fixed pipe with a new piece and two slip couplings (no center stop).
 * Each joint leaves a small gap g between the old pipe and the new piece. A slip coupling of length L still holds
 * both pipes to their minimum insertion depth as long as g <= L - 2 * insertion.
 *
 *   gap measured between the cut pipe ends:  G = piece + g1 + g2
 *   longest piece:   g = 0 at both joints            -> piece = G
 *   shortest piece:  g = L - 2*ins at both joints    -> piece = G - 2*(L - 2*ins)
 *   recommended:     half of the allowed gap at each -> piece = G - (L - 2*ins)
 *
 * If G itself is no more than L - 2*ins, one slip coupling bridges the gap and no new piece is needed.
 */
export function repairPiece(size: SizeId, gapIn: number) {
  const ins = insertionDepth(size);
  const maxJointGap = COUPLING_L[size] - 2 * ins;
  if (gapIn <= maxJointGap) {
    return { singleCoupling: true as const, maxJointGap, insertion: ins };
  }
  const recommended = gapIn - maxJointGap;
  return {
    singleCoupling: false as const,
    maxJointGap,
    insertion: ins,
    recommended,
    longest: gapIn,
    shortest: gapIn - 2 * maxJointGap,
    jointGap: maxJointGap / 2,
  };
}
