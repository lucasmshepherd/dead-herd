export const fps = 50;
export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const silent = {
  energy: 0,
  mids: 0,
  bass: 0,
  kick: 0,
  snare: 0,
  hat: 0,
  vocal: 0,
  seven: 0,
  bassist: 0,
  backing: 0,
  round: 0,
  lead: 0,
  note: 0,
  lowNote: 0,
  keys: 0,
  drop: 0,
  pick: 0,
  pluck: 0,
  kit: 0,
  rightStick: 0,
  leftStick: 0,
  pads: 0,
  padHand: 0,
  effects: 0,
  button: 0,
  keyNote: 0,
  laugh: 0,
  bookend: 0,
  blackout: 0,
  horns: 0,
  handsUp: 0,
  sideStep: 0,
  holdMic: 0,
  fire: 0,
  beat: 0,
  brightness: 0,
};
export type Cue = typeof silent;

// Radix-2 FFT, with a Hann window centered on the media clock.
function spectrometer(size: number) {
  const re = new Float32Array(size),
    im = new Float32Array(size),
    mag = new Float32Array(size / 2);
  const reverse = new Uint16Array(size),
    cos = new Float32Array(size),
    sin = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    reverse[i] = (reverse[i >> 1] >> 1) | (((i & 1) * size) / 2);
    cos[i] = Math.cos((2 * Math.PI * i) / size);
    sin[i] = -Math.sin((2 * Math.PI * i) / size);
  }
  return (samples: Float32Array, center: number) => {
    for (let i = 0; i < size; i++) {
      re[reverse[i]] =
        (samples[center + i - size / 2] || 0) * (0.5 - 0.5 * cos[i]);
      im[i] = 0;
    }
    for (let half = 1; half < size; half *= 2) {
      for (let i = 0; i < size; i += 2 * half)
        for (let j = i, k = 0; j < i + half; j++, k += size / (2 * half)) {
          const l = j + half,
            a = re[l] * cos[k] - im[l] * sin[k],
            b = re[l] * sin[k] + im[l] * cos[k];
          re[l] = re[j] - a;
          im[l] = im[j] - b;
          re[j] += a;
          im[j] += b;
        }
    }
    for (let i = 0; i < mag.length; i++)
      mag[i] = (Math.sqrt(re[i] * re[i] + im[i] * im[i]) * 4) / size;
    return mag;
  };
}

// Estimate a vocal register, not a singer's identity. Require overtones to
// avoid treating isolated sub bass as a low voice.
function register(
  center: Float32Array,
  side: Float32Array | undefined,
  binHz: number,
) {
  let best = 0,
    pitch = 0;
  for (let hz = 90; hz <= 460; hz += 5) {
    let sum = 0,
      overtones = 0;
    for (let h = 1; h <= 6; h++) {
      const n = (hz * h) / binHz,
        i = Math.round(n);
      const value =
        Math.max(0, center[i] - (side?.[i] ?? 0) * 0.76) *
        (1 - 0.48 * Math.abs(n - i));
      if (h === 1 && value < 0.002) break;
      if (h > 1) overtones += value;
      sum += value / Math.sqrt(h);
    }
    const confidence = Math.min(sum, overtones * 3);
    if (confidence > best) {
      best = confidence;
      pitch = hz;
    }
  }
  return pitch;
}

// Assign phrases with a short look-ahead so consonants and vibrato don't
// repeatedly switch the microphone between the two performers.
function arrange(frames: Cue[], pitches: number[], layers: number[]) {
  let low = false;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    let weight = 0,
      lower = 0,
      peak = 0,
      layered = 0;
    for (
      let j = Math.max(0, i - 14);
      j <= Math.min(i + 14, frames.length - 1);
      j++
    ) {
      const v = frames[j].vocal;
      peak = Math.max(peak, v);
      if (v > 0.18 && layers[j] > 0.46) layered++;
      if (!pitches[j]) continue;
      const w = v * v * (15 - Math.abs(i - j));
      weight += w;
      if (pitches[j] < 175) lower += w;
    }
    if (peak < 0.09 || lower < weight * 0.32) low = false;
    else if (weight > 0.15 && lower > weight * 0.68) low = true;
    const mouth = clamp((f.vocal - 0.06) * 1.65);
    f.seven = low ? 0 : mouth;
    f.bassist = low ? mouth : 0;
    f.backing = mouth * clamp((layered - 8) / 9);
  }
}

// Analyse mid and side separately. Centered harmonics favor vocals, wide
// midrange favors the lead. These are performance cues inferred from a mix.
export function score(
  left: Float32Array,
  right: Float32Array | undefined,
  rate: number,
) {
  const size = 1024,
    fft = spectrometer(size),
    center = new Float32Array(size / 2);
  const prev = new Float32Array(size / 2);
  const frames: Cue[] = [];
  const pitches: number[] = [];
  const layers: number[] = [],
    cymbals: boolean[] = [],
    tones: number[] = [];
  if (right)
    for (let i = 0; i < left.length; i++) {
      const l = left[i];
      left[i] = (l + right[i]) / 2;
      right[i] = (l - right[i]) / 2;
    }
  const count = Math.ceil((left.length * fps) / rate);
  for (let t = 0; t < count; t++) {
    const offset = Math.round((t * rate) / fps);
    center.set(fft(left, offset));
    const side = right ? fft(right, offset) : undefined;
    const bin = rate / size;
    const pitch = register(center, side, bin);
    pitches.push(pitch);
    // A second center-panned fundamental needs an independent overtone.
    let second = 0;
    if (pitch) {
      const independent = (hz: number) =>
        Math.abs(hz - pitch * Math.round(hz / pitch)) > 1.8 * bin;
      const level = (i: number) => Math.max(0, center[i] - (side?.[i] ?? 0));
      for (let i = Math.ceil(95 / bin); i * bin < 460; i++) {
        if (independent(i * bin) && independent(2 * i * bin))
          second = Math.max(second, Math.min(level(i), level(2 * i) * 1.7));
      }
      second /= Math.max(0.012, center[Math.round(pitch / bin)]);
    }
    layers.push(second);
    let power = 0,
      low = 0,
      mid = 0,
      upper = 0,
      wide = 0,
      bright = 0,
      high = 0,
      highPeak = 0,
      strongest = 0,
      tone = 0;
    let thump = 0,
      crack = 0,
      tick = 0,
      attack = 0,
      peak = 0,
      freq = 0,
      lowPeak = 0,
      fund = 0,
      voiced = 0;
    for (let i = 1; i < center.length; i++) {
      const hz = (i * rate) / size,
        c = center[i],
        s = side?.[i] || 0,
        v = c * c + s * s;
      const m = Math.sqrt(v),
        delta = Math.max(0, m - prev[i]);
      prev[i] = m;
      power += v;
      if (hz > 180 && v > strongest) {
        strongest = v;
        tone = hz;
      }
      if (hz < 148) {
        low += v;
        thump += delta;
        if (m > lowPeak) {
          lowPeak = m;
          fund = hz;
        }
      } else if (hz < 4400) {
        if (hz < 1050) mid += c * c;
        else upper += c * c;
        if (hz > 350) wide += s * s;
        if (hz > 1400) {
          bright += v;
          crack += delta;
        } else attack += delta;
        if (hz < 1500 && c > center[i - 1] && c > center[i + 1]) {
          const harmonic = c + 0.6 * center[2 * i] + 0.4 * center[3 * i];
          voiced = Math.max(voiced, harmonic - s * 0.65);
        }
        if (hz > 235 && hz < 1600 && s + 0.24 * c > peak) {
          peak = s + 0.24 * c;
          freq = hz;
        }
      } else {
        high += v;
        highPeak = Math.max(highPeak, v);
        tick += delta;
      }
    }
    cymbals.push(high > 18 * highPeak && high > 1.2 * bright && high > 0.00006);
    const binIndex = Math.round(tone / bin);
    const tonalPower =
      strongest +
      (prev[binIndex - 1] || 0) ** 2 +
      (prev[binIndex + 1] || 0) ** 2;
    tones.push(tonalPower > 0.94 * power && strongest > 0.00004 ? tone : 0);
    const presence = pitches[t] > 0 && pitches[t] < 175 ? 0.78 : 0.18;
    const voice =
      Math.min(voiced, Math.sqrt(mid) * 1.35) *
      Math.min(1, Math.sqrt(upper) * 55 + presence);
    // Suppress spectral leakage from very short, high-frequency attacks.
    frames.push({
      ...silent,
      brightness: clamp(Math.sqrt((high + bright) / (power + 0.000001)) * 2),
      energy: Math.sqrt(power),
      mids: Math.sqrt(mid + upper),
      bass: Math.sqrt(low),
      kick: low > power * 0.012 ? thump : 0,
      snare: crack,
      hat: tick,
      vocal: voice,
      round: mid / (mid + upper * 8 + 0.0001),
      lead: Math.sqrt(wide + 0.16 * bright),
      keys: Math.sqrt(mid),
      note: clamp(Math.log2(Math.max(235, freq) / 235) / 2.6),
      lowNote: clamp((fund - 40) / 100),
      pick: attack,
    });
  }
  // Normalize per recording so quieter masters keep their dynamics.
  const bands = [
    "energy",
    "mids",
    "bass",
    "vocal",
    "lead",
    "keys",
    "kick",
    "snare",
    "hat",
    "pick",
  ] as const;
  for (const key of bands) {
    const transient = ["kick", "snare", "hat", "pick"].includes(key);
    const levels = Float32Array.from(frames, (f) => f[key]).sort();
    const ref = Math.max(
      0.002,
      levels[count - 1] * 0.23,
      levels[Math.floor(count * (transient ? 0.992 : 0.97))],
    );
    let mean = 0,
      last = -20;
    for (let i = 0; i < count; i++) {
      const f = frames[i],
        x = f[key] / ref;
      mean += 0.052 * (x - mean);
      if (transient) {
        const distance = key === "kick" ? 5 : 4;
        const hit =
          i - last >= distance &&
          x > Math.max(0.18, mean * 1.65) &&
          x >= (frames[i + 1]?.[key] ?? 0) / ref;
        f[key] = hit ? clamp(0.38 + x * 0.75) : 0;
        if (hit) last = i;
      } else f[key] = clamp((x - 0.04) / 0.96);
    }
  }
  for (const [i, f] of frames.entries()) {
    f.vocal = clamp((f.vocal - 0.1 - 0.16 * f.lead) * 1.6);
    f.lead = clamp(f.lead * (1 - 0.36 * f.vocal));
    // Only strike brass when a broadband treble wash persists after the onset.
    const tone = tones[i] || tones[i + 1];
    if (tone) {
      f.vocal = f.lead = f.snare = f.hat = 0;
      f.keys = f.energy;
      f.note = clamp(Math.log2(tone / 180) / 4);
    }
    if (f.hat && (!cymbals[i] || !cymbals[i + 2] || f.snare)) f.hat = 0;
    if (f.kick > 0.85 && f.bass > 0.8 && f.lowNote < 0.22) f.pads = 1;
    if ((f.kick && !f.pads) || f.snare || f.hat) f.kit = 1;
    f.pluck = f.bass > 0.15 ? f.pick : 0;
    f.keyNote = f.note;
    if (f.keys < 0.32 || f.vocal > 0.18 || f.lead > 0.4) f.keys = 0;
  }
  // Repeated pitched attacks belong to the keyboard. Reserve isolated
  // electronic stabs for the switches beside the pads.
  for (const [i, f] of frames.entries()) {
    if (!f.pick || f.vocal || f.lead > 0.3 || f.kit || f.bass > 0.25 || f.keys)
      continue;
    const repeats = frames
      .slice(Math.max(0, i - 100), i + 101)
      .filter((g) => g.pick && Math.abs(g.note - f.note) < 0.035 && !g.vocal);
    if (repeats.length >= 3) f.keys = f.pick;
    else if (f.pick > 0.78) f.effects = f.pick;
    if (f.keys || f.effects) f.lead = 0;
  }
  for (const f of frames) if (f.lead < 0.16) f.pick = 0;
  arrange(frames, pitches, layers);
  return finish(frames);
}

// Each stick has a home drum (1), an outside tom (2) and a cymbal (3).
// Write contacts once on the audio timeline so scrubbing reproduces a fill.
function orchestrate(frames: Cue[]) {
  const last = [-100, -100],
    strokes = [0, 0];
  let lastPad = -100;
  for (const [i, f] of frames.entries()) {
    if (f.pads) {
      f.padHand = f.kick
        ? i - lastPad < 14
          ? 1 - frames[lastPad].padHand
          : 0
        : 1;
      lastPad = i;
    }
    if (!f.kit) continue;
    const kick = f.kick && !f.pads;
    const double = kick && f.snare;
    function hit(preferred: number, brass = false) {
      const other = 1 - preferred;
      const hand =
        !double && i - last[preferred] < 9 && last[other] < last[preferred]
          ? other
          : preferred;
      if (last[hand] === i) return;
      const fill = i - Math.max(...last) < 10;
      if (i - last[hand] > 32) strokes[hand] = 0;
      const target = brass ? 3 : ++strokes[hand] % (fill ? 2 : 4) === 0 ? 2 : 1;
      if (hand) f.leftStick = target;
      else f.rightStick = target;
      last[hand] = i;
    }
    if (kick) hit(0);
    if (f.snare) hit(1);
    if (f.hat && !double) hit(last[0] < last[1] ? 0 : 1, true);
  }
}

export function finish(frames: Cue[]) {
  const count = frames.length;
  orchestrate(frames);
  // Reserve a free hand around each effect change, including the travel
  // time to the outer pads. The sign encodes left/right, magnitude the key.
  let lastButton = -50,
    side = 1;
  for (let i = 0; i < count; i++) {
    const f = frames[i];
    if (!f.effects || i - lastButton < 24) continue;
    const nearby = frames.slice(Math.max(0, i - 11), i + 12);
    const hand = [-side, side].find(
      (s) => !nearby.some((h) => h.pads && h.padHand === (s < 0 ? 0 : 1)),
    );
    if (hand) {
      side = hand;
      f.button = hand * (1 + (Math.floor(i / 7) % 16));
      lastButton = i;
    }
  }
  let bed = 0,
    swell = 0,
    lastDrop = -500;
  for (let i = 0; i < count; i++) {
    const f = frames[i];
    const intensity = (f.bass + f.energy) * 0.5;
    bed += (intensity - bed) * 0.008;
    swell += (intensity - swell) * 0.17;
    if (
      i > 100 &&
      i - lastDrop > fps * 9 &&
      swell > 0.58 &&
      (swell > bed + 0.21 || (swell > 0.84 && f.kick > 0.85))
    ) {
      lastDrop = i;
    }
    const age = (i - lastDrop) / fps;
    f.drop = clamp(1 - age / 5) * Math.min(1, (age + 0.02) * 6);
  }
  // Estimate tempo via short-window onset autocorrelation and pull the
  // continuous beat clock toward strong kicks. Keep phase across tempo changes.
  let period = 25,
    beat = 0;
  const flux = frames.map((f) => f.kick + 0.58 * f.snare + 0.17 * f.hat);
  for (let i = 0; i < count; i++) {
    if (i % 100 === 0) {
      let best = 0;
      for (let lag = 17; lag <= 39; lag++) {
        let correlation = 0;
        for (
          let j = Math.max(lag + 1, i - 300);
          j < Math.min(count, i + 300);
          j++
        ) {
          correlation +=
            flux[j] *
            (flux[j - lag] + 0.58 * (flux[j - lag - 1] + flux[j - lag + 1]));
        }
        if (correlation > best) {
          period = lag;
          best = correlation;
        }
      }
    }
    frames[i].beat = beat;
    // Ease a phase correction into the following beats, never jump backward.
    const correction =
      frames[i].kick > 0.68 ? 0.04 * (Math.round(beat) - beat) : 0;
    beat += 1 / period + correction;
  }
  gestures(frames);
  return frames;
}

// Choose accents once per track, independent of render rate and seeks.
function gestures(frames: Cue[]) {
  const candidates: { index: number; strength: number }[] = [];
  let heavy = 0;
  const guard = Math.round(1.55 * fps),
    duration = Math.round(2.2 * fps);
  let rest = 0;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    f.fire = 0;
    // Follow sustained loudness and distorted guitar/kit passages, not
    // individual kick transients. Rest the hand between emphatic phrases.
    const intensity = Math.max(
      f.energy,
      0.86 * f.drop,
      0.57 * f.energy + 0.35 * f.lead + 0.19 * f.kit,
    );
    heavy += (intensity - heavy) * 0.075;
    const accent = clamp((heavy - 0.71) / 0.124);
    const phrase = clamp(1.75 * Math.cos((f.beat * Math.PI) / 8) + 0.44);
    f.horns = f.bookend || f.laugh ? 0 : accent * phrase;
    rest = f.seven || f.laugh || f.bookend || f.blackout ? 0 : rest + 1;
    if (rest < 2 * guard + duration) continue;
    const index = i - guard - duration + 1;
    const peak = frames[index + Math.round(0.92 * fps)];
    if (peak.energy < 0.31) continue;
    const strength =
      peak.energy + 0.25 * peak.drop + 0.16 * peak.kick - 0.65 * peak.bassist;
    candidates.push({ index, strength });
  }
  // Leave plenty of space between bursts even on an all-male track.
  const chosen: number[] = [];
  for (const { index } of candidates.sort((a, b) => b.strength - a.strength)) {
    if (chosen.some((other) => Math.abs(index - other) < 45 * fps)) continue;
    chosen.push(index);
    for (let j = 0; j < duration; j++) frames[index + j].fire = (j + 1) / fps;
  }
}

export function sample(frames: Cue[], time: number) {
  const index = Math.min(frames.length - 1, Math.floor(time * fps));
  const frame = frames[index];
  const out = { ...(frame || silent) };
  const strike = [0, 0, 0];
  const padStrike = [0, 0],
    kitStrike = [0, 0, 0];
  const tom = [0, 0],
    cymbal = [0, 0],
    brassStrike = [0, 0],
    ring = [0, 0];
  let button = 0,
    reach = 0,
    tap = 0,
    keyReach = 0,
    guitarReach = 0,
    bassReach = 0,
    kitReady = 0,
    padReady = 0;
  const ease = (x: number) => {
    const v = clamp(x);
    return v * v * (3 - 2 * v);
  };
  if (frame) {
    const alpha = clamp(time * fps - index);
    if (out.fire) out.fire += alpha / fps;
    out.pick = out.pluck = 0;
    out.beat += ((frames[index + 1]?.beat ?? frame.beat) - frame.beat) * alpha;
    for (const k of [
      "vocal",
      "seven",
      "bassist",
      "backing",
      "round",
      "lead",
      "note",
      "lowNote",
      "bass",
      "energy",
      "keys",
      "keyNote",
      "brightness",
      "horns",
      "handsUp",
      "sideStep",
    ] as const) {
      let sum = 0,
        weight = 0;
      const span =
        k === "note" || k === "lowNote" || k === "keyNote"
          ? 6
          : k === "horns"
            ? 13
            : k === "energy"
              ? 5
              : 2;
      for (let j = -span; j <= span; j++) {
        const w = span + 1 - Math.abs(j);
        const next = frames[index + j] ?? frame;
        sum +=
          (next[k] + ((frames[index + j + 1] ?? next)[k] - next[k]) * alpha) *
          w;
        weight += w;
      }
      out[k] = sum / weight;
    }
    // Pass through each contact exactly, even if two strokes overlap.
    // Travel across the kit at the top of the rebound.
    for (let h = 0; h < 2; h++) {
      const stick = h ? "leftStick" : "rightStick";
      let prev = index,
        next = index + 1;
      while (prev >= index - 20 && !frames[prev]?.[stick]) prev--;
      while (next <= index + 20 && !frames[next]?.[stick]) next++;
      const from = frames[prev]?.[stick] || 1,
        to = frames[next]?.[stick] || 1;
      const elapsed = (index + alpha - prev) / fps;
      const until = (next - index - alpha) / fps;
      const gap = elapsed + until;
      const down = ease(1 - elapsed / Math.min(0.165, gap * 0.55));
      const up = ease(1 - until / Math.min(0.115, gap * 0.45));
      const travel = gap < 0.36 ? ease(elapsed / gap) : ease(1 - until / 0.18);
      const release = gap < 0.36 ? 1 - travel : ease(1 - elapsed / 0.18);
      tom[h] = (from === 2 ? release : 0) + (to === 2 ? travel : 0);
      cymbal[h] = (from === 3 ? release : 0) + (to === 3 ? travel : 0);
      kitStrike[h] = Math.max(from === 3 ? 0 : down, to === 3 ? 0 : up);
      brassStrike[h] = Math.max(from === 3 ? down : 0, to === 3 ? up : 0);
      kitStrike[2] = Math.max(kitStrike[2], brassStrike[h]);
      for (let i = index; i >= index - 20; i--) {
        if (frames[i]?.[stick] !== 3) continue;
        const age = (index + alpha - i) / fps;
        ring[h] = Math.sin(age * 48) * Math.exp(-age * 11);
        break;
      }
    }
    // A short wind-up, contact at the transient, then a slower rebound.
    for (let i = index - 16; i <= index + 11; i++) {
      const hit = frames[i];
      if (!hit) continue;
      const dt = time - i / fps;
      if (hit.button && Math.abs(dt) < 0.22) {
        button = hit.button;
        reach = ease((0.22 - Math.abs(dt)) / 0.17);
        tap = ease(1 - Math.abs(dt) / 0.09);
      }
      for (const k of ["kick", "snare", "hat", "pick", "pluck"] as const) {
        if (!hit[k]) continue;
        if (k === "pick" || k === "pluck") {
          out[k] = Math.max(
            out[k],
            hit[k] * ease(1 - Math.abs(dt) / (dt < 0 ? 0.072 : 0.14)),
          );
          continue;
        }
        if (dt >= 0)
          out[k] = Math.max(
            out[k],
            hit[k] * Math.exp(-dt * (k === "kick" ? 11 : 18)),
          );
        const hand = k === "kick" ? 0 : k === "snare" ? 1 : 2;
        const phase = ease(1 - Math.abs(dt) / (dt < 0 ? 0.115 : 0.165));
        strike[hand] = Math.max(strike[hand], phase);
        if (hit.pads && (!hit.kit || hand === 0)) {
          const h = hit.padHand;
          padStrike[h] = Math.max(padStrike[h], phase);
        }
      }
    }
  }
  let sevenMic = 0,
    bassMic = 0,
    robotRest = 1,
    music = 0;
  // Hold the mic through breaths and short phrases. Scan both directions
  // so a seek into a gap gives the same pose as continuous playback.
  for (let i = index - 81; i <= index + 75; i++) {
    const f = frames[i];
    if (!f) continue;
    const distance = Math.abs(time - i / fps);
    const w = ease(((i <= index ? 1.6 : 1.48) - distance) / 0.55);
    if (f.seven > 0.075) sevenMic = Math.max(sevenMic, w);
    if (f.bassist > 0.075) bassMic = Math.max(bassMic, w);
    const ready = ease((0.56 - distance) / 0.34);
    if (f.keys > 0.04) keyReach = Math.max(keyReach, ready);
    if (f.lead > 0.04) guitarReach = Math.max(guitarReach, ready);
    if (f.bass > 0.04) bassReach = Math.max(bassReach, ready);
    if (f.kit) kitReady = Math.max(kitReady, ready);
    // Leave room to put the sticks away and return before either part.
    // A brief dip in the mix shouldn't interrupt the routine mid-gesture.
    if (f.kit || f.keys || f.laugh || f.bookend)
      robotRest = Math.min(robotRest, ease((distance - 0.56) / 0.63));
    if (distance < 0.55)
      music = Math.max(
        music,
        ease(f.energy * 7) * ease((0.55 - distance) / 0.4),
      );
    if (f.pads || f.button) padReady = Math.max(padReady, ready);
  }
  if (out.laugh) out.vocal = out.seven = out.bassist = out.backing = 0;
  return {
    ...out,
    strike,
    sevenMic: Math.max(sevenMic, out.holdMic),
    bassMic,
    laser: robotRest * music,
    padStrike,
    kitStrike,
    tom,
    cymbal,
    brassStrike,
    ring,
    button,
    reach,
    tap,
    keyReach,
    guitarReach,
    bassReach,
    kitReady,
    padReady,
  };
}
export type Motion = ReturnType<typeof sample>;
