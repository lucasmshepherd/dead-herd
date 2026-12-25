import { expect, test } from "vitest";
import * as T from "three";
import { smokeLevel, venueSmoke } from "../components/rave/smoke";

test.each([
  ["hotbox", 269.2, 72],
  ["low", 322.12, 94],
  ["deep", 267.2, 42],
] as const)(
  "%s fills the room, swells on the lyric and clears by the end",
  (id, seconds, peak) => {
    const level = (t: number) => smokeLevel(id, t, seconds);
    expect(level(0)).toBe(0);
    expect(level(7)).toBeGreaterThan(0);
    expect(level(20)).toBeGreaterThan(level(7));
    expect(level(peak)).toBeGreaterThan(level(20));
    expect(level(seconds - 5)).toBeLessThan(level(20));
    expect(level(seconds)).toBe(0);
    expect(level(peak)).toBeGreaterThan(0.8);
  },
);

test("the window line gets a short cloud and other tracks stay clear", () => {
  expect(smokeLevel("snake", 50, 362.4)).toBe(0);
  expect(smokeLevel("snake", 69, 362.4)).toBeGreaterThan(0);
  for (const id of ["snake", "louder", "ride", "bite", ""]) {
    expect(smokeLevel(id, 99, 300)).toBe(0);
  }
});

test("smoke disappears on a track change and releases its texture with the venue", () => {
  const scene = new T.Scene();
  const draw = venueSmoke(scene);
  const clouds = scene.getObjectByName("Concert smoke") as T.InstancedMesh<
    T.PlaneGeometry,
    T.ShaderMaterial
  >;
  const white = new T.Color(0xffffff);
  expect(clouds.visible).toBe(false);
  draw(75, smokeLevel("hotbox", 75, 269.2), white, white, 1);
  expect(clouds.visible).toBe(true);
  draw(75, smokeLevel("floor", 75, 322), white, white, 1);
  expect(clouds.visible).toBe(false);
  let released = false;
  clouds.material.uniforms.field.value.addEventListener("dispose", () => {
    released = true;
  });
  clouds.material.dispose();
  expect(released).toBe(true);
});
