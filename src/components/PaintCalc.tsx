import { paintNeeded, DOOR_SQFT, WINDOW_SQFT } from '../calc/paint';
import Field, { SelectField, num, nums, allPositive } from './Field';
import { PaintDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtFt, fmtGal, fmtSqFt, M2_PER_SQFT, L_PER_GAL } from '../units';

const COVERAGE = [
  { value: 350, name: 'Smooth walls' },
  { value: 300, name: 'Textured walls' },
  { value: 250, name: 'Bare drywall or primer' },
];

export default function PaintCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `paint.${n}.${metric ? 'm' : 'i'}`;
  const [len, setLen] = usePersisted(k('len'), metric ? '4.5' : '14');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '3.5' : '12');
  const [height, setHeight] = usePersisted('paint.height', 8);
  const [doors, setDoors] = usePersisted('paint.doors', 1);
  const [windows, setWindows] = usePersisted('paint.windows', 2);
  const [ceiling, setCeiling] = usePersisted('paint.ceiling', false);
  const [coats, setCoats] = usePersisted('paint.coats', 2);
  const [cover, setCover] = usePersisted('paint.cover', 350);
  const unit = metric ? 'm' : 'ft';

  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const r = allPositive(L, W)
    ? paintNeeded({ roomLengthFt: L, roomWidthFt: W, heightFt: height, doors, windows, paintCeiling: ceiling, coats, coveragePerGal: cover })
    : null;
  const covLabel = (v: number, name: string) =>
    `${name}, ${metric ? `${((v * M2_PER_SQFT) / L_PER_GAL).toFixed(1)} m²/L` : `${v} sq ft/gal`}`;

  return (
    <div className="card">
      <h2>Paint for a room</h2>
      <PaintDiagram length={`${len || '?'} ${unit}`} width={`${wid || '?'} ${unit}`} height={fmtFt(height, metric, 1)}
        doors={doors} windows={windows} ceiling={ceiling} coats={coats} />
      <div className="row">
        <Field label={`Room length (${unit})`} value={len} onChange={setLen} />
        <Field label={`Room width (${unit})`} value={wid} onChange={setWid} />
      </div>
      <div className="row">
        <SelectField label="Ceiling height" value={String(height)} onChange={(v) => setHeight(Number(v))}
          options={nums(8, 9, 10, 12, 14).map((o) => ({ value: String(o.value), label: fmtFt(o.value, metric, 1) }))} />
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
        options={COVERAGE.map((o) => ({ value: String(o.value), label: covLabel(o.value, o.name) }))} />
      <label className="check">
        <input type="checkbox" checked={ceiling} onChange={(e) => setCeiling(e.target.checked)} />
        Paint the ceiling too
      </label>

      {r ? (
        <>
          <div className="result">{fmtGal(r.gallonsRounded, metric)}</div>
          <div className="sub">
            {fmtGal(r.gallons, metric)} exact for {fmtSqFt(r.paintable, metric)} x {coats} coat{coats === 1 ? '' : 's'}.
            Each door counts {fmtSqFt(DOOR_SQFT, metric)} and each window {fmtSqFt(WINDOW_SQFT, metric)}.
          </div>
          <ShareButton title="Paint" text={`Paint: ${fmtGal(r.gallonsRounded, metric)} for a ${len} x ${wid} ${unit} room, ${coats} coat${coats === 1 ? '' : 's'}${ceiling ? ', ceiling included' : ''} (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the room length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Buy a little extra so touch-ups match the batch. Dark colors over light, and bare drywall, need a primer
        coat as well.
      </div>
    </div>
  );
}
