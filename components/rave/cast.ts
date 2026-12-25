import type { Motion } from "./score";
import { clamp } from "./score";

type Source =
  "seven" | "bassist" | "lead" | "bass" | "keys" | "kit" | "pads" | "effects";
export type Guest = {
  name: string;
  instrument: string;
  source: Source;
  skin: number;
  hair: number;
  coat: number;
  glow: number;
  style: string;
  height: number;
  build: number;
};
// Numbers are stable face-atlas slots. The last four are mechanical heads.
function artist(
  name: string,
  instrument: string,
  source: Source,
  style: string,
  skin: number,
  hair: number,
  coat: number,
  glow: number,
  height: number,
  build: number,
): Guest {
  return {
    name,
    instrument,
    source,
    style,
    skin,
    hair,
    coat,
    glow,
    height,
    build,
  };
}
export const guests = [
  artist(
    "Zia",
    "Loop microphone",
    "seven",
    "braids",
    0x854832,
    0x1b111a,
    0x9a1749,
    0xff4286,
    1,
    0.193,
  ),
  artist(
    "Knox",
    "Ribbon microphone",
    "bassist",
    "cap",
    0x643827,
    0x171018,
    0x1b454f,
    0x38f6ed,
    1.06,
    0.24,
  ),
  artist(
    "Rivet",
    "Distortion microphone",
    "bassist",
    "jaw",
    0xb67d63,
    0x442e29,
    0x17151a,
    0xff5427,
    1.095,
    0.267,
  ),
  artist(
    "Kiko",
    "Button guitar",
    "lead",
    "buns",
    0xe2ac8d,
    0xd6e0ec,
    0x472990,
    0xad88ff,
    0.945,
    0.19,
  ),
  artist(
    "Crow",
    "Button bass",
    "bass",
    "curls",
    0xc28767,
    0xb44516,
    0x26482e,
    0xbaff32,
    1.035,
    0.221,
  ),
  artist(
    "Vesper",
    "Keytar",
    "keys",
    "wrap",
    0x744330,
    0xb4ada4,
    0x88331b,
    0xffb730,
    0.982,
    0.215,
  ),
  artist(
    "Nalin",
    "Twin tablas",
    "kit",
    "turban",
    0x99634c,
    0x141218,
    0x214377,
    0x57c8ff,
    1.02,
    0.238,
  ),
  artist(
    "Sol",
    "Scratch deck",
    "effects",
    "ponytail",
    0xc98968,
    0x25141a,
    0xc0641e,
    0xffe147,
    0.96,
    0.203,
  ),
  artist(
    "Jun",
    "Steel slide",
    "lead",
    "shades",
    0xac7158,
    0x302421,
    0x42212a,
    0xe06655,
    1.07,
    0.252,
  ),
  artist(
    "Lark",
    "Electric lyre",
    "keys",
    "veil",
    0xc5958a,
    0x15131e,
    0x451955,
    0xdd56ff,
    1.018,
    0.177,
  ),
  artist(
    "Dune",
    "Octave bass",
    "bass",
    "frost",
    0x825039,
    0xf0d6a0,
    0x175b46,
    0x38ff91,
    1.08,
    0.214,
  ),
  artist(
    "Mira",
    "Theremin",
    "keys",
    "crown",
    0xa86d4a,
    0x180e14,
    0x7f2551,
    0xff817c,
    0.968,
    0.186,
  ),
  artist(
    "Toro",
    "Baritone resonator",
    "lead",
    "brim",
    0xae6b4b,
    0x332321,
    0x495063,
    0xff8822,
    1.04,
    0.26,
  ),
  artist(
    "Sumi",
    "Hex pads",
    "pads",
    "visor",
    0xd49f7a,
    0x10121a,
    0x176c71,
    0x70f1ff,
    0.99,
    0.206,
  ),
  artist(
    "Lux",
    "Marimba",
    "keys",
    "puffs",
    0x673924,
    0x171126,
    0x343687,
    0x809dff,
    1.017,
    0.202,
  ),
  artist(
    "Iris",
    "Bell tree",
    "effects",
    "spectacles",
    0xc69178,
    0xc3c1c9,
    0x62383d,
    0xffdc72,
    0.974,
    0.191,
  ),
  artist(
    "Unit 9",
    "Ribbon controller",
    "keys",
    "cyclops",
    0x746c69,
    0x191823,
    0x434648,
    0xff3757,
    1.06,
    0.206,
  ),
  artist(
    "Kestrel",
    "Laser harp",
    "keys",
    "fin",
    0x375a61,
    0x102423,
    0x255754,
    0x26ffcd,
    1.09,
    0.187,
  ),
  artist(
    "Bolt",
    "Drum machine",
    "pads",
    "box",
    0x91836c,
    0x252019,
    0x754520,
    0xffb333,
    0.925,
    0.273,
  ),
  artist(
    "Echo",
    "Sub oscillator",
    "bass",
    "dome",
    0x5e5270,
    0x1e172a,
    0x362258,
    0xc380ff,
    1.025,
    0.231,
  ),
];

// Rivet only covers reviewed low male growls. A distorted or shouted
// female lead still belongs to Seven.
type Line =
  | [artist: 0, lane: "seven", start: number, end: number]
  | [artist: 1 | 2, lane: "bassist", start: number, end: number];
type Bill = { lines: Line[]; players: number[] };
const bills: Record<string, Bill> = {
  bite: {
    lines: [],
    players: [3, 18],
  },
  floor: { lines: [], players: [10, 13] },
  louder: {
    lines: [
      [2, "bassist", 90.46, 92.78],
      [2, "bassist", 103.48, 105.38],
      [2, "bassist", 133.36, 135.1],
      [2, "bassist", 136.96, 137.9],
      [2, "bassist", 139.96, 140.94],
      [2, "bassist", 142.94, 143.94],
      [2, "bassist", 159.52, 160.92],
      [2, "bassist", 162.44, 165.32],
      [2, "bassist", 203.64, 210.46],
      [2, "bassist", 223.2, 228.72],
      [2, "bassist", 229.34, 238.2],
      [2, "bassist", 278.05, 279.74],
      [2, "bassist", 284, 288.88],
      [2, "bassist", 291.46, 293.22],
    ],
    players: [12, 16],
  },
  drop: {
    lines: [],
    players: [17, 7],
  },
  move: {
    lines: [
      [0, "seven", 29, 60],
      [0, "seven", 114, 151],
    ],
    players: [5, 19],
  },
  break: {
    lines: [
      [2, "bassist", 51.74, 52.8],
      [2, "bassist", 79.36, 80.66],
      [2, "bassist", 108.68, 112.84],
      [2, "bassist", 115.44, 116.7],
      [2, "bassist", 119.32, 120.64],
      [2, "bassist", 122.98, 124.18],
      [2, "bassist", 127.42, 141.4],
      [2, "bassist", 170.64, 172.06],
      [2, "bassist", 190.62, 191.86],
      [2, "bassist", 194.28, 195.7],
      [2, "bassist", 197.98, 199.16],
      [2, "bassist", 201.74, 203],
      [2, "bassist", 228, 228.86],
      [2, "bassist", 235.52, 236.54],
      [0, "seven", 29.8, 38.18],
    ],
    players: [8, 15],
  },
  cheese: { lines: [], players: [9, 14] },
  ride: {
    lines: [
      [0, "seven", 45.8, 74.44],
      [1, "bassist", 10, 233],
    ],
    players: [12, 4],
  },
  mama: {
    lines: [
      [0, "seven", 42.32, 68.46],
      [0, "seven", 134.16, 145.86],
      [1, "bassist", 117.94, 146.78],
    ],
    players: [11, 6],
  },
  broke: {
    lines: [
      [0, "seven", 34.58, 60.92],
      [1, "bassist", 103.7, 117.96],
    ],
    players: [5, 18],
  },
  hush: {
    lines: [
      [0, "seven", 37.5, 53.38],
      [0, "seven", 92.38, 106.38],
    ],
    players: [3, 4],
  },
  low: {
    lines: [
      [1, "bassist", 127.38, 142.5],
      [2, "bassist", 199.38, 201.44],
      [2, "bassist", 212.06, 214.16],
    ],
    players: [8, 10],
  },
  snake: {
    lines: [
      [0, "seven", 61.78, 76.04],
      [2, "bassist", 150, 165.08],
      [2, "bassist", 183.46, 187.2],
      [2, "bassist", 253.02, 254.9],
      [2, "bassist", 260.4, 262.54],
      [2, "bassist", 267.78, 269.58],
      [2, "bassist", 275.18, 277.3],
    ],
    players: [8, 13],
  },
  deep: {
    lines: [
      [0, "seven", 29.72, 50.7],
      [0, "seven", 174.26, 185.18],
      [1, "bassist", 106.44, 129.94],
      [1, "bassist", 185.18, 188.94],
      [1, "bassist", 215.74, 217.68],
    ],
    players: [12, 10],
  },
  hotbox: {
    lines: [
      [0, "seven", 41.16, 67.04],
      [0, "seven", 123.76, 135.18],
      [1, "bassist", 109.02, 123.76],
      [2, "bassist", 68.34, 91.22],
      [2, "bassist", 137.28, 145.48],
      [2, "bassist", 174.86, 179.44],
      [2, "bassist", 205, 217.04],
    ],
    players: [3],
  },
};
// Only the actual guitars and basses stay strapped on. The keytar and
// sub oscillator share some of their cues but have separate stage routines.
export function wearsGuitar(id: number) {
  return [3, 4, 8, 10, 12].includes(id);
}
export type Walk = {
  delay: number;
  enter: number;
  leave: number;
  tail: number;
  leadFoot: number;
};
function blocking(track: string, cast: number[]) {
  // A repeatable shuffle keeps a direct seek in sync with uninterrupted play.
  const seed = Array.from(track).reduce(
    (sum, c) => sum * 31 + c.charCodeAt(0),
    0,
  );
  const byCall = (salt: number) =>
    [...cast].sort((a, b) => phrase(seed + salt, a) - phrase(seed + salt, b));
  const incoming = byCall(1),
    outgoing = byCall(2);
  if (outgoing.length > 1 && outgoing[0] === incoming[0])
    outgoing.push(outgoing.shift()!);
  const walks: Array<Walk | undefined> = [];
  let opening = 0,
    closing = 0;
  for (const id of cast) {
    const rank = incoming.indexOf(id);
    // Exit offsets are measured backwards from the end of the track.
    const reverse = cast.length - 1 - outgoing.indexOf(id);
    const delay = rank * 0.49 + 0.11 * phrase(seed + 3, id);
    const tail = reverse * 0.48 + 0.11 * phrase(seed + 4, id);
    const enter = 3.86 + 0.24 * phrase(seed + 5, id);
    const leave = 3.62 + 0.23 * phrase(seed + 6, id);
    walks[id] = {
      delay,
      enter,
      leave,
      tail,
      leadFoot: phrase(seed + 7, id) < 0.5 ? 0 : 1,
    };
    opening = Math.max(opening, delay + enter);
    closing = Math.max(closing, tail + leave);
  }
  return { walks, opening, closing };
}
const noGuests: Bill = { lines: [], players: [] };
export function lineup(track: string) {
  const { lines, players } = bills[track] ?? noGuests;
  const vocalists: number[] = [...new Set(lines.map(([id]) => id))];
  // Leave the front of each staircase to its performer for the entire song.
  const places = Array.from(guests.keys());
  function swap(id: number, destination: number) {
    const other = places.indexOf(destination);
    [places[id], places[other]] = [destination, places[id]];
  }
  // Four staircases. A third vocalist takes the first outer position.
  const outer = [...vocalists.slice(2), ...players];
  vocalists.slice(0, 2).forEach((id, i) => swap(id, i));
  outer.forEach((id, i) => swap(id, 4 + i));
  return {
    ...blocking(track, [...vocalists, ...players]),
    places,
    lines,
    players,
    vocalists,
    order: [...new Set([...vocalists, ...players, ...guests.keys()])],
  };
}
export type BillOrder = ReturnType<typeof lineup>;
export function splitVoices(bill: BillOrder, t: number, a: Motion) {
  const band = { ...a };
  const voices = [0, 0, 0],
    mics = [0, 0, 0];
  let focus = -1,
    feature = false;
  for (const [id, lane, start, end] of bill.lines) {
    const mic = lane === "seven" ? "sevenMic" : "bassMic";
    const hold = clamp(Math.min(t - start + 0.58, end - t + 0.54) / 0.44);
    mics[id] = Math.max(mics[id], a[mic] * hold);
    if (t >= start && t < end) {
      voices[id] = a.laugh ? 0 : a[lane];
      band[lane] = 0;
      band[mic] = 0;
      // A raised guest mic during a rest must not steal the shot from
      // the answering singer, even during rapid call and response.
      const reply = lane === "seven" ? a.bassist : a.seven;
      if (
        voices[id] > 0.035 ||
        (focus < 0 && mics[id] > 0.5 && reply <= 0.035)
      ) {
        focus = id;
        // Let the director cut away during long verses.
        feature = (t - start) % 16 < 7;
      }
    }
  }
  // Do not send a fire burst across a guest verse.
  if (focus >= 0) band.fire = 0;
  return { band, voices, mics, focus, feature };
}
export function seat(id: number) {
  return {
    x:
      (id % 2 ? 1 : -1) *
      [1.79, 3.42, 5.08, 6.37, 7.66][Math.floor(id / 2) % 5],
    z: id < 10 ? 3.8 : 5.44,
  };
}
export function stageMark(b: BillOrder, id: number) {
  return b.walks[id] ? seat(b.places[id]).x : 0;
}
// One trip each way, evaluated from media time even after a seek.
export function passage(t: number, duration: number, walk: Walk | undefined) {
  if (!walk || !duration) return 0;
  return clamp(
    Math.min(
      (t - walk.delay) / walk.enter,
      (duration - t - walk.tail) / walk.leave,
    ),
  );
}
export function phrase(seed: number, bar: number) {
  const x = Math.sin(seed * 127.1 + bar * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
