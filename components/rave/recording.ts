import { clamp, finish, fps, silent, type Cue } from "./score";

// The byte layout is written by scripts/rave_cues.py. Reject a stale or
// truncated file so playback can fall back to the mix analyzer.
const channels = [
  "energy",
  "brightness",
  "kick",
  "snare",
  "hat",
  "pads",
  "kit",
  "effects",
  "keys",
  "keyNote",
  "bass",
  "lowNote",
  "pluck",
  "lead",
  "note",
  "pick",
  "seven",
  "bassist",
  "round",
  "laugh",
  "bookend",
  "blackout",
  "backing",
] as const;

export function stageTrack(frames: Cue[], id: string) {
  if (id === "drop") {
    // The repeated "Get up!" calls are 3.2 seconds apart. Keep the mic
    // raised through their gaps without filling them with lip movement.
    frames.forEach((cue, i) => {
      const t = i / fps;
      if ((t >= 97 && t <= 106.9) || (t >= 197.1 && t <= 203.7))
        cue.holdMic = 1;
      // Four shouted calls, then one last whispered response.
      const u = t - 290.1;
      if (u > 0 && u < 8.7) {
        const rise = clamp(u / 0.63) * clamp((8.7 - u) / 0.77);
        cue.handsUp = rise * (0.88 - 0.12 * Math.cos((2 * Math.PI * u) / 1.6));
      }
    });
  }
  if (id === "move") {
    frames.forEach((cue, i) => {
      const t = i / fps;
      // Keep Seven ready for the reply after the laugh and the chant breaks.
      if ((t >= 19 && t <= 22.5) || (t >= 163.6 && t <= 191.1)) cue.holdMic = 1;
      // Two four-bar phrases of "left, right, side to side" at 148 BPM.
      const u = t - 298.46;
      if (u > 0 && u < 12.9) {
        const strength = clamp(u / 0.22) * clamp((12.9 - u) / 0.65);
        cue.sideStep = strength * Math.sin((Math.PI * 148 * u) / 60);
      }
    });
  }
  return frames;
}

export function recording(buffer: ArrayBuffer, duration: number, id = "") {
  const bytes = new Uint8Array(buffer);
  const version = String.fromCharCode(...bytes.subarray(0, 4));
  const hasMids = version === "DH03";
  const count = (bytes.length - 4) / (channels.length + Number(hasMids));
  if (
    (!hasMids && version !== "DH02") ||
    !Number.isInteger(count) ||
    Math.abs(count / fps - duration) > 1
  )
    throw new Error("Invalid performance cues");
  let offset = 4;
  const frames: Cue[] = [];
  for (let i = 0; i < count; i++) {
    const frame = { ...silent };
    for (const channel of channels) frame[channel] = bytes[offset++] / 255;
    frame.mids = hasMids
      ? bytes[offset++] / 255
      : Math.max(frame.lead, frame.keys, frame.seven, frame.bassist);
    frame.vocal = Math.max(frame.seven, frame.bassist);
    frames.push(frame);
  }
  return stageTrack(finish(frames), id);
}
