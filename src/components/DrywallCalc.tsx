import { drywallNeeded } from '../calc/drywall';
import { DOOR_SQFT, WINDOW_SQFT } from '../calc/paint';
import Field, { SelectField, num, nums, allPositive } from './Field';
import { DrywallDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtFt, fmtSqFt } from '../units';

const SHEETS = [
  { id: '4x8', w: 4, l: 8 },
  { id: '4x10', w: 4, l: 10 },
  { id: '4x12', w: 4, l: 12 },
];
const WASTE = [
  { value: 5, label: '5% (simple room)' },
  { value: 10, label: '10% (recommended)' },
  { value: 15, label: '15% (many cuts)' },
];

export default function DrywallCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `drywall.${n}.${metric ? 'm' : 'i'}`;
  const [len, setLen] = usePersisted(k('len'), metric ? '4.5' : '14');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '3.5' : '12');
  const [height, setHeight] = usePersisted('drywall.height', 8);
  const [doors, setDoors] = usePersisted('drywall.doors', 1);
  const [windows, setWindows] = usePersisted('drywall.windows', 2);
  const [ceiling, setCeiling] = usePersisted('drywall.ceiling', false);
  const [sheetId, setSheetId] = usePersisted('drywall.sheet', '4x8');
  const [waste, setWaste] = usePersisted('drywall.waste', 10);
  const unit = metric ? 'm' : 'ft';

  const sheet = SHEETS.find((s) => s.id === sheetId) ?? SHEETS[0];
  const sheetText = (s: { w: number; l: number }) => (metric ? `${fmtFt(s.w, true, 2)} x ${fmtFt(s.l, true, 2)}` : `${s.w} x ${s.l} ft`);
  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const r = allPositive(L, W)
    ? drywallNeeded({ roomLengthFt: L, roomWidthFt: W, heightFt: height, doors, windows, ceiling, sheetWidthFt: sheet.w, sheetLengthFt: sheet.l, wastePct: waste })
    : null;

  return (
    <div className="card">
      <h2>Drywall sheets for a room</h2>
      <DrywallDiagram sheets={r ? r.sheets : 0} size={sheetText(sheet)} area={r ? fmtSqFt(r.area, metric) : '?'} />
      <div className="row">
        <Field label={`Room length (${unit})`} value={len} onChange={setLen} />
        <Field label={`Room width (${unit})`} value={wid} onChange={setWid} />
      </div>
      <div className="row">
        <SelectField label="Ceiling height" value={String(height)} onChange={(v) => setHeight(Number(v))}
          options={nums(8, 9, 10, 12, 14).map((o) => ({ value: String(o.value), label: fmtFt(o.value, metric, 1) }))} />
        <SelectField label="Sheet size" value={sheetId} onChange={setSheetId}
          options={SHEETS.map((s) => ({ value: s.id, label: sheetText(s) }))} />
      </div>
      <div className="row">
        <SelectField label="Doors" value={String(doors)} onChange={(v) => setDoors(Number(v))}
          options={nums(0, 1, 2, 3, 4, 5, 6).map((o) => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Windows" value={String(windows)} onChange={(v) => setWindows(Number(v))}
          options={nums(0, 1, 2, 3, 4, 5, 6, 8, 10).map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <SelectField label="Extra for cuts and mistakes" value={String(waste)} onChange={(v) => setWaste(Number(v))}
        options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />
      <label className="check">
        <input type="checkbox" checked={ceiling} onChange={(e) => setCeiling(e.target.checked)} />
        Include the ceiling
      </label>

      {r ? (
        <>
          <div className="result">{r.sheets} sheet{r.sheets === 1 ? '' : 's'}</div>
          <div className="sub">
            {fmtSqFt(r.area, metric)} to cover ({fmtSqFt(r.wallNet, metric)} walls{ceiling ? ` + ${fmtSqFt(r.ceiling, metric)} ceiling` : ''}),
            {' '}{fmtSqFt(r.sheetSqFt, metric)} per sheet. Each door counts {fmtSqFt(DOOR_SQFT, metric)} and each window {fmtSqFt(WINDOW_SQFT, metric)}.
          </div>
          <ShareButton title="Drywall" text={`Drywall: ${r.sheets} sheets of ${sheetText(sheet)} for a ${len} x ${wid} ${unit} room${ceiling ? ' with ceiling' : ''}, ${waste}% waste (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the room length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Longer sheets mean fewer seams, but need two people to carry and hang. Joint compound, tape and screws are not
        included.
      </div>
    </div>
  );
}
