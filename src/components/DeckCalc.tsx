import { deckNeeded } from '../calc/deck';
import Field, { SelectField, num, allPositive } from './Field';
import { DeckDiagram } from './Diagrams';
import ShareButton from './Share';
import { usePersisted, useSettings } from '../settings';
import { toFt, fmtFt, fmtSqFt } from '../units';

const BOARDS = [
  { value: 3.5, label: '2x4 (3-1/2 in wide)' },
  { value: 5.5, label: '5/4x6 or 2x6 (5-1/2 in wide)' },
  { value: 7.25, label: '2x8 (7-1/4 in wide)' },
];
const STOCK = [8, 10, 12, 16, 20];
const JOIST = [
  { value: 12, label: '12 in on center' },
  { value: 16, label: '16 in on center' },
  { value: 24, label: '24 in on center' },
];
const GAP = [
  { value: 0.125, label: '1/8 in (dry boards)' },
  { value: 0.1875, label: '3/16 in' },
  { value: 0.25, label: '1/4 in (wet boards)' },
];
const WASTE = [
  { value: 5, label: '5% (straight)' },
  { value: 10, label: '10% (recommended)' },
  { value: 15, label: '15% (diagonal)' },
];

export default function DeckCalc() {
  const { metric } = useSettings();
  const k = (n: string) => `deck.${n}.${metric ? 'm' : 'i'}`;
  const [len, setLen] = usePersisted(k('len'), metric ? '5' : '16');
  const [wid, setWid] = usePersisted(k('wid'), metric ? '3.5' : '12');
  const [bw, setBw] = usePersisted('deck.bw', 5.5);
  const [stock, setStock] = usePersisted('deck.stock', 16);
  const [joist, setJoist] = usePersisted('deck.joist', 16);
  const [gap, setGap] = usePersisted('deck.gap', 0.125);
  const [waste, setWaste] = usePersisted('deck.waste', 10);
  const unit = metric ? 'm' : 'ft';

  const L = toFt(num(len), metric), W = toFt(num(wid), metric);
  const r = allPositive(L, W)
    ? deckNeeded({ lengthFt: L, widthFt: W, boardWidthIn: bw, gapIn: gap, stockLengthFt: stock, joistSpacingIn: joist, wastePct: waste })
    : null;

  return (
    <div className="card">
      <h2>Deck boards, joists and screws</h2>
      <DeckDiagram length={`${len || '?'} ${unit}`} width={`${wid || '?'} ${unit}`} rows={r ? r.rows : 8} joists={r ? r.joists : 8} />
      <div className="row">
        <Field label={`Deck length (${unit})`} value={len} onChange={setLen} />
        <Field label={`Deck width (${unit})`} value={wid} onChange={setWid} />
      </div>
      <div className="sub" style={{ marginBottom: 4 }}>Boards run along the length. Joists run across the width.</div>
      <SelectField label="Board" value={String(bw)} onChange={(v) => setBw(Number(v))}
        options={BOARDS.map((o) => ({ value: String(o.value), label: o.label }))} />
      <div className="row">
        <SelectField label="Board length to buy" value={String(stock)} onChange={(v) => setStock(Number(v))}
          options={STOCK.map((v) => ({ value: String(v), label: fmtFt(v, metric, 1) }))} />
        <SelectField label="Joist spacing" value={String(joist)} onChange={(v) => setJoist(Number(v))}
          options={JOIST.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>
      <div className="row">
        <SelectField label="Gap between boards" value={String(gap)} onChange={(v) => setGap(Number(v))}
          options={GAP.map((o) => ({ value: String(o.value), label: o.label }))} />
        <SelectField label="Extra for waste" value={String(waste)} onChange={(v) => setWaste(Number(v))}
          options={WASTE.map((o) => ({ value: String(o.value), label: o.label }))} />
      </div>

      {r ? (
        <>
          <div className="result">{r.boards} boards</div>
          <div className="sub">
            {r.rows} rows of boards, {r.piecesPerRow} piece{r.piecesPerRow === 1 ? '' : 's'} per row of {fmtFt(stock, metric, 1)} stock
            for {fmtSqFt(r.areaSqFt, metric)}. Joists: {r.joists} of {fmtFt(W, metric)}, plus the rim. About {r.screws} deck screws
            (two at every joist).
          </div>
          <ShareButton title="Deck" text={`Deck ${len} x ${wid} ${unit}: ${r.boards} boards of ${fmtFt(stock, metric, 1)}, ${r.joists} joists at ${joist} in, about ${r.screws} screws (DiWHY)`} />
        </>
      ) : (
        <div className="err">Enter the deck length and width in {metric ? 'metres' : 'feet'}.</div>
      )}
      <div className="warn">
        Estimate for the decking only. It counts whole boards per row and does not reuse offcuts, so you may need
        fewer. Joist size, spans, footings, ledger and railings depend on your local code.
      </div>
    </div>
  );
}
