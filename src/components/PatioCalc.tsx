import { patioPlan, patioSteps, recommendedBaseIn, type PatioType, type Climate, type Soil, type Material } from '../calc/patio';
import Field, { SelectField, num, allPositive } from './Field';
import { PatioDiagram } from './Diagrams';
import ShareButton from './Share';
import ExportPdfButton from './ExportPdf';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtFt, fmtIn, sizeIn, fmtCuYd, fmtSqFt } from '../units';

const TYPES: { value: PatioType; label: string }[] = [
  { value: 'pavers', label: 'Pavers on a compacted base' },
  { value: 'concrete', label: 'Concrete slab' },
  { value: 'gravel', label: 'Gravel' },
];
const CLIMATES: { value: Climate; label: string }[] = [
  { value: 'mild', label: 'Mild, ground rarely freezes' },
  { value: 'freezing', label: 'Freezing winters' },
  { value: 'severe', label: 'Severe, deep frost' },
];
const SOILS: { value: Soil; label: string }[] = [
  { value: 'firm', label: 'Firm, well-drained (sand, gravel, loam)' },
  { value: 'clay', label: 'Clay or soft, slow to drain' },
];
const PAVERS = [
  { id: '4x8', w: 4, l: 8 }, { id: '6x9', w: 6, l: 9 }, { id: '6x6', w: 6, l: 6 }, { id: '12x12', w: 12, l: 12 },
];
const THICK = [
  { value: 2.375, note: 'patio and walkway' },
  { value: 3.125, note: 'vehicles' },
];
const WASTE = [5, 10, 15];
const M_PER_TON = 0.90718474;

export default function PatioCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `patio.${n}.${metric ? 'm' : 'i'}`;
  const [typeRaw, setType] = usePersisted<string>('patio.type', 'pavers');
  const type: PatioType = TYPES.some((t) => t.value === typeRaw) ? (typeRaw as PatioType) : 'pavers';
  const [len, setLen] = usePersisted(k('len'), metric ? '4' : '12');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '3.5' : '12');
  const [climateRaw, setClimate] = usePersisted<string>('patio.climate', 'freezing');
  const [soilRaw, setSoil] = usePersisted<string>('patio.soil', 'firm');
  const climate: Climate = CLIMATES.some((c) => c.value === climateRaw) ? (climateRaw as Climate) : 'freezing';
  const soil: Soil = soilRaw === 'clay' ? 'clay' : 'firm';
  const base = recommendedBaseIn(climate, soil);
  const [paver, setPaver] = usePersisted('patio.paver', '6x9');
  const [thick, setThick] = usePersisted('patio.thick', 2.375);
  const [waste, setWaste] = usePersisted('patio.waste', 10);
  const [house, setHouse] = usePersisted('patio.house', true);
  const unit = metric ? 'm' : 'ft';

  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const pv = PAVERS.find((p) => p.id === paver) ?? PAVERS[1];
  const input = { climate, type, lengthFt: L, widthFt: W, baseIn: base, paverThicknessIn: thick, paverWidthIn: pv.w, paverLengthIn: pv.l, wastePct: waste, againstHouse: house, metric };
  const ok = allPositive(L, W);
  const p = ok ? patioPlan(input) : null;

  const d = (n: number) => (metric ? sizeIn(n, true) : fmtIn(n, false, 8));
  const fmt = { inch: d, ft: (f: number) => fmtFt(f, metric, 1), metric };
  const q = (m: Material) => {
    switch (m.unit) {
      case 'cuyd': return fmtCuYd(m.qty, metric);
      case 'ton': return metric ? `${(m.qty * M_PER_TON).toFixed(1)} t` : `${m.qty.toFixed(1)} tons`;
      case 'sqft': return fmtSqFt(m.qty, metric);
      case 'ft': return fmtFt(m.qty, metric, 1);
      default: return String(Math.ceil(m.qty));
    }
  };
  const layerCls = { surface: type === 'pavers' ? 'lyPaver' : type === 'concrete' ? 'lySlab' : 'lyGravel', sand: 'lySand', base: 'lyBase' };
  const layerName = { surface: type === 'pavers' ? 'Pavers' : type === 'concrete' ? 'Slab' : 'Gravel', sand: 'Sand', base: 'Base' };
  const steps = p ? patioSteps(input, p, fmt) : [];
  const summary = p
    ? `Patio plan: ${len} x ${wid} ${unit} ${TYPES.find((t) => t.value === type)!.label.toLowerCase()}. Dig ${d(p.digDepthIn)}, ${d(base)} compacted base, slope ${d(p.slopeDropIn)} over the width.\n` +
      p.materials.filter((m) => !m.label.startsWith('  ')).map((m) => `${m.label}: ${q(m)}`).join('\n') + '\n' +
      steps.map((s, n) => `${n + 1}. ${s}`).join('\n') + ' (DiWHY)'
    : '';
  const slopeNote = metric ? 'Slope about 10 mm per m' : 'Slope 1/8 in per ft';

  return (
    <div className="card">
      <h2>Patio build plan</h2>
      {p && (
        <PatioDiagram dig={d(p.digDepthIn)} slope={`${slopeNote} away from the house`} restraint={type !== 'concrete'}
          layers={p.layers.map((l) => ({ cls: layerCls[l.id], inches: l.inches, label: `${layerName[l.id]} ${d(l.inches)}` }))} />
      )}
      <SelectField label="Type" value={type} onChange={setType} options={TYPES} />
      <div className="row">
        <Field label={`Length along house (${unit})`} value={len} onChange={setLen} />
        <Field label={`Width out from house (${unit})`} value={wid} onChange={setWid} />
      </div>
      <SelectField label="Winter climate" value={climate} onChange={setClimate} options={CLIMATES} />
      <SelectField label="Soil" value={soil} onChange={setSoil} options={SOILS} />
      {type === 'pavers' && (
        <>
          <SelectField label="Paver size" value={paver} onChange={setPaver}
            options={PAVERS.map((o) => ({ value: o.id, label: `${sizeIn(o.w, metric)} x ${sizeIn(o.l, metric)}` }))} />
          <SelectField label="Paver thickness" value={String(thick)} onChange={(v) => setThick(Number(v))}
            options={THICK.map((o) => ({ value: String(o.value), label: `${d(o.value)}, ${o.note}` }))} />
        </>
      )}
      <SelectField label="Extra for waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
        options={WASTE.map((v) => ({ value: String(v), label: `${v}%` }))} />
      <label className="check">
        <input type="checkbox" checked={house} onChange={(e) => setHouse(e.target.checked)} />
        One long side is against the house
      </label>

      {p ? (
        <>
          <div className="result">Dig {d(p.digDepthIn)}</div>
          <div className="sub">
            {fmtSqFt(p.areaSqFt, metric)} patio, {d(base)} compacted base for this climate and soil, {fmtCuYd(p.excavationCuYd, metric)} of soil to remove.
            Surface falls {d(p.slopeDropIn)} across the width, away from the house.
          </div>
          <h3>Materials</h3>
          <table>
            <thead><tr><th>Item</th><th>Amount</th></tr></thead>
            <tbody>
              {p.materials.map((m) => (
                <tr key={m.key}><td>{m.label.trim()}</td><td>{q(m)}</td></tr>
              ))}
            </tbody>
          </table>
          <h3>Build steps</h3>
          <ol className="steps">
            {steps.map((s, n) => <li key={n}>{s}</li>)}
          </ol>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
            <ShareButton title="Patio plan" text={summary} />
            <ExportPdfButton name={`Patio plan ${len} x ${wid} ${unit}`} build={async () => {
              const { buildPatioPdf } = await import('../pdf/patioPdf');
              return buildPatioPdf({
                title: `Patio: ${len} x ${wid} ${unit}, ${TYPES.find((t) => t.value === type)!.label.toLowerCase()}`,
                summary: `Dig ${d(p.digDepthIn)}. ${fmtSqFt(p.areaSqFt, metric)} patio, ${d(base)} compacted base, surface falls ${d(p.slopeDropIn)} across the width.`,
                layers: p.layers.map((l) => ({ cls: layerCls[l.id], inches: l.inches, label: `${layerName[l.id]} ${d(l.inches)}` })),
                dig: d(p.digDepthIn), slope: `${slopeNote} away from the house`, restraint: type !== 'concrete',
                materials: p.materials.map((m) => [m.label.trim(), q(m)] as [string, string]), steps,
                note: 'Typical figures: 4 to 6 in compacted base (8 in for clay with severe winters), 1 in sand bed, 4 in slab. Local frost depth, soil and building code vary, so use a deeper base where the ground freezes or drains poorly, and check permits. Quantities are estimates.',
              });
            }} />
          </div>
        </>
      ) : (
        <div className="err">Enter the length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Typical figures: 4 to 6 in compacted base (8 in for clay with severe winters), 1 in sand bed, 4 in slab. Local frost depth, soil and building code vary,
        so use a deeper base where the ground freezes or drains poorly, and check permits. Base stone includes about 20% extra for
        compaction. Quantities are estimates; weights assume 1.4 tons per cu yd.
      </div>
    </div>
  );
}
