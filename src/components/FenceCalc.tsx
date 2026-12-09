import { fenceNeeded } from '../calc/fence';
import Field, { SelectField, num, allPositive } from './Field';
import { FenceDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtFt, fmtIn } from '../units';

const SPACING = [6, 8];
const HEIGHTS = [3, 4, 5, 6, 8];
const PICKETS = [
  { value: 3.5, label: '1x4 (3-1/2 in wide)' },
  { value: 5.5, label: '1x6 (5-1/2 in wide)' },
];
const GAPS = [
  { value: 0, label: 'No gap (privacy)' },
  { value: 0.25, label: '1/4 in' },
  { value: 1, label: '1 in' },
  { value: 3.5, label: '3-1/2 in (picket look)' },
];

export default function FenceCalc() {
  const { metric } = useSettings();
  const [run, setRun] = usePersisted(`fence.run.${metric ? 'm' : 'i'}`, metric ? '15' : '50');
  const [spacing, setSpacing] = usePersisted('fence.spacing', 8);
  const [height, setHeight] = usePersisted('fence.height', 6);
  const [pw, setPw] = usePersisted('fence.pw', 5.5);
  const [gap, setGap] = usePersisted('fence.gap', 0.25);
  const unit = metric ? 'm' : 'ft';

  const R = toFt(num(run), metric);
  const r = allPositive(R) ? fenceNeeded({ runFt: R, postSpacingFt: spacing, heightFt: height, picketWidthIn: pw, picketGapIn: gap }) : null;

  return (
    <div className="card">
      <h2>Fence posts, rails and pickets</h2>
      <FenceDiagram run={`${run || '?'} ${unit}`} posts={r ? r.posts : 6} pickets={r ? r.pickets : 20} height={fmtFt(height, metric, 1)} />
      <Field label={`Total fence run (${unit})`} value={run} onChange={setRun} />
      <div className="row">
        <SelectField label="Post spacing" value={String(spacing)} onChange={(v) => setSpacing(Number(v))}
          options={SPACING.map((v) => ({ value: String(v), label: fmtFt(v, metric, 1) }))} />
        <SelectField label="Fence height" value={String(height)} onChange={(v) => setHeight(Number(v))}
          options={HEIGHTS.map((v) => ({ value: String(v), label: fmtFt(v, metric, 1) }))} />
      </div>
      <div className="row">
        <SelectField label="Picket" value={String(pw)} onChange={(v) => setPw(Number(v))}
          options={PICKETS.map((o) => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Gap between pickets" value={String(gap)} onChange={(v) => setGap(Number(v))}
          options={GAPS.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>

      {r ? (
        <>
          <div className="result">{r.posts} posts, {r.pickets} pickets</div>
          <div className="sub">
            {r.sections} section{r.sections === 1 ? '' : 's'} of at most {fmtFt(spacing, metric, 1)}, {r.rails} rails
            ({r.railsPerSection} per section). Set 4x4 posts in holes about {fmtIn(10, metric)} wide and {fmtIn(r.depthIn, metric)} deep,
            roughly {r.cuFtPerPost.toFixed(1)} cu ft of concrete each: {r.bags} bags of 80 lb ({Math.round(80 * 0.4536)} kg) in total.
          </div>
          <ShareButton title="Fence" text={`Fence ${run} ${unit}, ${fmtFt(height, metric, 1)} tall: ${r.posts} posts, ${r.rails} rails, ${r.pickets} pickets, ${r.bags} bags of 80 lb concrete (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the fence length in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Corner and gate posts, and any slope, need extra posts. Frost depth in your area may call for deeper holes.
        Check property lines and local permit rules before building.
      </div>
    </div>
  );
}
