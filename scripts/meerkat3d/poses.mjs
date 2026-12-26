// Skeleton poses for Keen. x: right in the picture, y: up, z: towards the viewer.
const mir = ([x, y, z]) => [-x, y, z];

const arm = (sh, el, wr, paw) => [sh, el, wr, paw];

function build(p) {
  return {
    joints: [
      p.pelvis,
      p.belly,
      p.chest,
      p.neck,
      p.head,
      ...p.armL,
      ...p.armR,
      ...p.legL,
      ...p.legR,
      ...p.tail,
    ],
    yaw: p.yaw,
    pitch: p.pitch,
    roll: p.roll,
    frontA: p.frontA,
    frontB: p.frontB,
    blink: p.blink,
  };
}
const armR = arm([0.17, 1.5, 0.05], [0.27, 1.2, 0.1], [0.15, 1.1, 0.33], [0.1, 1.01, 0.375]);
const legR = [
  [0.17, 0.5, 0.0],
  [0.24, 0.32, 0.17],
  [0.17, 0.08, 0.02],
  [0.2, 0.05, 0.27],
];

const rotY =
  (a) =>
  ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const turn = rotY(-0.42); // three-quarter view: body turned a little to the left of the picture

export const STAND = build({
  pelvis: turn([0, 0.5, -0.03]),
  belly: turn([0, 0.92, 0.03]),
  chest: turn([0, 1.44, 0]),
  neck: turn([0, 1.8, 0.02]),
  head: turn([0, 2.08, 0.07]),
  armL: armR.map(mir).map(turn),
  armR: armR.map(turn),
  legL: legR.map(mir).map(turn),
  legR: legR.map(turn),
  tail: [
    [0.08, 0.34, -0.25],
    [0.32, 0.15, -0.42],
    [0.6, 0.08, -0.36],
    [0.84, 0.07, -0.2],
    [1.04, 0.09, -0.05],
  ],
  yaw: -0.08,
  pitch: 0.02,
  roll: 0,
  frontA: turn([0, 0, 1]),
  frontB: turn([0, 0, 1]),
  blink: 0,
});

// curled up, chin on the paws, tail round the front
export const SLEEP = build({
  pelvis: [0.42, 0.33, -0.12],
  belly: [0.1, 0.37, -0.3],
  chest: [-0.28, 0.3, -0.16],
  neck: [-0.4, 0.27, 0.06],
  head: [-0.36, 0.285, 0.3],
  armL: [
    [-0.46, 0.22, 0.02],
    [-0.6, 0.1, 0.18],
    [-0.48, 0.055, 0.42],
    [-0.4, 0.05, 0.5],
  ],
  armR: [
    [-0.14, 0.22, 0.06],
    [-0.06, 0.1, 0.22],
    [-0.16, 0.055, 0.42],
    [-0.24, 0.05, 0.52],
  ],
  legL: [
    [0.36, 0.26, 0.04],
    [0.16, 0.2, 0.26],
    [0.32, 0.07, 0.3],
    [0.1, 0.055, 0.42],
  ],
  legR: [
    [0.5, 0.26, 0.02],
    [0.4, 0.2, 0.28],
    [0.56, 0.07, 0.26],
    [0.36, 0.055, 0.42],
  ],
  tail: [
    [0.7, 0.2, -0.08],
    [0.86, 0.1, 0.2],
    [0.7, 0.07, 0.5],
    [0.4, 0.07, 0.62],
    [0.1, 0.07, 0.66],
  ],
  yaw: 0.12,
  pitch: 0.2,
  roll: 0.14,
  frontA: [0.05, -0.85, 0.5],
  frontB: [0, -0.8, 0.6],
  blink: 1,
});

// head up, looking round, still lying down
export const ALERT = build({
  pelvis: [0.4, 0.34, -0.12],
  belly: [0.1, 0.42, -0.24],
  chest: [-0.2, 0.52, -0.08],
  neck: [-0.27, 0.74, 0.05],
  head: [-0.27, 0.98, 0.14],
  armL: [
    [-0.38, 0.5, 0.05],
    [-0.47, 0.27, 0.1],
    [-0.42, 0.08, 0.28],
    [-0.4, 0.05, 0.38],
  ],
  armR: [
    [-0.06, 0.48, 0.1],
    [0.0, 0.27, 0.16],
    [-0.06, 0.08, 0.32],
    [-0.08, 0.05, 0.42],
  ],
  legL: [
    [0.3, 0.3, 0.02],
    [0.14, 0.24, 0.24],
    [0.26, 0.07, 0.24],
    [0.1, 0.055, 0.4],
  ],
  legR: [
    [0.46, 0.3, 0.0],
    [0.42, 0.26, 0.24],
    [0.5, 0.07, 0.2],
    [0.4, 0.055, 0.4],
  ],
  tail: [
    [0.66, 0.22, -0.12],
    [0.86, 0.1, 0.06],
    [0.9, 0.07, 0.34],
    [0.72, 0.07, 0.52],
    [0.46, 0.07, 0.58],
  ],
  yaw: -0.1,
  pitch: -0.05,
  roll: 0,
  frontA: [0, -0.75, 0.65],
  frontB: [-0.2, -0.3, 0.93],
  blink: 0,
});

// sitting on the haunches, front paws just off the ground
export const SIT = build({
  pelvis: [0.12, 0.38, -0.1],
  belly: [0.03, 0.68, -0.06],
  chest: [-0.05, 1.08, 0.02],
  neck: [-0.07, 1.4, 0.06],
  head: [-0.09, 1.66, 0.14],
  armL: [
    [-0.24, 1.12, 0.08],
    [-0.34, 0.86, 0.18],
    [-0.27, 0.72, 0.4],
    [-0.25, 0.63, 0.45],
  ],
  armR: [
    [0.1, 1.1, 0.16],
    [0.18, 0.86, 0.26],
    [0.05, 0.72, 0.44],
    [0.01, 0.63, 0.49],
  ],
  legL: [
    [-0.04, 0.36, 0.06],
    [-0.18, 0.4, 0.3],
    [-0.14, 0.09, 0.12],
    [-0.22, 0.05, 0.36],
  ],
  legR: [
    [0.28, 0.36, 0.06],
    [0.32, 0.4, 0.32],
    [0.3, 0.09, 0.14],
    [0.26, 0.05, 0.4],
  ],
  tail: [
    [0.34, 0.24, -0.22],
    [0.6, 0.12, -0.2],
    [0.84, 0.07, -0.02],
    [0.96, 0.07, 0.18],
    [0.94, 0.07, 0.38],
  ],
  yaw: -0.1,
  pitch: 0,
  roll: 0,
  frontA: [-0.3, 0.1, 0.95],
  frontB: [-0.36, 0.05, 0.93],
  blink: 0,
});

const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a + (b - a) * t);
export function mix(a, b, t) {
  const o = {};
  for (const k of Object.keys(a)) o[k] = lerp(a[k], b[k], t);
  return o;
}
export function look(pose, yaw, pitch) {
  return { ...pose, yaw: pose.yaw + yaw, pitch: pose.pitch + pitch };
}

// 0 = asleep, 1 = standing guard, through "head up" and "sitting"
const KEYS = [
  [0, SLEEP],
  [0.34, ALERT],
  [0.68, SIT],
  [1, STAND],
];
const flat = (v) => (typeof v === "object" ? Object.values(v).flatMap(flat) : [v]);
const refill = (like, from) =>
  Array.isArray(like)
    ? like.map((v) => refill(v, from))
    : typeof like === "object"
      ? Object.fromEntries(Object.entries(like).map(([k, v]) => [k, refill(v, from)]))
      : from.shift();

// One curve through all the keys. It never stops at a key (that looks like a stutter) and never
// overshoots one (that would push a paw through the floor).
const TIMES = KEYS.map(([t]) => t);
const VALUES = KEYS.map(([, pose]) => flat(pose));
const slope = (i, c) => (VALUES[i + 1][c] - VALUES[i][c]) / (TIMES[i + 1] - TIMES[i]);
function tangent(i, c) {
  if (i === 0) return slope(0, c);
  if (i === KEYS.length - 1) return slope(i - 1, c);
  const [a, b] = [slope(i - 1, c), slope(i, c)];
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
}
function curve(t) {
  let i = 0;
  while (i < KEYS.length - 2 && t > TIMES[i + 1]) i++;
  const span = TIMES[i + 1] - TIMES[i];
  const u = (t - TIMES[i]) / span;
  const values = VALUES[i].map(
    (from, c) =>
      from * (1 + 2 * u) * (1 - u) ** 2 +
      tangent(i, c) * span * u * (1 - u) ** 2 +
      VALUES[i + 1][c] * u * u * (3 - 2 * u) +
      tangent(i + 1, c) * span * u * u * (u - 1),
  );
  return refill(STAND, values);
}

// How far the body has moved by each point of the curve, so equal steps look equally big.
const STEPS = 400;
const travelled = [0];
for (let i = 1, last = curve(0).joints; i <= STEPS; i++) {
  const next = curve(i / STEPS).joints;
  const moved = next.map((p, j) => Math.hypot(...p.map((v, k) => v - last[j][k])));
  travelled.push(travelled[i - 1] + Math.max(...moved));
  last = next;
}
export function wakePose(t) {
  const goal = t * travelled[STEPS];
  let i = 1;
  while (i < STEPS && travelled[i] < goal) i++;
  const part = (goal - travelled[i - 1]) / (travelled[i] - travelled[i - 1]);
  const pose = curve((i - 1 + part) / STEPS);
  pose.blink = Math.max(0, 1 - t / 0.2); // eyes open early
  return pose;
}
