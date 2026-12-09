export type Metal = 'copper' | 'aluminum';

export interface Gauge {
  label: string;
  /** Numeric AWG: 14, 12 ... 1, then 0, -1, -2, -3 for 1/0..4/0 */
  awg: number;
}

export const GAUGES: Gauge[] = [
  { label: '14 AWG', awg: 14 }, { label: '12 AWG', awg: 12 }, { label: '10 AWG', awg: 10 },
  { label: '8 AWG', awg: 8 }, { label: '6 AWG', awg: 6 }, { label: '4 AWG', awg: 4 },
  { label: '3 AWG', awg: 3 }, { label: '2 AWG', awg: 2 }, { label: '1 AWG', awg: 1 },
  { label: '1/0 AWG', awg: 0 }, { label: '2/0 AWG', awg: -1 }, { label: '3/0 AWG', awg: -2 },
  { label: '4/0 AWG', awg: -3 },
];

/** NEC 310.16, 75 C column, conductors in raceway or cable. Aluminum starts at 12 AWG. */
const AMPACITY_75C: Record<Metal, Record<number, number>> = {
  copper: { 14: 20, 12: 25, 10: 35, 8: 50, 6: 65, 4: 85, 3: 100, 2: 115, 1: 130, 0: 150, [-1]: 175, [-2]: 200, [-3]: 230 },
  aluminum: { 12: 20, 10: 30, 8: 40, 6: 50, 4: 65, 3: 75, 2: 90, 1: 100, 0: 120, [-1]: 135, [-2]: 155, [-3]: 180 },
};

/**
 * NEC 240.4(D): overcurrent protection for small conductors is capped regardless of table ampacity.
 * 14 Cu / 12 Al: 15 A. 12 Cu / 10 Al: 20 A. 10 Cu / 8 Al: 30 A.
 */
const SMALL_CONDUCTOR_BREAKER_MAX: Record<Metal, Record<number, number>> = {
  copper: { 14: 15, 12: 20, 10: 30 },
  aluminum: { 12: 15, 10: 20, 8: 30 },
};

const RESISTIVITY_20C = { copper: 1.724e-8, aluminum: 2.82e-8 }; // ohm-metres
const TEMP_COEFF = { copper: 0.00393, aluminum: 0.00403 };

/** Conductor diameter in mm (ASTM B258 definition; 0/00/000/0000 are awg 0,-1,-2,-3). */
export function diameterMm(awg: number): number {
  return 0.127 * Math.pow(92, (36 - awg) / 39);
}

/** Resistance in ohms per 1000 ft at the given conductor temperature (C). */
export function ohmsPer1000ft(awg: number, metal: Metal, tempC = 75): number {
  const d = diameterMm(awg) / 1000; // m
  const area = Math.PI * (d / 2) ** 2;
  const rho = RESISTIVITY_20C[metal] * (1 + TEMP_COEFF[metal] * (tempC - 20));
  return (rho / area) * 304.8; // ohm per 1000 ft = ohm/m * 304.8 m
}

export interface WireInput {
  amps: number;
  volts: number;
  /** One-way distance from source to load, feet. */
  distanceFt: number;
  /** Max acceptable voltage drop as a percent, e.g. 3. */
  maxDropPct: number;
  metal: Metal;
  /** Continuous load (3 h+): size the wire for 125% of the load current. */
  continuous: boolean;
}

export interface WireRow {
  gauge: Gauge;
  dropVolts: number;
  dropPct: number;
  /** NEC 310.16 table value at 75 C. */
  ampacity: number | null;
  /** The most the circuit may carry: the table value, or the 240.4(D) breaker cap for small wire. */
  usable: number;
  okDrop: boolean;
  okAmpacity: boolean;
}

export function evaluateWire(input: WireInput): { rows: WireRow[]; recommended: WireRow | null } {
  const designAmps = input.amps * (input.continuous ? 1.25 : 1);
  const rows: WireRow[] = [];
  for (const g of GAUGES) {
    const ampacity = AMPACITY_75C[input.metal][g.awg] ?? null;
    if (ampacity === null) continue;
    // Round trip: current flows out and back, so 2x the one-way distance.
    const dropVolts = (2 * input.distanceFt * input.amps * ohmsPer1000ft(g.awg, input.metal)) / 1000;
    const dropPct = (dropVolts / input.volts) * 100;
    const cap = SMALL_CONDUCTOR_BREAKER_MAX[input.metal][g.awg];
    const usable = cap !== undefined ? Math.min(ampacity, cap) : ampacity;
    rows.push({
      gauge: g,
      usable,
      dropVolts,
      dropPct,
      ampacity,
      okDrop: dropPct <= input.maxDropPct,
      okAmpacity: usable >= designAmps,
    });
  }
  const recommended = rows.find((r) => r.okDrop && r.okAmpacity) ?? null;
  return { rows, recommended };
}
