export const DOOR_SQFT = 20;   // typical 3 ft x 6.8 ft door
export const WINDOW_SQFT = 15; // typical window

export interface PaintInput {
  /** Room length and width in feet; walls run around all four sides. */
  roomLengthFt: number;
  roomWidthFt: number;
  heightFt: number;
  doors: number;
  windows: number;
  paintCeiling: boolean;
  coats: number;
  /** Coverage per gallon in sq ft (350 is the usual label figure for smooth walls). */
  coveragePerGal: number;
}

export function paintNeeded(i: PaintInput) {
  const perimeter = 2 * (i.roomLengthFt + i.roomWidthFt);
  const wallGross = perimeter * i.heightFt;
  const openings = i.doors * DOOR_SQFT + i.windows * WINDOW_SQFT;
  const wallNet = Math.max(0, wallGross - openings);
  const ceiling = i.paintCeiling ? i.roomLengthFt * i.roomWidthFt : 0;
  const paintable = wallNet + ceiling;
  const gallons = (paintable * i.coats) / i.coveragePerGal;
  return {
    perimeter,
    wallNet,
    ceiling,
    paintable,
    gallons,
    // Round up to the next quarter gallon as a rough guide to what to buy.
    gallonsRounded: Math.ceil(gallons * 4 - 1e-9) / 4,
  };
}
