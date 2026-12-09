import { useState } from 'react';
import { concreteNeeded } from '../calc/concrete';
import Field, { SelectField, num, allPositive } from './Field';
import { ConcreteDiagram } from './Diagrams';

const THICKNESS = [
  { value: 3.5, label: '3-1/2 in, light walkway' },
  { value: 4, label: '4 in, patio, sidewalk, shed pad' },
  { value: 5, label: '5 in, driveway, garage floor' },
  { value: 6, label: '6 in, heavy vehicles' },
  { value: 8, label: '8 in, footing or thick pad' },
];
const WASTE = [
  { value: 5, label: '5% (flat, neat forms)' },
  { value: 10, label: '10% (recommended)' },
  { value: 15, label: '15% (uneven ground)' },
];

export default function ConcreteCalc() {
  const [len, setLen] = useState('10');
  const [wid, setWid] = useState('10');
  const [thick, setThick] = useState(4);
  const [waste, setWaste] = useState(10);

  const L = num(len), W = num(wid);
  const r = allPositive(L, W) ? concreteNeeded({ lengthFt: L, widthFt: W, thicknessIn: thick, wastePct: waste }) : null;

  return (
    <div className="card">
      <h2>Concrete slab or footing</h2>
      <ConcreteDiagram length={`${len || '?'} ft`} width={`${wid || '?'} ft`} thickness={`${thick} in`} inches={thick} />
      <div className="row">
        <Field label="Length (ft)" value={len} onChange={setLen} />
        <Field label="Width (ft)" value={wid} onChange={setWid} />
      </div>
      <SelectField label="Thickness" value={String(thick)} onChange={(v) => setThick(Number(v))}
        options={THICKNESS.map((o) => ({ value: String(o.value), label: o.label }))} />
      <SelectField label="Extra for waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
        options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />

      {r ? (
        <>
          <div className="result">{r.cuYd.toFixed(2)} cu yd</div>
          <div className="sub">
            {r.cuFt.toFixed(1)} cu ft before waste, {r.cuFtWaste.toFixed(1)} cu ft with waste.
          </div>
          <table>
            <thead>
              <tr><th>Bag size</th><th>Bags</th></tr>
            </thead>
            <tbody>
              <tr><td>40 lb</td><td>{r.bags40}</td></tr>
              <tr><td>60 lb</td><td>{r.bags60}</td></tr>
              <tr><td>80 lb</td><td>{r.bags80}</td></tr>
            </tbody>
          </table>
        </>
      ) : (
        <div className="err">Enter the length and width in feet.</div>
      )}
      <div className="warn">
        Bag yields are typical (80 lb = 0.60 cu ft); check the bag. Over about 1 cu yd, ordering ready-mix is
        usually easier than mixing bags.
      </div>
    </div>
  );
}
