import { stairsNeeded, MAX_RISER_IN, MIN_TREAD_IN } from '../calc/stairs';
import { parseInches } from '../calc/inches';
import { SelectField } from './Field';
import { StairsDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { fmtIn, parseLen } from '../units';

const RISERS = [6.5, 7, 7.25, 7.5];
const TREADS = [10, 10.5, 11, 12];

export default function StairsCalc() {
  const { metric } = useSettings();
  const [rise, setRise] = usePersisted(`stairs.rise.${metric ? 'm' : 'i'}`, metric ? '2700' : '108');
  const [target, setTarget] = usePersisted('stairs.target', 7.25);
  const [tread, setTread] = usePersisted('stairs.tread', 10);

  const R = parseLen(rise, metric, parseInches);
  const r = R !== null && R > 0 ? stairsNeeded({ totalRiseIn: R, targetRiserIn: target, treadIn: tread }) : null;
  const f = (v: number) => fmtIn(v, metric, 16);

  return (
    <div className="card">
      <h2>Stairs: risers, treads and stringer</h2>
      <StairsDiagram rise={R === null ? '?' : f(R)} run={r ? f(r.runIn) : '?'} risers={r ? r.risers : 14} riser={r ? f(r.riser) : '?'} />
      <label>{metric ? 'Total rise, floor to floor (mm)' : 'Total rise, floor to floor (inches, like 108 or 107 1/2)'}</label>
      <input value={rise} onChange={(e) => setRise(e.target.value)} inputMode="decimal" />
      <div className="sub" style={{ marginTop: 6 }}>Measure from the finished lower floor to the finished upper floor.</div>
      <div className="row">
        <SelectField label="Riser height you want" value={String(target)} onChange={(v) => setTarget(Number(v))}
          options={RISERS.map((v) => ({ value: String(v), label: f(v) }))} />
        <SelectField label="Tread depth" value={String(tread)} onChange={(v) => setTread(Number(v))}
          options={TREADS.map((v) => ({ value: String(v), label: f(v) }))} />
      </div>

      {r ? (
        <>
          <div className="result">{r.risers} risers, {r.treads} treads</div>
          <div className="sub">
            Each riser is {f(r.riser)}. Total run {f(r.runIn)}. Stringer about {f(r.stringerIn)} long along the slope,
            at {r.angleDeg.toFixed(1)}°. The top step is the upper floor, so there is one less tread than risers.
          </div>
          <div className="sub" style={{ marginTop: 6 }}>
            <span className={r.riserOk ? 'ok' : 'bad'}>Riser {r.riserOk ? 'within' : 'over'} the {f(MAX_RISER_IN)} limit.</span>{' '}
            <span className={r.treadOk ? 'ok' : 'bad'}>Tread {r.treadOk ? 'meets' : 'under'} the {f(MIN_TREAD_IN)} minimum.</span>{' '}
            <span className={r.comfortOk ? 'ok' : 'bad'}>2 x riser + tread = {f(r.comfort)} ({r.comfortOk ? 'comfortable' : 'steep or shallow'}, aim for 24 to 25 in).</span>
          </div>
          <ShareButton title="Stairs" text={`Stairs: ${r.risers} risers of ${f(r.riser)}, ${r.treads} treads of ${f(tread)}, total run ${f(r.runIn)}, total rise ${f(R!)} (DiWHY)`} />
        </>
      ) : (
        <div className="err">{metric ? 'Enter the total rise in millimetres, like 2700.' : 'Enter the total rise like 108 or 107 1/2.'}</div>
      )}
      <div className="warn">
        Limits shown are the US residential code (IRC): riser at most 7-3/4 in, tread at least 10 in. Your local code
        may differ, and it also sets headroom, handrails and landing rules.
      </div>
    </div>
  );
}
