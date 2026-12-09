import { stairsNeeded, stringerLayout, MAX_RISER_IN, MIN_TREAD_IN, MIN_THROAT_IN } from '../calc/stairs';
import { parseInches } from '../calc/inches';
import { SelectField } from './Field';
import { StairsDiagram } from './Diagrams';
import StairsDetail from './StairsDetail';
import ShareButton from './Share';
import ExportPdfButton from './ExportPdf';
import { usePersisted, useSettings } from '../settings';
import { fmtIn, parseLen } from '../units';

const RISERS = [6.5, 7, 7.25, 7.5];
const TREADS = [10, 10.5, 11, 12];
const THICK = [0.75, 1, 1.5];
const BOARD_IN = 11.25; // a 2x12

export default function StairsCalc() {
  const { metric } = useSettings();
  const [rise, setRise] = usePersisted(`stairs.rise.${metric ? 'm' : 'i'}`, metric ? '2700' : '108');
  const [target, setTarget] = usePersisted('stairs.target', 7.25);
  const [tread, setTread] = usePersisted('stairs.tread', 10);
  const [thick, setThick] = usePersisted('stairs.thick', 1);

  const R = parseLen(rise, metric, parseInches);
  const r = R !== null && R > 0 ? stairsNeeded({ totalRiseIn: R, targetRiserIn: target, treadIn: tread }) : null;
  const d = R !== null && R > 0 ? stringerLayout({ totalRiseIn: R, targetRiserIn: target, treadIn: tread, thicknessIn: thick, boardWidthIn: BOARD_IN }) : null;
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
      <SelectField label="Tread board thickness" value={String(thick)} onChange={(v) => setThick(Number(v))}
        options={THICK.map((v) => ({ value: String(v), label: f(v) }))} />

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
          {d && (
            <>
              <h3 style={{ marginBottom: 4 }}>Stringer cut details</h3>
              <div className="sub" style={{ marginBottom: 8 }}>One stringer drawn to scale. Zoom in to read each cut.</div>
              <StairsDetail s={d} f={f} />
              <table>
                <tbody>
                  <tr><td>Framing square marks</td><td>{f(d.riser)} and {f(tread)}</td></tr>
                  <tr><td>Bottom (first) riser</td><td>{f(d.firstRiser)} ({f(d.riser)} less the {f(thick)} tread)</td></tr>
                  <tr><td>Every other riser</td><td>{f(d.riser)}</td></tr>
                  <tr><td>Tread</td><td>{f(tread)}</td></tr>
                  <tr><td>Plumb cut / level cut angle</td><td>{d.angleDeg.toFixed(1)}° from level, {d.plumbAngleDeg.toFixed(1)}° from plumb</td></tr>
                  <tr><td>Throat (wood left under the notch)</td><td className={d.throatOk ? 'ok' : 'bad'}>{f(d.throat)} on a 2x12{d.throatOk ? '' : ` is under the ${f(MIN_THROAT_IN)} minimum`}</td></tr>
                  <tr><td>Board needed</td><td>2x12, {f(d.boardLenIn)} long, so buy {d.stockFt} ft</td></tr>
                </tbody>
              </table>
            </>
          )}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
            <ShareButton title="Stairs" text={`Stairs: ${r.risers} risers of ${f(r.riser)}, ${r.treads} treads of ${f(tread)}, total run ${f(r.runIn)}, total rise ${f(R!)} (DiWHY)`} />
            {d && (
              <ExportPdfButton name={`Stairs ${r.risers} risers`} build={async () => {
                const { buildStairsPdf } = await import('../pdf/stairsPdf');
                return buildStairsPdf({
                  s: d, f,
                  summary: `${r.risers} risers of ${f(r.riser)}, ${r.treads} treads of ${f(tread)}. Total rise ${f(R!)}, total run ${f(r.runIn)}, stringer about ${f(r.stringerIn)} along the slope at ${r.angleDeg.toFixed(1)} degrees.`,
                  rows: [
                    ['Framing square marks', `${f(d.riser)} and ${f(tread)}`],
                    ['Bottom (first) riser', `${f(d.firstRiser)} (${f(d.riser)} less the ${f(thick)} tread)`],
                    ['Every other riser', f(d.riser)],
                    ['Tread', f(tread)],
                    ['Cut angles', `${d.angleDeg.toFixed(1)} deg from level, ${d.plumbAngleDeg.toFixed(1)} deg from plumb`],
                    ['Throat (wood left under the notch)', `${f(d.throat)} on a 2x12${d.throatOk ? '' : `, under the ${f(MIN_THROAT_IN)} minimum`}`],
                    ['Board needed', `2x12, ${f(d.boardLenIn)} long, so buy ${d.stockFt} ft`],
                  ],
                  checks: [
                    `Riser ${r.riserOk ? 'within' : 'over'} the ${f(MAX_RISER_IN)} limit. Tread ${r.treadOk ? 'meets' : 'under'} the ${f(MIN_TREAD_IN)} minimum. 2 x riser + tread = ${f(r.comfort)} (${r.comfortOk ? 'comfortable' : 'steep or shallow'}).`,
                  ],
                  note: 'Limits shown are the US residential code (IRC): riser at most 7-3/4 in, tread at least 10 in. Your local code may differ, and it also sets headroom, handrails and landing rules.',
                });
              }} />
            )}
          </div>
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
