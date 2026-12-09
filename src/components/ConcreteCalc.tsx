import { concreteNeeded } from '../calc/concrete';
import Field, { SelectField, num, allPositive } from './Field';
import { ConcreteDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtCuYd, fmtCuFt, sizeIn, KG_PER_LB, M3_PER_CUFT } from '../units';

const THICKNESS = [
  { value: 3.5, note: 'light walkway' },
  { value: 4, note: 'patio, sidewalk, shed pad' },
  { value: 5, note: 'driveway, garage floor' },
  { value: 6, note: 'heavy vehicles' },
  { value: 8, note: 'footing or thick pad' },
];
const WASTE = [
  { value: 5, label: '5% (flat, neat forms)' },
  { value: 10, label: '10% (recommended)' },
  { value: 15, label: '15% (uneven ground)' },
];
const BAGS_LB = [40, 60, 80];

export default function ConcreteCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `concrete.${n}.${metric ? 'm' : 'i'}`;
  const [len, setLen] = usePersisted(k('len'), metric ? '3' : '10');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '3' : '10');
  const [thick, setThick] = usePersisted('concrete.thick', 4);
  const [waste, setWaste] = usePersisted('concrete.waste', 10);
  const unit = metric ? 'm' : 'ft';

  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const r = allPositive(L, W) ? concreteNeeded({ lengthFt: L, widthFt: W, thicknessIn: thick, wastePct: waste }) : null;
  const bagLabel = (lb: number) => (metric ? `${(lb * KG_PER_LB).toFixed(0)} kg` : `${lb} lb`);
  const bagCount = (lb: number) => (r ? (r.cuFtWaste / ({ 40: 0.3, 60: 0.45, 80: 0.6 } as Record<number, number>)[lb]) : 0);

  return (
    <div className="card">
      <h2>Concrete slab or footing</h2>
      <ConcreteDiagram length={`${len || '?'} ${unit}`} width={`${wid || '?'} ${unit}`} thickness={sizeIn(thick, metric)} inches={thick} />
      <div className="row">
        <Field label={`Length (${unit})`} value={len} onChange={setLen} />
        <Field label={`Width (${unit})`} value={wid} onChange={setWid} />
      </div>
      <SelectField label="Thickness" value={String(thick)} onChange={(v) => setThick(Number(v))}
        options={THICKNESS.map((o) => ({ value: String(o.value), label: `${sizeIn(o.value, metric)}, ${o.note}` }))} />
      <SelectField label="Extra for waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
        options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />

      {r ? (
        <>
          <div className="result">{fmtCuYd(r.cuYd, metric)}</div>
          <div className="sub">
            {fmtCuFt(r.cuFt, metric)} before waste, {fmtCuFt(r.cuFtWaste, metric)} with waste.
          </div>
          <table>
            <thead>
              <tr><th>Bag size</th><th>Bags</th></tr>
            </thead>
            <tbody>
              {BAGS_LB.map((lb) => (
                <tr key={lb}><td>{bagLabel(lb)}</td><td>{Math.ceil(bagCount(lb))}</td></tr>
              ))}
            </tbody>
          </table>
          <ShareButton title="Concrete" text={`Concrete: ${fmtCuYd(r.cuYd, metric)} for a ${len} x ${wid} ${unit} slab, ${sizeIn(thick, metric)} thick, ${waste}% waste. ${Math.ceil(bagCount(80))} bags of ${bagLabel(80)} (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Bag yields are typical ({bagLabel(80)} = {metric ? `${(0.6 * M3_PER_CUFT).toFixed(3)} m³` : '0.60 cu ft'}); check the bag.
        Over about 1 cu yd (0.75 m³), ordering ready-mix is usually easier than mixing bags.
      </div>
    </div>
  );
}
