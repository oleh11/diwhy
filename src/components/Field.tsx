interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
}

/** Labelled numeric input, for measurements only the user knows. */
export default function Field({ label, value, onChange }: FieldProps) {
  return (
    <div>
      <label>{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" />
    </div>
  );
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}

/** Labelled dropdown, for anything the app can offer as a list. */
export function SelectField<T extends string>({ label, value, onChange, options }: SelectProps<T>) {
  return (
    <div>
      <label>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export function nums(...values: number[]): { value: number; label: string }[] {
  return values.map((v) => ({ value: v, label: String(v) }));
}

export function num(s: string): number {
  return Number(s.trim());
}

export function allPositive(...n: number[]): boolean {
  return n.every((v) => Number.isFinite(v) && v > 0);
}
