/** Parse "1 3/8", "3/4", "1.375", "1-3/8" (inches) into a number. Returns null if invalid. */
export function parseInches(input: string): number | null {
  const s = input.trim().replace(/"/g, '').replace(/-/g, ' ');
  if (!s) return null;
  const parts = s.split(/\s+/);
  let total = 0;
  for (const p of parts) {
    if (p.includes('/')) {
      const [n, d] = p.split('/').map(Number);
      if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
      total += n / d;
    } else {
      const v = Number(p);
      if (!Number.isFinite(v)) return null;
      total += v;
    }
  }
  return total;
}

/** Format inches as a tape-measure fraction, rounded to the nearest 1/16. */
export function formatInches(value: number, denom = 16): string {
  const neg = value < 0;
  const v = Math.abs(value);
  let whole = Math.floor(v);
  let num = Math.round((v - whole) * denom);
  if (num === denom) { whole += 1; num = 0; }
  let d = denom;
  while (num > 0 && num % 2 === 0) { num /= 2; d /= 2; }
  const frac = num > 0 ? `${num}/${d}` : '';
  const body = whole > 0 ? (frac ? `${whole} ${frac}` : `${whole}`) : (frac || '0');
  return `${neg ? '-' : ''}${body}"`;
}
