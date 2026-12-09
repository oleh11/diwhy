import { useEffect, useState, type ReactElement } from 'react';
import { App as CapApp } from '@capacitor/app';
import PipeCalc from './components/PipeCalc';
import WireCalc from './components/WireCalc';
import PipePlanCalc from './components/PipePlanCalc';
import RepairCalc from './components/RepairCalc';
import PaintCalc from './components/PaintCalc';
import ConcreteCalc from './components/ConcreteCalc';
import TileCalc from './components/TileCalc';
import StairsCalc from './components/StairsCalc';
import LumberCalc from './components/LumberCalc';
import DrywallCalc from './components/DrywallCalc';
import DeckCalc from './components/DeckCalc';
import FenceCalc from './components/FenceCalc';
import PatioCalc from './components/PatioCalc';
import { SelectField } from './components/Field';
import { useSettings, usePersisted, type ThemeChoice, type UnitSystem } from './settings';

interface Tool { id: string; label: string; view: ReactElement }
interface Category { id: string; label: string; tools: Tool[] }

const CATEGORIES: Category[] = [
  { id: 'plumbing', label: 'Plumbing', tools: [
    { id: 'pipe', label: 'Pipe cut', view: <PipeCalc /> },
    { id: 'repair', label: 'Pipe repair', view: <RepairCalc /> },
    { id: 'plan', label: 'Pipe plan', view: <PipePlanCalc /> },
  ] },
  { id: 'electrical', label: 'Electrical', tools: [
    { id: 'wire', label: 'Wire gauge', view: <WireCalc /> },
  ] },
  { id: 'finishing', label: 'Finishing', tools: [
    { id: 'paint', label: 'Paint', view: <PaintCalc /> },
    { id: 'tile', label: 'Tile', view: <TileCalc /> },
    { id: 'drywall', label: 'Drywall', view: <DrywallCalc /> },
  ] },
  { id: 'building', label: 'Building', tools: [
    { id: 'concrete', label: 'Concrete', view: <ConcreteCalc /> },
    { id: 'stairs', label: 'Stairs', view: <StairsCalc /> },
    { id: 'lumber', label: 'Lumber', view: <LumberCalc /> },
    { id: 'deck', label: 'Deck', view: <DeckCalc /> },
    { id: 'fence', label: 'Fence', view: <FenceCalc /> },
    { id: 'patio', label: 'Patio', view: <PatioCalc /> },
  ] },
];

const ALL_TOOLS = CATEGORIES.flatMap((c) => c.tools);
const isTool = (id: string | null | undefined): id is string => !!id && ALL_TOOLS.some((t) => t.id === id);

/** Open on a given calculator with ?tab=wire (used for screenshots and testing). */
function urlTab(): string | null {
  const wanted = new URLSearchParams(window.location.search).get('tab');
  return isTool(wanted) ? wanted : null;
}

/** diwhy://tab/wire, sent by launcher shortcuts. */
function tabFromLink(url: string): string | null {
  const id = url.replace(/^diwhy:\/\/(tab\/)?/, '').replace(/\/$/, '');
  return isTool(id) ? id : null;
}

function Settings() {
  const { units, setUnits, theme, setTheme } = useSettings();
  return (
    <div className="card settings">
      <SelectField<UnitSystem> label="Units" value={units} onChange={setUnits}
        options={[{ value: 'imperial', label: 'Imperial (ft, in, gal)' }, { value: 'metric', label: 'Metric (m, mm, L)' }]} />
      <SelectField<ThemeChoice> label="Theme" value={theme} onChange={setTheme}
        options={[{ value: 'auto', label: 'Follow phone' }, { value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
    </div>
  );
}

export default function App() {
  const { units } = useSettings();
  const [saved, setSaved] = usePersisted('tab', 'pipe');
  const [tab, setTabState] = useState<string>(() => urlTab() ?? (isTool(saved) ? saved : 'pipe'));
  const [showSettings, setShowSettings] = useState(false);

  const setTab = (id: string) => { setTabState(id); setSaved(id); };

  // Launcher shortcuts open the app on a calculator through a diwhy:// link.
  useEffect(() => {
    let off: (() => void) | undefined;
    CapApp.getLaunchUrl().then((r) => { const id = r?.url ? tabFromLink(r.url) : null; if (id) setTab(id); }).catch(() => {});
    CapApp.addListener('appUrlOpen', (e) => { const id = tabFromLink(e.url); if (id) setTab(id); })
      .then((h) => { off = () => { h.remove(); }; }).catch(() => {});
    return () => off?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the active tab visible in the scrolling tab strips.
  useEffect(() => {
    document.querySelectorAll('.tabs .active, .cats .active').forEach((el) =>
      el.scrollIntoView({ inline: 'center', block: 'nearest' }));
  }, [tab]);

  const category = CATEGORIES.find((c) => c.tools.some((t) => t.id === tab)) ?? CATEGORIES[0];
  const current = category.tools.find((t) => t.id === tab) ?? category.tools[0];

  return (
    <div className="app">
      <div className="topbar">
        <div>
          <h1>Di<span>WHY</span></h1>
          <p className="tag">Measure twice. Offline DIY calculators.</p>
        </div>
        <button className="gear" onClick={() => setShowSettings(!showSettings)} aria-expanded={showSettings}>Settings</button>
      </div>
      {showSettings && <Settings />}
      <div className="cats">
        {CATEGORIES.map((c) => (
          <button key={c.id} className={c.id === category.id ? 'active' : ''} onClick={() => setTab(c.tools[0].id)}>
            {c.label}
          </button>
        ))}
      </div>
      {category.tools.length > 1 && (
        <div className="tabs">
          {category.tools.map((t) => (
            <button key={t.id} className={t.id === current.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {/* Remount when units change so every calculator reloads the values it saved for that unit system. */}
      <div key={`${current.id}-${units}`}>{current.view}</div>
    </div>
  );
}
