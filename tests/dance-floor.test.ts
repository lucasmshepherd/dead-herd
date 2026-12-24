import { expect, test } from "vitest";
import { danceFloor } from "../components/rave/dance-floor";
import { sample } from "../components/rave/score";

const still = sample([], 0);
const drop = { ...still, drop: 1, energy: 1 };
const spot = { x: -3, z: 3, h: 1, phase: 0, style: 0 };

test("the horse plants alternate feet through turns and impacts", () => {
  const floor = danceFloor([spot, { ...spot, x: 1, z: 5 }]);
  const plants = [0, 0];
  let slip = 0;
  for (let i = 0; i < 600; i++) {
    const before = floor.gait.feet.map((f) => ({ ...f }));
    floor.update(i / 60, { ...drop, beat: i / 30 }, false);
    floor.gait.feet.forEach((foot, j) => {
      const old = before[j];
      if (old.lift === 0 && foot.lift === 0) {
        slip = Math.max(
          slip,
          Math.hypot(foot.x - old.x, foot.z - old.z, foot.yaw - old.yaw),
        );
      }
      if (old.lift > 0 && !foot.lift) plants[j]++;
    });
  }
  expect(slip).toBe(0);
  expect(Math.min(...plants)).toBeGreaterThan(8);
  expect(Math.abs(plants[0] - plants[1])).toBeLessThanOrEqual(1);
  floor.update(1, still, true);
  expect(floor.gait.feet.map((f) => f.lift)).toEqual([0, 0]);
});

test("contact separates dancers and reverses their approach", () => {
  const floor = danceFloor([spot, { ...spot, x: -2.35 }]);
  floor.update(0, still, false);
  const [a, b] = floor.dancers;
  a.vx = 2;
  b.vx = -2;
  floor.update(1 / 60, still, false);
  expect(b.x - a.x).toBeCloseTo(a.radius + b.radius);
  expect(a.vx).toBeLessThan(0);
  expect(b.vx).toBeCloseTo(-a.vx);
});

test("drops send the horse through the crowd and lift dancers off the floor, pauses and seeks stay stable", () => {
  const floor = danceFloor(
    Array.from({ length: 70 }, (_, i) => ({
      ...spot,
      x: ((i % 10) - 4.5) * 0.8,
      z: 2 + Math.floor(i / 10) * 0.9,
      phase: i * 0.42,
      style: i % 6,
    })),
  );
  let jump = 0,
    minX = 0,
    maxX = 0;
  for (let i = 0; i <= 600; i++) {
    floor.update(i / 60, { ...drop, beat: i / 30 }, false);
    minX = Math.min(minX, floor.runner.x);
    maxX = Math.max(maxX, floor.runner.x);
    for (const d of floor.dancers) jump = Math.max(jump, d.hop);
  }
  expect(jump).toBeGreaterThan(0.3);
  expect(minX).toBeLessThan(-2);
  expect(maxX).toBeGreaterThan(2);
  for (const d of [...floor.dancers, floor.runner]) {
    expect(Math.abs(d.x)).toBeLessThanOrEqual(8.85);
    expect(d.z).toBeGreaterThanOrEqual(1.94);
    expect(d.z).toBeLessThanOrEqual(14.96);
  }
  const paused = { ...floor.runner };
  floor.update(10, { ...drop, beat: 20 }, false);
  expect(floor.runner).toEqual(paused);
  floor.update(1, drop, false);
  expect(floor.runner).toMatchObject({ x: 0, vx: 0, hop: 0 });
  floor.update(1.1, drop, true);
  floor.update(1.2, { ...drop, beat: 1 }, true);
  expect(floor.runner).toMatchObject({ x: 0, vx: 0, hop: 0 });
});
