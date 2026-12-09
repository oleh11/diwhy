import { boardFeet } from '../calc/lumber';
import Field, { SelectField, num, allPositive } from './Field';
import { LumberDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtIn, fmtFt, M3_PER_BOARD_FOOT } from '../units';

const THICKNESS = [
  { value: 1, label: '4/4 (1 in)' },
  { value: 1.25, label: '5/4 (1-1/4 in)' },
  { value: 1.5, label: '6/4 (1-1/2 in)' },
  { value: 2, label: '8/4 (2 in)' },
  { value: 3, label: '12/4 (3 in)' },
];
const WASTE = [
  { value: 0, label: 'None' },
  { value: 10, label: '10%' },
  { value: 15, label: '15% (typical for furniture)' },
  { value: 20, label: '20% (rough stock)' },
];

export default function LumberCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `lumber.${n}.${metric ? 'm' : 'i'}`;
  const [thick, setThick] = usePersisted('lumber.thick', 1);
  const [wid, setWid] = usePersisted(k('wid'), metric ? '150' : '6');
  const [len, setLen] = usePersisted(k('len'), metric ? '2.4' : '8');
  const [pieces, setPieces] = usePersisted('lumber.pieces', '10');
  const [waste, setWaste] = usePersisted('lumber.waste', 10);

  const W = metric ? num(wid) / 25.4 : num(wid);
  const L = toFt(num(len), metric);
  const P = num(pieces);
  const r = allPositive(W, L, P) ? boardFeet({ thicknessIn: thick, widthIn: W, lengthFt: L, pieces: P, wastePct: waste }) : null;
  const m3 = (bf: number) => `${(bf * M3_PER_BOARD_FOOT).toFixed(3)} m³`;

  return (
    <div className="card">
      <h2>Board feet of lumber</h2>
      <LumberDiagram length={fmtFt(L || 0, metric)} width={fmtIn(W || 0, metric)} thickness={fmtIn(thick, metric)} />
      <SelectField label="Thickness (quarters, rough)" value={String(thick)} onChange={(v) => setThick(Number(v))}
        options={THICKNESS.map((o) => ({ value: String(o.value), label: o.label }))} />
      <div className="row">
        <Field label={metric ? 'Width (mm)' : 'Width (in)'} value={wid} onChange={setWid} />
        <Field label={`Length (${metric ? 'm' : 'ft'})`} value={len} onChange={setLen} />
      </div>
      <div className="row">
        <Field label="Number of boards" value={pieces} onChange={setPieces} />
        <SelectField label="Extra for waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
          options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>

      {r ? (
        <>
          <div className="result">{r.withWaste.toFixed(1)} board feet</div>
          <div className="sub">
            {r.perPiece.toFixed(2)} bf per board, {r.net.toFixed(1)} bf for {P} board{P === 1 ? '' : 's'} before waste
            {metric ? ` (${m3(r.withWaste)} with waste)` : ''}.
          </div>
          <ShareButton title="Lumber" text={`Lumber: ${r.withWaste.toFixed(1)} board feet (${P} boards, ${fmtIn(thick, metric)} x ${fmtIn(W, metric)} x ${fmtFt(L, metric)}, ${waste}% waste) (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the width, length and number of boards.</div>
      )}
      <div className="warn">
        One board foot is 1 in x 12 in x 12 in. Hardwood is priced by the board foot using the rough thickness in
        quarters, so 4/4 counts as 1 in even though it dries and planes thinner.
      </div>
    </div>
  );
}
