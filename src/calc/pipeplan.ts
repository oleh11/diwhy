/**
 * Pipe route planner. The route is a list of straight runs seen from above. Each run starts with a turn
 * (none, 90 or 45 degrees) and may finish with a fitting. The planner walks the route, draws it, and counts
 * everything you need to buy.
 */
export type Turn = 'straight' | 'l90' | 'r90' | 'l45' | 'r45';
export type End = 'none' | 'valve' | 'cap' | 'teeL' | 'teeR' | 'teeLValve' | 'teeRValve';

export interface Run {
  lenFt: number;
  turn: Turn;
  end: End;
  /** Length of the branch off a tee. */
  branchFt: number;
}

export interface Mark {
  kind: 'elbow90' | 'elbow45' | 'tee' | 'valve' | 'cap';
  x: number;
  y: number;
  /** Direction the pipe was heading, in degrees (0 = right, 90 = down). */
  heading: number;
}

export interface Seg { x1: number; y1: number; x2: number; y2: number; label: number; branch: boolean }

export interface PlanItem { name: string; qty: number }

const up = (x: number) => Math.ceil(x - 1e-9);
const rad = (d: number) => (d * Math.PI) / 180;
const TURN: Record<Turn, number> = { straight: 0, l90: -90, r90: 90, l45: -45, r45: 45 };

export const isTee = (e: End) => e.startsWith('tee');

export function planPipes(runs: Run[], stickFt: number, wastePct: number) {
  const segs: Seg[] = [];
  const marks: Mark[] = [];
  let x = 0, y = 0, heading = 0;
  let elbows90 = 0, elbows45 = 0, tees = 0, valves = 0, caps = 0, couplings = 0, pipeFt = 0;
  const joints = (len: number) => Math.max(0, up(len / stickFt) - 1);

  runs.forEach((r, i) => {
    if (i > 0 && r.turn !== 'straight') {
      marks.push({ kind: r.turn.endsWith('90') ? 'elbow90' : 'elbow45', x, y, heading });
      if (r.turn.endsWith('90')) elbows90++; else elbows45++;
      heading += TURN[r.turn];
    }
    const nx = x + Math.cos(rad(heading)) * r.lenFt;
    const ny = y + Math.sin(rad(heading)) * r.lenFt;
    segs.push({ x1: x, y1: y, x2: nx, y2: ny, label: i + 1, branch: false });
    pipeFt += r.lenFt; couplings += joints(r.lenFt);
    x = nx; y = ny;

    const last = i === runs.length - 1;
    if (r.end === 'valve') { marks.push({ kind: 'valve', x, y, heading }); valves++; }
    else if (r.end === 'cap') { marks.push({ kind: 'cap', x, y, heading }); caps++; }
    else if (isTee(r.end)) {
      marks.push({ kind: 'tee', x, y, heading });
      tees++;
      const left = r.end.startsWith('teeL');
      const bh = heading + (left ? -90 : 90);
      const bx = x + Math.cos(rad(bh)) * r.branchFt, by = y + Math.sin(rad(bh)) * r.branchFt;
      segs.push({ x1: x, y1: y, x2: bx, y2: by, label: 0, branch: true });
      pipeFt += r.branchFt; couplings += joints(r.branchFt);
      if (r.end.endsWith('Valve')) { marks.push({ kind: 'valve', x: bx, y: by, heading: bh }); valves++; }
      else { marks.push({ kind: 'cap', x: bx, y: by, heading: bh }); caps++; }
      // A tee at the very end of the route leaves its far side open: cap it.
      if (last) { marks.push({ kind: 'cap', x, y, heading }); caps++; }
    }
  });

  const sticks = pipeFt > 0 ? up((pipeFt * (1 + wastePct / 100)) / stickFt) : 0;
  const items: PlanItem[] = [
    { name: 'Pipe lengths', qty: sticks },
    { name: '90° elbows', qty: elbows90 },
    { name: '45° elbows', qty: elbows45 },
    { name: 'Tees', qty: tees },
    { name: 'Valves', qty: valves },
    { name: 'End caps', qty: caps },
    { name: 'Couplings (joining lengths)', qty: couplings },
  ].filter((it) => it.qty > 0);

  return { segs, marks, pipeFt, sticks, items };
}
