import { parseInches } from '../calc/inches';
import { usePersisted, useSettings } from '../settings';
import { fmtIn, parseLen } from '../units';
import ShareButton from './Share';
import {
  SIZES, SizeId, KindId, kindsFor, variantsFor, insertionDepth, sizeLabel, Variant,
} from '../data/propress';
import { SelectField } from './Field';
import { PipeDiagram, PipeEnd } from './Diagrams';

interface EndState { kind: KindId; variant: string }

/** Keep an end's choice valid for the current pipe size, falling back to the first available fitting. */
function valid(end: EndState, size: SizeId): EndState {
  const kinds = kindsFor(size);
  const kind = kinds.some((k) => k.id === end.kind) ? end.kind : kinds[0].id;
  const vs = variantsFor(kind, size);
  const variant = vs.some((v) => v.id === end.variant) ? end.variant : vs[0].id;
  return { kind, variant };
}

function EndPicker({ title, size, end, onChange }: {
  title: string; size: SizeId; end: EndState; onChange: (e: EndState) => void;
}) {
  const kinds = kindsFor(size);
  const vs = variantsFor(end.kind, size);
  return (
    <div className="endpick">
      <h3>{title}</h3>
      <SelectField
        label="Fitting"
        value={end.kind}
        onChange={(k) => onChange({ kind: k, variant: variantsFor(k, size)[0].id })}
        options={kinds.map((k) => ({ value: k.id, label: k.label }))}
      />
      {vs.length > 1 && (
        <SelectField
          label={end.kind === 'coupling' ? 'Coupling type' : end.kind === 'reducer' || end.kind === 'elbow90red' ? 'Reducer size' : 'Fitting size'}
          value={end.variant}
          onChange={(v) => onChange({ ...end, variant: v })}
          options={vs.map((v) => ({ value: v.id, label: v.label }))}
        />
      )}
    </div>
  );
}

function describe(kind: KindId, v: Variant, size: SizeId, metric: boolean): PipeEnd {
  const short: Record<KindId, string> = {
    elbow90: '90° elbow', elbow45: '45° elbow', coupling: 'Coupling', elbow90red: 'Reducing 90°',
    reducer: 'Reducer', teeRun: 'Tee (run)', teeBranch: 'Tee (branch)',
  };
  const otherBigger = v.other !== undefined && SIZES.findIndex((s) => sizeLabel(s.id) === v.other) > SIZES.findIndex((s) => s.id === size);
  return { kind, label: short[kind], take: fmtIn(v.takeoff, metric, 32), bigHere: kind === 'reducer' ? !otherBigger : true };
}

export default function PipeCalc() {
  const { metric } = useSettings();
  const [c2c, setC2c] = usePersisted(`pipe.c2c.${metric ? 'm' : 'i'}`, metric ? '600' : '24');
  const [sizeRaw, setSizeRaw] = usePersisted('pipe.size', '3/4');
  const size = (SIZES.some((s) => s.id === sizeRaw) ? sizeRaw : '3/4') as SizeId;
  const [lk, setLk] = usePersisted('pipe.left.kind', 'elbow90');
  const [lv, setLv] = usePersisted('pipe.left.var', 'std');
  const [rk, setRk] = usePersisted('pipe.right.kind', 'elbow90');
  const [rv, setRv] = usePersisted('pipe.right.var', 'std');
  const left: EndState = { kind: lk as KindId, variant: lv };
  const right: EndState = { kind: rk as KindId, variant: rv };
  const setLeft = (e: EndState) => { setLk(e.kind); setLv(e.variant); };
  const setRight = (e: EndState) => { setRk(e.kind); setRv(e.variant); };
  const f = (v: number, d = 16) => fmtIn(v, metric, d);

  const l = valid(left, size);
  const r = valid(right, size);
  const vl = variantsFor(l.kind, size).find((v) => v.id === l.variant)!;
  const vr = variantsFor(r.kind, size).find((v) => v.id === r.variant)!;

  const L = parseLen(c2c, metric, parseInches);
  const cut = L === null ? null : L - vl.takeoff - vr.takeoff;
  const mark = insertionDepth(size);
  const notes = [vl.note, vr.note].filter((n, i, a): n is string => !!n && a.indexOf(n) === i);

  return (
    <div className="card">
      <h2>Pipe cut length, Viega ProPress copper</h2>
      <PipeDiagram
        c2c={L === null ? '?' : f(L)}
        cut={cut === null ? '?' : f(cut)}
        mark={f(mark, 32)}
        left={describe(l.kind, vl, size, metric)}
        right={describe(r.kind, vr, size, metric)}
      />

      <SelectField
        label="Copper pipe size (the pipe you are cutting)"
        value={size}
        onChange={(s) => { setSizeRaw(s); setLeft(valid(left, s)); setRight(valid(right, s)); }}
        options={SIZES.map((s) => ({ value: s.id, label: s.label }))}
      />
      <EndPicker title="Left end" size={size} end={l} onChange={setLeft} />
      <EndPicker title="Right end" size={size} end={r} onChange={setRight} />

      <label>{metric ? 'Center-to-center distance (mm, like 600)' : 'Center-to-center distance (inches, like 24 or 23 3/8)'}</label>
      <input value={c2c} onChange={(e) => setC2c(e.target.value)} inputMode={metric ? 'decimal' : 'text'} />

      {cut !== null ? (
        <>
          <div className="result">Cut: {f(cut)}</div>
          <div className="sub">
            {metric ? `${(cut * 25.4).toFixed(1)} mm exact.` : `${cut.toFixed(3)}" exact.`} Deduct {f(vl.takeoff + vr.takeoff, 32)} ({(vl.takeoff + vr.takeoff).toFixed(3)}")
            from the center-to-center distance: {f(vl.takeoff, 32)} at the left, {f(vr.takeoff, 32)} at the right.
          </div>
          <div className="sub" style={{ marginTop: 6 }}>
            Mark each pipe end at <b>{f(mark, 32)}</b> (minimum insertion depth for {sizeLabel(size)}) before pressing.
          </div>
          <ShareButton title="Pipe cut" text={`Pipe cut ${sizeLabel(size)} copper: cut ${f(cut)} for ${f(L!)} center to center. Mark ${f(mark, 32)} from each end (DiWHY)`} />
          {notes.map((n) => <div key={n} className="sub" style={{ marginTop: 6 }}>{n}</div>)}
          {cut <= 0 && <div className="err">Fittings overlap at this distance.</div>}
        </>
      ) : (
        <div className="err">{metric ? 'Enter a distance in millimetres, like 600.' : 'Enter a distance like 24 or 23 3/8.'}</div>
      )}
      <div className="warn">
        Dimensions are from the Viega ProPress copper fitting tables (SM-PP 0926). Other brands differ by a
        fraction of an inch, so check their spec sheet. Measure to the center line of the fitting.
      </div>
    </div>
  );
}
