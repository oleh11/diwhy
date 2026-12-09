export interface TileInput {
  areaLengthFt: number;
  areaWidthFt: number;
  tileWidthIn: number;
  tileHeightIn: number;
  /** Extra for cuts and breakage, percent (10 is typical, 15 for diagonal or patterns). */
  wastePct: number;
  /** Coverage of one box in sq ft, 0 if unknown. */
  boxSqFt: number;
}

export function tileNeeded(i: TileInput) {
  const areaSqFt = i.areaLengthFt * i.areaWidthFt;
  const tileSqFt = (i.tileWidthIn * i.tileHeightIn) / 144;
  const exact = areaSqFt / tileSqFt;
  const tiles = Math.ceil(exact * (1 + i.wastePct / 100) - 1e-9);
  const sqFtWithWaste = areaSqFt * (1 + i.wastePct / 100);
  const boxes = i.boxSqFt > 0 ? Math.ceil(sqFtWithWaste / i.boxSqFt - 1e-9) : null;
  return {
    areaSqFt, tileSqFt, exactTiles: exact, tiles, sqFtWithWaste, boxes,
    // Tiles across and down, for the diagram.
    cols: (i.areaLengthFt * 12) / i.tileWidthIn,
    rows: (i.areaWidthFt * 12) / i.tileHeightIn,
  };
}
