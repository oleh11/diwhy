import { parseInches } from '../calc/inches';
import { usePersisted, useSettings } from '../settings';
import { fmtIn, parseLen } from '../units';
import ShareButton from './Share';
import { repairPiece } from '../calc/repair';
import { SIZES, SizeId, sizeLabel } from '../data/propress';
import { SelectField } from './Field';
import { RepairDiagram } from './Diagrams';

export default function RepairCalc() {
  const { metric } = useSettings();
  const [sizeRaw, setSize] = usePersisted('repair.size', '3/4');
  const size = (SIZES.some((s) => s.id === sizeRaw) ? sizeRaw : '3/4') as SizeId;
  const [gap, setGap] = usePersisted(`repair.gap.${metric ? 'm' : 'i'}`, metric ? '150' : '6');
  const f = (v: number, d = 16) => fmtIn(v, metric, d);
  const G = parseLen(gap, metric, parseInches);
  const r = G !== null && G > 0 ? repairPiece(size, G) : null;

  return (
    <div className="card">
      <h2>Repair: replace a section of pipe</h2>
      <RepairDiagram
        gap={G === null ? '?' : f(G)}
        piece={r && !r.singleCoupling ? f(r.recommended) : 'none'}
        single={!!r?.singleCoupling}
      />
      <SelectField
        label="Copper pipe size"
        value={size}
        onChange={(s) => setSize(s)}
        options={SIZES.map((s) => ({ value: s.id, label: s.label }))}
      />
      <label>{metric ? 'Gap between the two cut pipe ends (mm, like 150)' : 'Gap between the two cut pipe ends (inches, like 6 or 5 3/8)'}</label>
      <input value={gap} onChange={(e) => setGap(e.target.value)} inputMode={metric ? 'decimal' : 'text'} />
      <div className="sub" style={{ marginTop: 6 }}>
        Measure face to face, from the end of one cut pipe to the end of the other. Not center to center.
      </div>

      {r ? (
        r.singleCoupling ? (
          <>
            <div className="result">One slip coupling</div>
            <div className="sub">
              This gap is small enough for a single slip coupling. No new piece is needed. The largest gap one
              {' '}{sizeLabel(size)} slip coupling covers is {f(r.maxJointGap, 32)}.
            </div>
          </>
        ) : (
          <>
            <div className="result">New piece: {f(r.recommended)}</div>
            <div className="sub">
              {metric ? `${(r.recommended * 25.4).toFixed(1)} mm` : `${r.recommended.toFixed(3)}"`} exact. Use two slip couplings (no stop). Any length from{' '}
              {f(r.shortest, 32)} to {f(r.longest, 32)} works, but the recommended length
              leaves about {f(r.jointGap, 32)} at each joint so there is room for error on both sides.
            </div>
          </>
        )
      ) : (
        <div className="err">{metric ? 'Enter the gap in millimetres, like 150.' : 'Enter the gap like 6 or 5 3/8.'}</div>
      )}

      {r && <ShareButton title="Pipe repair" text={r.singleCoupling ? `Pipe repair ${sizeLabel(size)}: gap ${f(G!)} fits one slip coupling (DiWHY)` : `Pipe repair ${sizeLabel(size)}: gap ${f(G!)}, cut the new piece ${f(r.recommended)} and use two slip couplings (DiWHY)`} />}

      <h2 style={{ marginTop: 18 }}>Steps</h2>
      <ol className="steps">
        <li>Turn off and drain the line. Cut out the damaged section square and remove burrs inside and outside.</li>
        <li>Measure the gap between the two cut ends, face to face. That is the number above.</li>
        {r && !r.singleCoupling && <li>Cut the new piece to the length shown, square, and remove burrs.</li>}
        <li>
          Mark <b>{f(SIZES.find((s) => s.id === size)!.insertion, 32)}</b> from the end on every pipe end that goes into a coupling
          ({r && !r.singleCoupling ? 'four ends' : 'both ends'}).
        </li>
        <li>
          Slide a slip coupling fully onto each old pipe end, set the {r && !r.singleCoupling ? 'new piece' : 'pipes'} in line, then slide
          the couplings back so each joint sits in the middle of its coupling and no mark is showing.
        </li>
        <li>Press each coupling with the right size jaw. Check that the marks are still covered before you press.</li>
      </ol>
      <div className="warn">
        Slip couplings have no center stop, so the pipe must be able to move a little to slide them on. Dimensions
        are from the Viega ProPress copper coupling tables. Check the fitting and the jaw clearance before you press.
      </div>
    </div>
  );
}
