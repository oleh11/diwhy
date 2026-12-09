import { useEffect, useState } from 'react';
import PipeCalc from './components/PipeCalc';
import WireCalc from './components/WireCalc';
import RepairCalc from './components/RepairCalc';
import PaintCalc from './components/PaintCalc';
import ConcreteCalc from './components/ConcreteCalc';
import TileCalc from './components/TileCalc';

const TABS = [
  { id: 'pipe', label: 'Pipe cut', view: <PipeCalc /> },
  { id: 'repair', label: 'Pipe repair', view: <RepairCalc /> },
  { id: 'wire', label: 'Wire gauge', view: <WireCalc /> },
  { id: 'paint', label: 'Paint', view: <PaintCalc /> },
  { id: 'concrete', label: 'Concrete', view: <ConcreteCalc /> },
  { id: 'tile', label: 'Tile', view: <TileCalc /> },
] as const;

type TabId = (typeof TABS)[number]['id'];

/** Open on a given calculator with ?tab=wire (used for screenshots and shortcuts). */
function initialTab(): TabId {
  const wanted = new URLSearchParams(window.location.search).get('tab');
  return TABS.find((t) => t.id === wanted)?.id ?? 'pipe';
}

export default function App() {
  const [tab, setTab] = useState<TabId>(initialTab);
  // Keep the active tab visible in the scrolling tab strip.
  useEffect(() => {
    document.querySelector('.tabs .active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [tab]);
  const current = TABS.find((t) => t.id === tab)!;
  return (
    <div className="app">
      <h1>Di<span>WHY</span></h1>
      <p className="tag">Measure twice. Offline DIY calculators.</p>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {current.view}
    </div>
  );
}
