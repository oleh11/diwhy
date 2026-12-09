import { useState } from 'react';
import { paintNeeded, DOOR_SQFT, WINDOW_SQFT } from '../calc/paint';
import Field, { SelectField, num, nums, allPositive } from './Field';
import { PaintDiagram } from './Diagrams';

const COVERAGE = [
  { value: 350, label: 'Smooth walls, 350 sq ft/gal' },
  { value: 300, label: 'Textured walls, 300 sq ft/gal' },
  { value: 250, label: 'Bare drywall or primer, 250 sq ft/gal' },
];

export default function PaintCalc() {
  const [len, setLen] = useState('14');
  const [wid, setWid] = useState('12');
  const [height, setHeight] = useState(8);
  const [doors, setDoors] = useState(1);
  const [windows, setWindows] = useState(2);
  const [ceiling, setCeiling] = useState(false);
  const [coats, setCoats] = useState(2);
  const [cover, setCover] = useState(350);

  const L = num(len), W = num(wid);
  const r = allPositive(L, W)
    ? paintNeeded({ roomLengthFt: L, roomWidthFt: W, heightFt: height, doors, windows, paintCeiling: ceiling, coats, coveragePerGal: cover })
    : null;

  return (
    <div className="card">
      <h2>Paint for a room</h2>
      <PaintDiagram length={`${len || '?'} ft`} width={`${wid || '?'} ft`} height={`${height} ft`}
        doors={doors} windows={windows} ceiling={ceiling} coats={coats} />
      <div className="row">
        <Field label="Room length (ft)" value={len} onChange={setLen} />
        <Field label="Room width (ft)" value={wid} onChange={setWid} />
      </div>
      <div className="row">
        <SelectField label="Ceiling height" value={String(height)} onChange={(v) => setHeight(Number(v))}
          options={nums(8, 9, 10, 12, 14).map((o) => ({ value: String(o.value), label: `${o.label} ft` }))} />
        <SelectField label="Coats" value={String(coats)} onChange={(v) => setCoats(Number(v))}
          options={nums(1, 2, 3).map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <div className="row">
        <SelectField label="Doors" value={String(doors)} onChange={(v) => setDoors(Number(v))}
          options={nums(0, 1, 2, 3, 4, 5, 6).map((o) => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Windows" value={String(windows)} onChange={(v) => setWindows(Number(v))}
          options={nums(0, 1, 2, 3, 4, 5, 6, 8, 10).map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <SelectField label="Surface" value={String(cover)} onChange={(v) => setCover(Number(v))}
        options={COVERAGE.map((o) => ({ value: String(o.value), label: o.label }))} />
      <label className="check">
        <input type="checkbox" checked={ceiling} onChange={(e) => setCeiling(e.target.checked)} />
        Paint the ceiling too
      </label>

      {r ? (
        <>
          <div className="result">{r.gallonsRounded} gal</div>
          <div className="sub">
            {r.gallons.toFixed(2)} gal exact for {Math.round(r.paintable)} sq ft x {coats} coat{coats === 1 ? '' : 's'}.
            Each door counts {DOOR_SQFT} sq ft and each window {WINDOW_SQFT} sq ft.
          </div>
        </>
      ) : (
        <div className="err">Enter the room length and width in feet.</div>
      )}
      <div className="warn">
        Buy a little extra so touch-ups match the batch. Dark colors over light, and bare drywall, need a primer
        coat as well.
      </div>
    </div>
  );
}
