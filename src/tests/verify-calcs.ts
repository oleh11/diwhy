import { parseInches, formatInches } from '../calc/inches';
import { pipeCutLength, pipeCutFromFaceToFace } from '../calc/pipe';
import { ohmsPer1000ft, evaluateWire } from '../calc/wire';
import { paintNeeded } from '../calc/paint';
import { concreteNeeded } from '../calc/concrete';
import { patioPlan, patioSteps, recommendedBaseIn } from '../calc/patio';
import { tileNeeded } from '../calc/tile';
import { SIZES, SizeId, KindId, fittingTakeoff, variantsFor, insertionDepth, REDUCING_ELBOWS, teePortTakeoff } from '../data/propress';
import { TEES, REDUCERS } from '../data/propressTables';
import { repairPiece } from '../calc/repair';
import { stairsNeeded, stringerLayout } from '../calc/stairs';
import { boardFeet } from '../calc/lumber';
import { drywallNeeded } from '../calc/drywall';
import { deckNeeded } from '../calc/deck';
import { fenceNeeded } from '../calc/fence';
import { planGraph, turnAt } from '../calc/pipeplan';
import { toFt, fmtFt, fmtIn, fmtGal, fmtCuYd, parseLen } from '../units';

let failed = 0;
function check(name: string, ok: boolean, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`);
}
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

// Inches parsing / formatting
check('parse 1 3/8', parseInches('1 3/8') === 1.375);
check('parse 3/4', parseInches('3/4') === 0.75);
check('parse 1-1/2"', parseInches('1-1/2"') === 1.5);
check('parse junk', parseInches('abc') === null);
check('format 1.375', formatInches(1.375) === '1 3/8"');
check('format 0.5', formatInches(0.5) === '1/2"');
check('format rounds up to whole', formatInches(1.99) === '2"');

// Pipe: 24" c-to-c, each fitting center-to-end 1", insertion 3/4" -> takeoff 1/4" each
const f = { centerToEnd: 1, insertion: 0.75 };
const r = pipeCutLength(24, f, f);
check('pipe cut = 23.5', near(r.cut, 23.5, 1e-9), `got ${r.cut}`);
check('pipe deduction = 0.5', near(r.deduction, 0.5, 1e-9));
check('face-to-face adds insertion', near(pipeCutFromFaceToFace(22, f, f).cut, 23.5, 1e-9));

// Wire resistance vs NEC Chapter 9 Table 8 (uncoated copper, 75 C): 12 AWG ~1.93, 10 AWG ~1.21
check('12 AWG Cu ohm/kft ~1.93', near(ohmsPer1000ft(12, 'copper'), 1.93, 0.08), `got ${ohmsPer1000ft(12, 'copper').toFixed(3)}`);
check('10 AWG Cu ohm/kft ~1.21', near(ohmsPer1000ft(10, 'copper'), 1.21, 0.06), `got ${ohmsPer1000ft(10, 'copper').toFixed(3)}`);
check('4/0 Cu ohm/kft ~0.0608', near(ohmsPer1000ft(-3, 'copper'), 0.0608, 0.004), `got ${ohmsPer1000ft(-3, 'copper').toFixed(4)}`);

// 15 A, 120 V, 50 ft, 3% max: 14 AWG drops too much, 12 AWG is about 2.9% -> borderline; check recommendation is sane
const a = evaluateWire({ amps: 15, volts: 120, distanceFt: 50, maxDropPct: 3, metal: 'copper', continuous: false });
check('15A/120V/50ft recommends 12 AWG or larger', !!a.recommended && a.recommended.gauge.awg <= 12, a.recommended?.gauge.label);
// 12 V DC, 20 A, 25 ft, 3%: needs a thick wire
const b = evaluateWire({ amps: 20, volts: 12, distanceFt: 25, maxDropPct: 3, metal: 'copper', continuous: false });
check('20A/12V/25ft needs 4 AWG or larger', !!b.recommended && b.recommended.gauge.awg <= 4, b.recommended?.gauge.label);
// Continuous 16 A load needs 20 A design -> ampacity check uses 125%
const c = evaluateWire({ amps: 16, volts: 240, distanceFt: 10, maxDropPct: 3, metal: 'copper', continuous: true });
check('continuous 16A => ampacity >= 20', !!c.recommended && (c.recommended.ampacity ?? 0) >= 20);

// Paint: 15 x 10 room = 50 ft perimeter x 8 ft = 400 sq ft, minus 1 door (20) and 2 windows (30) = 350 net; 2 coats / 350 = 2 gal
const p = paintNeeded({ roomLengthFt: 15, roomWidthFt: 10, heightFt: 8, doors: 1, windows: 2, paintCeiling: false, coats: 2, coveragePerGal: 350 });
check('paint net wall = 350', p.wallNet === 350, `got ${p.wallNet}`);
check('paint = 2 gal', near(p.gallons, 2, 1e-9) && p.gallonsRounded === 2, `got ${p.gallons}`);
// 15 x 10 room, no openings: 400 wall + 150 ceiling = 550 / 350 = 1.571 -> 1.75 gal
const p2 = paintNeeded({ roomLengthFt: 15, roomWidthFt: 10, heightFt: 8, doors: 0, windows: 0, paintCeiling: true, coats: 1, coveragePerGal: 350 });
check('paint with ceiling rounds up to quarter', p2.gallonsRounded === 1.75, `got ${p2.gallonsRounded}`);

// Repair: 3/4" slip coupling L = 2.01, insertion 0.875 -> max joint gap 0.26
const rp = repairPiece('3/4', 6);
check('repair 6" gap needs two couplings', !rp.singleCoupling);
if (!rp.singleCoupling) {
  check('repair 3/4 recommended = 6 - 0.26', near(rp.recommended, 5.74, 1e-9), String(rp.recommended));
  check('repair 3/4 range', near(rp.shortest, 5.48, 1e-9) && rp.longest === 6);
  // At the recommended length each joint gap is half the allowed gap, and both pipes still reach their marks
  const coverEach = (2.01 - rp.jointGap) / 2;
  check('repair coupling covers insertion on both sides', coverEach >= 0.875, String(coverEach));
}
check('repair small gap uses one coupling', repairPiece('3/4', 0.2).singleCoupling);
check('repair every size is consistent', SIZES.every((s) => { const x = repairPiece(s.id, 12); return !x.singleCoupling && x.recommended < 12 && x.shortest < x.recommended; }));

// Tees, reducers and reducing elbows
const derivedPorts: string[] = [];
for (const row of TEES) {
  row.sizes.forEach((s, k) => {
    const { takeoff, derived } = teePortTakeoff(row, k);
    if (derived) derivedPorts.push(`${row.part}-${k + 1}`);
    // The pipe end must land at or beyond the minimum insertion depth, within the 0.07" rule used for the take-off.
    check(`tee ${row.part} port ${k + 1} (${s}) reaches insertion depth`, row.l[k] - takeoff >= insertionDepth(s) - 0.07, `L ${row.l[k]} take ${takeoff}`);
    check(`tee ${row.part} port ${k + 1} take-off sane`, takeoff > 0.3 && takeoff < row.l[k]);
  });
}
// Only the six alternate-drawing parts' run ports (12 ports) plus 79660 port 2 fall back to L - insertion
check('derived tee ports are exactly the known odd ones', derivedPorts.length === 13 && derivedPorts.includes('79660-2'),
  derivedPorts.join(','));
check('52 tee rows loaded', TEES.length === 52, String(TEES.length));
for (const row of REDUCERS) {
  const gap = row.l - insertionDepth(row.big) - insertionDepth(row.small);
  check(`reducer ${row.part} A matches L - insertions`, near(gap, row.a, 0.07), `gap ${gap.toFixed(3)} vs A ${row.a}`);
}
for (const row of REDUCING_ELBOWS) {
  row.sizes.forEach((s, i) => check(`reducing elbow ${row.part} port ${i + 1}`, near(row.l[i] - row.a[i], insertionDepth(s), 0.05)));
}
// Reducer take-offs add up to the gap A, whichever end the pipe is in
const red = variantsFor('reducer', '3/4').find((v) => v.id === '78147-0')!; // 3/4 x 1/2, pipe in the 3/4 end
const red2 = variantsFor('reducer', '1/2').find((v) => v.id === '78147-1')!; // same reducer, pipe in the 1/2 end
check('reducer take-offs sum to A (0.42)', near(red.takeoff + red2.takeoff, 0.42, 0.002), `${red.takeoff}+${red2.takeoff}`);
// Alternate-drawing tee: 1/2 x 1/2 x 1/2 run take-off = L - insertion = 1.50 - 0.75
const t77377 = variantsFor('teeRun', '1/2').find((v) => v.id === '77377-0')!;
check('77377 run take-off = 0.75', near(t77377.takeoff, 0.75, 1e-9), String(t77377.takeoff));
check('77377 branch take-off = A2 = 0.5', near(variantsFor('teeBranch', '1/2').find((v) => v.id === '77377-2')!.takeoff, 0.5, 1e-9));
// Every size offers at least an elbow and a coupling, and every kind lists only its matching ports
for (const s of SIZES) {
  check(`size ${s.id} has elbow, 45`, ['elbow90', 'elbow45'].every((k) => variantsFor(k as KindId, s.id).length === 1));
  const cp = variantsFor('coupling', s.id);
  check(`size ${s.id} has center-stop and slip couplings`, cp.length === 2 && cp[0].id === 'stop' && cp[1].id === 'slip');
  // Slip coupling must leave room for both insertion depths: take-off per end is never negative
  check(`size ${s.id} slip coupling take-off is small and positive`, cp[1].takeoff > 0 && cp[1].takeoff < 0.2, String(cp[1].takeoff));
  check(`size ${s.id} has tee run options`, variantsFor('teeRun', s.id).length > 0);
}

// ProPress data: every size must satisfy the table cross-check L - A ~= insertion depth (L values printed in the Viega tables)
const L90: Record<SizeId, number> = { '1/2': 1.5, '3/4': 1.67, '1': 2.19, '1-1/4': 2.31, '1-1/2': 2.72, '2': 3.74 };
const L45: Record<SizeId, number> = { '1/2': 1.04, '3/4': 1.26, '1': 1.38, '1-1/4': 1.61, '1-1/2': 2.08, '2': 2.44 };
for (const s of SIZES) {
  const d90 = L90[s.id] - fittingTakeoff('elbow90', s.id);
  const d45 = L45[s.id] - fittingTakeoff('elbow45', s.id);
  check(`ProPress ${s.label} 90 elbow L-A within 0.05 of insertion`, near(d90, s.insertion, 0.05), `got ${d90.toFixed(3)} vs ${s.insertion}`);
  check(`ProPress ${s.label} 45 elbow L-A within 0.05 of insertion`, near(d45, s.insertion, 0.05), `got ${d45.toFixed(3)} vs ${s.insertion}`);
}
check('coupling take-off is half the gap', fittingTakeoff('coupling', '3/4') === 0.1);
check('1/2" 90 elbow take-off = 3/4"', fittingTakeoff('elbow90', '1/2') === 0.75);
// 24" c-to-c, two 3/4" 90 elbows: 24 - 0.76 - 0.76 = 22.48
check('3/4" two 90s => cut 22.48', near(24 - fittingTakeoff('elbow90', '3/4') * 2, 22.48, 1e-9));

// Concrete: 10 x 10 x 4 in = 33.33 cu ft = 1.235 cu yd; +10% = 36.67 cu ft -> 62 bags of 80 lb (0.6 each)
const c1 = concreteNeeded({ lengthFt: 10, widthFt: 10, thicknessIn: 4, wastePct: 0 });
check('concrete 10x10x4 = 1.235 cu yd', near(c1.cuYd, 1.2346, 0.001), `got ${c1.cuYd}`);
const c2 = concreteNeeded({ lengthFt: 10, widthFt: 10, thicknessIn: 4, wastePct: 10 });
check('concrete 80lb bags with 10% waste = 62', c2.bags80 === 62, `got ${c2.bags80}`);

// Tile: 10 x 8 = 80 sq ft, 12x12 tiles = 80, +10% = 88 tiles = 88 sq ft; 10 sq ft per box -> 9 boxes
const t = tileNeeded({ areaLengthFt: 10, areaWidthFt: 8, tileWidthIn: 12, tileHeightIn: 12, wastePct: 10, boxSqFt: 10 });
check('tile 80 exact', near(t.exactTiles, 80, 1e-9));
check('tile 88 with waste, 9 boxes', t.tiles === 88 && t.boxes === 9, `got ${t.tiles}/${t.boxes}`);
const t2 = tileNeeded({ areaLengthFt: 10, areaWidthFt: 8, tileWidthIn: 6, tileHeightIn: 24, wastePct: 0, boxSqFt: 0 });
check('tile 6x24 = 80 tiles, no box count', t2.tiles === 80 && t2.boxes === null, `got ${t2.tiles}`);

// NEC 240.4(D): 12 AWG copper is limited to a 20 A breaker even though the table says 25 A
const d1 = evaluateWire({ amps: 25, volts: 240, distanceFt: 10, maxDropPct: 3, metal: 'copper', continuous: false });
check('25 A load needs 10 AWG, not 12 (breaker cap)', d1.recommended?.gauge.awg === 10 && d1.recommended.usable === 30, JSON.stringify(d1.recommended?.gauge));
const d2 = evaluateWire({ amps: 20, volts: 240, distanceFt: 10, maxDropPct: 3, metal: 'copper', continuous: true });
check('20 A continuous (25 A design) needs 10 AWG', d2.recommended?.gauge.awg === 10);
const d3 = evaluateWire({ amps: 20, volts: 240, distanceFt: 10, maxDropPct: 3, metal: 'copper', continuous: false });
check('20 A non-continuous fits 12 AWG', d3.recommended?.gauge.awg === 12 && d3.recommended.usable === 20);
const d4 = evaluateWire({ amps: 15, volts: 240, distanceFt: 10, maxDropPct: 3, metal: 'aluminum', continuous: false });
check('aluminum 12 AWG is capped at 15 A', d4.rows.find((r) => r.gauge.awg === 12)?.usable === 15 && d4.rows.find((r) => r.gauge.awg === 8)?.usable === 30);

// Stairs: 108 in rise at about 7.25 in -> 15 risers of 7.2 in, 14 treads of 10 in
const st = stairsNeeded({ totalRiseIn: 108, targetRiserIn: 7.25, treadIn: 10 });
check('stairs 15 risers, 14 treads', st.risers === 15 && st.treads === 14, JSON.stringify([st.risers, st.treads]));
check('stairs riser 7.2, run 140', near(st.riser, 7.2, 1e-9) && st.runIn === 140);
check('stairs stringer 176.8 in', near(st.stringerIn, 176.82, 0.01), 'got ' + st.stringerIn);
check('stairs ok flags', st.riserOk && st.treadOk && st.comfortOk);
check('stairs 8 in riser fails code', !stairsNeeded({ totalRiseIn: 96, targetRiserIn: 8, treadIn: 10 }).riserOk);
check('stairs 9 in tread fails code', !stairsNeeded({ totalRiseIn: 108, targetRiserIn: 7.25, treadIn: 9 }).treadOk);

// Board feet: 1 x 6 x 8 ft = 4 bf each; 10 pieces = 40; with 15% = 46
const bf = boardFeet({ thicknessIn: 1, widthIn: 6, lengthFt: 8, pieces: 10, wastePct: 15 });
check('board feet 4 each, 40 net, 46 with waste', bf.perPiece === 4 && bf.net === 40 && near(bf.withWaste, 46, 1e-9));

// Drywall: 12 x 10 room, 8 ft walls, 4x8 sheets: 2 flat courses x ceil(44/8)=6 -> 12 (vertical also 12); openings are not deducted
const dw = drywallNeeded({ roomLengthFt: 12, roomWidthFt: 10, heightFt: 8, ceiling: false, sheetWidthFt: 4, sheetLengthFt: 8, extraSheets: 0 });
check('drywall 12x10x8 walls -> 12 sheets', dw.wallSheets === 12 && dw.sheets === 12, JSON.stringify(dw));
// ceiling 12 x 10: ceil(12/8)*ceil(10/4)=6 vs ceil(12/4)*ceil(10/8)=6 -> 6; plus 1 extra
const dw2 = drywallNeeded({ roomLengthFt: 12, roomWidthFt: 10, heightFt: 8, ceiling: true, sheetWidthFt: 4, sheetLengthFt: 8, extraSheets: 1 });
check('drywall with ceiling and 1 extra -> 19 sheets', dw2.ceilingSheets === 6 && dw2.sheets === 19, JSON.stringify(dw2));
// 9 ft walls: 4x10 stood up beats three flat courses
const dw3 = drywallNeeded({ roomLengthFt: 12, roomWidthFt: 10, heightFt: 9, ceiling: false, sheetWidthFt: 4, sheetLengthFt: 10, extraSheets: 0 });
check('drywall 9 ft walls hang 4x10 vertically', dw3.hang === 'vertical' && dw3.wallSheets === 12, JSON.stringify(dw3));

// Deck: 16 x 12, 5.5 in boards, 1/8 in gap -> 26 rows; 16 ft stock, 10% waste -> 29; joists 16 in oc -> 13; screws 710
const dk = deckNeeded({ lengthFt: 16, widthFt: 12, boardWidthIn: 5.5, gapIn: 0.125, stockLengthFt: 16, joistSpacingIn: 16, wastePct: 10 });
check('deck 26 rows, 29 boards, 13 joists, 710 screws', dk.rows === 26 && dk.boards === 29 && dk.joists === 13 && dk.screws === 710, JSON.stringify(dk));
const dk2 = deckNeeded({ lengthFt: 20, widthFt: 12, boardWidthIn: 5.5, gapIn: 0.125, stockLengthFt: 16, joistSpacingIn: 16, wastePct: 0 });
check('deck 20 ft needs two pieces per row on 16 ft stock', dk2.piecesPerRow === 2 && dk2.boards === 52, JSON.stringify(dk2));

// Fence: 50 ft, 8 ft spacing -> 7 sections, 8 posts; 6 ft tall -> 3 rails each = 21; 5.5 in pickets with 1/4 in gap -> 105
const fc = fenceNeeded({ runFt: 50, postSpacingFt: 8, heightFt: 6, picketWidthIn: 5.5, picketGapIn: 0.25 });
check('fence 7 sections, 8 posts, 21 rails, 105 pickets', fc.sections === 7 && fc.posts === 8 && fc.rails === 21 && fc.pickets === 105, JSON.stringify(fc));
check('fence concrete 19 bags of 80 lb', fc.bags === 19 && near(fc.cuFtPerPost, 1.381, 0.001), JSON.stringify(fc));
check('fence 4 ft tall uses 2 rails', fenceNeeded({ runFt: 16, postSpacingFt: 8, heightFt: 4, picketWidthIn: 5.5, picketGapIn: 0.25 }).rails === 4);

// Units
check('10 ft = 3.05 m', fmtFt(10, true) === '3.05 m' && fmtFt(10, false) === '10 ft');
check('1 m = 3.281 ft', near(toFt(1, true), 3.2808, 1e-4) && toFt(7, false) === 7);
check('1 in = 25.4 mm', fmtIn(1, true) === '25.4 mm' && fmtIn(1.375, false) === '1 3/8\"');
check('1 gal = 3.8 L', fmtGal(1, true) === '3.8 L');
check('1 cu yd = 0.76 m3', fmtCuYd(1, true).startsWith('0.76'));
check('parse 25.4 mm = 1 in', near(parseLen('25.4', true, parseInches)!, 1, 1e-9));
check('parse mm junk', parseLen('', true, parseInches) === null && parseLen('x', true, parseInches) === null);

// Pipe plan graph: 7 + 5 + 5 + 5 = 22 ft; tee at n2, 90 elbow at n3, cap, valve, open end
const gg = { nodes: [
  { id: 1, x: 2, y: 12, fit: 'none' }, { id: 2, x: 9, y: 12, fit: 'none' }, { id: 3, x: 14, y: 12, fit: 'none' },
  { id: 4, x: 14, y: 7, fit: 'cap' }, { id: 5, x: 9, y: 7, fit: 'valve' },
], edges: [[1, 2], [2, 3], [3, 4], [2, 5]] as [number, number][] } as const;
const pg = planGraph({ nodes: gg.nodes.map((n) => ({ ...n })) as never, edges: gg.edges.map((e) => [...e]) as never }, 1, 10, 10);
const qg = (n: string) => pg.items.find((i) => i.name.startsWith(n))?.qty ?? 0;
check('pipe plan graph counts', near(pg.pipeFt, 22, 1e-9) && qg('90') === 1 && qg('Tees') === 1 && qg('Valves') === 1 && qg('End caps') === 1 && qg('Pipe lengths') === 3 && pg.warnings.length === 0, JSON.stringify(pg.items));
check('pipe plan turn angle at the corner is 90', near(turnAt(gg as never, 3) ?? -1, 90, 1e-9));
const pg2 = planGraph({ nodes: [{ id: 1, x: 0, y: 0, fit: 'none' }, { id: 2, x: 3, y: 0, fit: 'none' }, { id: 3, x: 6, y: 3, fit: 'none' }], edges: [[1, 2], [2, 3]] }, 2, 10, 0);
check('pipe plan 45 degree bend and cell scale', pg2.kinds.get(2) === 'elbow45' && near(pg2.pipeFt, 6 + Math.hypot(3, 3) * 2, 1e-9), JSON.stringify(pg2.items));

// Stringer: 108 in rise -> 15 risers of 7.2, 14 treads of 10, 1 in treads: first riser 6.2, top at 107, throat 11.25 - 72/hyp
const sl = stringerLayout({ totalRiseIn: 108, targetRiserIn: 7.25, treadIn: 10, thicknessIn: 1, boardWidthIn: 11.25 });
check('stringer layout', sl.risers === 15 && near(sl.firstRiser, 6.2, 1e-9) && sl.notch.length === 30 && near(sl.topY, 107, 1e-9) && near(sl.run, 140, 1e-9) && near(sl.throat, 11.25 - 72 / Math.hypot(7.2, 10), 1e-9) && sl.throatOk, JSON.stringify({ t: sl.throat, len: sl.boardLenIn, stock: sl.stockFt }));
check('stringer board is longer than the slope and rounds to even feet', sl.boardLenIn > 176 && sl.boardLenIn < 195 && sl.stockFt % 2 === 0 && sl.stockFt * 12 >= sl.boardLenIn, 'len ' + sl.boardLenIn);

// Patio: 12 x 10 ft, 6 in base, 6 x 9 pavers 2 3/8 in thick, 10% waste, house on one long side
const patBase = { type: 'pavers' as const, lengthFt: 12, widthFt: 10, baseIn: 6, paverThicknessIn: 2.375, paverWidthIn: 6, paverLengthIn: 9, wastePct: 10, againstHouse: true };
const pp = patioPlan(patBase);
check('patio pavers dig depth = 2.375 + 1 + 6', near(pp.digDepthIn, 9.375, 1e-9), String(pp.digDepthIn));
check('patio slope 1/8 in per ft over 10 ft = 1.25 in', near(pp.slopeDropIn, 1.25, 1e-9), String(pp.slopeDropIn));
check('patio edge = 12 + 2 x 10 with the house side open', pp.edgeFt === 32 && pp.edgePieces === 4 && pp.spikes === 32, JSON.stringify([pp.edgeFt, pp.edgePieces, pp.spikes]));
// base: dig area 13 x 10.5 = 136.5 sq ft x 6 in = 2.528 cu yd x 1.2 = 3.03 cu yd
check('patio base stone with compaction', near(pp.baseCuYd, 3.033, 0.01), String(pp.baseCuYd));
// pavers: 120 sq ft x 1.1 = 132 sq ft; each 6.125 x 9.125 in with joints -> 340.1, rounded up to 341
check('patio paver count', pp.pavers === 341, String(pp.pavers));
check('patio sand bed 120 sq ft x 1 in + 10% = 0.41 cu yd', near(pp.sandCuYd, 0.4074, 0.005), String(pp.sandCuYd));
check('patio joint sand bags are at least 1', pp.jointSandBags >= 1 && pp.jointSandBags < 6, String(pp.jointSandBags));
const ps = patioSteps(patBase, pp, { inch: (n) => n + ' in', ft: (n) => n + ' ft' });
check('patio steps are ordered, dig before base before pavers',
  ps.findIndex((s) => /^Excavate/.test(s)) < ps.findIndex((s) => /crushed stone base/.test(s)) &&
  ps.findIndex((s) => /crushed stone base/.test(s)) < ps.findIndex((s) => /^Lay the/.test(s)));
const pc = patioPlan({ ...patBase, type: 'concrete', baseIn: 4 });
check('patio slab dig depth = 4 + 4', pc.digDepthIn === 8);
check('patio slab concrete = 120 sq ft x 4 in + 10%', near(pc.concrete!.cuYd, 1.6296, 0.01), String(pc.concrete!.cuYd));
check('patio slab control joints every 10 ft', pc.controlJointSpacingFt === 10 && pc.controlJoints === 1, String(pc.controlJoints));
const pgv = patioPlan({ ...patBase, type: 'gravel', baseIn: 4 });
check('patio gravel dig depth = 2 + 4', pgv.digDepthIn === 6);
check('patio gravel fabric covers the dig area', near(pgv.fabricSqFt, 136.5, 1e-9));
check('patio without house has full edge', patioPlan({ ...patBase, againstHouse: false }).edgeFt === 44);

check('patio base: mild firm 4, freezing firm 6, clay 6, severe clay 8', recommendedBaseIn('mild','firm')===4 && recommendedBaseIn('freezing','firm')===6 && recommendedBaseIn('mild','clay')===6 && recommendedBaseIn('severe','clay')===8);
check('patio frost step only where the ground freezes',
  patioSteps({ ...patBase, climate: 'freezing' }, pp, { inch: String, ft: String }).some((s) => /freezes/.test(s)) &&
  !patioSteps({ ...patBase, climate: 'mild' }, pp, { inch: String, ft: String }).some((s) => /freezes/.test(s)));
if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
console.log('All checks passed');
