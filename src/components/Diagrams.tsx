/** Schematic diagrams (not to scale) that redraw as the inputs change. */
import type { ReactNode } from 'react';
import type { KindId } from '../data/propress';

function Svg({ h, children }: { h: number; children: ReactNode }) {
  return (
    <svg className="dg" viewBox={`0 0 320 ${h}`} role="img" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Horizontal dimension line with end ticks and a centered label. */
function DimH({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g className="dim">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <line x1={x1} y1={y - 5} x2={x1} y2={y + 5} />
      <line x1={x2} y1={y - 5} x2={x2} y2={y + 5} />
      <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle">{label}</text>
    </g>
  );
}

function DimV({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  return (
    <g className="dim">
      <line x1={x} y1={y1} x2={x} y2={y2} />
      <line x1={x - 5} y1={y1} x2={x + 5} y2={y1} />
      <line x1={x - 5} y1={y2} x2={x + 5} y2={y2} />
      <text x={x - 8} y={(y1 + y2) / 2 + 4} textAnchor="end">{label}</text>
    </g>
  );
}

/* ---------- Pipe ---------- */

const PIPE_Y = 76; // pipe center line

/**
 * One fitting drawn for the LEFT end: the pipe enters from the right and the center line is at x = cx.
 * The right end reuses this mirrored.
 */
function Glyph({ kind, cx, bigHere }: { kind: KindId; cx: number; bigHere: boolean }) {
  const y = PIPE_Y;
  switch (kind) {
    case 'elbow90':
    case 'elbow90red':
      return <path className="fit" d={`M${cx - 17},${y - 38} H${cx + 17} V${y - 17} H${cx + 36} V${y + 17} H${cx - 17} Z`} />;
    case 'elbow45':
      return (
        <g className="fit">
          <rect x={cx - 17} y={y - 42} width={34} height={46} rx={4} transform={`rotate(-45 ${cx} ${y})`} />
          <rect x={cx - 10} y={y - 17} width={46} height={34} rx={4} />
        </g>
      );
    case 'coupling':
      return (
        <g>
          <rect className="pipe" x={cx - 44} y={y - 9} width={34} height={18} />
          <rect className="fit" x={cx - 12} y={y - 17} width={48} height={34} rx={4} />
        </g>
      );
    case 'reducer': {
      const hl = bigHere ? 24 : 44; // height of the far end
      const hr = 34;
      return (
        <g>
          <rect className="pipe" x={cx - 44} y={y - (bigHere ? 6 : 12)} width={34} height={bigHere ? 12 : 24} />
          <polygon className="fit" points={`${cx - 14},${y - hl / 2} ${cx + 36},${y - hr / 2} ${cx + 36},${y + hr / 2} ${cx - 14},${y + hl / 2}`} />
        </g>
      );
    }
    case 'teeRun':
      return (
        <g>
          <rect className="pipe" x={cx - 44} y={y - 9} width={24} height={18} />
          <path className="fit" d={`M${cx - 22},${y - 17} H${cx - 17} V${y - 40} H${cx + 17} V${y - 17} H${cx + 36} V${y + 17} H${cx - 22} Z`} />
        </g>
      );
    case 'teeBranch':
      return (
        <path className="fit" d={`M${cx - 17},${y - 46} H${cx + 17} V${y - 17} H${cx + 36} V${y + 17} H${cx + 17} V${y + 46} H${cx - 17} Z`} />
      );
  }
}

export interface PipeEnd {
  kind: KindId;
  label: string;
  take: string;
  /** Reducers: true when the pipe is in the larger end. */
  bigHere: boolean;
}

export function PipeDiagram({ c2c, cut, left, right, mark }: { c2c: string; cut: string; left: PipeEnd; right: PipeEnd; mark: string }) {
  const cxL = 46, cxR = 274, vis = 16;
  return (
    <Svg h={178}>
      <DimH x1={cxL} x2={cxR} y={18} label={`Center to center ${c2c}`} />
      <line className="center" x1={cxL} y1={26} x2={cxL} y2={128} />
      <line className="center" x1={cxR} y1={26} x2={cxR} y2={128} />
      {/* pipe, stop to stop */}
      <rect className="pipe" x={cxL + vis} y={PIPE_Y - 9} width={cxR - cxL - vis * 2} height={18} />
      <Glyph kind={left.kind} cx={cxL} bigHere={left.bigHere} />
      <g transform={`translate(${2 * cxR} 0) scale(-1 1)`}>
        <Glyph kind={right.kind} cx={cxR} bigHere={right.bigHere} />
      </g>
      <text x={160} y={108} textAnchor="middle" className="small">Mark {mark} from each pipe end</text>
      <text x={cxL} y={136} textAnchor="middle" className="small">{left.label}</text>
      <text x={cxR} y={136} textAnchor="middle" className="small">{right.label}</text>
      <DimH x1={cxL} x2={cxL + vis} y={156} label="" />
      <text x={cxL + vis / 2} y={173} textAnchor="middle" className="small">{left.take}</text>
      <DimH x1={cxR - vis} x2={cxR} y={156} label="" />
      <text x={cxR - vis / 2} y={173} textAnchor="middle" className="small">{right.take}</text>
      <DimH x1={cxL + vis} x2={cxR - vis} y={156} label={`Cut ${cut}`} />
    </Svg>
  );
}

/* ---------- Repair ---------- */

export function RepairDiagram({ gap, piece, single }: { gap: string; piece: string; single: boolean }) {
  const y = 70;
  const leftEnd = single ? 150 : 76, rightEnd = single ? 170 : 244;
  return (
    <Svg h={150}>
      {/* old pipes, drawn dimmer */}
      <rect className="pipe old" x={0} y={y - 9} width={leftEnd} height={18} />
      <rect className="pipe old" x={rightEnd} y={y - 9} width={320 - rightEnd} height={18} />
      {/* new piece */}
      {!single && <rect className="pipe" x={leftEnd + 8} y={y - 9} width={rightEnd - leftEnd - 16} height={18} />}
      {/* couplings */}
      {single ? (
        <rect className="fit" x={118} y={y - 17} width={84} height={34} rx={4} />
      ) : (
        <>
          <rect className="fit" x={leftEnd - 22} y={y - 17} width={52} height={34} rx={4} />
          <rect className="fit" x={rightEnd - 30} y={y - 17} width={52} height={34} rx={4} />
        </>
      )}
      <DimH x1={leftEnd} x2={rightEnd} y={22} label={`Gap ${gap}`} />
      <line className="center" x1={leftEnd} y1={28} x2={leftEnd} y2={y - 20} />
      <line className="center" x1={rightEnd} y1={28} x2={rightEnd} y2={y - 20} />
      {!single && <DimH x1={leftEnd + 8} x2={rightEnd - 8} y={132} label={`New piece ${piece}`} />}
      {!single && <text x={leftEnd + 4} y={y + 32} textAnchor="middle" className="small">slip coupling</text>}
      {!single && <text x={rightEnd - 4} y={y + 32} textAnchor="middle" className="small">slip coupling</text>}
      {single && <text x={160} y={y + 32} textAnchor="middle" className="small">one slip coupling</text>}
    </Svg>
  );
}

/* ---------- Wire ---------- */

export function WireDiagram({ distance, amps, volts, drop, gauge, awg }: {
  distance: string; amps: string; volts: string; drop: string; gauge: string; awg: number | null;
}) {
  // Heavier gauge (smaller AWG number) draws as a thicker wire.
  const w = awg === null ? 3 : Math.max(2.5, Math.min(12, 2.5 + (14 - awg) * 0.62));
  return (
    <Svg h={128}>
      <rect className="fit" x={14} y={36} width={56} height={46} rx={8} />
      <text x={42} y={56} textAnchor="middle" className="strong">{volts}</text>
      <text x={42} y={72} textAnchor="middle" className="small">source</text>
      <rect className="fit" x={250} y={36} width={56} height={46} rx={8} />
      <text x={278} y={56} textAnchor="middle" className="strong">{amps}</text>
      <text x={278} y={72} textAnchor="middle" className="small">load</text>
      <line className="wire" style={{ strokeWidth: w }} x1={70} y1={48} x2={250} y2={48} />
      <line className="wire" style={{ strokeWidth: w }} x1={70} y1={70} x2={250} y2={70} />
      <text x={160} y={63} textAnchor="middle" className="strong">{gauge}</text>
      <DimH x1={70} x2={250} y={22} label={`${distance} one way`} />
      <text x={160} y={108} textAnchor="middle" className="small">{drop}</text>
    </Svg>
  );
}

/* ---------- Paint ---------- */

export function PaintDiagram({ length, width, height, doors, windows, ceiling, coats }: {
  length: string; width: string; height: string; doors: number; windows: number; ceiling: boolean; coats: number;
}) {
  const nd = Math.min(doors, 4), nw = Math.min(windows, 6);
  const total = nd + nw;
  const x0 = 70, x1 = 250, top = 28, bottom = 112;
  const slot = total > 0 ? (x1 - x0) / total : 0;
  const items: ReactNode[] = [];
  // Doors first, then windows, evenly spaced along the wall.
  for (let i = 0; i < total; i++) {
    const cx = x0 + slot * (i + 0.5);
    if (i < nd) items.push(<rect key={`d${i}`} className="win" x={cx - 11} y={bottom - 56} width={22} height={56} />);
    else items.push(<rect key={`w${i}`} className="win" x={cx - 13} y={top + 22} width={26} height={24} />);
  }
  return (
    <Svg h={146}>
      <rect className={ceiling ? 'ceil on' : 'ceil'} x={x0} y={top - 12} width={x1 - x0} height={12} />
      <rect className="wall" x={x0} y={top} width={x1 - x0} height={bottom - top} />
      {items}
      <DimV x={62} y1={top} y2={bottom} label={height} />
      <text x={285} y={top + 14} textAnchor="middle" className="strong">{coats}x</text>
      <text x={285} y={top + 28} textAnchor="middle" className="small">{coats === 1 ? 'coat' : 'coats'}</text>
      <text x={160} y={14} textAnchor="middle" className="small">{ceiling ? 'Ceiling included' : 'Walls only'}</text>
      <DimH x1={x0} x2={x1} y={134} label={`Room ${length} x ${width}`} />
    </Svg>
  );
}

/* ---------- Concrete ---------- */

export function ConcreteDiagram({ length, width, thickness, inches }: {
  length: string; width: string; thickness: string; inches: number;
}) {
  const t = 8 + inches * 3.2; // slab edge height in px grows with thickness
  const y0 = 60; // front top edge
  return (
    <Svg h={140}>
      <polygon className="slabTop" points={`78,${y0} 228,${y0} 276,${y0 - 34} 126,${y0 - 34}`} />
      <polygon className="slabFront" points={`78,${y0} 228,${y0} 228,${y0 + t} 78,${y0 + t}`} />
      <polygon className="slabSide" points={`228,${y0} 276,${y0 - 34} 276,${y0 - 34 + t} 228,${y0 + t}`} />
      <DimH x1={78} x2={228} y={118} label={`Length ${length}`} />
      <text x={300} y={y0 - 12} textAnchor="middle" className="small">Width</text>
      <text x={300} y={y0} textAnchor="middle" className="small">{width}</text>
      <DimV x={68} y1={y0} y2={y0 + t} label={`${thickness} thick`} />
    </Svg>
  );
}

/* ---------- Tile ---------- */

export function TileDiagram({ length, width, cols, rows, tile }: {
  length: string; width: string; cols: number; rows: number; tile: string;
}) {
  const cx = Math.max(1, Math.min(cols, 14));
  const cy = Math.max(1, Math.min(rows, 10));
  const x0 = 80, y0 = 28, w = 200, h = 90;
  const cw = w / cx, ch = h / cy;
  const lines: ReactNode[] = [];
  for (let i = 1; i < cx; i++) lines.push(<line key={`v${i}`} x1={x0 + cw * i} y1={y0} x2={x0 + cw * i} y2={y0 + h} />);
  for (let j = 1; j < cy; j++) lines.push(<line key={`h${j}`} x1={x0} y1={y0 + ch * j} x2={x0 + w} y2={y0 + ch * j} />);
  // Cut tiles along the last column and row when the area is not a whole number of tiles.
  const fx = cx % 1, fy = cy % 1;
  return (
    <Svg h={142}>
      <rect className="floor" x={x0} y={y0} width={w} height={h} />
      {fx > 0.02 && <rect className="cut" x={x0 + w - cw * fx} y={y0} width={cw * fx} height={h} />}
      {fy > 0.02 && <rect className="cut" x={x0} y={y0 + h - ch * fy} width={w} height={ch * fy} />}
      <g className="grid">{lines}</g>
      <DimH x1={x0} x2={x0 + w} y={20} label={`Length ${length}`} />
      <DimV x={x0 - 8} y1={y0} y2={y0 + h} label={`Width ${width}`} />
      <text x={160} y={136} textAnchor="middle" className="small">{tile} tiles, cut tiles shaded</text>
    </Svg>
  );
}

/* ---------- Stairs ---------- */

export function StairsDiagram({ rise, run, risers, riser }: { rise: string; run: string; risers: number; riser: string }) {
  const n = Math.max(1, Math.min(risers, 24));
  const x0 = 70, y0 = 112, w = 200, h = 84;
  const sw = w / n, sh = h / n;
  let d = `M${x0},${y0}`;
  for (let i = 0; i < n; i++) d += ` V${y0 - sh * (i + 1)} H${x0 + sw * (i + 1)}`;
  d += ` V${y0} Z`;
  return (
    <Svg h={146}>
      <path className="floor" d={d} />
      <line className="center" x1={x0} y1={y0} x2={x0 + w} y2={y0 - h} />
      <DimV x={x0 + w + 12} y1={y0 - h} y2={y0} label="" />
      <text x={x0 + w + 16} y={y0 - h / 2 + 4} className="strong" textAnchor="start">{rise}</text>
      <DimH x1={x0} x2={x0 + w} y={134} label={`Run ${run}`} />
      <text x={x0 - 8} y={30} className="small" textAnchor="start">{risers} risers of {riser}</text>
    </Svg>
  );
}

/* ---------- Lumber ---------- */

export function LumberDiagram({ length, width, thickness }: { length: string; width: string; thickness: string }) {
  return (
    <Svg h={140}>
      <polygon className="slabTop" points="60,64 230,64 268,38 98,38" />
      <polygon className="slabFront" points="60,64 230,64 230,78 60,78" />
      <polygon className="slabSide" points="230,64 268,38 268,52 230,78" />
      <DimH x1={60} x2={230} y={116} label={`Length ${length}`} />
      <text x={296} y={34} textAnchor="middle" className="small">Width</text>
      <text x={296} y={48} textAnchor="middle" className="small">{width}</text>
      <DimV x={50} y1={64} y2={78} label={thickness} />
    </Svg>
  );
}

/* ---------- Drywall ---------- */

/**
 * One wall seen from inside the room. Sheets are hung over the door and window and cut out afterwards, and
 * every second course starts half a sheet in so the end joints never line up.
 */
export function DrywallDiagram({ hang, lengthFt, heightFt, sheetW, sheetL, sheets, size }: {
  hang: 'horizontal' | 'vertical'; lengthFt: number; heightFt: number; sheetW: number; sheetL: number; sheets: number; size: string;
}) {
  const x0 = 20, w = 280, y0 = 28;
  const sc = w / lengthFt;
  const h = Math.max(50, Math.min(96, heightFt * sc));
  const k = h / (heightFt * sc); // squeeze sheets vertically if the wall was clamped
  const cells: ReactNode[] = [];
  if (hang === 'horizontal') {
    const rowH = sheetW * sc * k, colW = sheetL * sc;
    const nr = Math.ceil(heightFt / sheetW - 1e-9);
    for (let r = 0; r < nr; r++) {
      const off = r % 2 ? colW / 2 : 0;
      const top = Math.max(y0, y0 + h - (r + 1) * rowH), bot = y0 + h - r * rowH;
      for (let x = -off; x < w; x += colW) {
        const cx = Math.max(0, x), cw = Math.min(w, x + colW) - cx;
        if (cw > 0.5 && bot - top > 0.5) cells.push(<rect key={`${r}-${x}`} className="wall" x={x0 + cx} y={top} width={cw} height={bot - top} />);
      }
    }
  } else {
    const colW = sheetW * sc;
    for (let x = 0; x < w; x += colW) cells.push(<rect key={x} className="wall" x={x0 + x} y={y0} width={Math.min(colW, w - x)} height={h} />);
  }
  const doorW = Math.min(3 * sc, w * 0.2), doorH = Math.min(6.7 * sc * k, h - 4);
  const winW = Math.min(3 * sc, w * 0.2), winH = Math.min(3.5 * sc * k, h * 0.45);
  return (
    <Svg h={y0 + h + 34}>
      <text x={160} y={14} textAnchor="middle" className="strong">{sheets} sheet{sheets === 1 ? '' : 's'} of {size}, {hang === 'vertical' ? 'hung upright' : 'hung flat'}</text>
      {cells}
      <rect x={x0 + w * 0.12} y={y0 + h - doorH} width={doorW} height={doorH} fill="none" strokeWidth={1.5} className="center" />
      <rect x={x0 + w * 0.55} y={y0 + h * 0.22} width={winW} height={winH} fill="none" strokeWidth={1.5} className="center" />
      <text x={160} y={y0 + h + 14} textAnchor="middle" className="small">Dashed = door and window: hang over them, then cut out</text>
      <text x={160} y={y0 + h + 27} textAnchor="middle" className="small">Joints are staggered so they never line up</text>
    </Svg>
  );
}

/* ---------- Deck ---------- */

export function DeckDiagram({ length, width, rows, joists }: { length: string; width: string; rows: number; joists: number }) {
  const x0 = 92, y0 = 28, w = 200, h = 84;
  const nr = Math.max(2, Math.min(rows, 22));
  const nj = Math.max(2, Math.min(joists, 16));
  const lines: ReactNode[] = [];
  for (let i = 1; i < nr; i++) lines.push(<line key={`b${i}`} x1={x0} y1={y0 + (h / nr) * i} x2={x0 + w} y2={y0 + (h / nr) * i} />);
  const js: ReactNode[] = [];
  for (let i = 0; i < nj; i++) js.push(<line key={`j${i}`} className="center" x1={x0 + (w / (nj - 1)) * i} y1={y0 - 4} x2={x0 + (w / (nj - 1)) * i} y2={y0 + h + 4} />);
  return (
    <Svg h={146}>
      <rect className="floor" x={x0} y={y0} width={w} height={h} />
      <g className="grid">{lines}</g>
      {js}
      <DimH x1={x0} x2={x0 + w} y={18} label={`Length ${length}`} />
      <DimV x={x0 - 8} y1={y0} y2={y0 + h} label={`Width ${width}`} />
      <text x={160} y={136} textAnchor="middle" className="small">{rows} rows of boards, {joists} joists (dashed)</text>
    </Svg>
  );
}

/* ---------- Fence ---------- */

export function FenceDiagram({ run, posts, pickets, height }: { run: string; posts: number; pickets: number; height: string }) {
  const x0 = 40, x1 = 280, top = 34, ground = 100;
  const np = Math.max(2, Math.min(posts, 12));
  const items: ReactNode[] = [];
  const nk = Math.min(pickets, 40);
  for (let i = 0; i < nk; i++) {
    const x = x0 + 4 + ((x1 - x0 - 8) / nk) * i;
    items.push(<rect key={`k${i}`} className="wall" x={x} y={top + 2} width={(x1 - x0 - 8) / nk - 1.5} height={ground - top - 2} />);
  }
  const ps: ReactNode[] = [];
  for (let i = 0; i < np; i++) ps.push(<rect key={`p${i}`} className="fit" x={x0 + ((x1 - x0 - 6) / (np - 1)) * i} y={top - 6} width={6} height={ground - top + 18} />);
  return (
    <Svg h={146}>
      <line className="center" x1={x0 - 10} y1={ground} x2={x1 + 10} y2={ground} />
      {items}
      <rect className="pipe" x={x0} y={top + 8} width={x1 - x0} height={4} />
      <rect className="pipe" x={x0} y={ground - 14} width={x1 - x0} height={4} />
      {ps}
      <DimH x1={x0} x2={x1} y={18} label={`Run ${run}`} />
      <DimV x={x0 - 14} y1={top} y2={ground} label={height} />
      <text x={160} y={136} textAnchor="middle" className="small">{posts} posts, {pickets} pickets</text>
    </Svg>
  );
}

/* ---------- Patio cross-section ---------- */

export interface PatioLayerDraw { cls: string; inches: number; label: string }

/** Edge of a patio in section. Layer thicknesses and the 6 in base overhang are drawn to scale (7 px per inch). */
export function PatioDiagram({ layers, dig, slope, restraint }: {
  layers: PatioLayerDraw[]; dig: string; slope: string; restraint: boolean;
}) {
  const S = 7, top = 36, xL = 84, xEdge = 170, xBase = xEdge + 6 * S;
  let y = top;
  const rows = layers.map((l) => {
    const h = l.inches * S;
    const row = { ...l, y, h };
    y += h;
    return row;
  });
  const bottom = y;
  const soilH = 26;
  return (
    <Svg h={Math.ceil(bottom + soilH + 8)}>
      <rect className="lySoil" x={xL} y={top} width={320 - xL} height={bottom - top + soilH} />
      {rows.map((r) => {
        const base = r.cls === 'lyBase';
        return (
          <g key={r.cls + r.y}>
            <rect className={r.cls} x={xL} y={r.y} width={(base ? xBase : xEdge) - xL} height={r.h} />
            <line className="dim" x1={xEdge + 3} y1={r.y + r.h / 2} x2={218} y2={r.y + r.h / 2} />
            <text x={222} y={r.y + r.h / 2 + 4}>{r.label}</text>
          </g>
        );
      })}
      {restraint && <rect className="lyEdge" x={xEdge} y={top} width={5} height={Math.min(rows[0].h + (rows[1]?.cls === 'lySand' ? rows[1].h : 0) + 6, bottom - top)} />}
      <text x={xL + 4} y={bottom + 18} className="small">Compacted subgrade</text>
      <text x={xL} y={top - 20} className="small">{slope}</text>
      <DimV x={xL - 8} y1={top} y2={bottom} label={`Dig ${dig}`} />
    </Svg>
  );
}
