import type { jsPDF } from 'jspdf';
import { newPdf, pdfText, type PdfBuilder } from '../exportPdf';

export interface PatioPdfInput {
  title: string;
  summary: string;
  layers: { cls: string; inches: number; label: string }[];
  dig: string;
  slope: string;
  restraint: boolean;
  materials: [string, string][];
  steps: string[];
  note: string;
}

const COLORS: Record<string, [number, number, number]> = {
  lySoil: [107, 88, 68], lyBase: [141, 143, 145], lySand: [217, 191, 132],
  lyPaver: [180, 87, 74], lySlab: [170, 176, 181], lyGravel: [195, 185, 162], lyEdge: [47, 58, 68],
};

export async function buildPatioPdf(p: PatioPdfInput): Promise<PdfBuilder> {
  const b = await newPdf('Patio build plan');
  b.title(p.title);
  b.para(p.summary, { bold: true });

  const total = p.layers.reduce((s, l) => s + l.inches, 0) || 1;
  const S = Math.min(5, 70 / total);               // mm per inch
  const soilH = 14, topPad = 12, W = 175;
  const H = topPad + total * S + soilH + 4;
  b.drawing(W, H, (d: jsPDF, ox, oy) => {
    const xL = ox + 36, surfW = 78, baseW = surfW + 6 * S;
    const top = oy + topPad;
    let y = top;
    d.setDrawColor(40, 46, 52); d.setLineWidth(0.2);
    d.setFillColor(...COLORS.lySoil); d.rect(xL, top, baseW + 6, total * S + soilH, 'F');
    p.layers.forEach((l) => {
      const h = l.inches * S;
      const c = COLORS[l.cls] ?? [150, 150, 150];
      d.setFillColor(...c); d.rect(xL, y, l.cls === 'lyBase' ? baseW : surfW, h, 'FD');
      d.setDrawColor(100, 110, 120); d.setLineWidth(0.2);
      d.line(xL + (l.cls === 'lyBase' ? baseW : surfW) + 1, y + h / 2, xL + baseW + 9, y + h / 2);
      d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(40, 46, 52);
      d.text(pdfText(l.label), xL + baseW + 11, y + h / 2 + 1.2);
      y += h;
    });
    if (p.restraint) { d.setFillColor(...COLORS.lyEdge); d.rect(xL + surfW, top, 2.2, Math.min(total * S, (p.layers[0].inches + (p.layers[1]?.cls === 'lySand' ? p.layers[1].inches : 0) + 1) * S), 'F'); }
    d.setFontSize(8); d.setTextColor(255, 255, 255);
    d.text('Compacted subgrade', xL + 3, y + soilH / 2 + 1);
    d.setTextColor(40, 46, 52); d.setFontSize(9);
    d.text(pdfText(p.slope), xL, top - 5);
    d.setDrawColor(201, 119, 46); d.setLineWidth(0.5);
    d.line(xL - 4, top, xL - 4, y); d.line(xL - 6, top, xL - 2, top); d.line(xL - 6, y, xL - 2, y);
    d.setFont('helvetica', 'bold'); d.setTextColor(150, 90, 30);
    d.text(pdfText(`Dig ${p.dig}`), xL - 8, (top + y) / 2 + 1, { align: 'right' });
  });

  b.heading('Materials');
  b.table(p.materials);
  b.heading('Build steps');
  b.numbered(p.steps);
  b.para(p.note, { size: 8, color: [100, 110, 120] });
  return b;
}
