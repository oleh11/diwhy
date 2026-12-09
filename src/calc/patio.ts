import { concreteNeeded } from './concrete';

export type PatioType = 'pavers' | 'concrete' | 'gravel';

/** Drainage slope away from the house: 1/8 in per ft, about 1%. Many installers use 1/4 in per ft; never less. */
export const SLOPE_IN_PER_FT = 1 / 8;
/** The base and excavation reach this far past the finished edge so the edge restraint or form stakes sit on solid base. */
export const OVERBREAK_FT = 0.5;
/** Loose crushed stone compacts to about 5/6 of its loose volume, so order about 20% extra. */
export const COMPACTION_FACTOR = 1.2;
/** Crushed stone and sand weigh about 1.4 short tons per cubic yard. */
export const TON_PER_CUYD = 1.4;
export const SAND_BED_IN = 1;
export const SLAB_IN = 4;
export const GRAVEL_TOP_IN = 2;
export const JOINT_IN = 1 / 8;
export const JOINT_SAND_LB_PER_CUFT = 100;
export const JOINT_SAND_BAG_LB = 50;
export const EDGE_PIECE_FT = 8;
export const SPIKE_SPACING_FT = 1;
export const FORM_STAKE_SPACING_FT = 3;

export type Climate = 'mild' | 'freezing' | 'severe';
export type Soil = 'firm' | 'clay';

/**
 * Compacted base depth, inches. 4 in is the usual minimum over firm, well-drained soil; 6 in where the ground freezes or
 * the soil is clay or soft; 8 in for clay in a severe-winter climate. Local code and the paver supplier decide.
 */
export function recommendedBaseIn(climate: Climate, soil: Soil): number {
  if (soil === 'clay') return climate === 'severe' ? 8 : 6;
  return climate === 'mild' ? 4 : 6;
}

export interface PatioInput {
  /** Winter climate; adds drainage and frost-heave steps when the ground freezes. */
  climate?: Climate;
  type: PatioType;
  lengthFt: number;
  widthFt: number;
  /** Compacted gravel base depth, inches (4 to 6 is typical; use 6 for clay soil or frost). */
  baseIn: number;
  /** Paver thickness, inches (pavers only). */
  paverThicknessIn: number;
  paverWidthIn: number;
  paverLengthIn: number;
  /** Extra for cuts and breakage, percent. */
  wastePct: number;
  /** One long side runs along the house: no edge restraint or extra digging on that side, and an isolation joint for a slab. */
  againstHouse: boolean;
  /** Only changes the wording of labels and steps; every quantity is still worked out in feet and inches. */
  metric?: boolean;
}

export interface Layer { id: 'surface' | 'sand' | 'base'; inches: number }
export type MaterialUnit = 'cuyd' | 'ton' | 'sqft' | 'ft' | 'each';
export interface Material { key: string; label: string; qty: number; unit: MaterialUnit }

export interface PatioPlan {
  /** Layers from the finished surface down. */
  layers: Layer[];
  digDepthIn: number;
  digAreaSqFt: number;
  areaSqFt: number;
  /** Edge length that needs restraint or forms. */
  edgeFt: number;
  slopeDropIn: number;
  excavationCuYd: number;
  baseCuYd: number;
  baseTons: number;
  sandCuYd: number;
  sandTons: number;
  surfaceCuYd: number;
  surfaceTons: number;
  pavers: number;
  jointSandBags: number;
  concrete: ReturnType<typeof concreteNeeded> | null;
  controlJointSpacingFt: number;
  controlJoints: number;
  formBoards: number;
  stakes: number;
  edgePieces: number;
  spikes: number;
  fabricSqFt: number;
  materials: Material[];
}

const cuYd = (areaSqFt: number, inches: number) => (areaSqFt * inches) / 12 / 27;

export function patioPlan(i: PatioInput): PatioPlan {
  const { lengthFt: L, widthFt: W } = i;
  const area = L * W;
  const digAreaSqFt = (L + 2 * OVERBREAK_FT) * (W + (i.againstHouse ? 1 : 2) * OVERBREAK_FT);
  const edgeFt = i.againstHouse ? L + 2 * W : 2 * (L + W);

  const layers: Layer[] = [];
  if (i.type === 'pavers') layers.push({ id: 'surface', inches: i.paverThicknessIn }, { id: 'sand', inches: SAND_BED_IN });
  else if (i.type === 'concrete') layers.push({ id: 'surface', inches: SLAB_IN });
  else layers.push({ id: 'surface', inches: GRAVEL_TOP_IN });
  layers.push({ id: 'base', inches: i.baseIn });
  const digDepthIn = layers.reduce((s, l) => s + l.inches, 0);

  const waste = 1 + i.wastePct / 100;
  const baseCuYd = cuYd(digAreaSqFt, i.baseIn) * COMPACTION_FACTOR;
  const sandCuYd = i.type === 'pavers' ? cuYd(area, SAND_BED_IN) * waste : 0;
  const surfaceCuYd = i.type === 'gravel' ? cuYd(area, GRAVEL_TOP_IN) * waste : 0;

  let pavers = 0, jointSandBags = 0;
  if (i.type === 'pavers') {
    const w = i.paverWidthIn, l = i.paverLengthIn;
    const cell = (w + JOINT_IN) * (l + JOINT_IN); // paver plus its joint, sq in
    pavers = Math.ceil((area * waste * 144) / cell);
    const jointFraction = 1 - (w * l) / cell;
    const jointLb = area * jointFraction * (i.paverThicknessIn / 12) * JOINT_SAND_LB_PER_CUFT;
    jointSandBags = Math.ceil(jointLb / JOINT_SAND_BAG_LB);
  }

  const concrete = i.type === 'concrete'
    ? concreteNeeded({ lengthFt: L, widthFt: W, thicknessIn: SLAB_IN, wastePct: i.wastePct })
    : null;
  // Control joints about every 2.5 x slab thickness (in), in feet: 10 ft for a 4 in slab.
  const controlJointSpacingFt = 2.5 * SLAB_IN;
  const controlJoints = concrete
    ? Math.max(0, Math.ceil(L / controlJointSpacingFt) - 1) + Math.max(0, Math.ceil(W / controlJointSpacingFt) - 1)
    : 0;
  const formBoards = concrete ? Math.ceil(edgeFt / EDGE_PIECE_FT) : 0;
  const stakes = concrete ? Math.ceil(edgeFt / FORM_STAKE_SPACING_FT) + 1 : 0;
  const edgePieces = i.type === 'concrete' ? 0 : Math.ceil(edgeFt / EDGE_PIECE_FT);
  const spikes = i.type === 'concrete' ? 0 : Math.ceil(edgeFt / SPIKE_SPACING_FT);
  const fabricSqFt = i.type === 'gravel' ? digAreaSqFt : 0;

  const baseTons = baseCuYd * TON_PER_CUYD;
  const sandTons = sandCuYd * TON_PER_CUYD;
  const surfaceTons = surfaceCuYd * TON_PER_CUYD;

  const paverSize = i.metric
    ? `${Math.round((i.paverWidthIn * 25.4) / 5) * 5} x ${Math.round((i.paverLengthIn * 25.4) / 5) * 5} mm`
    : `${i.paverWidthIn} x ${i.paverLengthIn} in`;
  const m: Material[] = [];
  const add = (key: string, label: string, qty: number, unit: MaterialUnit) => { if (qty > 0) m.push({ key, label, qty, unit }); };
  add('base', 'Crushed stone base, 3/4 in (19 mm) minus (compacted)', baseCuYd, 'cuyd');
  add('baseT', '  Crushed stone base, by weight', baseTons, 'ton');
  if (i.type === 'pavers') {
    add('pavers', `Pavers ${paverSize}`, pavers, 'each');
    add('sand', 'Coarse bedding sand', sandCuYd, 'cuyd');
    add('sandT', '  Bedding sand, by weight', sandTons, 'ton');
    add('joint', 'Joint sand, 50 lb (23 kg) bags', jointSandBags, 'each');
  } else if (concrete) {
    add('concrete', 'Concrete', concrete.cuYd, 'cuyd');
    add('bags', 'or bagged mix, 80 lb (36 kg) bags', concrete.bags80, 'each');
    add('forms', 'Form boards, 8 ft (2.4 m), 2 x 6', formBoards, 'each');
    add('stakes', 'Form stakes', stakes, 'each');
    if (i.againstHouse) add('iso', 'Isolation joint strip along the house', L, 'ft');
    add('cj', 'Control joint cuts', controlJoints, 'each');
  } else {
    add('fabric', 'Landscape fabric', fabricSqFt, 'sqft');
    add('top', 'Surface gravel, 1/4 to 3/8 in (6 to 10 mm) crushed fines or pea gravel', surfaceCuYd, 'cuyd');
    add('topT', '  Surface gravel, by weight', surfaceTons, 'ton');
  }
  if (i.type !== 'concrete') {
    add('edge', 'Edge restraint, 8 ft (2.4 m) lengths', edgePieces, 'each');
    add('spikes', i.metric ? 'Edge spikes (about 3 per metre)' : 'Edge spikes (about 1 per ft)', spikes, 'each');
  }

  return {
    layers, digDepthIn, digAreaSqFt, areaSqFt: area, edgeFt,
    slopeDropIn: W * SLOPE_IN_PER_FT,
    excavationCuYd: cuYd(digAreaSqFt, digDepthIn),
    baseCuYd, baseTons, sandCuYd, sandTons, surfaceCuYd, surfaceTons,
    pavers, jointSandBags, concrete, controlJointSpacingFt, controlJoints,
    formBoards, stakes, edgePieces, spikes, fabricSqFt, materials: m,
  };
}

/** Formatters so the steps read in the user's units. */
export interface PlanFmt { inch: (inches: number) => string; ft: (feet: number) => string; metric?: boolean }

export function patioSteps(i: PatioInput, p: PatioPlan, f: PlanFmt): string[] {
  const base = p.layers.find((l) => l.id === 'base')!.inches;
  const drop = f.inch(p.slopeDropIn);
  const slope = `Set the pitch with a string line: the finished surface must fall ${drop} across the ${f.ft(i.widthFt)} width, running away from the house (about 1/8 in per ft, 10 mm per m). Never flatter.`;
  const dig = `Excavate ${f.inch(p.digDepthIn)} below the finished surface, 6 in (150 mm) past the patio edge${i.againstHouse ? ' on the three open sides' : ' on all sides'}. Remove sod, roots and topsoil, and follow the same slope in the subgrade so each layer keeps an even thickness.`;
  const subgrade = 'Compact the bare subgrade with a plate compactor. Dig out and replace any soft or organic spots with base stone.';
  const lifts = `Spread the crushed stone base in lifts of no more than 4 in (100 mm) loose, lightly dampen it, and compact each lift with several passes of a plate compactor. Finish with ${f.inch(base)} of compacted base, checked against your slope string.`;
  const frost = i.climate && i.climate !== 'mild'
    ? [`Where the ground freezes, water in the base is what heaves a patio: use clean crushed stone with fines for drainage, keep the subgrade sloped so water leaves the base at the low edge, and never leave a low spot or the house side trapping water. Check the local frost depth and code; a slab tied to the house or steps may need footings below it.`]
    : [];
  const start = ['Check local rules and HOA requirements, and call 811 (US) or your local utility locating service before you dig. Mark the outline with stakes and string.'];

  if (i.type === 'pavers') {
    return [
      ...start, slope, dig, subgrade, ...frost,
      `For clay or soft soil, lay geotextile fabric over the subgrade before the base.`,
      lifts,
      `Install edge restraint along the ${f.ft(p.edgeFt)} of open edge, on the compacted base, with a spike about every ${f.metric ? '300 mm' : 'foot'}. (Many manufacturers also allow installing it after the pavers are laid.)`,
      `Spread a ${f.inch(SAND_BED_IN)} bed of coarse bedding sand and screed it smooth over two guide pipes, then pull the pipes and fill the gaps. Do not walk on or compact the screeded sand.`,
      `Lay the ${f.metric ? `${Math.round((i.paverWidthIn * 25.4) / 5) * 5} x ${Math.round((i.paverLengthIn * 25.4) / 5) * 5} mm` : `${i.paverWidthIn} x ${i.paverLengthIn} in`} pavers from a straight edge or corner, working from the pavers already laid and keeping joints about 1/8 in (3 mm). Cut edge pavers with a wet saw or splitter, and allow about ${i.wastePct}% extra for cuts.`,
      'Sweep dry joint sand over the surface and compact with a plate compactor fitted with a rubber pad. Sweep in more sand, compact again, and repeat until the joints are full.',
      `Sweep off the excess, then backfill soil against the edge restraint. For polymeric sand, mist and cure it as its label directs.`,
    ];
  }
  if (i.type === 'concrete') {
    const ctrl = f.ft(p.controlJointSpacingFt);
    return [
      ...start, slope, dig, subgrade, ...frost, lifts,
      `Set 2 x 6 form boards on the base, staked every ${f.ft(3)}, with their top edge at the finished surface and the slope string pitch (${drop} total drop).${i.againstHouse ? ' Fix isolation joint strip against the house so the slab can move independently.' : ''}`,
      'Optional: support welded wire mesh or rebar in the middle of the slab thickness to hold cracks tight.',
      `Pour the concrete, ${f.inch(SLAB_IN)} thick, and screed it level with the form tops. Work it into the corners and edges.`,
      'Float the surface once the bleed water has gone, then edge the perimeter and apply a broom finish for traction.',
      `Cut control joints about ${f.inch(SLAB_IN / 4)} deep (one quarter of the thickness), no more than ${ctrl} apart, as soon as the concrete will hold a saw or groover.`,
      'Cure by keeping the slab damp or covered for about 7 days. Strip the forms the next day, and backfill along the edges.',
    ];
  }
  return [
    ...start, slope, ...frost,
    `Excavate ${f.inch(p.digDepthIn)} below the finished surface and 6 in (150 mm) past the patio edge${i.againstHouse ? ' on the three open sides' : ' on all sides'}. Remove sod and topsoil and follow the same slope.`,
    subgrade,
    'Lay landscape fabric over the subgrade, overlapping seams by 6 in (150 mm) and running it up the sides, to stop weeds and keep the stone from mixing with the soil.',
    `Install edging along the ${f.ft(p.edgeFt)} of open edge with a spike about every ${f.metric ? '300 mm' : 'foot'}, so the gravel stays in.`,
    lifts,
    `Spread ${f.inch(GRAVEL_TOP_IN)} of crushed fines or pea gravel on top, rake it to the slope, and tamp or roll it lightly so it locks together.`,
    'Top up and re-rake after the first few weeks of use.',
  ];
}
