import { evaluateWire, Metal, diameterMm } from '../calc/wire';
import { usePersisted, useSettings } from '../settings';
import { toFt } from '../units';
import ShareButton from './Share';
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
  const { metric } = useSettings();
  const [amps, setAmps] = usePersisted('wire.amps', 15);
  const [volts, setVolts] = usePersisted('wire.volts', 120);
  const [dist, setDist] = usePersisted(`wire.dist.${metric ? 'm' : 'i'}`, metric ? '15' : '50');
  const [drop, setDrop] = usePersisted('wire.drop', 3);
  const [metalRaw, setMetal] = usePersisted('wire.metal', 'copper');
  const metal: Metal = metalRaw === 'aluminum' ? 'aluminum' : 'copper';
  const [continuous, setContinuous] = usePersisted('wire.continuous', false);
  const mm2 = (awg: number) => (Math.PI * (diameterMm(awg) / 2) ** 2).toFixed(1);
  const unit = metric ? 'm' : 'ft';

  const distanceFt = toFt(num(dist), metric);
  const valid = Number.isFinite(distanceFt) && distanceFt > 0;
  const out = valid ? evaluateWire({ amps, volts, distanceFt, maxDropPct: drop, metal, continuous }) : null;

  return (
    <div className="card">
      <h2>Wire gauge for current and distance</h2>
      <WireDiagram
        distance={valid ? `${dist} ${unit}` : '?'}
        amps={`${amps} A`}
        volts={`${volts} V`}
        drop={out?.recommended ? `${out.recommended.dropVolts.toFixed(2)} V drop (${out.recommended.dropPct.toFixed(1)}%), round trip counted` : 'Round trip counts twice'}
        gauge={out?.recommended ? (metric ? `${out.recommended.gauge.label} (${mm2(out.recommended.gauge.awg)} mm²)` : out.recommended.gauge.label) : '?'}
        awg={out?.recommended ? out.recommended.gauge.awg : null}
      />
      <div className="row">
        <SelectField label="Load (amps)" value={String(amps)} onChange={(v) => setAmps(Number(v))}
          options={AMPS.map((o) => ({ value: String(o.value), label: o.label + ' A' }))} />
        <SelectField label="Voltage" value={String(volts)} onChange={(v) => setVolts(Number(v))}
          options={VOLTS.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <div className="row">
        <Field label={`One-way distance (${unit})`} value={dist} onChange={setDist} />
        <SelectField label="Max voltage drop" value={String(drop)} onChange={(v) => setDrop(Number(v))}
          options={DROPS.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <SelectField
        label="Conductor"
        value={metal}
        onChange={(m) => setMetal(m)}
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
              <div className="result">{out.recommended.gauge.label}{metric ? ` (${mm2(out.recommended.gauge.awg)} mm²)` : ''}</div>
              <div className="sub">
                {out.recommended.dropVolts.toFixed(2)} V drop ({out.recommended.dropPct.toFixed(2)}%), rated{' '}
                {out.recommended.usable} A.
              </div>
              <ShareButton title="Wire gauge" text={`Wire: ${out.recommended.gauge.label}${metric ? ` (${mm2(out.recommended.gauge.awg)} mm²)` : ''} ${metal} for ${amps} A at ${volts} V over ${dist} ${unit} one way, ${out.recommended.dropPct.toFixed(1)}% drop (DiWHY)`} />
            </>
          ) : (
            <div className="err">No size up to 4/0 meets these limits. Shorten the run or raise the voltage.</div>
          )}
          <table>
            <thead>
              <tr><th>Size</th>{metric && <th>mm²</th>}<th>Drop</th><th>Rated A</th><th>OK</th></tr>
            </thead>
            <tbody>
              {out.rows.map((r) => (
                <tr key={r.gauge.awg} className={r === out.recommended ? 'pick' : ''}>
                  <td>{r.gauge.label}</td>
                  {metric && <td>{mm2(r.gauge.awg)}</td>}
                  <td className={r.okDrop ? 'ok' : 'bad'}>{r.dropPct.toFixed(1)}%</td>
                  <td className={r.okAmpacity ? 'ok' : 'bad'}>{r.usable}</td>
                  <td>{r.okDrop && r.okAmpacity ? 'yes' : 'no'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <div className="err">Enter the one-way distance in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Estimate for planning only. Sizes are US AWG; the mm² shown is the nearest metric reading, not a metric cable standard. Ampacity uses NEC 310.16 (75 C column), capped to the small-conductor breaker limits of NEC 240.4(D) (15, 20 and 30 A for 14, 12 and 10 AWG copper); breaker limits, ambient temperature,
        bundling and local code can require a larger wire. Have a licensed electrician check mains and panel work.
      </div>
    </div>
  );
}
