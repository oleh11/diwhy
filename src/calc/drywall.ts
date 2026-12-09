export interface DrywallInput {
  roomLengthFt: number;
  roomWidthFt: number;
  heightFt: number;
  ceiling: boolean;
  sheetWidthFt: number;
  sheetLengthFt: number;
  extraSheets: number;
}

export type Hang = 'horizontal' | 'vertical';

const up = (x: number) => Math.ceil(x - 1e-9);

/**
 * Counts whole sheets the way they are actually hung: sheets run over doors and windows (the openings are
 * cut out afterwards, and the cut-outs are rarely usable), joints are staggered, and offcuts are reused
 * along the same course. Walls are hung either with the sheet lying flat (horizontal courses) or standing
 * up (vertical), whichever needs fewer sheets.
 */
export function drywallNeeded(i: DrywallInput) {
  const perimeter = 2 * (i.roomLengthFt + i.roomWidthFt);
  const sw = i.sheetWidthFt, sl = i.sheetLengthFt;

  const courses = up(i.heightFt / sw);
  const horizontal = courses * up(perimeter / sl);
  const vertical = sl >= i.heightFt - 1e-9
    ? 2 * up(i.roomLengthFt / sw) + 2 * up(i.roomWidthFt / sw)
    : Infinity;
  // Flat is the usual choice (fewer butt joints), so upright only wins when it saves sheets.
  const hang: Hang = vertical < horizontal ? 'vertical' : 'horizontal';
  const wallSheets = Math.min(horizontal, vertical);

  const ceilingSheets = i.ceiling
    ? Math.min(
        up(i.roomLengthFt / sl) * up(i.roomWidthFt / sw),
        up(i.roomLengthFt / sw) * up(i.roomWidthFt / sl),
      )
    : 0;

  const wallArea = perimeter * i.heightFt;
  const ceilingArea = i.ceiling ? i.roomLengthFt * i.roomWidthFt : 0;
  return {
    hang, courses, wallSheets, ceilingSheets, wallArea, ceilingArea,
    area: wallArea + ceilingArea,
    sheetSqFt: sw * sl,
    sheets: wallSheets + ceilingSheets + Math.max(0, i.extraSheets),
  };
}
