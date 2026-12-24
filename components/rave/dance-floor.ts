import type { Motion } from "./score";
import { footwork } from "./footwork";

type Spot = { x: number; z: number; h: number; phase: number; style: number };
function dancer(spot: Spot, runner = false) {
  return {
    spot,
    x: spot.x,
    z: spot.z,
    vx: 0,
    vz: 0,
    hop: 0,
    vy: 0,
    radius: runner ? 0.41 : 0.33 * spot.h,
    inverseMass: runner ? 0.54 : 1 / (spot.h * spot.h),
  };
}
export type Dancer = ReturnType<typeof dancer>;

function collide(a: Dancer, b: Dancer, bounce: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const r = a.radius + b.radius,
    d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  const d = Math.sqrt(d2),
    nx = d ? dx / d : 1,
    nz = d ? dz / d : 0;
  const total = a.inverseMass + b.inverseMass;
  const correction = (r - d) / total;
  const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  const impulse = ((1 + bounce) * Math.max(0, closing)) / total;
  a.x -= nx * correction * a.inverseMass;
  a.z -= nz * correction * a.inverseMass;
  b.x += nx * correction * b.inverseMass;
  b.z += nz * correction * b.inverseMass;
  a.vx -= nx * impulse * a.inverseMass;
  a.vz -= nz * impulse * a.inverseMass;
  b.vx += nx * impulse * b.inverseMass;
  b.vz += nz * impulse * b.inverseMass;
}

// Discs on the dance floor, with a separate ballistic jump above the floor.
// Audio time drives the fixed step, so pausing never builds up impulses.
export function danceFloor(spots: Spot[]) {
  const dancers = spots.map((p) => dancer(p));
  const runner = dancer({ x: 0, z: 4.2, h: 1, phase: 0, style: 0 }, true);
  const bodies = [...dancers, runner];
  const gait = footwork(runner);
  const dt = 1 / 60;
  // One metre cells exceed every contact diameter. Pad the grid for neighbours.
  const cols = 22,
    heads = new Int32Array(cols * 18),
    next = new Int32Array(bodies.length);
  let last = -1,
    previousBeat = 0,
    remainder = 0,
    reduced = false;
  function step(beat: number, from: number, a: Motion) {
    const heat =
      Math.min(1, 0.64 * a.energy ** 2 + 0.55 * a.drop + 0.19 * a.kick) *
      (1 - a.bookend);
    const bounce = 0.18 + 0.68 * heat;
    const loop = (beat * Math.PI) / 10;
    heads.fill(-1);
    for (let i = 0; i < bodies.length; i++) {
      const p = bodies[i],
        s = p.spot,
        horse = p === runner;
      const phase = beat * Math.PI + s.phase;
      const force = heat * (s.style === 4 ? 32 : 22);
      const tx = horse ? 3.7 * Math.sin(loop) : s.x;
      const tz = horse ? 4.75 + 1.87 * Math.sin(2 * loop - 0.3) : s.z;
      const spring = horse
        ? 26 * Math.min(1, 2 * a.energy) * (1 - a.bookend)
        : 11;
      const damp = horse ? 7 : 5 - 2.8 * heat;
      p.vx +=
        dt * ((tx - p.x) * spring - damp * p.vx + force * Math.sin(phase));
      p.vz +=
        dt *
        ((tz - p.z) * spring -
          damp * p.vz +
          force * 0.73 * Math.cos(phase * 0.77));
      const speed = Math.hypot(p.vx, p.vz),
        limit = horse ? 3.75 : 3.3;
      if (speed > limit) {
        p.vx *= limit / speed;
        p.vz *= limit / speed;
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      const offset = s.phase * 0.05 + 1e-8;
      if (!p.hop && Math.floor(beat + offset) > Math.floor(from + offset)) {
        const pogo = s.style === 0;
        p.vy =
          (pogo ? 1.5 * a.energy : 0) +
          heat * (pogo ? 1.98 : 1.72 + 0.94 * Math.sin(phase)) +
          0.5 * a.kick;
        // Save the big hops for accents and give the feet time to land.
        if (horse) p.vy = Math.floor(beat + offset) % 4 === 0 ? p.vy * 0.79 : 0;
      }
      p.vy -= 14 * dt;
      p.hop = Math.max(0, p.hop + p.vy * dt);
      if (!p.hop) p.vy = 0;
      const cell = Math.floor(p.x + 10) + cols * Math.floor(p.z);
      for (let row = cell - cols; row <= cell + cols; row += cols)
        for (let k = row - 1; k <= row + 1; k++)
          for (let j = heads[k]; j >= 0; j = next[j])
            collide(p, bodies[j], bounce);
      next[i] = heads[cell];
      heads[cell] = i;
    }
    for (const p of bodies) {
      if (Math.abs(p.x) > 8.85) {
        p.x = Math.sign(p.x) * 8.85;
        p.vx = -Math.sign(p.x) * Math.abs(p.vx) * bounce;
      }
      if (p.z < 1.94) {
        p.z = 1.94;
        p.vz = Math.abs(p.vz) * bounce;
      }
      if (p.z > 14.96) {
        p.z = 14.96;
        p.vz = -Math.abs(p.vz) * bounce;
      }
    }
    gait.step(beat, beat - from, a.energy);
  }
  function update(t: number, a: Motion, quiet: boolean) {
    const elapsed = t - last;
    if (last < 0 || elapsed < 0 || elapsed > 0.35 || quiet !== reduced) {
      for (const p of bodies) {
        p.x = p.spot.x;
        p.z = p.spot.z;
        p.vx = p.vz = p.vy = p.hop = 0;
      }
      gait.reset();
      remainder = 0;
    } else if (!quiet && elapsed > 0) {
      const rate = (a.beat - previousBeat) / elapsed;
      remainder += elapsed;
      while (remainder + 1e-9 >= dt) {
        remainder -= dt;
        const beat = a.beat - rate * remainder;
        step(beat, beat - rate * dt, a);
      }
    }
    reduced = quiet;
    previousBeat = a.beat;
    last = t;
  }
  return { update, dancers, runner, gait: gait.pose };
}
