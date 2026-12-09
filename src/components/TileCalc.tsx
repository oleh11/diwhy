import { useState } from 'react';
import { tileNeeded } from '../calc/tile';
import Field, { SelectField, num, allPositive } from './Field';
import { TileDiagram } from './Diagrams';

const TILE_SIZES = [
  { id: '3x6', w: 3, h: 6, label: '3 x 6 in (subway)' },
  { id: '4x4', w: 4, h: 4, label: '4 x 4 in' },
  { id: '6x6', w: 6, h: 6, label: '6 x 6 in' },
  { id: '6x24', w: 6, h: 24, label: '6 x 24 in (plank)' },
  { id: '8x8', w: 8, h: 8, label: '8 x 8 in' },
  { id: '12x12', w: 12, h: 12, label: '12 x 12 in' },
  { id: '12x24', w: 12, h: 24, label: '12 x 24 in' },
  { id: '16x16', w: 16, h: 16, label: '16 x 16 in' },
  { id: '18x18', w: 18, h: 18, label: '18 x 18 in' },
  { id: '24x24', w: 24, h: 24, label: '24 x 24 in' },
  { id: '24x48', w: 24, h: 48, label: '24 x 48 in (large format)' },
];
const WASTE = [
  { value: 5, label: '5% (simple, few cuts)' },
  { value: 10, label: '10% (straight lay)' },
  { value: 15, label: '15% (diagonal or patterns)' },
  { value: 20, label: '20% (herringbone, tiny room)' },
];
const BOX = [
  { value: 0, label: 'Not sure, skip boxes' },
  { value: 8, label: '8 sq ft per box' },
  { value: 10, label: '10 sq ft per box' },
  { value: 12, label: '12 sq ft per box' },
  { value: 15, label: '15 sq ft per box' },
  { value: 16, label: '16 sq ft per box' },
  { value: 20, label: '20 sq ft per box' },
];

export default function TileCalc() {
  const [len, setLen] = useState('10');
  const [wid, setWid] = useState('8');
  const [sizeId, setSizeId] = useState('12x12');
  const [waste, setWaste] = useState(10);
  const [box, setBox] = useState(0);

  const size = TILE_SIZES.find((t) => t.id === sizeId)!;
  const L = num(len), W = num(wid);
  const r = allPositive(L, W)
    ? tileNeeded({ areaLengthFt: L, areaWidthFt: W, tileWidthIn: size.w, tileHeightIn: size.h, wastePct: waste, boxSqFt: box })
    : null;

  return (
    <div className="card">
      <h2>Tile or flooring</h2>
      <TileDiagram length={`${len || '?'} ft`} width={`${wid || '?'} ft`} cols={r ? r.cols : 6} rows={r ? r.rows : 4} tile={`${size.w} x ${size.h} in`} />
      <div className="row">
        <Field label="Area length (ft)" value={len} onChange={setLen} />
        <Field label="Area width (ft)" value={wid} onChange={setWid} />
      </div>
      <SelectField label="Tile size" value={sizeId} onChange={setSizeId}
        options={TILE_SIZES.map((t) => ({ value: t.id, label: t.label }))} />
      <div className="row">
        <SelectField label="Waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
          options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Box size" value={String(box)} onChange={(v) => setBox(Number(v))}
          options={BOX.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>

      {r ? (
        <>
          <div className="result">{r.tiles} tiles</div>
          <div className="sub">
            {r.areaSqFt.toFixed(1)} sq ft area ({r.sqFtWithWaste.toFixed(1)} sq ft with waste),{' '}
            {r.exactTiles.toFixed(1)} tiles before waste.
            {r.boxes !== null && ` ${r.boxes} box${r.boxes === 1 ? '' : 'es'}.`}
          </div>
        </>
      ) : (
        <div className="err">Enter the length and width in feet.</div>
      )}
      <div className="warn">
        Grout joints are not subtracted. Check the box for its coverage, since boxes sold by the carton often hold
        odd amounts, and keep a spare box for future repairs.
      </div>
    </div>
  );
}
