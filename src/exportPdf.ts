/**
 * PDF export for the planners. The PDF is built on the device (nothing is sent anywhere): in the app it is written
 * to the cache and handed to the Android share sheet so it can be saved or printed; in a browser it downloads.
 */
import type { jsPDF } from 'jspdf';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const PAGE_W = 210, PAGE_H = 297, MARGIN = 15;
export const CONTENT_W = PAGE_W - 2 * MARGIN;

/** The built-in PDF fonts only cover Western European text, so swap anything else for a plain equivalent. */
export function pdfText(s: string): string {
  return s
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—−]/g, '-')
    .replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/≈/g, '~').replace(/→/g, '->')
    .replace(/²/g, '2').replace(/³/g, '3').replace(/…/g, '...')
    .replace(/[^\x20-\x7e -ÿ]/g, '?');
}

export class PdfBuilder {
  y = MARGIN;
  constructor(public doc: jsPDF, private subtitle: string) {}

  private room(h: number) {
    if (this.y + h > PAGE_H - MARGIN) { this.doc.addPage(); this.y = MARGIN; }
  }

  title(text: string) {
    const d = this.doc;
    d.setFont('helvetica', 'bold'); d.setFontSize(20); d.setTextColor(27, 31, 36);
    d.text(pdfText(text), MARGIN, this.y + 7);
    d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(100, 110, 120);
    d.text(pdfText(`${this.subtitle}  |  ${new Date().toLocaleDateString()}  |  made with DiWHY`), MARGIN, this.y + 13);
    d.setDrawColor(201, 119, 46); d.setLineWidth(0.6); d.line(MARGIN, this.y + 16, PAGE_W - MARGIN, this.y + 16);
    this.y += 22;
  }

  heading(text: string) {
    this.room(14);
    const d = this.doc;
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.setTextColor(27, 31, 36);
    d.text(pdfText(text), MARGIN, this.y + 5);
    this.y += 9;
  }

  para(text: string, opts: { size?: number; color?: [number, number, number]; bold?: boolean } = {}) {
    const d = this.doc;
    d.setFont('helvetica', opts.bold ? 'bold' : 'normal'); d.setFontSize(opts.size ?? 10);
    const c = opts.color ?? [40, 46, 52]; d.setTextColor(c[0], c[1], c[2]);
    const lines = d.splitTextToSize(pdfText(text), CONTENT_W) as string[];
    const lh = (opts.size ?? 10) * 0.42;
    for (const ln of lines) { this.room(lh + 1); d.text(ln, MARGIN, this.y + lh); this.y += lh + 0.8; }
    this.y += 1.5;
  }

  /** Rows of label and value, with a thin rule under each. */
  table(rows: [string, string][]) {
    const d = this.doc;
    d.setFontSize(10);
    for (const [a, b] of rows) {
      const left = d.splitTextToSize(pdfText(a), CONTENT_W * 0.62) as string[];
      const right = d.splitTextToSize(pdfText(b), CONTENT_W * 0.34) as string[];
      const n = Math.max(left.length, right.length);
      this.room(n * 4.6 + 3);
      d.setFont('helvetica', 'normal'); d.setTextColor(40, 46, 52);
      d.text(left, MARGIN, this.y + 4);
      d.setFont('helvetica', 'bold'); d.text(right, PAGE_W - MARGIN, this.y + 4, { align: 'right' });
      this.y += n * 4.6 + 1.5;
      d.setDrawColor(220, 224, 228); d.setLineWidth(0.2); d.line(MARGIN, this.y, PAGE_W - MARGIN, this.y);
      this.y += 1.5;
    }
    this.y += 3;
  }

  numbered(items: string[]) {
    const d = this.doc;
    d.setFontSize(10);
    items.forEach((t, i) => {
      const lines = d.splitTextToSize(pdfText(t), CONTENT_W - 9) as string[];
      this.room(lines.length * 4.5 + 2);
      d.setFont('helvetica', 'bold'); d.setTextColor(201, 119, 46);
      d.text(`${i + 1}.`, MARGIN, this.y + 4);
      d.setFont('helvetica', 'normal'); d.setTextColor(40, 46, 52);
      d.text(lines, MARGIN + 9, this.y + 4);
      this.y += lines.length * 4.5 + 2;
    });
    this.y += 2;
  }

  /** Reserves a box and lets the caller draw in it. Coordinates passed to `draw` are millimetres from the box's corner. */
  drawing(width: number, height: number, draw: (d: jsPDF, ox: number, oy: number) => void) {
    this.room(height + 4);
    const ox = MARGIN + (CONTENT_W - width) / 2;
    draw(this.doc, ox, this.y);
    this.y += height + 5;
  }
}

export async function newPdf(subtitle: string): Promise<PdfBuilder> {
  const { jsPDF: PDF } = await import('jspdf');
  return new PdfBuilder(new PDF({ unit: 'mm', format: 'a4' }), subtitle);
}

/** Saves or shares the finished PDF. Resolves to a short message for the screen. */
export async function savePdf(b: PdfBuilder, name: string): Promise<string> {
  const file = `${name.replace(/[^a-z0-9 _-]+/gi, '').trim().replace(/\s+/g, '-') || 'diwhy-plan'}.pdf`;
  if (Capacitor.isNativePlatform()) {
    const data = b.doc.output('datauristring').split(',')[1];
    const w = await Filesystem.writeFile({ path: file, data, directory: Directory.Cache });
    await Share.share({ title: file, files: [w.uri], dialogTitle: 'Save or print the PDF' });
    return 'PDF ready';
  }
  b.doc.save(file);
  return `Saved ${file}`;
}
