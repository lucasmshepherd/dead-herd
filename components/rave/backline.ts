import * as T from "three";
import { group, vec, weld, type Forms } from "./forms";
import type { Motion, Cue } from "./score";
import { fps, clamp } from "./score";
import { guests } from "./cast";

// Build an envelope once, not a search through the audio on each draw.
// Keep short rests inside the phrase, rack the instrument over longer breaks.
export function readiness(
  frames: Cue[],
  active: (f: Cue, i: number) => number,
) {
  const n = frames.length,
    out = new Float32Array(n);
  let gap = Infinity;
  for (let i = 0; i < n; i++) {
    gap = active(frames[i], i) > 0.025 ? 0 : gap + 1;
    out[i] = clamp((3.2 - gap / fps) / 0.65);
  }
  gap = Infinity;
  for (let i = n - 1; i >= 0; i--) {
    gap = out[i] === 1 ? 0 : gap + 1;
    out[i] = Math.max(out[i], clamp((2.1 - gap / fps) / 0.65));
  }
  return out;
}

export function backline(scene: T.Scene, f: Forms) {
  const steel = group(scene);
  for (const side of [-1, 1]) {
    const rack = group(steel, side * 6.28, 0, -2.34);
    rack.rotation.y = -side * 1.18;
    for (const x of [-1.93, 1.93])
      f.block(rack, f.metal, x, 1.57, 0, 0.06, 3.14, 0.06);
    for (const y of [0.15, 1.54, 2.93]) {
      f.block(rack, 0x343442, 0, y, 0, 3.94, 0.088, 0.49);
      f.block(rack, f.orange, 0, y, 0.249, 3.85, 0.009, 0.01);
    }
    for (const x of [1.79, 5.08])
      for (let j = 0; j < 6; j++) {
        const h = (6 - j) * 0.156,
          z = 1.535 + j * 0.29;
        f.block(steel, 0x26232b, x * side, -1.09 + h / 2, z, 1.04, h, 0.293);
        f.block(
          steel,
          f.orange,
          x * side,
          -1.09 + h,
          z + 0.14,
          0.96,
          0.009,
          0.012,
        );
      }
  }
  weld(steel);
}
export function hanger(scene: T.Scene, id: number) {
  const side = id % 2 ? 1 : -1;
  const i = Math.floor(id / 2);
  const rack = group(scene, side * 6.28, 0, -2.34);
  rack.rotation.y = -side * 1.18;
  const slot = group(rack, ((i % 5) - 2) * 0.746, i < 5 ? 0.84 : 2.23, 0.113);
  slot.name = guests[id].name + " shelf";
  return slot;
}

export function instrument(
  scene: T.Scene,
  body: T.Group,
  f: Forms,
  id: number,
  led: T.MeshBasicMaterial,
) {
  const { block, ring, oval, cylinder, metal, dark, line } = f;
  const spec = guests[id],
    side = hanger(scene, id);
  const gear = group(body),
    base = group(gear);
  gear.name = spec.instrument;
  const paint = f.fabric(spec.coat);
  paint.shininess = 38;
  const mic = id < 3,
    neck = [3, 4, 5, 8, 10, 12].includes(id);
  const bass = id === 4 || id === 10;
  const length = bass ? 0.82 : 0.69;
  const cursor = group(gear);
  if (mic) {
    cylinder(base, dark, 0, -0.108, 0, 0.021, 0.223);
    for (const y of [-0.19, -0.08, -0.061])
      cylinder(base, led, 0, y, 0, 0.022, 0.009);
    if (id === 0) {
      oval(base, metal, 0, 0, 0, 0.042, 0.048, 0.042);
      ring(base, led, 0, -0.01, 0, 0.054, 0.005);
    } else if (id === 1) {
      block(base, metal, 0, 0, 0, 0.083, 0.105, 0.066);
      for (let j = -3; j <= 3; j++)
        block(base, dark, 0, j * 0.013, 0.034, 0.065, 0.006, 0.006);
    } else {
      cylinder(base, metal, 0, 0, 0, 0.049, 0.094);
      for (let j = -2; j <= 2; j++)
        cylinder(base, dark, 0, j * 0.018, 0, 0.05, 0.008);
    }
    cylinder(cursor, led, 0, -0.041, 0, 0.047, 0.007);
  } else if (neck) {
    const shell = new T.Shape();
    const corners =
      id === 3
        ? [
            [-0.26, 0.18],
            [0.18, 0.08],
            [0.22, -0.06],
            [-0.3, -0.21],
            [-0.15, 0],
          ]
        : bass
          ? [
              [-0.28, 0.07],
              [-0.17, 0.143],
              [0.3, 0.164],
              [0.14, 0],
              [0.28, -0.1],
              [-0.18, -0.16],
              [-0.26, -0.092],
            ]
          : [
              [-0.27, 0.12],
              [0.16, 0.16],
              [0.25, -0.1],
              [-0.16, -0.17],
              [-0.27, -0.09],
            ];
    for (const [x, y] of corners) shell.lineTo(x, y);
    shell.closePath();
    f.mesh(
      base,
      paint,
      new T.ExtrudeGeometry(shell, {
        depth: 0.048,
        bevelThickness: 0.009,
        bevelSize: 0.012,
        bevelSegments: 2,
      }),
      0,
      0,
      -0.04,
    );
    block(base, dark, length / 2, 0, 0, length, 0.096, 0.047);
    block(base, led, length, 0.012, 0, 0.089, 0.015, 0.044).rotation.z = 0.44;
    if (id === 3 || id === 4) {
      // Button instruments have no strings. Two rows on the neck and a
      // four-by-four velocity bank under the picking hand.
      for (let j = 0; j < 16; j++)
        for (const s of [-1, 1])
          block(
            base,
            (j + s) % 4 ? metal : led,
            0.13 + (j * (length - 0.16)) / 16,
            s * 0.022,
            0.026,
            0.024,
            0.03,
            0.012,
          );
      for (let j = 0; j < 16; j++)
        block(
          base,
          j % 3 ? led : metal,
          -0.14 + (j % 4) * 0.04,
          -0.064 + Math.floor(j / 4) * 0.042,
          0.032,
          0.031,
          0.032,
          0.016,
        );
    } else if (id === 5) {
      for (let j = 0; j < 22; j++) {
        block(
          base,
          0xffebda,
          -0.185 + j * 0.033,
          0,
          0.035,
          0.031,
          0.132,
          0.018,
        );
        if (![2, 6].includes(j % 7))
          block(
            base,
            dark,
            -0.169 + j * 0.033,
            0.03,
            0.054,
            0.016,
            0.071,
            0.019,
          );
      }
    } else {
      if (id === 12) {
        oval(base, metal, -0.074, 0, 0.017, 0.17, 0.184, 0.037);
        for (const r of [0.05, 0.09, 0.14])
          ring(base, dark, -0.074, 0, 0.05, r, 0.005);
      }
      for (let j = 0; j < 12; j++)
        block(base, metal, 0.23 + j * 0.035, 0, 0.028, 0.004, 0.093, 0.004);
      for (let j = 0; j < (bass ? 4 : 6); j++)
        line(
          base,
          metal,
          [-0.19, -0.028 + j * 0.012, 0.066],
          [length, -0.028 + j * 0.012, 0.041],
          0.0017,
        );
      block(base, led, -0.163, 0, 0.053, 0.011, 0.119, 0.01);
      if (id === 8) block(cursor, metal, 0, 0, 0.027, 0.035, 0.126, 0.02);
    }
    block(cursor, f.white, 0, 0, 0.046, 0.02, 0.04, 0.009);
  } else {
    const harp = id === 9 || id === 17 || id === 15;
    block(base, dark, 0, -0.04, 0, 0.665, 0.087, 0.289);
    block(base, led, 0, -0.023, 0.149, 0.63, 0.009, 0.008);
    if (harp) {
      for (const s of [-1, 1])
        line(base, metal, [s * 0.25, 0, 0], [s * 0.32, 0.446, 0], 0.016);
      line(base, paint, [-0.32, 0.445, 0], [0.32, 0.445, 0], 0.027);
      for (let j = 0; j < 12; j++) {
        const x = (j - 5.5) * 0.044;
        if (id === 15)
          cylinder(
            base,
            j % 2 ? metal : paint,
            x,
            0.33 - j * 0.006,
            0,
            0.016,
            0.22 + j * 0.012,
          );
        else
          line(
            base,
            id === 17 ? led : metal,
            [x, 0, 0],
            [x, 0.445, 0],
            id === 17 ? 0.003 : 0.002,
          );
      }
    } else if (id === 6 || id === 7 || id === 19) {
      for (const s of [-1, 1]) {
        const h = id === 6 ? 0.17 : 0.032;
        cylinder(base, paint, s * 0.156, h / 2, 0, 0.137, h);
        cylinder(
          base,
          id === 6 ? 0xe3d7ad : dark,
          s * 0.156,
          h,
          0,
          0.123,
          0.009,
        );
        ring(base, led, s * 0.156, h + 0.006, 0, 0.115, 0.004).rotation.x =
          Math.PI / 2;
        if (id !== 6)
          cylinder(
            base,
            metal,
            s * 0.156,
            h + 0.009,
            0,
            id === 7 ? 0.04 : 0.086,
            0.016,
          );
      }
    } else if (id === 11) {
      line(base, metal, [0.25, 0, 0], [0.25, 0.42, 0], 0.008);
      ring(base, led, -0.24, 0.142, 0, 0.113, 0.009);
    } else if (id === 14 || id === 16) {
      for (let j = 0; j < 15; j++)
        block(
          base,
          id === 16 ? led : j % 2 ? paint : metal,
          (j - 7) * 0.04,
          0.014,
          0,
          0.036,
          0.025,
          id === 16 ? 0.048 : 0.27 - j * 0.009,
        );
    } else {
      for (let j = 0; j < 12; j++) {
        const x = ((j % 6) - 2.5) * 0.099,
          z = j < 6 ? -0.061 : 0.061;
        if (id === 13)
          f.mesh(
            base,
            j % 3 ? paint : led,
            new T.CylinderGeometry(0.054, 0.056, 0.028, 6),
            x,
            0.017,
            z,
          );
        else block(base, j % 2 ? led : metal, x, 0.014, z, 0.08, 0.034, 0.087);
      }
    }
    oval(cursor, f.white, 0, 0, 0, 0.023, 0.009, 0.023);
  }
  weld(base);
  const left = vec(0, 0, 0),
    right = vec(0, 0, 0);
  const docking = new T.Quaternion().setFromEuler(
    new T.Euler(neck ? 0 : mic ? 0 : 1.23, 0, neck ? Math.PI / 2 : 0),
  );
  const rackScale = mic ? 1.32 : 1;
  return (
    a: Motion,
    head: T.Group,
    playing: number,
    ready: number,
    voice: number,
    pulse: number,
    quiet: boolean,
  ) => {
    // One object per instrument. Retract into its illuminated rack slot
    // rather than leave duplicate gear hovering over the dance floor.
    const equipped = ready > 0.5;
    const parent = equipped ? body : side;
    if (gear.parent !== parent) parent.add(gear);
    if (!equipped) {
      gear.quaternion.copy(docking);
      gear.position.set(0, neck ? -0.22 : 0, 0);
      gear.scale.setScalar(rackScale * (1 - 2 * ready));
      return null;
    }
    gear.scale.setScalar(ready * 2 - 1);
    const p =
      spec.source === "bass"
        ? a.lowNote
        : spec.source === "lead"
          ? a.note
          : a.keyNote;
    const lift = quiet ? 0 : 0.04 * Math.sin(pulse * 0.72 + id) * a.energy;
    if (mic) {
      gear.position
        .set(-0.29, 1.08 + lift, 0.22)
        .lerp(
          vec(-0.049, -0.091, 0.186)
            .applyQuaternion(head.quaternion)
            .add(head.position),
          playing,
        );
      gear.rotation.set(-0.21 - playing * 0.72, 0, -0.13 - playing * 0.44);
      right.set(0, -0.144, 0);
      cursor.scale.x = cursor.scale.z = 1 + 0.18 * voice;
    } else if (neck) {
      gear.position.set(-0.085, 1.024 + lift, 0.226);
      gear.rotation.set(
        -0.18,
        -0.135,
        (bass ? 0.53 : id === 5 ? 0.08 : 0.28) + lift * 2,
      );
      const strum = spec.source === "lead" ? a.pick : bass ? a.pluck : a.keys;
      const fret = 0.524 - 0.28 * p;
      right.set(
        id === 5 ? -0.13 + p * 0.226 : -0.09,
        id === 3 || id === 4 ? 0.076 - strum * 0.056 : 0.041 - strum * 0.098,
        0.087,
      );
      if (id === 3 || id === 4) left.set(fret, -0.073, 0.011);
      else left.set(fret, -0.025, 0.064);
      cursor.position.set(fret, 0, 0);
    } else {
      gear.position.set(0, 1.022 + lift * 0.35, 0.303);
      gear.rotation.set(0.13, 0, 0);
      const harp = id === 9 || id === 17 || id === 15;
      for (const s of [-1, 1]) {
        const hand = s < 0 ? right : left;
        const hit =
          id === 6
            ? a.kitStrike[s < 0 ? 0 : 1]
            : id === 13 || id === 18
              ? a.padStrike[s < 0 ? 0 : 1]
              : playing;
        const sweep = Math.sin(pulse + id + s) * 0.054;
        const height = id === 6 ? 0.18 : harp ? 0.19 : id === 11 ? 0.22 : 0.052;
        hand.set(
          s * (0.102 + p * 0.09) + sweep,
          height + 0.102 * (1 - hit) + lift,
          sweep + (harp ? 0.04 : 0),
        );
      }
      cursor.position.copy(p < 0.5 ? right : left);
      cursor.position.y -= 0.031;
    }
    right.applyQuaternion(gear.quaternion).add(gear.position);
    if (!mic) left.applyQuaternion(gear.quaternion).add(gear.position);
    return { right, left: mic ? null : left, rotation: gear.quaternion };
  };
}
