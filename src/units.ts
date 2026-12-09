/** Unit conversion and formatting. Calculators work in feet, inches, gallons and cubic yards internally. */
import { formatInches } from './calc/inches';

export const FT_PER_M = 3.280839895;
export const MM_PER_IN = 25.4;
export const L_PER_GAL = 3.785411784;
export const M3_PER_CUFT = 0.0283168466;
export const M3_PER_CUYD = 0.764554858;
export const M2_PER_SQFT = 0.09290304;
export const KG_PER_LB = 0.45359237;
export const M3_PER_BOARD_FOOT = 0.00235974;

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

/** A length typed by the user (ft, or m when metric) as feet. */
export const toFt = (v: number, metric: boolean) => (metric ? v * FT_PER_M : v);

/** Feet for display: "12.5 ft" or "3.81 m". */
export function fmtFt(ft: number, metric: boolean, digits = 2): string {
  return metric ? `${trim(ft / FT_PER_M, digits)} m` : `${trim(ft, digits)} ft`;
}

/** Inches for display: a tape-measure fraction, or millimetres. */
export function fmtIn(inches: number, metric: boolean, denom = 16): string {
  return metric ? `${trim(inches * MM_PER_IN, 1)} mm` : formatInches(inches, denom);
}

/** Short size label such as a thickness: "4 in" or "100 mm" (rounded to the nearest 5 mm). */
export function sizeIn(inches: number, metric: boolean): string {
  if (!metric) return `${trim(inches, 3)} in`;
  return `${Math.round((inches * MM_PER_IN) / 5) * 5} mm`;
}

export function fmtGal(gal: number, metric: boolean, digits = 2): string {
  return metric ? `${trim(gal * L_PER_GAL, 1)} L` : `${trim(gal, digits)} gal`;
}

export function fmtCuYd(cuYd: number, metric: boolean): string {
  return metric ? `${(cuYd * M3_PER_CUYD).toFixed(2)} m³` : `${cuYd.toFixed(2)} cu yd`;
}

export function fmtCuFt(cuFt: number, metric: boolean): string {
  return metric ? `${(cuFt * M3_PER_CUFT).toFixed(2)} m³` : `${cuFt.toFixed(1)} cu ft`;
}

export function fmtSqFt(sqft: number, metric: boolean): string {
  return metric ? `${(sqft * M2_PER_SQFT).toFixed(1)} m²` : `${sqft.toFixed(1)} sq ft`;
}

/**
 * A length typed in inches (fractions allowed) or, when metric, in millimetres. Returns inches, or null if invalid.
 * parse is passed in to avoid a circular import with the fraction parser.
 */
export function parseLen(input: string, metric: boolean, parseInches: (s: string) => number | null): number | null {
  if (metric) {
    const v = Number(input.trim().replace(',', '.'));
    return Number.isFinite(v) && input.trim() !== '' ? v / MM_PER_IN : null;
  }
  return parseInches(input);
}
