/**
 * Pipe route planner. The plan is a graph drawn on a grid: points (nodes) joined by straight pipes (edges). Every
 * fitting is worked out from how the pipes meet, so moving a point automatically changes the parts list.
 *
 * Positions are in grid squares; `cellFt` says how many feet one square is.
 */
export type Fit = 'none' | 'valve' | 'cap';

export interface GNode { id: number; x: number; y: number; fit: Fit }
export interface Graph { nodes: GNode[]; edges: [number, number][] }

export type NodeKind = 'lone' | 'open' | 'cap' | 'valve' | 'joint' | 'elbow90' | 'elbow45' | 'tee' | 'cross' | 'many';

export interface PlanItem { name: string; qty: number }

const up = (x: number) => Math.ceil(x - 1e-9);

export function neighbors(g: Graph, id: number): number[] {
  const out: number[] = [];
  for (const [a, b] of g.edges) { if (a === id) out.push(b); else if (b === id) out.push(a); }
  return out;
}

/** Angle in degrees the pipe turns at a point where two pipes meet (0 = straight on). */
export function turnAt(g: Graph, id: number): number | null {
  const n = g.nodes.find((q) => q.id === id);
  const nb = neighbors(g, id).map((i) => g.nodes.find((q) => q.id === i));
  if (!n || nb.length !== 2 || !nb[0] || !nb[1]) return null;
  const ux = nb[0].x - n.x, uy = nb[0].y - n.y, vx = nb[1].x - n.x, vy = nb[1].y - n.y;
  const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
  if (lu < 1e-9 || lv < 1e-9) return 0;
  const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv)));
  return 180 - (Math.acos(cos) * 180) / Math.PI;
}

export function planGraph(g: Graph, cellFt: number, stickFt: number, wastePct: number) {
  const kinds = new Map<number, NodeKind>();
  let e90 = 0, e45 = 0, tees = 0, crosses = 0, valves = 0, caps = 0, odd = 0, many = 0;

  for (const n of g.nodes) {
    const deg = neighbors(g, n.id).length;
    let k: NodeKind;
    if (deg === 0) k = 'lone';
    else if (deg === 1) k = n.fit === 'valve' ? 'valve' : n.fit === 'cap' ? 'cap' : 'open';
    else if (deg === 2) {
      if (n.fit === 'valve') k = 'valve';
      else {
        const t = turnAt(g, n.id) ?? 0;
        if (t < 10) k = 'joint';
        else if (t >= 67.5) { k = 'elbow90'; if (Math.abs(t - 90) > 10) odd++; }
        else { k = 'elbow45'; if (Math.abs(t - 45) > 10) odd++; }
      }
    } else if (deg === 3) k = 'tee';
    else if (deg === 4) k = 'cross';
    else k = 'many';
    kinds.set(n.id, k);
    if (k === 'elbow90') e90++; else if (k === 'elbow45') e45++; else if (k === 'tee') tees++;
    else if (k === 'cross') crosses++; else if (k === 'valve') valves++; else if (k === 'cap') caps++; else if (k === 'many') many++;
  }

  const edgeFt = g.edges.map(([a, b]) => {
    const p = g.nodes.find((n) => n.id === a), q = g.nodes.find((n) => n.id === b);
    return p && q ? Math.hypot(p.x - q.x, p.y - q.y) * cellFt : 0;
  });
  const pipeFt = edgeFt.reduce((s, v) => s + v, 0);
  const couplings = edgeFt.reduce((s, v) => s + Math.max(0, up(v / stickFt) - 1), 0);
  const sticks = pipeFt > 0 ? up((pipeFt * (1 + wastePct / 100)) / stickFt) : 0;

  const items: PlanItem[] = [
    { name: 'Pipe lengths', qty: sticks },
    { name: '90° elbows', qty: e90 },
    { name: '45° elbows', qty: e45 },
    { name: 'Tees', qty: tees },
    { name: 'Crosses', qty: crosses },
    { name: 'Valves', qty: valves },
    { name: 'End caps', qty: caps },
    { name: 'Couplings (joining lengths)', qty: couplings },
  ].filter((it) => it.qty > 0);

  const warnings: string[] = [];
  if (odd) warnings.push(`${odd} bend${odd === 1 ? ' is' : 's are'} not close to 45° or 90°. Counted as the nearest elbow; use two fittings or adjust the angle.`);
  if (many) warnings.push('A point with five or more pipes has no standard fitting. Split it into two points.');

  return { kinds, edgeFt, pipeFt, sticks, items, warnings };
}
