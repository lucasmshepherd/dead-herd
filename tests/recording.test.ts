import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { tracks } from "../data/tracks";
import { recording } from "../components/rave/recording";
import { finish, fps, sample, silent } from "../components/rave/score";

// Media-clock spot checks from the masters, independent of the Python masks.
const handoffs: Record<
  string,
  { seven: number[]; bassist: number[]; samples: number[] }
> = {
  bite: {
    seven: [
      13, 54, 82, 93.02, 98.6, 111.6, 118.4, 150, 164, 171, 180, 200, 236, 243,
      255, 283, 294.5, 300.8, 305.46, 310.76,
    ],
    bassist: [],
    samples: [1, 96, 110, 122.3, 166.4, 175, 191.6, 290, 297],
  },
  floor: {
    seven: [
      13.4, 20, 52, 80, 95.9, 98.2, 101.64, 108, 115.2, 122, 155, 178.8, 195,
      242, 246.46, 250, 253.4, 261.3, 269, 275.6, 295, 303, 311.6, 318.5,
    ],
    bassist: [],
    samples: [8, 26, 48.5, 106, 238.6, 242.58, 246.9, 257, 264, 272, 307],
  },
  louder: {
    seven: [],
    bassist: [
      10, 23, 36.5, 53, 73, 91.5, 104.8, 119.6, 122, 124.6, 127.6, 134, 137.4,
      140.5, 143.6, 148, 160, 163.8, 185, 204, 209, 218, 224, 228, 234, 246,
      279, 286, 292,
    ],
    samples: [5, 66, 95, 169, 212, 276, 281],
  },
  snake: {
    seven: [
      36, 53.3, 62.2, 68, 83, 99, 118, 166, 182, 188, 205, 249, 256, 267, 271,
      319.6, 327, 344, 352.6,
    ],
    bassist: [153, 164.5, 185, 254, 261, 269, 276],
    samples: [56.6, 60],
  },
  deep: {
    seven: [
      30, 49, 52, 60, 69, 75, 131, 146, 155, 176, 183, 219.54, 225, 238, 245,
    ],
    bassist: [80, 83, 89, 97, 105, 112, 129, 187, 216.5],
    samples: [28.8, 81, 166, 249],
  },
  hotbox: {
    seven: [
      43, 60, 66, 71.67, 75, 78.5, 81.3, 85, 125, 132, 139.8, 143.4, 147, 151.8,
      155, 162, 169, 207.5, 211, 214.4, 218, 240, 261.6,
    ],
    bassist: [
      69, 70.4, 73, 76.3, 83.36, 90, 109.26, 112.5, 122, 138, 141, 144.6, 176,
      206, 209, 212.5, 216,
    ],
    samples: [15, 22, 30, 37.7, 136, 247, 254],
  },
  break: {
    seven: [19, 70, 229.5],
    bassist: [52, 79.9, 128.5, 228.2],
    samples: [1],
  },
  cheese: { seven: [13, 85, 149, 240], bassist: [], samples: [78] },
  ride: {
    seven: [16.5, 48, 142],
    bassist: [10.5, 74.9, 116, 231.6],
    samples: [22, 180],
  },
  mama: {
    seven: [
      9, 12, 42.6, 69.6, 95.8, 106, 118.62, 134.24, 145.6, 147, 173.4, 184,
      188.5, 190.5, 194, 197.2,
    ],
    bassist: [118.08, 121.4, 125, 130.5, 134.08, 146.2],
    samples: [1, 14.5, 22, 27, 42.12, 96.45, 112, 129.8, 174, 203],
  },
  broke: {
    seven: [11, 43, 119, 174],
    bassist: [61.4, 107],
    samples: [9, 19.5, 25, 170],
  },
  low: {
    seven: [
      18.8, 39.6, 46, 78, 93, 143, 154, 173, 188.8, 199.2, 254, 267, 280, 293,
      306, 319.5,
    ],
    bassist: [127.6, 135, 142.26, 200, 213],
    samples: [43, 49.7, 177, 181],
  },
  hush: {
    seven: [
      14.12, 16.6, 19, 24.44, 37.8, 41, 58, 70.3, 72.7, 75.1, 77.3, 81.9, 85,
      91.7, 95, 111, 124, 135.2, 144.8, 152.3, 163.64,
    ],
    bassist: [],
    samples: [4.4, 15.3, 17.6, 32.28, 55, 79, 108.6, 119.6, 129.4, 138, 167.2],
  },
};

test.each(tracks)(
  "the $id cue file covers the master and routes its parts",
  ({ id, seconds, vocals }) => {
    const bytes = readFileSync(`public/audio/${id}.cues`);
    const frames = recording(Uint8Array.from(bytes).buffer, seconds, id);
    expect(frames).toHaveLength(Math.round(seconds * fps));
    const checks = handoffs[id];
    if (checks) {
      for (const role of ["seven", "bassist"] as const) {
        for (const time of checks[role]) {
          const cue = sample(frames, time);
          expect(cue[role], `${role} at ${time}s`).toBeGreaterThan(0);
          expect(cue[role === "seven" ? "bassist" : "seven"]).toBe(0);
        }
      }
      for (const time of checks.samples) {
        const cue = sample(frames, time);
        expect(cue.keys, `sample at ${time}s`).toBeGreaterThan(0);
        expect(cue).toMatchObject({ seven: 0, bassist: 0, backing: 0 });
      }
    }
    expect(frames[0].blackout).toBe(1);
    expect(frames.at(-1)?.blackout).toBe(1);
    expect(frames.some((f) => f.seven > 0)).toBe(vocals !== "bassist");
    expect(frames.some((f) => f.bassist > 0)).toBe(vocals !== "seven");
    expect(frames.some((f) => f.laugh && f.vocal)).toBe(false);
    expect(
      frames.some((f) => (f.pick && !f.lead) || (f.pluck && !f.bass)),
    ).toBe(false);
    expect(frames.some((f, i) => i > 0 && f.beat <= frames[i - 1].beat)).toBe(
      false,
    );
    for (const part of [
      "kit",
      "pads",
      "button",
      "keys",
      "pick",
      "pluck",
    ] as const)
      expect(
        frames.some((f) => f[part] !== 0),
        part,
      ).toBe(true);
    const rest = frames.findIndex(
      (f, i) => i > 30 && !f.keys && sample(frames, i / fps).keyReach === 0,
    );
    expect(rest).toBeGreaterThan(0);
    let danceTime = 0;
    for (let i = 0; i < frames.length; i += 10) {
      const cue = sample(frames, i / fps);
      if (cue.laser > 0) {
        if (cue.kitReady || cue.keyReach || cue.bookend || cue.laugh)
          throw new Error(`Laser overlap at ${i / fps}s`);
        if (cue.laser > 0.9) danceTime += 10 / fps;
      }
    }
    // The busier acoustic arrangements can leave only a brief laser break.
    expect(danceTime).toBeGreaterThan(id === "drop" || id === "move" ? 5 : 0);
    expect(frames.filter((f) => f.kit).length).toBeGreaterThan(
      frames.filter((f) => f.pads).length,
    );
    expect(frames.some((f) => f.backing > 0.5)).toBe(true);
    expect(frames.some((f) => f.backing && (!f.vocal || f.laugh))).toBe(false);
    for (const stick of ["leftStick", "rightStick"] as const) {
      expect(frames.some((f) => f[stick] === 2)).toBe(true);
      expect(frames.some((f) => f[stick] === 3 && !f.hat)).toBe(false);
    }
    const flames = frames.filter((f) => f.fire);
    expect(flames.length).toBeGreaterThan(0);
    expect(
      flames.some((f) => f.seven || f.laugh || f.bookend || f.blackout),
    ).toBe(false);
    const starts = frames.flatMap((f, i) => (f.fire === 1 / fps ? [i] : []));
    starts.forEach((index, i) => {
      if (i) expect(index - starts[i - 1]).toBeGreaterThanOrEqual(45 * fps);
      expect(sample(frames, index / fps + 1)).toMatchObject({
        sevenMic: 0,
        seven: 0,
      });
    });
    expect(frames.some((f) => f.horns > 0.85)).toBe(true);
    // A delayed low-frequency peak from a snare must not trigger
    // a separate kick one frame after the same attack.
    expect(frames.some((f, i) => f.snare && frames[i + 1]?.kick)).toBe(false);
    const solos: Record<string, number[]> = {
      floor: [166],
      louder: [28],
      snake: [4, 46, 130, 235, 242, 304],
      deep: [5, 15, 58, 86, 151, 200, 234],
      hotbox: [6, 100, 189, 224],
    };
    for (const t of solos[id] ?? []) {
      const cue = sample(frames, t);
      expect(cue.lead).toBeGreaterThan(0);
      expect(cue).toMatchObject({ vocal: 0, backing: 0 });
    }
    if (id === "floor") {
      expect(sample(frames, 167)).toMatchObject({ kitReady: 0, keyReach: 0 });
      expect(sample(frames, 235.26).seven).toBeGreaterThan(0);
    }
    if (id === "louder")
      expect(
        frames.slice(117 * fps, 124 * fps).some((f) => f.kit || f.pads),
      ).toBe(false);
    if (id === "bite") {
      for (const t of [287.5, 303.82, 308.24])
        expect(sample(frames, t)).toMatchObject({ laugh: 1, vocal: 0 });
      expect(sample(frames, 310.76).seven).toBeGreaterThan(0.3);
      expect(sample(frames, 13).bookend).toBe(1);
      expect(sample(frames, 306).bookend).toBe(1);
      expect(sample(frames, 40)).toMatchObject({
        laugh: 1,
        vocal: 0,
        seven: 0,
        bassist: 0,
      });
    }
    if (id === "floor")
      expect(sample(frames, 104)).toMatchObject({ laugh: 1, vocal: 0 });
    if (id === "low") {
      // Check the exact cuts before the mouth animation smooths them.
      const verse = Math.round(142.5 * fps);
      const growl = Math.round(199.38 * fps);
      for (const i of [verse - 1, growl]) {
        expect(frames[i].seven).toBe(0);
        expect(frames[i].bassist).toBeGreaterThan(0);
      }
      for (const i of [verse, growl - 1]) {
        expect(frames[i].bassist).toBe(0);
        expect(frames[i].seven).toBeGreaterThan(0);
      }
      // Wah bends and distorted solos can bleed into the vocal channel.
      for (const time of [4, 108, 205, 215, 223, 243]) {
        const cue = sample(frames, time);
        expect(cue.lead).toBeGreaterThan(0);
        expect(cue).toMatchObject({ vocal: 0, backing: 0, keys: 0 });
      }
      expect(sample(frames, 317)).toMatchObject({ vocal: 0, kit: 0, pads: 0 });
    }
    if (id === "hush") {
      expect(sample(frames, 1).lead).toBeGreaterThan(0);
      expect(sample(frames, 21).lead).toBeGreaterThan(0);
      expect(sample(frames, 83)).toMatchObject({
        laugh: 1,
        vocal: 0,
        backing: 0,
      });
      expect(sample(frames, 85).laugh).toBe(0);
      for (const t of [89, 185]) {
        const cue = sample(frames, t);
        expect(cue.lead).toBeGreaterThan(0);
        expect(cue).toMatchObject({ kit: 0, pads: 0, vocal: 0 });
      }
      expect(sample(frames, 192).bookend).toBe(1);
      expect(frames.slice(189 * fps).some((f) => f.kick)).toBe(true);
    }
    if (id === "mama") {
      // The wide shot ends on the opening hit. Leave the space between hums.
      expect(sample(frames, 7).bookend).toBeGreaterThan(0.5);
      expect(sample(frames, 7.1).bookend).toBeLessThan(0.5);
      for (const t of [6, 10.7, 187.3, 192, 197.9])
        expect(sample(frames, t).vocal).toBe(0);
      // The bassist calls over Seven before taking the rap.
      for (const t of [118.98, 119.9, 120.6]) {
        const cue = sample(frames, t);
        expect(cue.seven).toBeGreaterThan(0);
        expect(cue.bassist).toBeGreaterThan(0);
      }
      // Check raw cuts before the animation smooths adjacent frames.
      for (const [time, next] of [
        [134.16, "seven"],
        [145.86, "bassist"],
        [146.78, "seven"],
      ] as const) {
        const i = Math.round(time * fps);
        const prev = next === "seven" ? "bassist" : "seven";
        expect(frames[i - 1][prev]).toBeGreaterThan(0);
        expect(frames[i - 1][next]).toBe(0);
        expect(frames[i][prev]).toBe(0);
        expect(frames[i][next]).toBeGreaterThan(0);
      }
      // No drum strikes under the dialogue. Let the final hit land before fading.
      expect(
        frames.slice(187 * fps, 198 * fps).some((f) => f.kit || f.pads),
      ).toBe(false);
      expect(sample(frames, 203).bookend).toBe(0);
      const hit = frames[Math.round(211.88 * fps)];
      expect(hit.kick).toBeGreaterThan(0);
      expect(hit.blackout).toBe(0);
      expect(sample(frames, 213).bookend).toBe(1);
    }
    if (id === "move") {
      expect(sample(frames, 1).keys).toBeGreaterThan(0);
      expect(sample(frames, 208.8).keys).toBeGreaterThan(0);
      expect(frames.slice(5 * fps, 7 * fps).some((f) => f.kit)).toBe(true);
      for (const t of [9.62, 179, 331.95]) {
        expect(sample(frames, t).seven).toBeGreaterThan(0);
        expect(sample(frames, t).bassist).toBe(0);
      }
      expect(sample(frames, 97.1)).toMatchObject({
        bassist: 0,
        seven: 0,
        backing: 0,
      });
      expect(sample(frames, 97.1).keys).toBeGreaterThan(0);
      expect(sample(frames, 177.5).bassist).toBeGreaterThan(0);
      expect(sample(frames, 177.5).seven).toBe(0);
      expect(sample(frames, 177.5).sevenMic).toBe(1);
      expect(sample(frames, 100.5).vocal).toBe(0);
      for (const t of [20.5, 328.9, 334.5])
        expect(sample(frames, t)).toMatchObject({
          laugh: 1,
          seven: 0,
          bassist: 0,
          blackout: 0,
        });
      expect(sample(frames, 298.7).sideStep).toBeGreaterThan(0.9);
      expect(sample(frames, 299.08).sideStep).toBeLessThan(-0.9);
      expect(sample(frames, 312).sideStep).toBe(0);
    }
    if (id === "drop") {
      expect(sample(frames, 8).seven).toBe(0);
      expect(sample(frames, 12.8).seven).toBeGreaterThan(0);
      expect(sample(frames, 99)).toMatchObject({ sevenMic: 1, seven: 0 });
      for (const t of [97.12, 100.32, 103.52])
        expect(sample(frames, t).seven).toBeGreaterThan(0);
      expect(sample(frames, 294).handsUp).toBeGreaterThan(0.9);
      expect(sample(frames, 301).handsUp).toBe(0);
      expect(sample(frames, 356).seven).toBeGreaterThan(0);
      expect(sample(frames, 358)).toMatchObject({
        laugh: 1,
        vocal: 0,
        blackout: 0,
      });
    }
  },
);

test("quiet bars, isolated kicks and short vocal gaps do not trigger show gestures", () => {
  const frames = Array.from({ length: fps * 10 }, (_, i) => ({
    ...silent,
    energy: i === fps ? 1 : 0.22,
    kick: i === fps ? 1 : 0,
    seven: i % (4 * fps) === 0 ? 1 : 0,
  }));
  finish(frames);
  expect(frames.some((f) => f.horns || f.fire)).toBe(false);
  const heavy = finish(
    frames.map((f) => ({ ...f, lead: 1, kit: 1, energy: 0.69 })),
  );
  expect(heavy.some((f) => f.horns > 0.9)).toBe(true);
  expect(heavy.some((f) => f.fire)).toBe(false);
});

test("the robot holds position between notes and returns from a dance before a hit", () => {
  const frames = Array.from({ length: fps * 6 }, () => ({
    ...silent,
    energy: 0.8,
  }));
  frames[fps].keys = 1;
  frames[2 * fps].kit = 1;
  frames[5 * fps].keys = 1;
  expect(sample(frames, 1.5).laser).toBe(0);
  expect(sample(frames, 3.5).laser).toBe(1);
  expect(sample(frames, 4.2).laser).toBeGreaterThan(0);
  expect(sample(frames, 4.2).laser).toBeLessThan(1);
  expect(sample(frames, 4.6).laser).toBe(0);
  expect(sample([], 0).laser).toBe(0);
});

test("a mic stays up through short rests and eases down for a long break", () => {
  const frames = Array.from({ length: fps * 6 }, () => ({ ...silent }));
  frames[fps].seven = 0.8;
  frames[2.6 * fps].seven = 1;
  expect(sample(frames, 1.8)).toMatchObject({ seven: 0, sevenMic: 1 });
  expect(sample(frames, 3.9).sevenMic).toBeGreaterThan(0);
  expect(sample(frames, 3.9).sevenMic).toBeLessThan(1);
  expect(sample(frames, 5).sevenMic).toBe(0);
});

test("an effect uses a free hand and simultaneous kit and pad notes stay separate", () => {
  const frames = Array.from({ length: fps * 2 }, () => ({ ...silent }));
  Object.assign(frames[fps], { pads: 1, kick: 1, effects: 1 });
  Object.assign(frames[fps + 25], { pads: 1, kit: 1, kick: 1, snare: 1 });
  finish(frames);
  const hit = sample(frames, 1);
  expect(hit.button).toBeGreaterThan(0);
  expect(hit).toMatchObject({
    tap: 1,
    reach: 1,
    padStrike: [1, 0],
    kitStrike: [0, 0, 0],
  });
  expect(sample(frames, 1.5)).toMatchObject({
    tap: 0,
    padStrike: [1, 0],
    kitStrike: [0, 1, 0],
  });
});
