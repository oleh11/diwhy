import type { stringerLayout } from '../calc/stairs';
import ZoomView from './ZoomView';

type Layout = ReturnType<typeof stringerLayout>;

/**
 * One stringer drawn to scale (inches), with the marks to make on it. Zoom in to read each cut.
 */
export default function StairsDetail({ s, f }: { s: Layout; f: (inches: number) => string }) {
  const fs = Math.max(s.run, s.topY, 40) / 30; // text size in drawing units, so it scales with the zoom
  const minX = -fs * 3, maxX = s.run + fs * 3;
  const top = s.topY + fs * 6, bottom = -fs * 3.5;
  const W = maxX - minX, H = top - bottom;
  const X = (x: number) => x - minX;
  const Y = (y: number) => top - y;
  const L = (k: number) => k * s.riser - s.thicknessIn;
  const tread = s.treadIn;

  const outline = s.poly.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(2)},${Y(y).toFixed(2)}`).join(' ') + ' Z';
  const lw = fs / 14;
  const txt = { fontSize: fs, fill: 'var(--text)' } as const;
  const bad = '#ff6b6b';

  // The throat is measured square to the slope from an inside corner of a middle notch down to the board's lower edge.
  const kMid = Math.max(1, Math.floor(s.risers / 2));
  const ix = kMid * tread, iy = L(kMid);
  const nx = s.riser / s.hyp, ny = -tread / s.hyp;
  const tx = ix + nx * s.throat, ty = iy + ny * s.throat;
  const ang = s.angleDeg;

  // Labels sit in the empty space above the stairs and point at the part they describe.
  const callouts: { text: string; px: number; py: number }[] = [
    ...(s.risers > 2 ? [
      { text: `riser ${f(s.riser)}`, px: tread, py: (L(1) + L(2)) / 2 },
      { text: `tread ${f(s.treadIn)}`, px: tread / 2, py: L(1) },
    ] : []),
    { text: `1st riser ${f(s.firstRiser)}`, px: 0, py: L(1) / 2 },
  ];

  const mx = s.footX + (s.run - s.footX) * 0.3, my = (s.topBottomY * (mx - s.footX)) / (s.run - s.footX);
  const sx = X(mx) + nx * fs * 1.1, sy = Y(my) - ny * fs * 1.1;

  return (
    <ZoomView vbW={W} vbH={H}>
      {/* floors */}
      <g stroke="var(--muted)" strokeWidth={lw} strokeDasharray={`${fs / 2} ${fs / 3}`}>
        <line x1={X(minX)} y1={Y(0)} x2={X(maxX)} y2={Y(0)} />
        <line x1={X(Math.max(0, s.run - 6 * tread))} y1={Y(s.topY)} x2={X(maxX)} y2={Y(s.topY)} />
      </g>
      <text x={X(maxX) - fs * 0.3} y={Y(0) + fs * 1.3} textAnchor="end" style={{ ...txt, fill: 'var(--muted)' }}>Lower floor</text>
      <text x={X(maxX) - fs * 0.3} y={Y(s.topY) - fs * 0.5} textAnchor="end" style={{ ...txt, fill: 'var(--muted)' }}>Upper floor</text>

      <path className="floor" d={outline} strokeWidth={lw} />

      {/* the notch surfaces, picked out so they read as treads and risers */}
      {Array.from({ length: s.risers }, (_, i) => i + 1).map((k) => (
        <g key={k}>
          <line x1={X((k - 1) * tread)} y1={Y(k === 1 ? 0 : L(k - 1))} x2={X((k - 1) * tread)} y2={Y(L(k))} stroke="var(--accent)" strokeWidth={lw * 2} />
          {k < s.risers && <line x1={X((k - 1) * tread)} y1={Y(L(k))} x2={X(k * tread)} y2={Y(L(k))} stroke="var(--accent-text)" strokeWidth={lw * 2} />}
        </g>
      ))}

      {/* callouts with leader lines */}
      {callouts.map((c, i) => {
        const lx = X(minX + fs * 0.5), ly = Y(fs * (8 + (callouts.length - i) * 1.8));
        return (
          <g key={c.text}>
            <line x1={lx + fs * 0.5} y1={ly + fs * 0.3} x2={X(c.px)} y2={Y(c.py)} stroke="var(--muted)" strokeWidth={lw} />
            <circle cx={X(c.px)} cy={Y(c.py)} r={fs * 0.22} fill="var(--accent-text)" />
            <text x={lx} y={ly} style={txt}>{c.text}</text>
          </g>
        );
      })}

      {/* throat */}
      <line x1={X(ix)} y1={Y(iy)} x2={X(tx)} y2={Y(ty)} stroke={s.throatOk ? 'var(--ok)' : bad} strokeWidth={lw * 2} />
      <text x={X(tx) + fs * 0.6} y={Y(ty) + fs * 0.9} style={{ ...txt, fill: s.throatOk ? 'var(--ok)' : bad, fontWeight: 700 }}>
        throat {f(s.throat)}
      </text>

      {/* slope, along the lower edge of the board */}
      <text x={sx} y={sy} textAnchor="middle" transform={`rotate(${-ang} ${sx} ${sy})`} style={txt}>{ang.toFixed(1)}° slope</text>

      {/* the two end cuts */}
      <text x={X(Math.max(s.footX, 0)) + fs * 0.5} y={Y(0) + fs * 1.3} style={txt}>level cut</text>
      <text x={X(s.run) + fs * 1.3} y={Y((s.topY + s.topBottomY) / 2)} textAnchor="middle"
        transform={`rotate(-90 ${X(s.run) + fs * 1.3} ${Y((s.topY + s.topBottomY) / 2)})`} style={txt}>plumb cut</text>
    </ZoomView>
  );
}
