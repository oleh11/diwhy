export interface BoardInput {
  /** Rough thickness in inches (4/4 = 1, 5/4 = 1.25 ...). */
  thicknessIn: number;
  widthIn: number;
  lengthFt: number;
  pieces: number;
  wastePct: number;
}

/** Board foot = 1 in x 12 in x 12 in of wood. */
export function boardFeet(i: BoardInput) {
  const perPiece = (i.thicknessIn * i.widthIn * i.lengthFt) / 12;
  const net = perPiece * i.pieces;
  return { perPiece, net, withWaste: net * (1 + i.wastePct / 100) };
}
