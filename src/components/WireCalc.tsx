import { useState } from 'react';
import { evaluateWire, Metal } from '../calc/wire';
import Field, { SelectField, num, nums } from './Field';
import { WireDiagram } from './Diagrams';

const AMPS = nums(1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100);
const VOLTS = [
  { value: 12, label: '12 V (car, RV, solar, LED)' },
  { value: 24, label: '24 V' },
  { value: 48, label: '48 V' },
  { value: 120, label: '120 V (US outlet)' },
  { value: 240, label: '240 V (dryer, range, EV)' },
];
const DROPS = [
  { value: 2, label: '2% (sensitive electronics)' },
  { value: 3, label: '3% (recommended)' },
  { value: 5, label: '5% (feeder plus branch)' },
];

export default function WireCalc() {
  const [amps, setAmps] = useState(15);
  const [volts, setVolts] = useState(120);
  const [dist, setDist] = useState('50');
  const [drop, setDrop] = useState(3);
  const [metal, setMetal] = useState<Metal>('copper');
  const [continuous, setContinuous] = useState(false);

  const distanceFt = num(dist);
  const valid = Number.isFinite(distanceFt) && distanceFt > 0;
  const out = valid ? evaluateWire({ amps, volts, distanceFt, maxDropPct: drop, metal, continuous }) : null;

  return (
    <div className="card">
      <h2>Wire gauge for current and distance</h2>
      <WireDiagram
        distance={valid ? `${distanceFt} ft` : '?'}
        amps={`${amps} A`}
        volts={`${volts} V`}
        drop={out?.recommended ? `${out.recommended.dropVolts.toFixed(2)} V drop (${out.recommended.dropPct.toFixed(1)}%), round trip counted` : 'Round trip counts twice'}
        gauge={out?.recommended ? out.recommended.gauge.label : '?'}
        awg={out?.recommended ? out.recommended.gauge.awg : null}
      />
      <div className="row">
        <SelectField label="Load (amps)" value={String(amps)} onChange={(v) => setAmps(Number(v))}
          options={AMPS.map((o) => ({ value: String(o.value), label: o.label + ' A' }))} />
        <SelectField label="Voltage" value={String(volts)} onChange={(v) => setVolts(Number(v))}
          options={VOLTS.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <div className="row">
        <Field label="One-way distance (ft)" value={dist} onChange={setDist} />
        <SelectField label="Max voltage drop" value={String(drop)} onChange={(v) => setDrop(Number(v))}
          options={DROPS.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <SelectField
        label="Conductor"
        value={metal}
        onChange={setMetal}
        options={[{ value: 'copper', label: 'Copper' }, { value: 'aluminum', label: 'Aluminum' }]}
      />
      <label className="check">
        <input type="checkbox" checked={continuous} onChange={(e) => setContinuous(e.target.checked)} />
        Runs 3 hours or more (continuous load, size for 125%)
      </label>

      {out ? (
        <>
          {out.recommended ? (
            <>
              <div className="result">{out.recommended.gauge.label}</div>
              <div className="sub">
                {out.recommended.dropVolts.toFixed(2)} V drop ({out.recommended.dropPct.toFixed(2)}%), rated{' '}
                {out.recommended.ampacity} A at 75 C.
              </div>
            </>
          ) : (
            <div className="err">No size up to 4/0 meets these limits. Shorten the run or raise the voltage.</div>
          )}
          <table>
            <thead>
              <tr><th>Size</th><th>Drop</th><th>Rated A</th><th>OK</th></tr>
            </thead>
            <tbody>
              {out.rows.map((r) => (
                <tr key={r.gauge.awg} className={r === out.recommended ? 'pick' : ''}>
                  <td>{r.gauge.label}</td>
                  <td className={r.okDrop ? 'ok' : 'bad'}>{r.dropPct.toFixed(1)}%</td>
                  <td className={r.okAmpacity ? 'ok' : 'bad'}>{r.ampacity}</td>
                  <td>{r.okDrop && r.okAmpacity ? 'yes' : 'no'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <div className="err">Enter the one-way distance in feet.</div>
      )}
      <div className="warn">
        Estimate for planning only. Ampacity uses NEC 310.16 (75 C column); breaker limits, ambient temperature,
        bundling and local code can require a larger wire. Have a licensed electrician check mains and panel work.
      </div>
    </div>
  );
}
