// @vitest-environment jsdom
import { test, expect, vi } from "vitest";
import * as T from "three";
import { band } from "../components/rave/band";
import { expression } from "../components/rave/expressions";
import { forms } from "../components/rave/forms";
import { crowd } from "../components/rave/crowd";
import { sample, silent, score } from "../components/rave/score";

test("expressions follow the media clock, instrument and energy", () => {
  const a = sample([], 0);
  const pose = (t: number, id = 0) => expression(id, t, a, 0, 0, false);
  const start = pose(0);
  expect(pose(1.6).x).not.toEqual(start.x);
  expect(pose(1.6, 3).x).not.toEqual(pose(1.6).x);
  expect(pose(0.44).lid).toBeGreaterThan(0.95);
  expect(pose(0)).toEqual(start);
  const drop = expression(0, 0, { ...a, energy: 1, drop: 1 }, 0.8, 0.8, false);
  expect(drop.brow).toBeGreaterThan(start.brow);
  expect(drop.smile).not.toEqual(start.smile);
});

test("wardrobe crops wait for the shared photo before requesting upload", () => {
  const load = vi.spyOn(T.ImageLoader.prototype, "load");
  try {
    const f = forms();
    const first = f.panel("Robot", 10, 20, 30, 40).map!;
    const second = f.panel("Robot", 50, 60, 30, 40).map!;
    expect(first.version).toBe(0);
    expect(second.version).toBe(0);
    const image = load.mock.results[0].value as HTMLImageElement;
    image.dispatchEvent(new Event("load"));
    const cached = f.panel("Robot", 70, 20, 30, 40).map!;
    expect(load).toHaveBeenCalledTimes(1);
    for (const crop of [first, second, cached]) {
      expect(crop.source).toBe(first.source);
      expect(crop.image).toBe(image);
      expect(crop.version).toBeGreaterThan(0);
    }
    expect(first.offset.x).not.toBe(second.offset.x);
  } finally {
    load.mockRestore();
  }
});

test("low and high harmonic phrases hand the lead to different vocalists", () => {
  const audio = Float32Array.from({ length: 22050 * 4 }, (_, i) => {
    const t = i / 22050,
      f = t < 2 ? 130 : 325;
    const phase = t * f * Math.PI * 2;
    return (
      (Math.sin(phase) +
        Math.sin(2 * phase) * 0.56 +
        Math.sin(3 * phase) * 0.39 +
        Math.sin(6 * phase) * 0.23) *
      (0.13 + 0.03 * Math.sin(t * 5))
    );
  });
  const frames = score(audio, undefined, 22050);
  const low = sample(frames, 1),
    high = sample(frames, 3);
  expect(low.bassist).toBeGreaterThan(low.seven);
  expect(high.seven).toBeGreaterThan(high.bassist);
});

test("stage choreography and crowd produce valid transforms for quiet and loud cues", () => {
  const mock = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(
      new Proxy({}, { get: () => vi.fn() }) as CanvasRenderingContext2D,
    );
  try {
    const scene = new T.Scene(),
      f = forms(),
      play = band(scene, f),
      dance = crowd(scene, f);
    const cam = new T.PerspectiveCamera();
    const a = sample([], 0);
    const start = play(0, a, false)[0].clone();
    const pose = {
      ...a,
      ...silent,
      beat: 8,
      seven: 1,
      sevenMic: 1,
      bassist: 0.65,
      kick: 1,
      energy: 1,
      drop: 0.89,
      lead: 0.8,
      strike: [1, 0.2, 0],
    };
    const marks = play(4, pose, false);
    expect(start.distanceTo(marks[0])).toBeGreaterThan(1);
    dance(4, pose, cam, 0.6, false);
    scene.updateMatrixWorld(true);
    const mouths: number[] = [];
    let valid = true;
    scene.traverse((o) => {
      if (!o.matrixWorld.elements.every(Number.isFinite)) valid = false;
      if (
        o instanceof T.InstancedMesh &&
        !o.instanceMatrix.array.every(Number.isFinite)
      )
        valid = false;
      if (o instanceof T.Mesh && o.morphTargetInfluences?.length)
        mouths.push(o.morphTargetInfluences[0]);
    });
    expect(valid).toBe(true);
    expect(mouths.filter((m) => m > 0)).toHaveLength(2);
    const get = (name: string) => scene.getObjectByName(name)!;
    const drummer = get("Drummer face") as T.Mesh;
    expect(drummer.morphTargetInfluences![0]).toBe(0);
    play(4, { ...pose, backing: 0.8 }, false);
    expect(drummer.morphTargetInfluences![0]).toBeGreaterThan(0.7);
    expect(get("Bassist nostril hoop").position.x).toBeLessThan(0);
    expect(get("Bassist nostril hoop").rotation.y).toBeGreaterThan(0.5);
    const checkGrip = (hand: string, equipment: string, offset: number) => {
      const grip = get(hand);
      const shaft = get(equipment);
      const local = shaft.worldToLocal(grip.getWorldPosition(new T.Vector3()));
      expect(local.lengthSq() - local.y ** 2).toBeCloseTo(0, 9);
      expect(local.y * shaft.scale.y).toBeCloseTo(offset, 6);
      const axis = (obj: T.Object3D) =>
        new T.Vector3(0, 1, 0).transformDirection(obj.matrixWorld);
      expect(axis(grip).dot(axis(shaft))).toBeCloseTo(1, 6);
    };
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      play(
        4 + u,
        {
          ...pose,
          beat: 8 + 2 * u,
          sevenMic: u,
          kitStrike: [u, 1 - u, u],
          padStrike: [u, 1 - u],
          padReady: 1,
          kitReady: 1,
          button: -2,
          tap: u,
          reach: u,
        },
        false,
      );
      checkGrip("Seven mic R", "Seven microphone", -0.132);
      for (const side of ["L", "R"]) {
        checkGrip(
          "Drummer stick " + side,
          "Drummer stick shaft " + side,
          0.094 - 0.37 / 2,
        );
        checkGrip(
          "Robot stick " + side,
          "Robot stick shaft " + side,
          0.094 - 0.397 / 2,
        );
      }
    }
    const beams = get("Palm lasers") as T.InstancedMesh;
    const rest = { ...pose, laser: 1 };
    play(6, rest, false);
    expect(beams.visible).toBe(true);
    expect(get("Robot stick shaft L").visible).toBe(false);
    const m = new T.Matrix4();
    ["stick R", "keys R", "stick L", "keys L"].forEach((name, i) => {
      beams.getMatrixAt(i * 3, m);
      expect(
        new T.Vector3()
          .setFromMatrixPosition(m)
          .distanceTo(get("Robot " + name).position),
      ).toBeLessThan(1e-6);
    });
    play(6, rest, true);
    expect(beams.visible).toBe(false);
    expect(get("Robot stick shaft L").visible).toBe(true);
    const hand = get("Seven free L"),
      flame = get("Seven fire");
    const relaxed = hand.position.y;
    play(6, { ...pose, horns: 1 }, false);
    expect(hand.position.y).toBeGreaterThan(relaxed + 0.4);
    const pyro = { ...pose, fire: 1, seven: 0, sevenMic: 0 };
    play(6, pyro, false);
    expect(flame.visible).toBe(true);
    expect(flame.getWorldDirection(new T.Vector3()).y).toBeGreaterThan(0.6);
    play(6, pyro, true);
    expect(flame.visible).toBe(false);
    expect(play(4, pose, true)[0].distanceTo(start)).toBeLessThan(0.5);
  } finally {
    mock.mockRestore();
  }
}, 15000);
