import { DOOR_SQFT, WINDOW_SQFT } from './paint';

export interface DrywallInput {
  roomLengthFt: number;
  roomWidthFt: number;
  heightFt: number;
  doors: number;
  windows: number;
  ceiling: boolean;
  sheetWidthFt: number;
  sheetLengthFt: number;
  wastePct: number;
}

export function drywallNeeded(i: DrywallInput) {
  const wallGross = 2 * (i.roomLengthFt + i.roomWidthFt) * i.heightFt;
  const wallNet = Math.max(0, wallGross - i.doors * DOOR_SQFT - i.windows * WINDOW_SQFT);
  const ceiling = i.ceiling ? i.roomLengthFt * i.roomWidthFt : 0;
  const area = wallNet + ceiling;
  const sheetSqFt = i.sheetWidthFt * i.sheetLengthFt;
  const sheets = Math.ceil((area * (1 + i.wastePct / 100)) / sheetSqFt - 1e-9);
  return { wallNet, ceiling, area, sheetSqFt, sheets };
}
