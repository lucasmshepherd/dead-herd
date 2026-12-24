import * as T from "three";
import { group, vec, weld, type Forms, type Paint, type Point } from "./forms";

type Pose = "mic" | "stick" | "fret" | "pick" | "bass" | "keys" | "free";

// The grip origin is on the shaft. Local +Y points toward the grille or
// stick tip. Roll the hand around it so the wrist comes in from the outside.
export function gripRotation(axis: T.Vector3, side: number, mic: boolean) {
  const front = mic ? vec(0.86, 0.08, 0.72) : vec(-side * 0.33, -1, 0);
  const across = axis.clone().cross(front).normalize();
  front.crossVectors(across, axis);
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(across, axis, front),
  );
}

export function makeHand(
  hand: T.Group,
  f: Forms,
  skin: Paint,
  side: number,
  pose: Pose,
) {
  const { oval, cable } = f;
  const fingers: T.Group[] = [];
  let gesture:
    ((horns: number, open: number, fist?: number) => void) | undefined;
  const palm = group(hand);
  const wrist = vec(0, 0, 0);
  function digit(parent: T.Group, r: number, ...path: Point[]) {
    cable(parent, skin, r, ...path);
    const tip = path[path.length - 1];
    oval(parent, skin, ...tip, r, r, r);
    oval(parent, skin, ...path[1], r * 1.08, r * 1.09, r * 1.08);
  }

  if (pose === "mic" || pose === "stick") {
    const radius = pose === "mic" ? 0.022 : 0.009;
    const arc = radius + 0.011;
    wrist.set(0, -0.021, -radius - 0.043);
    oval(palm, skin, 0, -0.005, -radius - 0.024, 0.032, 0.047, 0.021);
    oval(
      palm,
      skin,
      -side * 0.016,
      0.008,
      -radius - 0.013,
      0.018,
      0.036,
      0.017,
    );
    for (let i = 0; i < 4; i++) {
      const y = 0.031 - i * 0.021;
      // The knuckles form a ridge at the edge of the hand. Each finger
      // folds down past the shaft, then hooks back toward the thumb.
      const r = 0.0107 - i * 0.00052;
      digit(
        palm,
        r,
        [side * 0.004, y * 0.74, -arc - 0.022],
        [side * (0.038 - i * 0.002), y, -arc - 0.008],
        [side * (arc + 0.008), y - 0.001, 0.004],
        [side * 0.014, y - 0.003, arc],
        [-side * 0.009, y - 0.005, arc + 0.001],
      );
      if (pose === "mic")
        oval(
          palm,
          f.dark,
          -side * 0.005,
          y - 0.005,
          arc + r,
          0.008,
          0.006,
          0.0016,
        );
    }
    digit(
      palm,
      0.013,
      [-side * 0.02, 0, -arc],
      [-side * (arc + 0.006), 0.016, -0.009],
      [-side * (arc + 0.005), 0.033, 0.006],
      [-side * arc * 0.88, 0.05, arc * 0.62],
    );
  } else if (pose === "fret") {
    // Palm below the neck, thumb behind it, fingertips on the strings.
    wrist.set(0.019, -0.039, -0.016);
    oval(palm, skin, 0, -0.008, -0.002, 0.047, 0.038, 0.027);
    digit(
      palm,
      0.013,
      [0.022, -0.018, -0.011],
      [0.025, 0.002, -0.05],
      [0.02, 0.041, -0.084],
      [0.007, 0.074, -0.082],
    );
    for (let i = 0; i < 4; i++) {
      const finger = group(hand, (i - 1.5) * 0.021, 0, 0.012);
      const length = [0.063, 0.085, 0.094, 0.078][i];
      digit(
        finger,
        0.0095,
        [0, 0, 0],
        [0, 0.021, 0.022],
        [(i - 1.5) * 0.006, length - 0.019, 0.039],
        [(i - 1.5) * 0.006, length, 0.022],
      );
      fingers.push(weld(finger));
    }
  } else if (pose === "keys") {
    wrist.set(side * 0.018, 0.012, -0.045);
    oval(palm, skin, 0, 0, 0, 0.046, 0.025, 0.049);
    digit(
      palm,
      0.012,
      [-side * 0.02, 0, -0.014],
      [-side * 0.044, -0.012, 0.003],
      [-side * 0.056, -0.037, 0.022],
    );
    for (let i = 0; i < 4; i++) {
      const finger = group(hand, (i - 1.5) * 0.021, 0, 0.024);
      const length = [0.047, 0.056, 0.061, 0.054][i];
      digit(
        finger,
        0.009,
        [0, 0, 0],
        [0, 0.002, length * 0.48],
        [0, -0.019, length * 0.89],
        [0, -0.042, length],
      );
      fingers.push(weld(finger));
    }
  } else if (pose === "pick" || pose === "bass") {
    wrist.set(-0.033, 0.035, 0.007);
    oval(palm, skin, -0.012, 0.01, 0, 0.041, 0.045, 0.024).rotation.z = 0.69;
    for (let i = 0; i < 4; i++) {
      const x = 0.022 - i * 0.017;
      const y = -0.012 - i * 0.006;
      const finger = group(hand, x, y, 0);
      if (pose === "bass" && i < 2)
        digit(
          finger,
          0.01,
          [0, 0, 0],
          [0.006, -0.021, 0],
          [0.005, -0.044, -0.017],
          [0, -0.054, -0.039],
        );
      else
        digit(
          finger,
          0.009,
          [0, 0, 0],
          [0.009, -0.016, 0],
          [0.003, -0.029, -0.016],
          [-0.009, -0.019, -0.029],
        );
      fingers.push(weld(finger));
    }
    digit(
      palm,
      0.012,
      [-0.002, 0.031, 0],
      [0.029, 0.014, 0.004],
      [0.042, -0.013, -0.006],
      [0.029, -0.032, -0.024],
    );
    if (pose === "pick") {
      const pick = new T.Shape();
      pick.moveTo(-0.014, 0.009);
      pick.quadraticCurveTo(0, 0.018, 0.014, 0.009);
      pick.lineTo(0, -0.017);
      pick.closePath();
      f.mesh(
        palm,
        f.orange,
        new T.ExtrudeGeometry(pick, { depth: 0.002, bevelEnabled: false }),
        0.021,
        -0.038,
        -0.037,
      ).rotation.x = 0.96;
    }
  } else {
    wrist.set(0, -0.045, 0);
    oval(palm, skin, 0, 0, 0, 0.045, 0.054, 0.024);
    const joints = [0.039, 0.043, 0.041, 0.033].map((length, j) => {
      const base = group(hand, (j - 1.5) * 0.021, 0.034, 0);
      const bone = group(base);
      digit(bone, 0.0095, [0, 0, 0], [0, length * 0.52, 0], [0, length, 0]);
      weld(bone);
      const tip = group(base, 0, length, 0);
      digit(
        tip,
        0.009,
        [0, 0, 0],
        [0, length * 0.55, 0.001],
        [0, length, 0.006],
      );
      oval(tip, f.dark, 0, length - 0.002, -0.003, 0.006, 0.008, 0.002);
      weld(tip);
      return { base, tip };
    });
    const thumb = group(hand, -side * 0.028, -0.017, 0);
    thumb.scale.x = side;
    digit(
      thumb,
      0.012,
      [0, 0, 0],
      [-0.023, 0.024, 0.01],
      [-0.032, 0.054, 0.021],
    );
    weld(thumb);
    gesture = (horns: number, open: number, fist = 0) => {
      joints.forEach(({ base, tip }, j) => {
        const tucked = j === 1 || j === 2;
        const curl = T.MathUtils.lerp(
          (1 - horns) * (1 - open) * (0.24 + j * 0.07),
          1.28 + j * 0.03,
          fist,
        );
        base.rotation.x = curl + (tucked ? 1.18 : 0.04) * horns;
        tip.rotation.x = curl * 1.2 + (tucked ? 1.52 : 0) * horns;
        base.rotation.z =
          (1 - fist) *
          (1.5 - j) *
          (0.045 + open * 0.094 + (tucked ? 0 : 0.14) * horns);
      });
      thumb.rotation.set(
        0.21 + 0.28 * horns + 0.56 * fist,
        side * (0.52 * horns + 0.77 * fist),
        side * (-0.26 - 1.19 * horns - 1.13 * fist),
      );
    };
  }
  weld(palm);
  return { wrist, fingers, gesture };
}

// The palm hangs from the wrist with the thumb forward. At chest level
// it rolls open, then the fingers fan or curl as the arm lifts.
export function emptyHand(
  body: T.Group,
  f: Forms,
  skin: Paint,
  side: number,
  label: string,
) {
  const palm = group(body);
  palm.name = label + " open " + (side < 0 ? "R" : "L");
  const rig = makeHand(palm, f, skin, side, "free");

  const wrist = vec(0, 0, 0);
  const pose = (
    target: T.Vector3,
    beat: number,
    energy: number,
    fist: number,
    reach: number,
    rotation?: T.Quaternion,
    heel?: T.Vector3,
  ) => {
    const rise = T.MathUtils.smoothstep(target.y, 0.86, 1.76);
    const wave = Math.sin(beat * 0.71 + side) * energy;
    const ahead = T.MathUtils.smoothstep(target.z, 0.14, 0.51);
    const spread = T.MathUtils.clamp(
      0.13 + rise * 0.65 + 0.16 * wave + reach * 0.5,
      0,
      1,
    );
    const wrap = T.MathUtils.smoothstep(reach, 0.66, 1);
    rig.gesture!(0, spread, fist * (1 - reach) + 0.71 * wrap);
    palm.rotation.set(
      3.01 - 2.87 * rise - 0.48 * ahead + 0.1 * wave,
      side * (1.29 - 0.95 * rise - 0.44 * ahead),
      side * (0.09 + 0.19 * wave + 0.12 * rise),
      "YXZ",
    );
    if (rotation) palm.quaternion.slerp(rotation, reach);
    wrist.copy(rig.wrist).applyQuaternion(palm.quaternion);
    if (rotation && heel)
      wrist.lerp(offset.copy(heel).applyQuaternion(rotation), reach);
    return wrist.add(target);
  };
  const offset = vec(0, 0, 0),
    direction = vec(0, 0, 0),
    bend = new T.Quaternion();
  function follow(elbow: T.Vector3, end: T.Vector3, reach: number) {
    // Soften the wrist angle when a hand floats up from the thigh.
    // Rotate around the wrist joint to preserve the forearm contact.
    direction.copy(end).sub(elbow).normalize();
    offset.set(0, 1, 0).applyQuaternion(palm.quaternion);
    bend.setFromUnitVectors(offset, direction);
    bend.slerp(neutral, 0.32 + 0.68 * reach);
    palm.quaternion.premultiply(bend);
    palm.position
      .copy(end)
      .sub(offset.copy(rig.wrist).applyQuaternion(palm.quaternion));
  }
  const neutral = new T.Quaternion();
  return { palm, pose, follow };
}

// Low-poly closed hand for the instanced audience and the runner.
export function fist(parent: T.Group, f: Forms, skin: Paint, side: number) {
  const g = group(parent);
  f.oval(g, skin, 0, 0, 0, 0.052, 0.052, 0.034);
  for (let j = 0; j < 4; j++)
    f.oval(
      g,
      skin,
      (j - 1.5) * 0.024,
      0.033,
      0.021,
      0.013,
      0.029 - j * 0.002,
      0.027,
    );
  f.oval(g, skin, -side * 0.023, 0.002, 0.037, 0.016, 0.037, 0.015).rotation.z =
    side * 0.84;
  return g;
}
