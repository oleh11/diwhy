export interface DeckInput {
  /** Boards run along the length. */
  lengthFt: number;
  widthFt: number;
  boardWidthIn: number;
  gapIn: number;
  stockLengthFt: number;
  joistSpacingIn: number;
  wastePct: number;
}

export function deckNeeded(i: DeckInput) {
  const rows = Math.ceil((i.widthFt * 12) / (i.boardWidthIn + i.gapIn) - 1e-9);
  const piecesPerRow = Math.ceil(i.lengthFt / i.stockLengthFt - 1e-9);
  const boards = Math.ceil(rows * piecesPerRow * (1 + i.wastePct / 100) - 1e-9);
  // Joists run across the width, spaced along the length, with one at each end.
  const joists = Math.floor((i.lengthFt * 12) / i.joistSpacingIn + 1e-9) + 1;
  const screws = Math.ceil(rows * joists * 2 * 1.05);
  return { rows, piecesPerRow, boards, joists, screws, areaSqFt: i.lengthFt * i.widthFt };
}
