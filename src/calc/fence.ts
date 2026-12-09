export interface FenceInput {
  runFt: number;
  postSpacingFt: number;
  heightFt: number;
  picketWidthIn: number;
  picketGapIn: number;
}

/** Concrete bag yield, 80 lb bag, cu ft (same figure the concrete calculator uses). */
const BAG_80_CUFT = 0.6;

export function fenceNeeded(i: FenceInput) {
  const sections = Math.max(1, Math.ceil(i.runFt / i.postSpacingFt - 1e-9));
  const posts = sections + 1;
  const railsPerSection = i.heightFt > 4 ? 3 : 2;
  const rails = sections * railsPerSection;
  const pickets = Math.ceil((i.runFt * 12) / (i.picketWidthIn + i.picketGapIn) - 1e-9);
  // Hole 10 in across, buried a third of the post (at least 24 in), minus a 4x4 post (3.5 in square).
  const depthIn = Math.max(24, (i.heightFt * 12) / 2);
  const holeCuIn = Math.PI * 5 * 5 * depthIn;
  const postCuIn = 3.5 * 3.5 * depthIn;
  const cuFtPerPost = (holeCuIn - postCuIn) / 1728;
  const bags = Math.ceil((cuFtPerPost * posts) / BAG_80_CUFT - 1e-9);
  return { sections, posts, rails, railsPerSection, pickets, depthIn, cuFtPerPost, bags };
}
