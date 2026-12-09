/**
 * Viega ProPress copper fitting data, in inches.
 * Source: Viega "SM-PP 0926 ProPress Systems" submittal, Dimensional Documents
 * (Models 2916 / 2926 / 2915 / 2916.3 / 2915.2 / 2918) and the ProPress Minimum Insertion Depth chart.
 * Always confirm against the current Viega literature.
 *
 * Definitions used here:
 *  - A  = distance from the fitting center line to the tube stop on that port (the "take-off").
 *  - L  = distance from the center line to the end of the fitting on that port.
 *  - Elbows, reducing elbows and tees: take-off = A for the port the pipe goes into.
 *  - Coupling: A is the gap between the two tube ends, so each end takes off A / 2.
 *  - Reducer: A is the gap between the tube ends. The center is taken as the middle of the reducer's
 *    length, so the take-offs are A/2 +/- half the difference of the two insertion depths.
 *  - Six tees (77377, 77387, 77402, 77412, 77432, 77437) are printed with an alternate drawing where A and A1
 *    are not the stop distance, and tee 79660 lists an A1 that disagrees with its own L. For those ports the
 *    take-off is L minus the insertion depth, which places the pipe end exactly at the insertion mark.
 * Cross-check from the same tables: for every standard port, L - A is within about 0.05" of the insertion depth.
 */
import { REDUCERS, TEES } from './propressTables';

export type SizeId = '1/2' | '3/4' | '1' | '1-1/4' | '1-1/2' | '2';
export type KindId = 'elbow90' | 'elbow45' | 'coupling' | 'elbow90red' | 'reducer' | 'teeRun' | 'teeBranch';

export const SIZES: { id: SizeId; label: string; insertion: number }[] = [
  { id: '1/2', label: '1/2"', insertion: 0.75 },
  { id: '3/4', label: '3/4"', insertion: 0.875 },
  { id: '1', label: '1"', insertion: 0.875 },
  { id: '1-1/4', label: '1-1/4"', insertion: 1 },
  { id: '1-1/2', label: '1-1/2"', insertion: 1.4375 },
  { id: '2', label: '2"', insertion: 1.5625 },
];

export const KINDS: { id: KindId; label: string }[] = [
  { id: 'elbow90', label: '90° elbow' },
  { id: 'elbow45', label: '45° elbow' },
  { id: 'coupling', label: 'Coupling' },
  { id: 'elbow90red', label: 'Reducing 90° elbow' },
  { id: 'reducer', label: 'Reducer' },
  { id: 'teeRun', label: 'Tee, pipe in the run' },
  { id: 'teeBranch', label: 'Tee, pipe in the branch' },
];

const A = {
  elbow90: { '1/2': 0.75, '3/4': 0.76, '1': 1.28, '1-1/4': 1.28, '1-1/2': 1.29, '2': 2.16 },
  elbow45: { '1/2': 0.3, '3/4': 0.36, '1': 0.47, '1-1/4': 0.58, '1-1/2': 0.65, '2': 0.86 },
  coupling: { '1/2': 0.12, '3/4': 0.2, '1': 0.16, '1-1/4': 0.14, '1-1/2': 0.14, '2': 0.14 },
} as const;

/** Overall length of the coupling, with or without a stop (Models 2915 and 2915.3). */
export const COUPLING_L = { '1/2': 1.61, '3/4': 2.01, '1': 1.97, '1-1/4': 2.2, '1-1/2': 2.99, '2': 3.31 } as const;

/** Model 2916.3: sizes are [end 1, end 2] with matching A and L. */
export const REDUCING_ELBOWS = [
  { part: '77325', sizes: ['3/4', '1/2'] as [SizeId, SizeId], a: [0.91, 0.94], l: [1.81, 1.69] },
  { part: '77330', sizes: ['1', '3/4'] as [SizeId, SizeId], a: [1.2, 1.3], l: [2.11, 2.21] },
];

export interface Variant {
  id: string;
  label: string;
  /** Deduct this from the center-to-center distance for this end. */
  takeoff: number;
  /** Size shown on the other end/port of the fitting, for the diagram. */
  other?: string;
  note?: string;
}

export function insertionDepth(size: SizeId): number {
  return SIZES.find((s) => s.id === size)!.insertion;
}

export function sizeLabel(size: SizeId): string {
  return SIZES.find((s) => s.id === size)!.label;
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Take-off for one tee port. The printed A is used when it agrees with the insertion-depth chart
 * (socket depth L - A within 0.07" of the insertion depth). Otherwise, such as the alternate-drawing run ends
 * and one value in the table that disagrees with its own overall length, use L minus the insertion depth.
 */
export function teePortTakeoff(row: { sizes: SizeId[]; a: number[]; l: number[] }, k: number) {
  const ins = insertionDepth(row.sizes[k]);
  const consistent = Math.abs(row.l[k] - row.a[k] - ins) <= 0.07;
  return { takeoff: r3(consistent ? row.a[k] : row.l[k] - ins), derived: !consistent };
}

export function variantsFor(kind: KindId, size: SizeId): Variant[] {
  const out: Variant[] = [];
  switch (kind) {
    case 'elbow90':
    case 'elbow45':
      out.push({ id: 'std', label: 'Standard', takeoff: A[kind][size] });
      break;
    case 'coupling':
      out.push({ id: 'stop', label: 'Center stop (standard)', takeoff: r3(A.coupling[size] / 2) });
      // No stop: the pipe slides, so use the widest gap that still lets both pipes reach their insertion marks.
      out.push({
        id: 'slip',
        label: 'Slip coupling, no stop (repairs)',
        takeoff: r3((COUPLING_L[size] - 2 * insertionDepth(size)) / 2),
        note: 'A slip coupling has no stop. For a repair, measure the real gap and make sure each pipe reaches its mark.',
      });
      break;
    case 'elbow90red':
      for (const row of REDUCING_ELBOWS) {
        row.sizes.forEach((s, i) => {
          if (s === size) {
            const o = row.sizes[1 - i];
            out.push({ id: `${row.part}-${i}`, label: `${sizeLabel(row.sizes[0])} x ${sizeLabel(row.sizes[1])}, pipe in the ${sizeLabel(s)} end`, takeoff: row.a[i], other: sizeLabel(o) });
          }
        });
      }
      break;
    case 'reducer':
      for (const row of REDUCERS) {
        const ends: [SizeId, SizeId] = [row.big, row.small];
        ends.forEach((s, i) => {
          if (s !== size) return;
          const o = ends[1 - i];
          const take = row.a / 2 + (insertionDepth(o) - insertionDepth(s)) / 2;
          out.push({
            id: `${row.part}-${i}`,
            label: `${sizeLabel(row.big)} x ${sizeLabel(row.small)}, pipe in the ${sizeLabel(s)} end`,
            takeoff: r3(take),
            other: sizeLabel(o),
            note: 'Measured from the middle of the reducer.',
          });
        });
      }
      break;
    case 'teeRun':
    case 'teeBranch': {
      const seen = new Set<string>();
      for (const row of TEES) {
        const ports = kind === 'teeRun' ? [0, 1] : [2];
        for (const k of ports) {
          if (row.sizes[k] !== size) continue;
          const { takeoff, derived } = teePortTakeoff(row, k);
          const label = `${row.sizes.map(sizeLabel).join(' x ')}`;
          const key = `${label}|${takeoff}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({
            id: `${row.part}-${k}`,
            label,
            takeoff,
            other: sizeLabel(row.sizes[kind === 'teeRun' ? 2 : 0]),
            note: derived ? 'This port\'s take-off is worked out from the fitting\'s overall length, so confirm it on the fitting.' : undefined,
          });
        }
      }
      break;
    }
  }
  return out;
}

/** Fitting kinds that have a port matching this pipe size. */
export function kindsFor(size: SizeId): { id: KindId; label: string }[] {
  return KINDS.filter((k) => variantsFor(k.id, size).length > 0);
}

/** Kept for the simple fittings: the single take-off for an elbow or coupling. */
export function fittingTakeoff(kind: KindId, size: SizeId): number {
  return variantsFor(kind, size)[0].takeoff;
}
