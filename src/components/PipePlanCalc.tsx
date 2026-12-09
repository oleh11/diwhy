import { useRef, useState } from 'react';
import { planGraph, neighbors, turnAt, type Graph, type GNode, type Fit, type NodeKind } from '../calc/pipeplan';
import Field, { SelectField, num } from './Field';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { fmtFt, FT_PER_M } from '../units';

const CELL = 20;            // pixels per grid square
const COLS = 16, ROWS = 14;
const W = COLS * CELL, H = ROWS * CELL;
const SNAP = 0.5;           // squares
const HISTORY = 40;

const EXAMPLE: Graph = {
  nodes: [
    { id: 1, x: 2, y: 11, fit: 'none' }, { id: 2, x: 8, y: 11, fit: 'none' }, { id: 3, x: 13, y: 11, fit: 'none' },
    { id: 4, x: 13, y: 6, fit: 'cap' }, { id: 5, x: 8, y: 6, fit: 'valve' },
  ],
  edges: [[1, 2], [2, 3], [3, 4], [2, 5]],
};

function parseGraph(raw: string): Graph {
  try {
    const g = JSON.parse(raw);
    const ids = new Set<number>();
    const nodes: GNode[] = (g.nodes as GNode[]).map((n) => {
      if (!Number.isFinite(n.x) || !Number.isFinite(n.y) || !Number.isFinite(n.id) || ids.has(n.id)) throw new Error('bad node');
      ids.add(n.id);
      return { id: n.id, x: n.x, y: n.y, fit: n.fit === 'valve' || n.fit === 'cap' ? n.fit : 'none' };
    });
    const edges = (g.edges as [number, number][]).filter(([a, b]) => ids.has(a) && ids.has(b) && a !== b);
    return nodes.length >= 2 ? { nodes, edges } : EXAMPLE;
  } catch { return EXAMPLE; }
}

const snap = (v: number) => Math.round(v / SNAP) * SNAP;
const inside = (x: number, y: number) => x >= 0.5 && x <= COLS - 0.5 && y >= 0.5 && y <= ROWS - 0.5;

type Sel = { t: 'node'; id: number } | { t: 'edge'; i: number } | null;

function EdgeLength({ cells, cellFt, metric, onSet }: { cells: number; cellFt: number; metric: boolean; onSet: (cells: number) => void }) {
  const shown = (cells * cellFt) / (metric ? FT_PER_M : 1);
  const [txt, setTxt] = useState(String(Number(shown.toFixed(2))));
  return (
    <Field label={`Exact length (${metric ? 'm' : 'ft'})`} value={txt}
      onChange={(v) => {
        setTxt(v);
        const n = num(v);
        if (Number.isFinite(n) && n > 0) onSet((n * (metric ? FT_PER_M : 1)) / cellFt);
      }} />
  );
}

export default function PipePlanCalc() {
  const { metric } = useSettings();
  const [raw, setRaw] = usePersisted('pipeplan2.graph', JSON.stringify(EXAMPLE));
  const [cellIdx, setCellIdx] = usePersisted('pipeplan2.cell', 0);
  const [angleSnap, setAngleSnap] = usePersisted('pipeplan2.angle', true);
  const [stickId, setStickId] = usePersisted('pipeplan2.stick', 0);
  const [waste, setWaste] = usePersisted('pipeplan2.waste', 10);
  const [sel, setSel] = useState<Sel>(null);
  const [histLen, setHistLen] = useState(0);
  const hist = useRef<string[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; moved: boolean } | null>(null);

  const g = parseGraph(raw);
  const cells = metric ? [0.5, 1, 2] : [1, 2, 5];
  const cellFt = cells[cellIdx] * (metric ? FT_PER_M : 1);
  const sticks = metric ? [3, 6] : [10, 20];
  const stickFt = sticks[stickId] * (metric ? FT_PER_M : 1);
  const unit = metric ? 'm' : 'ft';
  const plan = planGraph(g, cellFt, stickFt, waste);

  const record = () => {
    hist.current.push(raw);
    if (hist.current.length > HISTORY) hist.current.shift();
    setHistLen(hist.current.length);
  };
  const commit = (next: Graph) => { record(); setRaw(JSON.stringify(next)); };
  const undo = () => {
    const prev = hist.current.pop();
    setHistLen(hist.current.length);
    if (prev) { setRaw(prev); setSel(null); }
  };

  const node = (id: number) => g.nodes.find((n) => n.id === id);
  const newId = () => Math.max(0, ...g.nodes.map((n) => n.id)) + 1;

  /* ---------- dragging ---------- */

  function toCells(e: React.PointerEvent) {
    const el = svg.current!;
    const m = el.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x / CELL, y: p.y / CELL };
  }

  function onNodeDown(e: React.PointerEvent, id: number) {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { id, sx: e.clientX, sy: e.clientY, moved: false };
  }

  function onMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
      d.moved = true;
      record();
    }
    const p = toCells(e);
    let x = snap(p.x), y = snap(p.y);
    const nb = neighbors(g, d.id);
    if (angleSnap && nb.length === 1) {
      const r = node(nb[0]);
      if (r) {
        const ang = Math.round(Math.atan2(p.y - r.y, p.x - r.x) / (Math.PI / 4)) * (Math.PI / 4);
        const len = Math.max(SNAP, snap(Math.hypot(p.x - r.x, p.y - r.y)));
        x = r.x + Math.cos(ang) * len; y = r.y + Math.sin(ang) * len;
      }
    }
    x = Math.round(x * 1000) / 1000; y = Math.round(y * 1000) / 1000;
    if (!inside(x, y)) return;
    setRaw(JSON.stringify({ ...g, nodes: g.nodes.map((n) => (n.id === d.id ? { ...n, x, y } : n)) }));
  }

  function onUp() {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) setSel({ t: 'node', id: d.id });
  }

  /* ---------- editing ---------- */

  function addBranch(from: GNode) {
    const nb = neighbors(g, from.id).map((i) => node(i)!).filter(Boolean);
    const dirs: [number, number][] = [];
    if (nb.length === 1) {
      const dx = from.x - nb[0].x, dy = from.y - nb[0].y, l = Math.hypot(dx, dy) || 1;
      dirs.push([dx / l, dy / l]); // carry straight on
    } else if (nb.length >= 2) {
      const dx = nb[0].x - from.x, dy = nb[0].y - from.y, l = Math.hypot(dx, dy) || 1;
      dirs.push([-dy / l, dx / l], [dy / l, -dx / l]); // square off to either side
    } else dirs.push([1, 0]);
    for (let a = 0; a < 8; a++) dirs.push([Math.cos((a * Math.PI) / 4), Math.sin((a * Math.PI) / 4)]);
    for (const [ux, uy] of dirs) {
      for (const len of [4, 3, 2, 1]) {
        const x = Math.round((from.x + ux * len) * 1000) / 1000, y = Math.round((from.y + uy * len) * 1000) / 1000;
        const clash = g.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 0.7);
        const doubled = nb.some((n) => { const nl = Math.hypot(n.x - from.x, n.y - from.y) || 1; return Math.hypot((n.x - from.x) / nl - ux, (n.y - from.y) / nl - uy) < 0.1; });
        if (inside(x, y) && !clash && !doubled) {
          const id = newId();
          commit({ nodes: [...g.nodes, { id, x, y, fit: 'none' }], edges: [...g.edges, [from.id, id]] });
          setSel({ t: 'node', id });
          return;
        }
      }
    }
  }

  function splitEdge(i: number) {
    const [a, b] = g.edges[i];
    const p = node(a)!, q = node(b)!;
    const id = newId();
    const mid = { id, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, fit: 'none' as Fit };
    const edges = g.edges.slice();
    edges.splice(i, 1, [a, id], [id, b]);
    commit({ nodes: [...g.nodes, mid], edges });
    setSel({ t: 'node', id });
  }

  function removeNode(id: number) {
    const nb = neighbors(g, id);
    let edges = g.edges.filter(([a, b]) => a !== id && b !== id);
    if (nb.length === 2 && !edges.some(([a, b]) => (a === nb[0] && b === nb[1]) || (a === nb[1] && b === nb[0]))) edges = [...edges, [nb[0], nb[1]]];
    commit({ nodes: g.nodes.filter((n) => n.id !== id), edges });
    setSel(null);
  }

  function removeEdge(i: number) {
    const edges = g.edges.filter((_, j) => j !== i);
    const used = new Set(edges.flat());
    const nodes = g.nodes.filter((n) => used.has(n.id));
    commit(nodes.length >= 2 ? { nodes, edges } : g);
    setSel(null);
  }

  function setFit(id: number, fit: Fit) {
    commit({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, fit } : n)) });
  }

  function setEdgeLength(i: number, lenCells: number) {
    const [a, b] = g.edges[i];
    const da = neighbors(g, a).length, db = neighbors(g, b).length;
    const [keep, mv] = db <= da ? [a, b] : [b, a];
    const k = node(keep)!, m = node(mv)!;
    const dx = m.x - k.x, dy = m.y - k.y, l = Math.hypot(dx, dy) || 1;
    const x = Math.round((k.x + (dx / l) * lenCells) * 1000) / 1000, y = Math.round((k.y + (dy / l) * lenCells) * 1000) / 1000;
    if (!inside(x, y)) return;
    setRaw(JSON.stringify({ ...g, nodes: g.nodes.map((n) => (n.id === mv ? { ...n, x, y } : n)) }));
  }

  /* ---------- drawing ---------- */

  const grid = [];
  for (let c = 0; c <= COLS; c++) grid.push(<line key={`v${c}`} x1={c * CELL} y1={0} x2={c * CELL} y2={H} />);
  for (let r = 0; r <= ROWS; r++) grid.push(<line key={`h${r}`} x1={0} y1={r * CELL} x2={W} y2={r * CELL} />);

  const glyph = (n: GNode, k: NodeKind) => {
    const x = n.x * CELL, y = n.y * CELL;
    const first = neighbors(g, n.id).map((i) => node(i)!).find(Boolean);
    const heading = first ? (Math.atan2(first.y - n.y, first.x - n.x) * 180) / Math.PI : 0;
    switch (k) {
      case 'elbow90': case 'elbow45': return <circle cx={x} cy={y} r={6} fill="#7fd1ff" stroke="#0d3b66" />;
      case 'tee': case 'cross': return <rect x={x - 7} y={y - 7} width={14} height={14} fill="#ffd166" stroke="#0d3b66" />;
      case 'valve': return <polygon points="-8,-7 8,7 8,-7 -8,7" fill="#ff8c42" stroke="#0d3b66" transform={`translate(${x} ${y}) rotate(${heading})`} />;
      case 'cap': return <line x1={0} y1={-7} x2={0} y2={7} stroke="#fff" strokeWidth={4} transform={`translate(${x} ${y}) rotate(${heading})`} />;
      case 'open': return <circle cx={x} cy={y} r={4} fill="#0d3b66" stroke="#fff" strokeWidth={1.5} />;
      case 'many': return <circle cx={x} cy={y} r={7} fill="#ff6b6b" />;
      default: return <circle cx={x} cy={y} r={3} fill="#fff" />;
    }
  };

  const selNode = sel?.t === 'node' ? node(sel.id) : undefined;
  const selEdge = sel?.t === 'edge' ? g.edges[sel.i] : undefined;
  const selEdgeCells = selEdge ? Math.hypot(node(selEdge[0])!.x - node(selEdge[1])!.x, node(selEdge[0])!.y - node(selEdge[1])!.y) : 0;
  const selDeg = selNode ? neighbors(g, selNode.id).length : 0;
  const selKind = selNode ? plan.kinds.get(selNode.id) : undefined;
  const KIND_TEXT: Record<NodeKind, string> = {
    lone: 'Unconnected point', open: 'Open end', cap: 'End cap', valve: 'Valve', joint: 'Straight joint',
    elbow90: '90° elbow', elbow45: '45° elbow', tee: 'Tee', cross: 'Cross', many: 'Too many pipes here',
  };

  const summary = `Pipe plan: ${fmtFt(plan.pipeFt, metric, 1)} of pipe. ${plan.items.map((it) => `${it.qty} x ${it.name}`).join(', ')} (DiWHY)`;

  return (
    <div className="card">
      <h2>Pipe plan</h2>
      <div className="sub" style={{ marginBottom: 8 }}>
        Drag the points to lay out your pipe. Tap a point or a pipe to add a valve, a tee or a bend. The parts list
        updates as you move things.
      </div>
      <div className="row">
        <SelectField label="Each grid square is" value={String(cellIdx)} onChange={(v) => setCellIdx(Number(v))}
          options={cells.map((c, i) => ({ value: String(i), label: `${c} ${unit}` }))} />
        <SelectField label="Angles" value={angleSnap ? 'snap' : 'free'} onChange={(v) => setAngleSnap(v === 'snap')}
          options={[{ value: 'snap', label: 'Snap to 45° steps' }, { value: 'free', label: 'Free' }]} />
      </div>

      <svg ref={svg} className="dg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Pipe layout canvas"
        style={{ background: '#0d3b66', touchAction: 'none', userSelect: 'none', marginTop: 10 }}
        onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={(e) => { if ((e.target as Element).tagName !== 'circle') setSel(null); }}>
        <g stroke="#ffffff" strokeOpacity={0.14} strokeWidth={0.7}>{grid}</g>
        {g.edges.map(([a, b], i) => {
          const p = node(a)!, q = node(b)!;
          const on = sel?.t === 'edge' && sel.i === i;
          const mx = ((p.x + q.x) / 2) * CELL, my = ((p.y + q.y) / 2) * CELL;
          const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
          return (
            <g key={`${a}-${b}`}>
              <line x1={p.x * CELL} y1={p.y * CELL} x2={q.x * CELL} y2={q.y * CELL} stroke={on ? '#ffd166' : '#ffffff'} strokeWidth={on ? 5 : 3.5} strokeLinecap="round" />
              <line x1={p.x * CELL} y1={p.y * CELL} x2={q.x * CELL} y2={q.y * CELL} stroke="transparent" strokeWidth={22}
                onClick={(e) => { e.stopPropagation(); setSel({ t: 'edge', i }); }} />
              <text x={mx + (-dy / l) * 11} y={my + (dx / l) * 11 + 3} textAnchor="middle" style={{ fill: '#cfeaff', fontSize: 9, fontWeight: 600, pointerEvents: 'none' }}>
                {fmtFt(plan.edgeFt[i], metric, 1)}
              </text>
            </g>
          );
        })}
        {g.nodes.map((n) => (
          <g key={n.id}>
            {glyph(n, plan.kinds.get(n.id) ?? 'lone')}
            {sel?.t === 'node' && sel.id === n.id && <circle cx={n.x * CELL} cy={n.y * CELL} r={11} fill="none" stroke="#ffd166" strokeWidth={2} />}
            <circle cx={n.x * CELL} cy={n.y * CELL} r={17} fill="transparent" style={{ cursor: 'grab' }}
              onPointerDown={(e) => onNodeDown(e, n.id)} onClick={(e) => e.stopPropagation()} />
          </g>
        ))}
      </svg>
      <div className="sub" style={{ margin: '6px 0 10px' }}>
        <b style={{ color: '#7fd1ff' }}>●</b> elbow &nbsp; <b style={{ color: '#ffd166' }}>■</b> tee &nbsp; <b style={{ color: '#ff8c42' }}>⧓</b> valve &nbsp; <b>|</b> cap &nbsp; ○ open end
      </div>

      <div className="row">
        <button className="share" onClick={undo} disabled={histLen === 0} style={{ opacity: histLen ? 1 : 0.45 }}>Undo</button>
        <button className="share" onClick={() => { commit(EXAMPLE); setSel(null); }}>Start over</button>
      </div>

      {selNode && (
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 10 }}>
          <b>{selKind ? KIND_TEXT[selKind] : 'Point'}</b>
          {selKind === 'elbow90' || selKind === 'elbow45' ? <span className="sub"> ({(turnAt(g, selNode.id) ?? 0).toFixed(0)}° turn)</span> : null}
          {(selDeg === 1 || selDeg === 2) && (
            <SelectField<Fit> label="Fitting here" value={selNode.fit} onChange={(v) => setFit(selNode.id, v)}
              options={selDeg === 1
                ? [{ value: 'none', label: 'Open end' }, { value: 'valve', label: 'Valve' }, { value: 'cap', label: 'End cap' }]
                : [{ value: 'none', label: 'Elbow or joint (automatic)' }, { value: 'valve', label: 'Valve in the line' }]} />
          )}
          <div className="row" style={{ marginTop: 8 }}>
            <button className="share" onClick={() => addBranch(selNode)}>{selDeg === 1 ? 'Extend pipe' : selDeg === 0 ? 'Add pipe' : 'Add branch (tee)'}</button>
            <button className="share" disabled={g.nodes.length <= 2} onClick={() => removeNode(selNode.id)}>
              {selDeg === 2 ? 'Remove point' : 'Delete point'}
            </button>
          </div>
        </div>
      )}
      {selEdge && (
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 10 }} key={`e${sel!.t === 'edge' ? sel!.i : 0}-${selEdge.join('-')}`}>
          <b>Pipe, {fmtFt(plan.edgeFt[(sel as { i: number }).i], metric, 2)}</b>
          <EdgeLength cells={selEdgeCells} cellFt={cellFt} metric={metric} onSet={(c) => setEdgeLength((sel as { i: number }).i, c)} />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="share" onClick={() => splitEdge((sel as { i: number }).i)}>Add a point here</button>
            <button className="share" onClick={() => removeEdge((sel as { i: number }).i)}>Delete pipe</button>
          </div>
        </div>
      )}

      <div className="row" style={{ marginTop: 12 }}>
        <SelectField label="Pipe comes in lengths of" value={String(stickId)} onChange={(v) => setStickId(Number(v))}
          options={sticks.map((s, i) => ({ value: String(i), label: `${s} ${unit}` }))} />
        <SelectField label="Extra for cuts" value={String(waste)} onChange={(v) => setWaste(Number(v))}
          options={[0, 5, 10, 15].map((n) => ({ value: String(n), label: `${n}%` }))} />
      </div>

      <div className="result">{plan.sticks} length{plan.sticks === 1 ? '' : 's'}</div>
      <div className="sub">{fmtFt(plan.pipeFt, metric, 1)} of pipe in the plan, plus the extra for cuts.</div>
      <table>
        <tbody>
          {plan.items.map((it) => (
            <tr key={it.name}><td>{it.name}</td><td style={{ textAlign: 'right', fontWeight: 700 }}>{it.qty}</td></tr>
          ))}
        </tbody>
      </table>
      {plan.warnings.map((w) => <div key={w} className="err" style={{ marginTop: 8 }}>{w}</div>)}
      <ShareButton title="Pipe plan" text={summary} />
      <div className="warn">
        A planning aid: fittings use up some pipe at each joint, so cut to the Pipe cut tool, not these lengths. Add a
        union next to anything you may need to replace, and check local code for valve and support requirements.
      </div>
    </div>
  );
}
