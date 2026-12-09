import type { jsPDF } from 'jspdf';
import { newPdf, pdfText, CONTENT_W, type PdfBuilder } from '../exportPdf';
import { neighbors, type Graph, type NodeKind, type PlanItem } from '../calc/pipeplan';

export interface PipePlanPdfInput {
  name: string;
  graph: Graph;
  kinds: Map<number, NodeKind>;
  edgeFt: number[];
  items: PlanItem[];
  warnings: string[];
  pipeFt: number;
  sticks: number;
  photo: { u: string; w: number; h: number } | null;
  cols: number;
  rows: number;
  /** Text for a length in feet, in the user's units. */
  fmt: (ft: number) => string;
  squareText: string;
  stickText: string;
  waste: number;
}

const NAVY: [number, number, number] = [13, 59, 102];

export async function buildPipePlanPdf(p: PipePlanPdfInput): Promise<PdfBuilder> {
  const b = await newPdf('Pipe plan');
  b.title(p.name || 'Pipe plan');

  const cellMm = Math.min(CONTENT_W / p.cols, 150 / p.rows);
  const dw = cellMm * p.cols, dh = cellMm * p.rows;
  const k = cellMm / 20; // the app draws on a 20 px grid
  const node = (id: number) => p.graph.nodes.find((n) => n.id === id)!;

  b.drawing(dw, dh, (d: jsPDF, ox, oy) => {
    const X = (c: number) => ox + c * cellMm, Y = (c: number) => oy + c * cellMm;
    d.setFillColor(255, 255, 255); d.rect(ox, oy, dw, dh, 'F');
    if (p.photo) d.addImage(p.photo.u, 'JPEG', ox, oy, dw, dh);
    else {
      d.setDrawColor(215, 222, 230); d.setLineWidth(0.15);
      for (let c = 0; c <= p.cols; c++) d.line(X(c), oy, X(c), oy + dh);
      for (let r = 0; r <= p.rows; r++) d.line(ox, Y(r), ox + dw, Y(r));
    }
    d.setDrawColor(...NAVY); d.setLineWidth(0.4); d.rect(ox, oy, dw, dh);
    d.setLineCap('round');

    p.graph.edges.forEach(([a, c]) => {
      const A = node(a), C = node(c);
      if (p.photo) { d.setDrawColor(255, 255, 255); d.setLineWidth(2.8); d.line(X(A.x), Y(A.y), X(C.x), Y(C.y)); }
      d.setDrawColor(...NAVY); d.setLineWidth(1.3); d.line(X(A.x), Y(A.y), X(C.x), Y(C.y));
    });

    // length labels
    d.setFont('helvetica', 'bold'); d.setFontSize(7);
    p.graph.edges.forEach(([a, c], i) => {
      const A = node(a), C = node(c);
      const dx = C.x - A.x, dy = C.y - A.y, l = Math.hypot(dx, dy) || 1;
      const tx = X((A.x + C.x) / 2) + (-dy / l) * 3.4, ty = Y((A.y + C.y) / 2) + (dx / l) * 3.4 + 1;
      const label = pdfText(p.fmt(p.edgeFt[i]));
      const tw = d.getTextWidth(label);
      if (p.photo) { d.setFillColor(255, 255, 255); d.rect(tx - tw / 2 - 0.6, ty - 2.2, tw + 1.2, 3.1, 'F'); }
      d.setTextColor(...NAVY);
      d.text(label, tx, ty, { align: 'center' });
    });

    // fittings
    p.graph.nodes.forEach((n) => {
      const x = X(n.x), y = Y(n.y);
      const kind = p.kinds.get(n.id) ?? 'lone';
      const first = neighbors(p.graph, n.id).map(node)[0];
      const heading = first ? Math.atan2(first.y - n.y, first.x - n.x) : 0;
      const rot = (px: number, py: number): [number, number] => [x + (px * Math.cos(heading) - py * Math.sin(heading)) * k, y + (px * Math.sin(heading) + py * Math.cos(heading)) * k];
      d.setLineWidth(0.3); d.setDrawColor(...NAVY);
      if (kind === 'elbow90' || kind === 'elbow45') { d.setFillColor(127, 209, 255); d.circle(x, y, 6 * k, 'FD'); }
      else if (kind === 'tee' || kind === 'cross') { d.setFillColor(255, 209, 102); d.rect(x - 7 * k, y - 7 * k, 14 * k, 14 * k, 'FD'); }
      else if (kind === 'valve') {
        d.setFillColor(255, 140, 66);
        const [a1, a2] = [rot(-8, -7), rot(-8, 7)], [b1, b2] = [rot(8, -7), rot(8, 7)], m = rot(0, 0);
        d.triangle(a1[0], a1[1], a2[0], a2[1], m[0], m[1], 'FD');
        d.triangle(b1[0], b1[1], b2[0], b2[1], m[0], m[1], 'FD');
      } else if (kind === 'cap') {
        const [s1, s2] = [rot(0, -7), rot(0, 7)];
        d.setLineWidth(1.4); d.line(s1[0], s1[1], s2[0], s2[1]);
      } else if (kind === 'open') { d.setFillColor(255, 255, 255); d.circle(x, y, 3.4 * k, 'FD'); }
      else if (kind === 'many') { d.setFillColor(255, 107, 107); d.circle(x, y, 7 * k, 'F'); }
      else { d.setFillColor(...NAVY); d.circle(x, y, 2 * k, 'F'); }
    });
    d.setLineCap('butt');
  });

  b.para('Key: blue circle = elbow, yellow square = tee or cross, orange bow-tie = valve, bar = end cap, white circle = open end.', { size: 8, color: [100, 110, 120] });
  b.para(`${p.squareText}. Pipe lengths are shown beside each run.${p.photo ? ' Traced over a photo.' : ''}`, { size: 9 });

  b.heading('Parts list');
  b.table([
    [`Pipe, ${p.stickText} lengths (includes ${p.waste}% for cuts)`, String(p.sticks)],
    ...p.items.filter((i) => i.name !== 'Pipe lengths').map((i) => [i.name, String(i.qty)] as [string, string]),
  ]);
  b.para(`Total pipe in the plan: ${p.fmt(p.pipeFt)}.`, { bold: true });

  const runs = p.edgeFt.map((f) => p.fmt(f));
  if (runs.length) {
    b.heading('Pipe runs');
    b.para(runs.map((r, i) => `${i + 1}) ${r}`).join('    '));
  }

  if (p.warnings.length) { b.heading('Check'); p.warnings.forEach((w) => b.para(w)); }

  b.para('A planning aid: fittings use up some pipe at each joint, so cut to the Pipe cut tool, not these lengths. Add a union next to anything you may need to replace, and check local code for valve and support requirements.', { size: 8, color: [100, 110, 120] });
  return b;
}
