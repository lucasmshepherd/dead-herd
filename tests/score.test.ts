import { expect, test } from "vitest";
import { finish, fps, sample, score, silent } from "../components/rave/score";

const rate = 22050;

test("silence does not trigger parts, a drop or a light cue", () => {
  const audio = new Float32Array(3 * rate);
  const frames = score(audio, undefined, rate);
  expect(frames).toHaveLength(fps * 3);
  for (const f of frames) expect({ ...f, beat: 0 }).toEqual(silent);
});

test("a kick is anticipated by the wrist, not the lights, even after seeking", () => {
  const frames = Array.from({ length: 2 * fps }, () => ({ ...silent }));
  frames[fps].kick = 1;
  const pre = sample(frames, 0.94);
  expect(pre.kick).toBe(0);
  expect(pre.strike[0]).toBeGreaterThan(0);
  expect(sample(frames, 1).strike).toEqual([1, 0, 0]);
  expect(sample(frames, 1.4).kick).toBe(0);
  expect(sample(frames, 0.94)).toEqual(pre);
});

test("120 bpm low pulses trigger kicks and drive the beat clock", () => {
  const audio = Float32Array.from({ length: rate * 5 }, (_, i) => {
    const time = i / rate,
      phase = time % 0.5;
    return Math.sin(2 * Math.PI * time * 66) * Math.exp(-phase * 23);
  });
  const frames = score(audio, undefined, rate);
  const hits = frames.flatMap((f, i) => (f.kick ? [i / fps] : []));
  expect(hits.length).toBe(10);
  hits.forEach((time, i) =>
    expect(Math.abs(time - i * 0.5)).toBeLessThan(0.04),
  );
  expect(frames[4 * fps].beat).toBeCloseTo(8, 1);
  expect(sample(frames, 1.04).bass).toBeGreaterThan(sample(frames, 1.32).bass);
});

test("a high pure synth tone doesn't send a stick to a cymbal", () => {
  const channel = Float32Array.from({ length: rate * 2 }, (_, i) => {
    const t = i / rate;
    return t >= 1 && t < 1.1 ? Math.sin(2 * Math.PI * 7230 * t) * 0.2 : 0;
  });
  const frames = score(channel, channel.slice(), rate);
  expect(frames.some((f) => f.hat)).toBe(false);
  expect(frames.some((f) => f.keys)).toBe(true);
  expect(frames.some((f) => f.kick)).toBe(false);
});

test("a fast roll alternates across all four drums and a cymbal rings only after contact", () => {
  const frames = Array.from({ length: 150 }, () => ({ ...silent }));
  for (let i = 0; i < 8; i++)
    Object.assign(frames[50 + i * 5], { kit: 1, snare: 1 });
  Object.assign(frames[100], { kit: 1, hat: 1 });
  finish(frames);
  const drums = new Set<string>();
  for (let i = 0; i < 8; i++) {
    const pose = sample(frames, (50 + i * 5) / fps);
    const hand = 1 - (i % 2);
    expect(pose.kitStrike[hand]).toBeCloseTo(1);
    expect(pose.cymbal).toEqual([0, 0]);
    drums.add(hand + "/" + Math.round(pose.tom[hand]));
  }
  expect(drums.size).toBe(4);
  expect(sample(frames, 1.98).ring).toEqual([0, 0]);
  expect(sample(frames, 2).kitStrike[2]).toBe(1);
  expect(sample(frames, 2.04).ring.some((v) => v > 0)).toBe(true);
});

test("pads alternate on rapid sub hits while the kit plays the snare", () => {
  const frames = Array.from({ length: 100 }, () => ({ ...silent }));
  for (const i of [50, 56])
    Object.assign(frames[i], { pads: 1, kick: 1, kit: 1, snare: 1 });
  finish(frames);
  expect(sample(frames, 1).padStrike[0]).toBe(1);
  expect(sample(frames, 1.12).padStrike[1]).toBeCloseTo(1);
  expect(sample(frames, 1.12).kitStrike[0]).toBeCloseTo(1);
  expect(sample(frames, 1.12).kitStrike[2]).toBe(0);
});
