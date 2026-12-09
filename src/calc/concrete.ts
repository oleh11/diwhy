/** Yield in cubic feet of mixed concrete per bag, by bag weight in lb. */
export const BAG_YIELD_CUFT: Record<number, number> = { 40: 0.3, 60: 0.45, 80: 0.6 };

export interface ConcreteInput {
  lengthFt: number;
  widthFt: number;
  thicknessIn: number;
  /** Extra for spillage and uneven subgrade, percent. */
  wastePct: number;
}

export function concreteNeeded(i: ConcreteInput) {
  const cuFt = i.lengthFt * i.widthFt * (i.thicknessIn / 12);
  const cuFtWaste = cuFt * (1 + i.wastePct / 100);
  const cuYd = cuFtWaste / 27;
  const bags = (lb: number) => Math.ceil(cuFtWaste / BAG_YIELD_CUFT[lb]);
  return { cuFt, cuFtWaste, cuYd, bags40: bags(40), bags60: bags(60), bags80: bags(80) };
}
