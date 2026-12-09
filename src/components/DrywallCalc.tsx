import { drywallNeeded } from '../calc/drywall';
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
const EXTRA = [
  { value: 0, label: 'None' },
  { value: 1, label: '1 spare sheet (recommended)' },
  { value: 2, label: '2 spare sheets' },
  { value: 3, label: '3 spare sheets' },
];

export default function DrywallCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `drywall.${n}.${metric ? 'm' : 'i'}`;
  const [len, setLen] = usePersisted(k('len'), metric ? '4.5' : '14');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '3.5' : '12');
  const [height, setHeight] = usePersisted('drywall.height', 8);
  const [ceiling, setCeiling] = usePersisted('drywall.ceiling', false);
  const [sheetId, setSheetId] = usePersisted('drywall.sheet', '4x8');
  const [extra, setExtra] = usePersisted('drywall.extra', 1);
  const unit = metric ? 'm' : 'ft';

  const sheet = SHEETS.find((s) => s.id === sheetId) ?? SHEETS[0];
  const sheetText = (s: { w: number; l: number }) => (metric ? `${fmtFt(s.w, true, 2)} x ${fmtFt(s.l, true, 2)}` : `${s.w} x ${s.l} ft`);
  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const r = allPositive(L, W)
    ? drywallNeeded({ roomLengthFt: L, roomWidthFt: W, heightFt: height, ceiling, sheetWidthFt: sheet.w, sheetLengthFt: sheet.l, extraSheets: extra })
    : null;

  return (
    <div className="card">
      <h2>Drywall sheets for a room</h2>
      {r && (
        <DrywallDiagram hang={r.hang} lengthFt={Math.max(L, W)} heightFt={height} sheetW={sheet.w} sheetL={sheet.l}
          sheets={r.sheets} size={sheetText(sheet)} />
      )}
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
      <SelectField label="Spare for mistakes" value={String(extra)} onChange={(v) => setExtra(Number(v))}
        options={EXTRA.map((o) => ({ value: String(o.value), label: o.label }))} />
      <label className="check">
        <input type="checkbox" checked={ceiling} onChange={(e) => setCeiling(e.target.checked)} />
        Include the ceiling
      </label>

      {r ? (
        <>
          <div className="result">{r.sheets} sheet{r.sheets === 1 ? '' : 's'}</div>
          <div className="sub">
            Walls: {r.wallSheets} sheets hung {r.hang === 'vertical' ? 'upright' : `flat in ${r.courses} courses`}
            {ceiling ? `. Ceiling: ${r.ceilingSheets} sheets` : ''}
            {extra ? `. Plus ${extra} spare` : ''}. That covers {fmtSqFt(r.area, metric)} at {fmtSqFt(r.sheetSqFt, metric)} per sheet.
          </div>
          <ShareButton title="Drywall" text={`Drywall: ${r.sheets} sheets of ${sheetText(sheet)} for a ${len} x ${wid} ${unit} room, ${fmtFt(height, metric, 1)} walls${ceiling ? ' with ceiling' : ''} (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the room length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Sheets are hung right over doors and windows, then the opening is cut out, so openings are not subtracted. End
        joints are staggered, and offcuts are reused along the same course. Joint compound, tape and screws are not
        included.
      </div>
    </div>
  );
}
