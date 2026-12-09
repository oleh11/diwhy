import { useState } from 'react';
import { parseInches, formatInches } from '../calc/inches';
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

function describe(kind: KindId, v: Variant, size: SizeId): PipeEnd {
  const short: Record<KindId, string> = {
    elbow90: '90° elbow', elbow45: '45° elbow', coupling: 'Coupling', elbow90red: 'Reducing 90°',
    reducer: 'Reducer', teeRun: 'Tee (run)', teeBranch: 'Tee (branch)',
  };
  const otherBigger = v.other !== undefined && SIZES.findIndex((s) => sizeLabel(s.id) === v.other) > SIZES.findIndex((s) => s.id === size);
  return { kind, label: short[kind], take: formatInches(v.takeoff, 32), bigHere: kind === 'reducer' ? !otherBigger : true };
}

export default function PipeCalc() {
  const [c2c, setC2c] = useState('24');
  const [size, setSize] = useState<SizeId>('3/4');
  const [left, setLeft] = useState<EndState>({ kind: 'elbow90', variant: 'std' });
  const [right, setRight] = useState<EndState>({ kind: 'elbow90', variant: 'std' });

  const l = valid(left, size);
  const r = valid(right, size);
  const vl = variantsFor(l.kind, size).find((v) => v.id === l.variant)!;
  const vr = variantsFor(r.kind, size).find((v) => v.id === r.variant)!;

  const L = parseInches(c2c);
  const cut = L === null ? null : L - vl.takeoff - vr.takeoff;
  const mark = insertionDepth(size);
  const notes = [vl.note, vr.note].filter((n, i, a): n is string => !!n && a.indexOf(n) === i);

  return (
    <div className="card">
      <h2>Pipe cut length, Viega ProPress copper</h2>
      <PipeDiagram
        c2c={L === null ? '?' : formatInches(L)}
        cut={cut === null ? '?' : formatInches(cut)}
        left={describe(l.kind, vl, size)}
        right={describe(r.kind, vr, size)}
      />

      <SelectField
        label="Copper pipe size (the pipe you are cutting)"
        value={size}
        onChange={(s) => { setSize(s); setLeft(valid(left, s)); setRight(valid(right, s)); }}
        options={SIZES.map((s) => ({ value: s.id, label: s.label }))}
      />
      <EndPicker title="Left end" size={size} end={l} onChange={setLeft} />
      <EndPicker title="Right end" size={size} end={r} onChange={setRight} />

      <label>Center-to-center distance (inches, like 24 or 23 3/8)</label>
      <input value={c2c} onChange={(e) => setC2c(e.target.value)} />

      {cut !== null ? (
        <>
          <div className="result">Cut: {formatInches(cut)}</div>
          <div className="sub">
            {cut.toFixed(3)}" exact. Deduct {formatInches(vl.takeoff + vr.takeoff, 32)} ({(vl.takeoff + vr.takeoff).toFixed(3)}")
            from the center-to-center distance: {formatInches(vl.takeoff, 32)} at the left, {formatInches(vr.takeoff, 32)} at the right.
          </div>
          <div className="sub" style={{ marginTop: 6 }}>
            Mark each pipe end at <b>{formatInches(mark, 32)}</b> (minimum insertion depth for {sizeLabel(size)}) before pressing.
          </div>
          {notes.map((n) => <div key={n} className="sub" style={{ marginTop: 6 }}>{n}</div>)}
          {cut <= 0 && <div className="err">Fittings overlap at this distance.</div>}
        </>
      ) : (
        <div className="err">Enter a distance like 24 or 23 3/8.</div>
      )}
      <div className="warn">
        Dimensions are from the Viega ProPress copper fitting tables (SM-PP 0926). Other brands differ by a
        fraction of an inch, so check their spec sheet. Measure to the center line of the fitting.
      </div>
    </div>
  );
}
