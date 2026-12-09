import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type UnitSystem = 'imperial' | 'metric';
export type ThemeChoice = 'auto' | 'dark' | 'light';

const PREFIX = 'diwhy.';

function read(key: string): string | null {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(PREFIX + key, value); } catch { /* storage unavailable: keep working in memory */ }
}

/** Raw storage for data a screen manages itself (such as saved plans). Writing says whether the device accepted it. */
export function readStore(key: string): string | null { return read(key); }
export function writeStore(key: string, value: string): boolean {
  try { localStorage.setItem(PREFIX + key, value); return true; } catch { return false; }
}

interface Settings {
  units: UnitSystem;
  setUnits: (u: UnitSystem) => void;
  theme: ThemeChoice;
  setTheme: (t: ThemeChoice) => void;
  metric: boolean;
}

const Ctx = createContext<Settings | null>(null);

function systemTheme(): 'dark' | 'light' {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [units, setUnitsState] = useState<UnitSystem>(() => (read('units') === 'metric' ? 'metric' : 'imperial'));
  const [theme, setThemeState] = useState<ThemeChoice>(() => {
    const t = read('theme');
    return t === 'dark' || t === 'light' ? t : 'auto';
  });
  const [system, setSystem] = useState<'dark' | 'light'>(systemTheme);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!mq) return;
    const on = () => setSystem(mq.matches ? 'light' : 'dark');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'auto' ? system : theme;
  }, [theme, system]);

  const setUnits = useCallback((u: UnitSystem) => { setUnitsState(u); write('units', u); }, []);
  const setTheme = useCallback((t: ThemeChoice) => { setThemeState(t); write('theme', t); }, []);

  const value = useMemo(
    () => ({ units, setUnits, theme, setTheme, metric: units === 'metric' }),
    [units, setUnits, theme, setTheme],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): Settings {
  const v = useContext(Ctx);
  if (!v) throw new Error('SettingsProvider missing');
  return v;
}

/**
 * useState that remembers its value on the device between launches. Values are stored as JSON under a key that the
 * caller makes unique per calculator and unit system. Nothing leaves the device.
 */
type Widen<T> = T extends string ? string : T extends number ? number : T extends boolean ? boolean : never;

export function usePersisted<T extends string | number | boolean>(key: string, initial: T): [Widen<T>, (v: Widen<T>) => void] {
  type V = Widen<T>;
  const [value, setValue] = useState<V>(() => {
    const raw = read(key);
    if (raw === null) return initial as unknown as V;
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === typeof initial ? (parsed as V) : (initial as unknown as V);
    } catch { return initial as unknown as V; }
  });
  const set = useCallback((v: V) => { setValue(v); write(key, JSON.stringify(v)); }, [key]);
  return [value, set];
}
