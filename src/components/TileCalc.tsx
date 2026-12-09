import { tileNeeded } from '../calc/tile';
import Field, { SelectField, num, allPositive } from './Field';
import { TileDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtSqFt, M2_PER_SQFT } from '../units';

const TILE_SIZES = [
  { id: '3x6', w: 3, h: 6, note: ' (subway)' },
  { id: '4x4', w: 4, h: 4, note: '' },
  { id: '6x6', w: 6, h: 6, note: '' },
  { id: '6x24', w: 6, h: 24, note: ' (plank)' },
  { id: '8x8', w: 8, h: 8, note: '' },
  { id: '12x12', w: 12, h: 12, note: '' },
  { id: '12x24', w: 12, h: 24, note: '' },
  { id: '16x16', w: 16, h: 16, note: '' },
  { id: '18x18', w: 18, h: 18, note: '' },
  { id: '24x24', w: 24, h: 24, note: '' },
  { id: '24x48', w: 24, h: 48, note: ' (large format)' },
];
const WASTE = [
  { value: 5, label: '5% (simple, few cuts)' },
  { value: 10, label: '10% (straight lay)' },
  { value: 15, label: '15% (diagonal or patterns)' },
  { value: 20, label: '20% (herringbone, tiny room)' },
];
const BOX_SQFT = [0, 8, 10, 12, 15, 16, 20];

export default function TileCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `tile.${n}.${metric ? 'm' : 'i'}`;
  const [len, setLen] = usePersisted(k('len'), metric ? '3' : '10');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '2.5' : '8');
  const [sizeId, setSizeId] = usePersisted('tile.size', '12x12');
  const [waste, setWaste] = usePersisted('tile.waste', 10);
  const [box, setBox] = usePersisted('tile.box', 0);
  const unit = metric ? 'm' : 'ft';

  const size = TILE_SIZES.find((t) => t.id === sizeId) ?? TILE_SIZES[5];
  const sizeText = (t: { w: number; h: number }) =>
    metric ? `${Math.round(t.w * 2.54)} x ${Math.round(t.h * 2.54)} cm` : `${t.w} x ${t.h} in`;
  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const r = allPositive(L, W)
    ? tileNeeded({ areaLengthFt: L, areaWidthFt: W, tileWidthIn: size.w, tileHeightIn: size.h, wastePct: waste, boxSqFt: box })
    : null;
  const boxLabel = (v: number) =>
    v === 0 ? 'Not sure, skip boxes' : metric ? `${(v * M2_PER_SQFT).toFixed(1)} m² per box` : `${v} sq ft per box`;

  return (
    <div className="card">
      <h2>Tile or flooring</h2>
      <TileDiagram length={`${len || '?'} ${unit}`} width={`${wid || '?'} ${unit}`} cols={r ? r.cols : 6} rows={r ? r.rows : 4} tile={sizeText(size)} />
      <div className="row">
        <Field label={`Area length (${unit})`} value={len} onChange={setLen} />
        <Field label={`Area width (${unit})`} value={wid} onChange={setWid} />
      </div>
      <SelectField label="Tile size" value={sizeId} onChange={setSizeId}
        options={TILE_SIZES.map((t) => ({ value: t.id, label: sizeText(t) + t.note }))} />
      <div className="row">
        <SelectField label="Waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
          options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Box size" value={String(box)} onChange={(v) => setBox(Number(v))}
          options={BOX_SQFT.map((v) => ({ value: String(v), label: boxLabel(v) }))} />
      </div>

      {r ? (
        <>
          <div className="result">{r.tiles} tiles</div>
          <div className="sub">
            {fmtSqFt(r.areaSqFt, metric)} area ({fmtSqFt(r.sqFtWithWaste, metric)} with waste),{' '}
            {r.exactTiles.toFixed(1)} tiles before waste.
            {r.boxes !== null && ` ${r.boxes} box${r.boxes === 1 ? '' : 'es'}.`}
          </div>
          <ShareButton title="Tile" text={`Tile: ${r.tiles} tiles (${sizeText(size)}) for ${len} x ${wid} ${unit}, ${waste}% waste${r.boxes !== null ? `, ${r.boxes} boxes` : ''} (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Grout joints are not subtracted. Check the box for its coverage, since boxes sold by the carton often hold
        odd amounts, and keep a spare box for future repairs.
      </div>
    </div>
  );
}
