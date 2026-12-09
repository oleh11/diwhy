import { useRef, useState, type ReactNode } from 'react';

interface View { x: number; y: number; w: number; h: number }

const MAX_ZOOM = 12;

/**
 * An SVG drawing you can zoom and pan: pinch, mouse wheel, drag, or the + and - buttons. "Full screen" gives it the
 * whole display so small details are easy to read. The drawing is `vbW` x `vbH` units; text should be sized in
 * those units so it grows as you zoom.
 */
export default function ZoomView({ vbW, vbH, children }: { vbW: number; vbH: number; children: ReactNode }) {
  const full: View = { x: 0, y: 0, w: vbW, h: vbH };
  const [view, setView] = useState<View>(full);
  const [big, setBig] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const last = useRef<{ dist: number } | null>(null);

  const zoomed = view.w < vbW - 1e-6;

  function clamp(v: View): View {
    const w = Math.min(vbW, Math.max(vbW / MAX_ZOOM, v.w));
    const h = (w / vbW) * vbH;
    return { w, h, x: Math.min(vbW - w, Math.max(0, v.x)), y: Math.min(vbH - h, Math.max(0, v.y)) };
  }

  /** Screen point to drawing coordinates, whatever the current view and letterboxing. */
  function toWorld(cx: number, cy: number) {
    const el = svg.current!;
    const m = el.getScreenCTM();
    if (!m) return { x: view.x + view.w / 2, y: view.y + view.h / 2 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  function zoomAt(factor: number, cx?: number, cy?: number) {
    setView((v) => {
      const p = cx === undefined ? { x: v.x + v.w / 2, y: v.y + v.h / 2 } : toWorld(cx, cy!);
      const nw = Math.min(vbW, Math.max(vbW / MAX_ZOOM, v.w / factor));
      const r = nw / v.w;
      return clamp({ x: p.x - (p.x - v.x) * r, y: p.y - (p.y - v.y) * r, w: nw, h: v.h * r });
    });
  }

  function onWheel(e: React.WheelEvent) {
    zoomAt(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY);
  }

  function onDown(e: React.PointerEvent) {
    svg.current?.setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    last.current = pts.current.size === 2 ? { dist: pinchDist() } : null;
  }
  function pinchDist() {
    const [a, b] = [...pts.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function onMove(e: React.PointerEvent) {
    const prev = pts.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pts.current.set(e.pointerId, cur);
    if (pts.current.size === 2 && last.current) {
      const d = pinchDist();
      const [a, b] = [...pts.current.values()];
      if (last.current.dist > 0) zoomAt(d / last.current.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      last.current = { dist: d };
    } else if (pts.current.size === 1 && zoomed) {
      const m = svg.current?.getScreenCTM();
      if (!m) return;
      const dx = (cur.x - prev.x) / m.a, dy = (cur.y - prev.y) / m.d;
      setView((v) => clamp({ ...v, x: v.x - dx, y: v.y - dy }));
    }
  }
  function onUp(e: React.PointerEvent) {
    pts.current.delete(e.pointerId);
    last.current = null;
  }

  return (
    <div className={big ? 'zoomwrap zoomfull' : 'zoomwrap'}>
      <div className="zoombar">
        <button onClick={() => zoomAt(1.5)} aria-label="Zoom in">+</button>
        <button onClick={() => zoomAt(1 / 1.5)} aria-label="Zoom out">−</button>
        <button onClick={() => setView(full)} disabled={!zoomed}>Reset</button>
        <button onClick={() => { setBig(!big); setView(full); }}>{big ? 'Close' : 'Full screen'}</button>
      </div>
      <svg
        ref={svg}
        className="dg zoomsvg"
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        style={{ touchAction: zoomed || big ? 'none' : 'pan-y' }}
        onWheel={onWheel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="img"
        aria-label="Stringer drawing; pinch or use the buttons to zoom"
      >
        {children}
      </svg>
      <div className="sub zoomhint">{zoomed ? 'Drag to move. Pinch or use + and − to zoom.' : 'Pinch, scroll or tap + to zoom in on the cuts.'}</div>
    </div>
  );
}
