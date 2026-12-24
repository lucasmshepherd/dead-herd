import * as T from "three";
import { align, group, vec, weld, type Forms } from "./forms";
import { fist } from "./hands";
import type { danceFloor } from "./dance-floor";

// One uninstanced audience member with a rubber horse mask and a tracksuit.
export function horse(
  scene: T.Scene,
  f: Forms,
  floor: ReturnType<typeof danceFloor>,
) {
  const { runner: p, gait } = floor;
  const { oval, line, block, cylinder, ring, shape } = f;
  const root = group(scene),
    body = group(root),
    jacket = group(body);
  root.name = "Horse dancer";
  const mane = 0x26151b,
    coat = 0xb85224,
    nose = 0xe6995d,
    white = 0xfff2cc;
  const suit = 0x411172,
    pink = f.lit(0xff2178),
    mint = f.lit(0x4dffe1);
  shape(
    jacket,
    suit,
    [-0.085, 0.13, 0.117],
    [0.06, 0.174, 0.134],
    [0.42, 0.237, 0.15],
    [0.5, 0.19, 0.1],
    [0.55, 0.087, 0.1],
  );
  cylinder(jacket, coat, 0, 0.59, 0, 0.109, 0.23);
  cylinder(jacket, mint, 0, 0.54, 0, 0.118, 0.026);
  for (const s of [-1, 1]) {
    for (const face of [-1, 1]) {
      for (const y of [0.35, 0.42])
        line(
          jacket,
          y === 0.35 ? pink : mint,
          [s * 0.207, y, face * 0.078],
          [0, y - 0.105, face * 0.149],
          0.018,
        );
    }
  }
  weld(jacket);
  const head = group(body, 0, 0.705, 0.034),
    mask = group(head);
  oval(mask, coat, 0, 0.035, 0, 0.187, 0.243, 0.209);
  oval(mask, coat, 0, -0.016, 0.192, 0.138, 0.158, 0.277).rotation.x = 0.43;
  oval(mask, white, 0, 0.08, 0.227, 0.046, 0.065, 0.203).rotation.x = 0.54;
  oval(mask, nose, 0, -0.108, 0.397, 0.166, 0.109, 0.128);
  oval(mask, mane, 0, -0.189, 0.366, 0.138, 0.044, 0.138);
  for (let i = -2; i <= 2; i++)
    block(
      mask,
      white,
      i * 0.038,
      -0.214,
      0.49 - 0.006 * i * i,
      0.036,
      0.053,
      0.022,
    );
  for (let j = 0; j < 7; j++)
    oval(
      mask,
      mane,
      0,
      0.268 - j * 0.065,
      -0.09 - 0.087 * Math.sin(j * 0.46),
      0.068,
      0.092,
      0.113,
    ).rotation.x = -0.66;
  for (const s of [-1, 1]) {
    oval(mask, mane, s * 0.088, -0.092, 0.497, 0.037, 0.027, 0.018).rotation.z =
      s * 0.48;
    oval(mask, white, s * 0.155, 0.083, 0.12, 0.061, 0.07, 0.065);
    oval(mask, 0x17111a, s * 0.187, 0.09, 0.165, 0.027, 0.039, 0.021);
    oval(mask, white, s * 0.197, 0.108, 0.18, 0.009, 0.011, 0.009);
    oval(mask, coat, s * 0.11, 0.277, -0.027, 0.051, 0.137, 0.044).rotation.z =
      -s * 0.3;
    oval(mask, mane, s * 0.114, 0.299, 0.003, 0.03, 0.092, 0.022).rotation.z =
      -s * 0.3;
  }
  ring(mask, pink, 0, 0.18, 0, 0.171, 0.021).rotation.x = Math.PI / 2;
  weld(mask);
  const jaw = group(head, 0, -0.14, 0.108);
  oval(jaw, nose, 0, -0.078, 0.2, 0.124, 0.061, 0.184).rotation.x = 0.24;
  oval(jaw, 0xff526b, 0, -0.08, 0.278, 0.094, 0.027, 0.104);
  weld(jaw);
  const limbs = gait.feet.map((foot) => {
    const s = foot.side;
    const thigh = group(root);
    cylinder(thigh, suit, 0, 0, 0, 0.094, 1);
    oval(thigh, suit, 0, 0.5, 0, 0.092, 0.23, 0.093);
    weld(thigh);
    const shin = group(root);
    cylinder(shin, suit, 0, 0, 0, 0.076, 1);
    cylinder(shin, pink, 0, 0.29, 0, 0.08, 0.085);
    weld(shin);
    const shoe = group(root);
    oval(shoe, white, 0, 0, 0.04, 0.085, 0.067, 0.145);
    oval(shoe, mane, 0, -0.045, 0.04, 0.086, 0.024, 0.147);
    weld(shoe);
    const arm = group(body, s * 0.195, 0.414, 0);
    line(arm, suit, [0, 0, 0], [s * 0.103, -0.28, 0], 0.08);
    oval(arm, suit, s * 0.103, -0.28, 0, 0.08, 0.08, 0.08);
    line(arm, suit, [s * 0.103, -0.28, 0], [s * 0.144, -0.278, 0.271], 0.061);
    line(arm, mint, [s * 0.13, -0.28, 0.19], [s * 0.136, -0.28, 0.22], 0.065);
    const hand = fist(arm, f, 0xba724b, s);
    hand.position.set(s * 0.15, -0.28, 0.286);
    hand.rotation.x = Math.PI / 2;
    weld(arm);
    return { thigh, shin, shoe, foot, arm, s, hip: vec(s * 0.103, 0, 0) };
  });
  const knee = new T.Vector3(),
    axis = new T.Vector3(),
    pole = new T.Vector3();
  return (beat: number, power: number, cam: T.Camera) => {
    const stride = beat * Math.PI;
    const step = gait.phase * Math.PI;
    const bounce = Math.sin(step) ** 2;
    const wiggle = Math.cos(stride * 2);
    root.visible =
      Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 0.83;
    root.position.set(p.x, -1.09 + p.hop + 0.777 + 0.048 * bounce * power, p.z);
    root.rotation.y = gait.yaw;
    // Let a shove pull the hips down and back toward the supporting shoe
    // instead of stretching the leg or dragging the planted foot along.
    for (const { shoe, foot, hip } of limbs) {
      const ankle = shoe.position.set(
        foot.x,
        -1.09 + p.hop + 0.069 + foot.lift,
        foot.z,
      );
      axis
        .copy(hip)
        .applyQuaternion(root.quaternion)
        .add(root.position)
        .sub(ankle);
      const reach = axis.length();
      if (reach > 0.848) root.position.addScaledVector(axis, 0.848 / reach - 1);
    }
    body.rotation.set(
      0.18 * power,
      0.34 * power * Math.sin(stride),
      0.26 * power * Math.sin(stride),
    );
    head.rotation.set(
      0.32 * power * wiggle,
      -0.55 * power * Math.sin(stride),
      0.24 * power * wiggle,
    );
    jaw.rotation.x = 0.04 + power * (0.19 + 0.18 * Math.sin(2 * stride - 0.7));
    for (const { thigh, shin, shoe, foot, hip, arm, s } of limbs) {
      const ankle = root.worldToLocal(shoe.position);
      shoe.rotation.set(foot.lift * 0.86, foot.yaw - gait.yaw, 0, "YXZ");
      // Solve the two equal leg segments around the fixed ankle, bending
      // the knee toward the toes as the pelvis rotates through a turn.
      axis.subVectors(ankle, hip);
      const bend = Math.sqrt(Math.max(0.001, 0.426 ** 2 - axis.lengthSq() / 4));
      axis.normalize();
      pole.set(s * 0.1, 0, 1).applyQuaternion(shoe.quaternion);
      pole.z += 1.4;
      pole.addScaledVector(axis, -axis.dot(pole)).normalize();
      knee.lerpVectors(hip, ankle, 0.5).addScaledVector(pole, bend);
      align(thigh, hip, knee);
      align(shin, knee, ankle);
      arm.rotation.x =
        power *
        (-0.55 + 1.05 * s * Math.cos(step) + 0.26 * s * Math.sin(stride));
      arm.rotation.z = s * (0.23 + power * (0.72 + 0.64 * wiggle));
    }
  };
}
