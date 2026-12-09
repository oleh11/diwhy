import type { jsPDF } from 'jspdf';
import { newPdf, pdfText, type PdfBuilder } from '../exportPdf';
import type { stringerLayout } from '../calc/stairs';

type Layout = ReturnType<typeof stringerLayout>;

export interface StairsPdfInput {
  s: Layout;
  f: (inches: number) => string;
  summary: string;
  rows: [string, string][];
  checks: string[];
  note: string;
}

export async function buildStairsPdf(p: StairsPdfInput): Promise<PdfBuilder> {
  const { s, f } = p;
  const b = await newPdf('Stairs and stringer');
  b.title('Stairs: stringer cut details');
  b.para(p.summary, { bold: true });

  const tread = s.treadIn;
  const L = (k: number) => k * s.riser - s.thicknessIn;
  const W = 175;
  const sc = Math.min((W - 20) / (s.run + 12), 105 / (s.topY + 12)); // mm per inch
  const H = s.topY * sc + 36;

  b.drawing(W, H, (d: jsPDF, ox, oy) => {
    const x0 = ox + 14, floor = oy + H - 8;
    const X = (x: number) => x0 + x * sc, Y = (y: number) => floor - y * sc;

    d.setDrawColor(130, 140, 150); d.setLineWidth(0.25); d.setLineDashPattern([2, 1.5], 0);
    d.line(ox, Y(0), ox + W, Y(0));
    d.line(X(Math.max(0, s.run - 6 * tread)), Y(s.topY), ox + W, Y(s.topY));
    d.setLineDashPattern([], 0);
    d.setFont('helvetica', 'normal'); d.setFontSize(8); d.setTextColor(100, 110, 120);
    d.text('Lower floor', ox + W, Y(0) + 4, { align: 'right' });
    d.text('Upper floor', ox + W, Y(s.topY) - 1.5, { align: 'right' });

    const pts = s.poly;
    const segs: [number, number][] = pts.slice(1).map((q, i) => [(q[0] - pts[i][0]) * sc, -(q[1] - pts[i][1]) * sc]);
    d.setFillColor(226, 230, 234); d.setDrawColor(13, 59, 102); d.setLineWidth(0.4);
    d.lines(segs, X(pts[0][0]), Y(pts[0][1]), [1, 1], 'FD', true);

    d.setLineWidth(0.7); d.setDrawColor(201, 119, 46);
    for (let k = 1; k <= s.risers; k++) {
      d.line(X((k - 1) * tread), Y(k === 1 ? 0 : L(k - 1)), X((k - 1) * tread), Y(L(k)));
      if (k < s.risers) d.line(X((k - 1) * tread), Y(L(k)), X(k * tread), Y(L(k)));
    }

    // throat
    const kMid = Math.max(1, Math.floor(s.risers / 2));
    const ix = kMid * tread, iy = L(kMid);
    const nx = s.riser / s.hyp, ny = -tread / s.hyp;
    const tx = ix + nx * s.throat, ty = iy + ny * s.throat;
    d.setDrawColor(s.throatOk ? 18 : 198, s.throatOk ? 128 : 40, s.throatOk ? 90 : 40); d.setLineWidth(0.8);
    d.line(X(ix), Y(iy), X(tx), Y(ty));
    d.setFont('helvetica', 'bold'); d.setFontSize(9); d.setTextColor(s.throatOk ? 18 : 198, s.throatOk ? 128 : 40, s.throatOk ? 90 : 40);
    d.text(pdfText(`throat ${f(s.throat)}`), X(tx) + 2, Y(ty) + 4);

    // slope label along the lower edge
    d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(40, 46, 52);
    const mx = s.footX + (s.run - s.footX) * 0.3, my = (s.topBottomY * (mx - s.footX)) / (s.run - s.footX);
    d.text(pdfText(`${s.angleDeg.toFixed(1)} deg slope`), X(mx) + nx * 5, Y(my) - ny * 5, { angle: s.angleDeg, align: 'center' });
    d.text('level cut', X(Math.max(s.footX, 0)) + 2, Y(0) + 5);
    d.text('plumb cut', X(s.run) + 3, Y((s.topY + s.topBottomY) / 2) + 1, { angle: 90, align: 'center' });

    // callouts with leader lines
    const callouts = [
      ...(s.risers > 2 ? [
        { t: `riser ${f(s.riser)}`, x: tread, y: (L(1) + L(2)) / 2 },
        { t: `tread ${f(s.treadIn)}`, x: tread / 2, y: L(1) },
      ] : []),
      { t: `1st riser ${f(s.firstRiser)}`, x: 0, y: L(1) / 2 },
    ];
    callouts.forEach((c, i) => {
      const ty2 = Y(0) - 22 - (callouts.length - i) * 5.5;
      const tw = d.getTextWidth(pdfText(c.t));
      d.setDrawColor(130, 140, 150); d.setLineWidth(0.2);
      d.line(ox + 2 + tw, ty2 - 1, X(c.x), Y(c.y));
      d.setFillColor(201, 119, 46); d.circle(X(c.x), Y(c.y), 0.7, 'F');
      d.setTextColor(40, 46, 52); d.text(pdfText(c.t), ox + 1, ty2);
    });
  });

  b.heading('Cut details');
  b.table(p.rows);
  p.checks.forEach((c) => b.para(c));
  b.para(p.note, { size: 8, color: [100, 110, 120] });
  return b;
}
