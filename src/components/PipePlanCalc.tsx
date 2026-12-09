import { planPipes, isTee, type Run, type Turn, type End, type Seg, type Mark } from '../calc/pipeplan';
import Field, { SelectField, num } from './Field';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtFt } from '../units';

/** A run as the user edits it: lengths are text in ft (or m when metric). */
interface Row { len: string; turn: Turn; end: End; branch: string }

const TURNS: { value: Turn; label: string }[] = [
  { value: 'straight', label: 'Straight on' },
  { value: 'l90', label: 'Turn left 90°' },
  { value: 'r90', label: 'Turn right 90°' },
  { value: 'l45', label: 'Turn left 45°' },
  { value: 'r45', label: 'Turn right 45°' },
];
const ENDS: { value: End; label: string }[] = [
  { value: 'none', label: 'Nothing (open end or next run)' },
  { value: 'valve', label: 'Valve' },
  { value: 'cap', label: 'End cap' },
  { value: 'teeL', label: 'Tee, branch to the left (capped)' },
  { value: 'teeR', label: 'Tee, branch to the right (capped)' },
  { value: 'teeLValve', label: 'Tee, branch left with valve' },
  { value: 'teeRValve', label: 'Tee, branch right with valve' },
];

const defaults = (metric: boolean): Row[] => metric
  ? [
      { len: '3.5', turn: 'straight', end: 'teeLValve', branch: '1' },
      { len: '2.5', turn: 'straight', end: 'valve', branch: '1' },
      { len: '2', turn: 'r90', end: 'cap', branch: '1' },
    ]
  : [
      { len: '12', turn: 'straight', end: 'teeLValve', branch: '3' },
      { len: '8', turn: 'straight', end: 'valve', branch: '3' },
      { len: '6', turn: 'r90', end: 'cap', branch: '3' },
    ];

function parseRows(raw: string, fallback: Row[]): Row[] {
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v) || v.length === 0) return fallback;
    return v.map((r) => ({
      len: String(r?.len ?? ''),
      turn: TURNS.some((t) => t.value === r?.turn) ? r.turn : 'straight',
      end: ENDS.some((t) => t.value === r?.end) ? r.end : 'none',
      branch: String(r?.branch ?? '3'),
    }));
  } catch { return fallback; }
}

const W = 320, H = 240, PAD = 34;

function Blueprint({ segs, marks, metric }: { segs: Seg[]; marks: Mark[]; metric: boolean }) {
  const xs = [...segs.flatMap((s) => [s.x1, s.x2]), ...marks.map((m) => m.x)];
  const ys = [...segs.flatMap((s) => [s.y1, s.y2]), ...marks.map((m) => m.y)];
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sc = Math.min((W - 2 * PAD) / Math.max(maxX - minX, 1), (H - 2 * PAD) / Math.max(maxY - minY, 1));
  const ox = (W - (maxX - minX) * sc) / 2 - minX * sc;
  const oy = (H - (maxY - minY) * sc) / 2 - minY * sc;
  const px = (x: number) => ox + x * sc, py = (y: number) => oy + y * sc;

  const grid = [];
  for (let g = 0; g <= W; g += 20) grid.push(<line key={`v${g}`} x1={g} y1={0} x2={g} y2={H} />);
  for (let g = 0; g <= H; g += 20) grid.push(<line key={`h${g}`} x1={0} y1={g} x2={W} y2={g} />);

  return (
    <svg className="dg" viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true" style={{ background: '#0d3b66' }}>
      <g stroke="#ffffff" strokeOpacity={0.13} strokeWidth={0.7}>{grid}</g>
      <rect x={4} y={4} width={W - 8} height={H - 8} fill="none" stroke="#9ed8ff" strokeOpacity={0.6} />
      <g stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round">
        {segs.map((s, i) => <line key={i} x1={px(s.x1)} y1={py(s.y1)} x2={px(s.x2)} y2={py(s.y2)} strokeWidth={s.branch ? 2.5 : 3.5} />)}
      </g>
      {marks.map((m, i) => {
        const x = px(m.x), y = py(m.y);
        if (m.kind === 'elbow90' || m.kind === 'elbow45') return <circle key={i} cx={x} cy={y} r={5} fill="#7fd1ff" stroke="#0d3b66" />;
        if (m.kind === 'tee') return <rect key={i} x={x - 6} y={y - 6} width={12} height={12} fill="#ffd166" stroke="#0d3b66" />;
        if (m.kind === 'valve') return <polygon key={i} points="-7,-6 7,6 7,-6 -7,6" fill="#ff8c42" stroke="#0d3b66" transform={`translate(${x} ${y}) rotate(${m.heading})`} />;
        return <line key={i} x1={0} y1={-6} x2={0} y2={6} stroke="#ffffff" strokeWidth={3.5} transform={`translate(${x} ${y}) rotate(${m.heading})`} />;
      })}
      {segs.map((s, i) => {
        const mx = px((s.x1 + s.x2) / 2), my = py((s.y1 + s.y2) / 2);
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1, d = Math.hypot(dx, dy) || 1;
        const tx = mx + (-dy / d) * 13, ty = my + (dx / d) * 13 + 3;
        return (
          <text key={`t${i}`} x={tx} y={ty} textAnchor="middle" style={{ fill: '#cfeaff', fontSize: 10, fontWeight: 600 }}>
            {s.label ? `${s.label}: ` : ''}{fmtFt(Math.hypot(dx, dy), metric, 1)}
          </text>
        );
      })}
    </svg>
  );
}

export default function PipePlanCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `pipeplan.${n}.${metric ? 'm' : 'i'}`;
  const [raw, setRaw] = usePersisted(k('runs'), JSON.stringify(defaults(metric)));
  const [stickId, setStickId] = usePersisted(k('stick'), metric ? '3' : '10');
  const [waste, setWaste] = usePersisted('pipeplan.waste', 10);
  const unit = metric ? 'm' : 'ft';

  const rows = parseRows(raw, defaults(metric));
  const save = (next: Row[]) => setRaw(JSON.stringify(next));
  const edit = (i: number, patch: Partial<Row>) => save(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const sticks = metric ? ['3', '6'] : ['10', '20'];
  const stickFt = toFt(Number(stickId), metric);

  const runs: Run[] = rows.map((r) => ({ lenFt: toFt(num(r.len), metric), turn: r.turn, end: r.end, branchFt: toFt(num(r.branch), metric) }));
  const valid = runs.every((r) => Number.isFinite(r.lenFt) && r.lenFt > 0 && (!isTee(r.end) || (Number.isFinite(r.branchFt) && r.branchFt > 0)));
  const plan = valid ? planPipes(runs, stickFt, waste) : null;

  const summary = plan
    ? `Pipe plan: ${fmtFt(plan.pipeFt, metric, 1)} of pipe. ${plan.items.map((it) => `${it.qty} x ${it.name}`).join(', ')} (DiWHY)`
    : '';

  return (
    <div className="card">
      <h2>Pipe plan</h2>
      <div className="sub" style={{ marginBottom: 8 }}>
        Describe the route run by run, seen from above. The blueprint redraws and the parts list is counted for you.
      </div>
      {plan ? <Blueprint segs={plan.segs} marks={plan.marks} metric={metric} /> : <div className="err">Every run needs a length{rows.some((r) => isTee(r.end)) ? ' (and every tee a branch length)' : ''} in {metric ? 'metres' : 'feet'}.</div>}
      <div className="sub" style={{ marginBottom: 10 }}>
        <b style={{ color: '#7fd1ff' }}>●</b> elbow &nbsp; <b style={{ color: '#ffd166' }}>■</b> tee &nbsp; <b style={{ color: '#ff8c42' }}>⧓</b> valve &nbsp; <b>|</b> cap
      </div>

      {rows.map((r, i) => (
        <div key={i} style={{ borderTop: '1px solid var(--line)', paddingTop: 10, marginTop: 10 }}>
          <div className="row">
            <Field label={`Run ${i + 1} length (${unit})`} value={r.len} onChange={(v) => edit(i, { len: v })} />
            {i > 0
              ? <SelectField<Turn> label="Start with" value={r.turn} onChange={(v) => edit(i, { turn: v })} options={TURNS} />
              : <div><label>Start with</label><input value="Start of the route" disabled /></div>}
          </div>
          <div className="row">
            <SelectField<End> label="Finish with" value={r.end} onChange={(v) => edit(i, { end: v })} options={ENDS} />
            {isTee(r.end) && <Field label={`Branch length (${unit})`} value={r.branch} onChange={(v) => edit(i, { branch: v })} />}
          </div>
          {rows.length > 1 && <button className="share" onClick={() => save(rows.filter((_, j) => j !== i))}>Remove run {i + 1}</button>}
        </div>
      ))}
      <div style={{ marginTop: 12 }}>
        <button className="share" onClick={() => save([...rows, { len: metric ? '2' : '6', turn: 'l90', end: 'none', branch: metric ? '1' : '3' }])}>Add a run</button>
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <SelectField label="Pipe comes in lengths of" value={stickId} onChange={setStickId}
          options={sticks.map((s) => ({ value: s, label: `${s} ${unit}` }))} />
        <SelectField label="Extra for cuts" value={String(waste)} onChange={(v) => setWaste(Number(v))}
          options={[0, 5, 10, 15].map((n) => ({ value: String(n), label: `${n}%` }))} />
      </div>

      {plan && (
        <>
          <div className="result">{plan.sticks} length{plan.sticks === 1 ? '' : 's'}</div>
          <div className="sub">{fmtFt(plan.pipeFt, metric, 1)} of pipe in the route, plus the extra for cuts.</div>
          <table>
            <tbody>
              {plan.items.map((it) => (
                <tr key={it.name}><td>{it.name}</td><td style={{ textAlign: 'right', fontWeight: 700 }}>{it.qty}</td></tr>
              ))}
            </tbody>
          </table>
          <ShareButton title="Pipe plan" text={summary} />
        </>
      )}
      <div className="warn">
        A planning aid: fittings use up some pipe at each joint, so cut to the Pipe cut tool, not these lengths. Add
        a union next to anything you may need to replace, and check local code for valve and support requirements.
      </div>
    </div>
  );
}
