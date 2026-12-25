// @vitest-environment jsdom
import { readFileSync, readdirSync } from "node:fs";
import { test, expect, vi } from "vitest";
import * as T from "three";
import {
  guests,
  lineup,
  stageMark,
  passage,
  seat,
  splitVoices,
} from "../components/rave/cast";
import { ensemble } from "../components/rave/ensemble";
import { forms } from "../components/rave/forms";
import { recording } from "../components/rave/recording";
import { sample, fps } from "../components/rave/score";
import { venue } from "../components/rave/venue";
import { atTime, guitarTiming, readiness } from "../components/rave/pickup";
import { band } from "../components/rave/band";

function read(id: string) {
  const data = Uint8Array.from(readFileSync("public/audio/" + id + ".cues"));
  return recording(data.buffer, (data.length - 4) / 24 / fps, id);
}

test("each artist has a distinct instrument and a real part somewhere in the set", () => {
  expect(guests).toHaveLength(20);
  expect(new Set(guests.map((g) => g.instrument)).size).toBe(20);
  const seen = new Set<number>();
  for (const file of readdirSync("public/audio").filter((f) =>
    f.endsWith(".cues"),
  )) {
    const id = file.slice(0, -5),
      bill = lineup(id),
      frames = read(id);
    expect(frames.some((f) => f.mids > 0.1)).toBe(true);
    expect(new Set(bill.order).size).toBe(20);
    expect(new Set(bill.places).size).toBe(20);
    for (const player of bill.players)
      expect(frames.some((f) => f[guests[player].source] > 0.025)).toBe(true);
    for (const [, lane, start, end] of bill.lines)
      expect(
        frames
          .slice(Math.ceil(start * fps), Math.ceil(end * fps))
          .some((f) => f[lane] > 0.035),
        id + " at " + start,
      ).toBe(true);
    const calls = bill.walks.filter((w) => w !== undefined);
    const arrivals = calls.map((w) => w.delay).sort((a, b) => a - b);
    const departures = calls.map((w) => w.leave + w.tail).sort((a, b) => a - b);
    for (let i = 1; i < calls.length; i++) {
      expect(arrivals[i] - arrivals[i - 1]).toBeGreaterThan(0.32);
      expect(departures[i] - departures[i - 1]).toBeGreaterThan(0.1);
    }
    expect(bill.opening).toBeLessThan(6);
    expect(bill.closing).toBeLessThan(6);
    for (const who of bill.order) {
      const mark = stageMark(bill, who),
        duration = frames.length / fps;
      if (mark) {
        seen.add(who);
        expect(seat(bill.places[who])).toEqual({ x: mark, z: 3.8 });
      }
      for (const time of [0, 6, 60, duration / 2, duration - 6, duration]) {
        expect(passage(time, duration, bill.walks[who])).toBe(
          mark && time > 0 && time < duration ? 1 : 0,
        );
      }
    }
  }
  expect(seen.size).toBe(20);
  expect(lineup("local").players).toEqual([]);
}, 20000);

test("the rap handoff follows the two recorded lanes and leaves the chorus with Seven", () => {
  const bill = lineup("mama"),
    frames = read("mama");
  for (const [start, end, who, lane] of [
    [122, 133, 1, "bassist"],
    [135, 145, 0, "seven"],
    [147, 152, -1, "seven"],
  ] as const) {
    const index = frames.findIndex(
      (f, i) => i / fps >= start && i / fps < end && f[lane] > 0.2,
    );
    expect(index).toBeGreaterThan(-1);
    const a = sample(frames, index / fps),
      cast = splitVoices(bill, index / fps, a);
    expect(cast.focus).toBe(who);
    expect(cast.band[lane]).toBe(who < 0 ? a[lane] : 0);
    if (who >= 0) expect(cast.voices[who]).toEqual(a[lane]);
  }
});

function canvas() {
  const ctx = new Proxy(
    { createRadialGradient: () => ({ addColorStop: vi.fn() }) },
    { get: (o, k) => Reflect.get(o, k) ?? vi.fn() },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
}

test("Hush Money keeps featured guests on stage through rests and returns their gear on seeks", () => {
  const mock = canvas();
  try {
    const scene = new T.Scene(),
      draw = ensemble(scene, forms());
    const frames = read("hush"),
      bill = lineup("hush");
    function at(t: number) {
      const a = sample(frames, t),
        cast = splitVoices(bill, t, a);
      const party = draw(t, a, false, bill, frames, cast.voices, cast.mics);
      scene.updateMatrixWorld(true);
      return party;
    }
    const jaw = scene.getObjectByName("Rivet jaw")!;
    const angle = () => jaw.parent!.parent!.rotation.x;
    function parked(i: number) {
      return (
        scene.getObjectByName(guests[i].instrument)!.parent!.name ===
        guests[i].name + " shelf"
      );
    }
    expect(at(0).every((p) => p.root.position.y < 0)).toBe(true);
    expect(guests.every((_, i) => parked(i))).toBe(true);
    expect(at(46).filter((p) => p.root.position.y === 0)).toHaveLength(3);
    expect(parked(0)).toBe(false);
    // At 54s neither of the strings has played recently. Both used to dock.
    for (const t of [54, 10, 98, 46]) {
      const group = at(t);
      for (const i of [3, 4]) {
        expect(group[i].engaged).toBe(1);
        expect(parked(i)).toBe(false);
      }
    }
    expect(parked(1)).toBe(true);
    expect(angle()).toBe(0);
    const opening = at(75);
    expect(opening[0].root.position.y).toBe(0);
    expect(parked(0)).toBe(true);
    expect(parked(3) || parked(4)).toBe(false);
    expect(scene.getObjectByName("RIP / WAYNE")).toBeDefined();
    expect(at(85)[2].root.position.y).toBeLessThan(0);
    expect(angle()).toBe(0);
    expect(parked(2)).toBe(true);
    const open = scene.getObjectByName("Zia open R")!;
    const grip = scene.getObjectByName("Zia grip R")!;
    const mic = scene.getObjectByName("Loop microphone")!;
    at(35);
    expect(open.visible && !grip.visible).toBe(true);
    const rest = mic.getWorldPosition(new T.Vector3());
    const initial = open.position.clone();
    at(36.03);
    expect(open.position.distanceTo(initial)).toBeGreaterThan(0.1);
    expect(mic.getWorldPosition(new T.Vector3()).distanceTo(rest)).toBeLessThan(
      0.0001,
    );
    for (const t of [36.13, 36.32, 36.49, 46, 55.18]) {
      at(t);
      expect(grip.visible && !open.visible).toBe(true);
      const local = mic.worldToLocal(grip.getWorldPosition(new T.Vector3()));
      expect(local.distanceTo(new T.Vector3(0, -0.144, 0))).toBeLessThan(
        0.0001,
      );
      expect(mic.scale.x).toBe(1);
    }
    at(36.32);
    expect(mic.getWorldPosition(new T.Vector3()).y).toBeGreaterThan(
      rest.y + 0.05,
    );
    at(57);
    expect(open.visible && !grip.visible).toBe(true);
    expect(mic.getWorldPosition(new T.Vector3()).distanceTo(rest)).toBeLessThan(
      0.0001,
    );
    at(85);
    expect(
      (scene.getObjectByName("Zia face") as T.Mesh).morphTargetInfluences![0],
    ).toBe(0);
    expect(at(193.6).every((p) => p.root.position.y < 0)).toBe(true);
    expect(guests.every((_, i) => parked(i))).toBe(true);
    at(75);
    scene.traverse((obj) => {
      if (!obj.matrixWorld.elements.every(Number.isFinite))
        throw Error(obj.name + " invalid pose");
    });
    expect(parked(3)).toBe(false);
    const growls = read("break"),
      role = lineup("break");
    const t =
      growls.findIndex((f, i) => i / fps > 128 && f.bassist > 0.25) / fps;
    const a = sample(growls, t),
      cast = splitVoices(role, t, a);
    draw(t, a, false, role, growls, cast.voices, cast.mics);
    expect(angle()).toBeGreaterThan(0);
    expect(parked(2)).toBe(false);
  } finally {
    mock.mockRestore();
  }
}, 20000);

test("High on the Low End hands the verse back to Seven and reserves both growls for Rivet", () => {
  const bill = lineup("low"),
    frames = read("low");
  const at = (t: number) => splitVoices(bill, t, sample(frames, t));
  expect(at(135).voices[1]).toBeGreaterThan(0);
  for (const t of [143, 198.8, 319.5]) {
    expect(at(t).band.seven).toBeGreaterThan(0);
    expect(at(t).voices).toEqual([0, 0, 0]);
  }
  for (const t of [200, 213]) {
    expect(at(t).voices[2]).toBeGreaterThan(0);
    expect(at(t).band.bassist).toBe(0);
  }
  expect(at(205).voices).toEqual([0, 0, 0]);
});

test.each([
  [
    "snake",
    [
      [68, 0],
      [153, 2],
      [166, -1],
      [185, 2],
      [188, -1],
      [249, -1],
      [254, 2],
      [256, -1],
      [261, 2],
      [267, -1],
      [269, 2],
      [271, -1],
      [276, 2],
      [327, -1],
    ],
  ],
  [
    "deep",
    [
      [32, 0],
      [52, -1],
      [112, 1],
      [131, -1],
      [176, 0],
      [187, 1],
      [216.5, 1],
      [219.54, -1],
    ],
  ],
  [
    "hotbox",
    [
      [43, 0],
      [69, 2],
      [71.67, -1],
      [73, 2],
      [75, -1],
      [76.3, 2],
      [78.5, -1],
      [112.5, 1],
      [125, 0],
      [138, 2],
      [139.8, -1],
      [176, 2],
      [206, 2],
      [211, -1],
      [216, 2],
      [218, -1],
    ],
  ],
] as const)(
  "%s sends the vocal and camera to the performing artist",
  (id, turns) => {
    const bill = lineup(id),
      frames = read(id);
    const cast = [...bill.vocalists, ...bill.players];
    expect(new Set(cast.map((i) => stageMark(bill, i))).size).toBe(cast.length);
    for (const [t, who] of turns) {
      const a = sample(frames, t);
      const part = splitVoices(bill, t, a);
      expect(part.focus, id + " at " + t).toBe(who);
      expect(who < 0 ? part.band.seven : part.voices[who]).toBeGreaterThan(
        0.035,
      );
    }
  },
);

test("Rivet never takes female leads or clean male singing", () => {
  const a = {
    ...sample([], 0),
    seven: 0.91,
    sevenMic: 1,
    bassist: 0.77,
    bassMic: 1,
  };
  const femaleLeads = {
    bite: [67, 76, 81, 261, 275, 285],
    drop: [97, 100.3, 291, 295],
    hush: [66, 85, 115, 124, 163],
  };
  for (const [song, times] of Object.entries(femaleLeads)) {
    const bill = lineup(song);
    expect(stageMark(bill, 2)).toBe(0);
    for (const t of times) {
      const cast = splitVoices(bill, t, a);
      expect(cast.voices[2]).toBe(0);
      expect(cast.band.seven).toBe(0.91);
    }
  }
  expect(splitVoices(lineup("hush"), 100, a).voices[0]).toBe(0.91);
  const bill = lineup("louder");
  for (const t of [120, 145, 186, 194, 251]) {
    expect(splitVoices(bill, t, a).band.bassist).toBe(0.77);
  }
  expect(splitVoices(bill, 160, a).voices[2]).toBe(0.77);
});

test("resident instruments stay full size, meet the hand and return to the same stand", () => {
  const mock = canvas();
  try {
    const scene = new T.Scene(),
      perform = band(scene, forms()),
      a = sample([], 0);
    const guitar = scene.getObjectByName("Resident guitar")!;
    const finger = scene.getObjectByName("Guitarist fret L")!;
    const empty = scene.getObjectByName("Guitarist open L")!;
    const pose = (v: number) => {
      perform(0, a, false, true, v, v, v);
      scene.updateMatrixWorld(true);
      expect(guitar.scale.x).toBe(1);
      expect(empty.visible).toBe(!finger.visible);
      return guitar.getWorldPosition(new T.Vector3());
    };
    const rest = pose(0);
    expect(empty.visible).toBe(true);
    let previous = rest;
    for (let j = 1; j <= 100; j++) {
      const pos = pose(j / 100);
      expect(pos.distanceTo(previous)).toBeLessThan(0.12);
      previous = pos;
    }
    expect(finger.visible).toBe(true);
    expect(pose(0.61).y).toBeGreaterThan(rest.y + 0.055);
    expect(pose(0.45).distanceTo(rest)).toBeLessThan(0.0001);
    expect(pose(0).distanceTo(rest)).toBeLessThan(0.0001);
  } finally {
    mock.mockRestore();
  }
}, 15000);

test("guitars stay in hand through late first entries, long breaks, and final notes", () => {
  const frames = read("hush");
  const guitar = guitarTiming(frames, "lead"),
    bass = guitarTiming(frames, "bass");
  expect(guitar(0)).toBe(1);
  expect(bass(0)).toBe(0);
  for (let t = 2; t < 191.6; t += 0.25) {
    expect(guitar(t)).toBe(1);
    expect(bass(t)).toBe(1);
  }
  expect(guitar(193.6)).toBe(0);
  expect(bass(193.6)).toBe(1);
  expect(bass(193.6, 2)).toBe(0);
  expect(guitarTiming(read("drop"), "lead")(70)).toBe(1);
});

test("staggered calls are repeatable on seek and change order on exit", () => {
  const bill = lineup("mama"),
    duration = 214.4;
  const cast = [...bill.vocalists, ...bill.players];
  const order = (time: number) =>
    cast.filter((id) => passage(time, duration, bill.walks[id]) > 0);
  expect(order(0.32)).toHaveLength(1);
  expect(order(duration - 0.32)).toHaveLength(1);
  expect(order(2)).toHaveLength(4);
  expect(lineup("mama").walks).toEqual(bill.walks);
  const first = cast.find(
    (id) => bill.walks[id]!.tail + bill.walks[id]!.leave === bill.closing,
  );
  expect(first).not.toBe(order(0.32)[0]);
});

test("short rests do not cause partial pickup loops", () => {
  const frames = Array(15 * fps).fill(null);
  const levels = readiness(frames, (_, i) =>
    [1, 5, 14].includes(i / fps) ? 1 : 0,
  );
  expect(atTime(levels, 3)).toBe(1);
  expect(atTime(levels, 9)).toBe(0);
  expect(atTime(levels, 13)).toBeGreaterThan(0.5);
});

test("drum logo, resting stick movement and midrange response", () => {
  const mock = canvas();
  try {
    const scene = new T.Scene(),
      f = forms(),
      perform = band(scene, f),
      light = venue(scene, f);
    const cam = new T.PerspectiveCamera();
    const a = { ...sample([], 0), energy: 1, mids: 1 };
    const positions = perform(0, a, false);
    const drum = scene.getObjectByName("Ram kick drum") as T.Mesh<
      T.CircleGeometry,
      T.MeshBasicMaterial
    >;
    expect(drum.material.map).toBe(f.texture("band/Kick.png"));
    const stick = scene.getObjectByName("Drummer stick shaft R")!,
      start = stick.position.clone();
    perform(1.2, { ...a, beat: 2.5 }, false);
    expect(stick.position.distanceTo(start)).toBeGreaterThan(0.001);
    const caps = scene.getObjectByName("Midrange domes")!;
    light(0, a, cam, false, positions);
    expect(caps.position.z).toBeGreaterThan(0);
    light(0, { ...a, mids: 0 }, cam, false, positions);
    expect(caps.position.z).toBe(0);
    light(0, a, cam, true, positions);
    expect(caps.position.z).toBe(0);
  } finally {
    mock.mockRestore();
  }
}, 20000);
