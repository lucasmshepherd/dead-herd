import * as T from "three";
import { align, group, vec, weld, type Forms, type Paint } from "./forms";

// Follow gravity in the moving parent's frame. Anchor velocity drives a
// damped swing, with no accumulated impulse across seeks or a paused frame.
export function pendulum(pivot: T.Group, frequency: number, clearance = 0) {
  const previous = new T.Vector3(),
    position = new T.Vector3();
  const down = new T.Vector3(),
    velocity = new T.Vector3();
  const inverse = new T.Quaternion();
  let last = -1,
    vx = 0,
    vz = 0;
  return (time: number) => {
    const dt = time - last;
    if (!dt) return;
    last = time;
    pivot.parent!.getWorldQuaternion(inverse).invert();
    pivot.getWorldPosition(position);
    down.set(0, -1, 0).applyQuaternion(inverse);
    const reset = dt < 0 || dt > 0.2;
    velocity
      .subVectors(position, previous)
      .applyQuaternion(inverse)
      .multiplyScalar(reset ? 0 : 1 / dt);
    previous.copy(position);
    const rest = Math.min(0, clearance);
    const x =
      rest + T.MathUtils.clamp(-down.z + 0.12 * velocity.z, -0.55, 0.55);
    const z = T.MathUtils.clamp(down.x - 0.14 * velocity.x, -0.63, 0.63);
    if (reset) {
      vx = vz = 0;
      pivot.rotation.set(Math.min(x, clearance), 0, z);
      return;
    }
    const steps = Math.ceil(dt * 120),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      vx += h * ((x - pivot.rotation.x) * frequency ** 2 - frequency * vx);
      vz += h * ((z - pivot.rotation.z) * frequency ** 2 - frequency * vz);
      pivot.rotation.x = Math.min(clearance, pivot.rotation.x + h * vx);
      if (pivot.rotation.x === clearance && vx > 0) vx = 0;
      pivot.rotation.z += h * vz;
    }
  };
}

export const marks = [
  [0, 0, 0],
  [3.17, 0, -0.96],
  [-3.17, 0, -0.96],
  [-1.56, 0.48, -2.93],
  [1.56, 0.48, -2.93],
] as const;
export function path(id: number, beat: number, amount: number) {
  const [x, y, z] = marks[id];
  const p = (beat * Math.PI) / 16;
  if (id === 0)
    return vec(
      x + 1.19 * Math.sin(p) * amount,
      y,
      z + (0.31 * Math.cos(p * 2) - 0.06) * amount,
    );
  if (id === 1)
    return vec(
      x + 0.78 * Math.sin(1.25 * p) * amount,
      y,
      z + (0.55 - 0.67 * Math.cos(p)) * amount,
    );
  if (id === 2)
    return vec(
      x - 0.68 * Math.sin(p * 0.75) * amount,
      y,
      z + (0.57 - 0.79 * Math.cos(p * 1.25)) * amount,
    );
  return vec(
    x + Math.sin(2 * p + id) * 0.124 * amount,
    y,
    z + Math.sin(p * 3) * 0.054 * amount,
  );
}

export function legs(
  root: T.Group,
  body: T.Group,
  f: Forms,
  id: number,
  pants: Paint,
  skin: Paint,
) {
  const { oval, block, cylinder, line, metal, shape, dark } = f;
  const bootSkin = f.panel("Seven", 200, 591, 28, 66);
  const stance = [0.189, 0.267, 0.283, 0.207, 0.227][id];
  const feet = [-1, 1].map((s, j) => {
    const boot = group(root),
      thigh = group(root),
      shin = group(root);
    oval(boot, bootSkin, 0, 0.068, 0.05, 0.084, 0.074, 0.16);
    oval(boot, 0x070707, 0, 0.026, 0.052, 0.088, 0.026, 0.163);
    cylinder(boot, bootSkin, 0, 0.137, 0, 0.076, 0.176);
    for (let i = 0; i < 5; i++)
      for (const d of [-1, 1])
        line(
          boot,
          0x655b54,
          [d * 0.036, 0.09 + i * 0.024, 0.072],
          [-d * 0.036, 0.112 + i * 0.024, 0.078],
          0.004,
        );
    for (let k = 0; k < 2; k++)
      block(boot, metal, s * 0.072, 0.136 + k * 0.041, 0, 0.009, 0.022, 0.042);
    const wide = id === 2 ? 1.22 : 1;
    shape(
      thigh,
      pants,
      [-0.57, 0.075, 0.08],
      [-0.34, 0.086, 0.088],
      [0.11, 0.1 * wide, 0.114],
      [0.43, 0.097 * wide, 0.115],
      [0.59, 0.084, 0.086],
    );
    shape(
      shin,
      pants,
      [-0.38, 0.073, 0.076],
      [-0.28, 0.079 * wide, 0.08],
      [-0.21, 0.073 * wide, 0.074],
      [-0.12, 0.087 * wide, 0.086],
      [0.22, 0.079 * wide, 0.09],
      [0.43, 0.078, 0.08],
      [0.56, 0.076, 0.084],
    );
    oval(thigh, pants, 0, -0.49, 0, 0.079, 0.211, 0.093);
    if (id === 0 || id === 2 || id === 3) {
      block(thigh, pants, s * 0.092, 0.05, 0, 0.061, 0.36, 0.155);
      block(thigh, pants, s * 0.117, 0.18, 0, 0.03, 0.129, 0.172);
      block(thigh, metal, s * 0.133, 0.15, 0, 0.009, 0.039, 0.022);
    }
    if (!id)
      for (let k = 0; k < 3; k++) {
        const h = -0.49 + k * 0.119;
        oval(thigh, skin, 0, h, 0.093, 0.062, 0.022, 0.008).rotation.z =
          0.14 * s;
        for (let i = 0; i < 6; i++)
          line(
            thigh,
            0xa99c86,
            [-0.055, h - 0.019 + 0.007 * i, 0.101],
            [0.054, h - 0.011 + 0.007 * i, 0.102],
            0.00095,
          );
      }
    weld(boot);
    weld(thigh);
    weld(shin);
    return (
      beat: number,
      travel: number,
      power: number,
      jump: number,
      kick: number,
      turn: number,
      equipped: number,
    ) => {
      // Opposite feet start a step on alternating beats. World-space contacts
      // stay planted during the support phase even when the pelvis turns.
      const step = Math.floor((beat - j) / 2) * 2 + j,
        phase = Math.min(1, beat - step);
      const swing = Math.sin(phase * Math.PI);
      const foot = path(id, step - 0.5, travel).lerp(
        path(id, step + 1.5, travel),
        T.MathUtils.smoothstep(phase, 0, 1),
      );
      foot.x += s * stance;
      foot.z += s * (id === 1 ? 0.143 : 0.072);
      foot.y += jump + swing * (id > 2 ? 0.04 : 0.127) * power;
      const extension = s === 1 ? kick : 0;
      foot.z += extension * 0.56;
      foot.y += extension * 0.39;
      root.worldToLocal(foot);
      if (turn > 0) {
        // Keep the stance local during the step and weight shift at the stand.
        const contact = Math.sin(equipped * Math.PI * 5) * s;
        foot.lerp(vec(s * stance, 0, s * 0.09), turn);
        foot.y += 0.09 * Math.sin(turn * Math.PI) * Math.max(0, contact);
      }
      boot.position.copy(foot);
      boot.rotation.set(-0.65 * extension + 0.18 * swing, s * 0.194, 0);
      const ankle = foot.add(vec(0, 0.119, 0));
      const hip = vec(s * 0.096, 0.902, 0).applyMatrix4(body.matrix);
      const axis = hip.clone().sub(ankle);
      const bend = Math.sqrt(
        Math.max(0.002, 0.403 ** 2 - axis.lengthSq() * 0.25),
      );
      axis.normalize();
      const pole = vec(s * 0.395, 0, 1);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const knee = ankle.clone().lerp(hip, 0.5).addScaledVector(pole, bend);
      align(shin, ankle, knee);
      align(thigh, knee, hip);
    };
  });
  return (
    beat: number,
    travel: number,
    power: number,
    jump: number,
    kick: number,
    turn = 0,
    equipped = 1,
  ) => {
    body.updateMatrix();
    feet.forEach((fn) => fn(beat, travel, power, jump, kick, turn, equipped));
  };
}

export function skull(
  head: T.Group,
  f: Forms,
  swings: Array<(time: number) => void>,
) {
  const { oval, ring, line, cable, shape, dark, metal } = f;
  const bone = f.panel("Robot", 254, 21, 53, 67);
  const skull = shape(
    head,
    bone,
    [-0.152, 0.039, 0.045, 0.079],
    [-0.084, 0.052, 0.058, 0.073],
    [0.014, 0.143, 0.116],
    [0.088, 0.119, 0.095],
    [0.141, 0.031, 0.044],
  );
  const { uv } = skull.geometry.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setX(i, 0.5 + 0.49 * Math.sin(uv.getX(i) * 2 * Math.PI));
  for (const s of [-1, 1]) {
    // Tapered, ridged ram horns.
    const curve = new T.CatmullRomCurve3([
      vec(s * 0.093, 0.062, 0),
      vec(s * 0.192, 0.134, -0.012),
      vec(s * 0.26, 0.06, 0.009),
      vec(s * 0.23, -0.039, 0.055),
      vec(s * 0.186, 0.009, 0.099),
    ]);
    for (let j = 0; j < 30; j++) {
      const start = curve.getPoint(j / 30),
        end = curve.getPoint((j + 1) / 30);
      const piece = line(
        head,
        j % 4 ? 0x322824 : 0x534b42,
        start.toArray(),
        end.toArray(),
        (0.063 - 0.0018 * j) * (j % 2 ? 0.95 : 1),
      );
      piece.scale.y *= 1.65;
    }
  }
  oval(head, dark, 0, 0.015, 0.117, 0.06, 0.06, 0.024);
  ring(head, metal, 0, 0.015, 0.141, 0.048, 0.008);
  weld(head);
  const lens = group(head, 0, 0.015, 0.145);
  oval(lens, f.lit(0xff1823), 0, 0, 0, 0.035, 0.035, 0.013);
  const pupil = oval(lens, f.white, 0, 0, 0.013, 0.011, 0.011, 0.005);
  for (const s of [-1, 1]) {
    const wires = group(head, s * 0.076, 0.01, -0.046);
    for (let j = 0; j < 10; j++)
      cable(
        wires,
        j % 3 ? dark : metal,
        0.004,
        [0, 0, j * 0.009 - 0.04],
        [s * (0.024 + 0.005 * j), -0.2, -0.006],
        [s * (0.054 + 0.009 * j), -0.38 - 0.04 * Math.sin(j), -0.064],
      );
    weld(wires);
    swings.push(pendulum(wires, 8, 0.45));
  }
  return ({ x, y, lid }: { x: number; y: number; lid: number }) => {
    lens.scale.y = Math.max(0.08, 1 - lid * 0.89);
    pupil.position.set(x * 0.017, -y * 0.017, 0.012);
  };
}
