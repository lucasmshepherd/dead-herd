import * as T from "three";
import { align, group, vec, weld, type Forms } from "./forms";
import { guestHead } from "./guest-head";
import { expression } from "./expressions";
import { backline, instrument } from "./backline";
import {
  guests,
  seat,
  stageMark,
  passage,
  phrase,
  wearsGuitar,
  type Walk,
  type BillOrder,
} from "./cast";
import { clamp, fps, type Motion, type Cue } from "./score";
import { approach, atTime, gripAt, reachFor, readiness } from "./pickup";
import { emptyHand, gripRotation, makeHand } from "./hands";

const ease = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;
function tribute(chest: T.Group, f: Forms) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff4e2";
  ctx.textAlign = "center";
  ctx.font = "1000 134px Impact, Arial Black, sans-serif";
  ctx.fillText("RIP", 128, 131, 222);
  ctx.font = "1000 72px Impact, Arial Black, sans-serif";
  ctx.fillText("WAYNE", 128, 207, 244);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshPhongMaterial({
    map,
    transparent: true,
    alphaTest: 0.3,
    emissiveMap: map,
    emissive: 0x524941,
  });
  const shirt = new T.PlaneGeometry(0.28, 0.258, 14, 10);
  const pos = shirt.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    pos.setZ(i, 0.155 - 1.22 * x * x - 1.37 * y * y);
  }
  shirt.computeVertexNormals();
  const print = f.mesh(chest, mat, shirt, 0, 1.274, 0);
  print.name = "RIP / WAYNE";
}

function performer(scene: T.Scene, f: Forms, id: number, seed: number) {
  const { shape, block, oval, ring, cylinder, metal, dark } = f;
  const g = guests[id],
    robot = id >= 16,
    mic = id < 3,
    guitar = wearsGuitar(id);
  const root = group(scene),
    body = group(root),
    fixed = group(body);
  root.name = g.name;
  root.scale.setScalar(g.height);
  const shadow = f.mesh(
    root,
    new T.MeshBasicMaterial({
      color: 0,
      opacity: 0.42,
      transparent: true,
      depthWrite: false,
    }),
    new T.CircleGeometry(1, 24),
    0,
    0.006,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.367, 0.234, 1);
  const head = group(body, 0, 1.65, 0.018);
  const led = f.lit(g.glow),
    color = led.color.clone();
  const w = g.build;
  const pants = robot
    ? 0x262831
    : [0x121118, 0x272229, 0x22232e, 0x302830][id % 4];
  const face = guestHead(head, f, id, led);
  const { play, dock } = instrument(scene, body, f, id, led);
  const jacket = id % 4 === 1 || id === 8 || id === 12;
  const long = id === 9 || id === 5 || id === 11 || id === 15;
  shape(
    fixed,
    pants,
    [0.81, 0.118, 0.082],
    [0.86, 0.169, 0.114],
    [0.981, 0.158, 0.099],
  );
  shape(
    fixed,
    g.coat,
    [long ? 0.667 : 0.953, long ? 0.241 : 0.174, long ? 0.168 : 0.115],
    [1, 0.176, 0.11],
    [1.115, w * 0.75, 0.11],
    [1.27, w * 0.96, 0.143],
    [1.414, w, 0.106],
    [1.49, 0.075, 0.071],
  );
  cylinder(fixed, g.skin, 0, 1.51, 0, 0.062, 0.14);
  cylinder(fixed, dark, 0, 1.006, 0, 0.179, 0.053).scale.z = 0.123;
  block(fixed, led, 0, 1.007, 0.122, 0.076, 0.018, 0.012);
  if (id === 2) tribute(body, f);
  if (id === 0 || id === 5 || id === 11 || id === 14) {
    for (let i = 0; i < 13; i++) {
      const p = i / 12 - 0.5;
      oval(
        fixed,
        i === 6 ? led : metal,
        p * 0.28,
        1.335 + p * p * 0.392,
        0.141 - p * p * 0.24,
        0.014,
        0.014,
        0.014,
      );
    }
  }
  if (jacket)
    for (const s of [-1, 1]) {
      block(
        fixed,
        dark,
        s * 0.088,
        1.23,
        0.113,
        0.094,
        0.42,
        0.028,
      ).rotation.z = -s * 0.149;
      block(fixed, led, s * 0.067, 1.35, 0.139, 0.009, 0.17, 0.008).rotation.z =
        -s * 0.37;
    }
  if (robot)
    for (let j = 0; j < 6; j++) {
      block(fixed, metal, 0, 1.11 + j * 0.05, 0.103, w * 1.31, 0.02, 0.054);
      block(
        fixed,
        led,
        0,
        1.11 + j * 0.05,
        0.132,
        0.055 + 0.032 * j,
        0.009,
        0.01,
      );
    }
  if (!jacket && !robot && id !== 2)
    ring(fixed, led, 0, 1.48, 0, 0.078, 0.007).rotation.x = Math.PI / 2;
  const limbs = [-1, 1].map((s) => {
    const thigh = group(root),
      calf = group(root),
      boot = group(root);
    const upper = group(body),
      lower = group(body);
    const upperMat = id === 0 || id === 10 ? g.skin : g.coat;
    oval(fixed, upperMat, s * w * 0.946, 1.383, 0, 0.087, 0.084, 0.092);
    shape(
      upper,
      upperMat,
      [-0.58, 0.06, 0.055],
      [-0.23, 0.069, 0.07],
      [0.39, 0.076, 0.073],
      [0.58, 0.062, 0.063],
    );
    shape(
      lower,
      robot ? metal : jacket ? g.coat : g.skin,
      [-0.61, 0.049, 0.05],
      [-0.22, 0.063, 0.063],
      [0.51, 0.034, 0.036],
    );
    cylinder(lower, dark, 0, 0.31, 0, 0.047, 0.22);
    cylinder(lower, led, 0, 0.32, 0, 0.049, 0.033);
    shape(
      thigh,
      pants,
      [-0.54, 0.073, 0.07],
      [0, 0.096, 0.103],
      [0.56, 0.088, 0.087],
    );
    cylinder(calf, pants, 0, 0, 0, 0.071, 1.12);
    oval(calf, robot ? metal : pants, 0, 0.452, 0.017, 0.075, 0.19, 0.079);
    cylinder(calf, dark, 0, -0.32, 0, 0.077, 0.51);
    cylinder(calf, id % 3 === 0 ? led : metal, 0, -0.18, 0, 0.079, 0.027);
    oval(boot, dark, 0, 0.074, 0.054, 0.091, 0.078, 0.158);
    block(boot, 0x101015, 0, 0.032, 0.048, 0.152, 0.055, 0.26);
    const skin = robot ? metal : g.skin;
    for (const part of [thigh, calf, boot, upper, lower]) weld(part);
    const free = emptyHand(body, f, skin, s, g.name);
    const neck = guitar || id === 5;
    const grip = mic && s > 0 ? null : group(body);
    if (grip) grip.name = g.name + " grip " + (s < 0 ? "R" : "L");
    const held =
      grip &&
      makeHand(
        grip,
        f,
        skin,
        s,
        mic ? "mic" : neck ? (s < 0 ? "bass" : "fret") : "keys",
      );
    const wrist = vec(0, 0, 0);
    const shoulder = vec(s * w, 1.383, 0),
      pole = vec(0, 0, 0),
      axis = vec(0, 0, 0),
      joint = vec(0, 0, 0);
    function placeFoot(
      stride: number,
      swing: number,
      bounce: number,
      walk: number,
      sway: number,
      stair: number,
      away: boolean,
      leadFoot: number,
    ) {
      const span = 0.167 + 0.012 * (id % 6);
      const lift = Math.max(0, s * swing);
      const ankle = vec(
        s * span + sway * 0.05,
        0.112 + bounce + lift * walk * 0.156,
        s * stride * walk * 0.23 + s * 0.04,
      );
      // The six 29 cm treads lie between landing 0 and landing 7.
      // Keep the supporting boot on its tread as the hips pass over it.
      // The opposite boot clears the riser, then plants on the next step.
      const contact = ease(stair, -0.55, 0) * (1 - ease(stair, 7, 7.55));
      if (contact > 0) {
        const parity = (s < 0 ? 0 : 1) ^ leadFoot;
        const from = 2 * Math.floor((stair - parity - 0.5) / 2) + parity;
        const phase = clamp(stair - from - 0.5);
        const tread = from + 2 * ease(phase, 0, 1);
        const height = (i: number) => T.MathUtils.clamp(i * 0.156, 0, 1.09);
        const rise =
          mix(height(from), height(from + 2), ease(phase, 0, 1)) +
          0.156 * Math.sin(Math.PI * phase);
        ankle.y = mix(
          ankle.y,
          0.112 + (rise - 1.09 * clamp(stair / 7)) / g.height,
          contact,
        );
        ankle.z = mix(
          ankle.z,
          ((away ? -1 : 1) * (tread - stair) * 0.29) / g.height,
          contact,
        );
      }
      boot.position.copy(ankle);
      boot.position.y -= 0.112;
      boot.rotation.set(lift * walk * 0.28 * (1 - contact), -0.24 * s, 0);
      const hip = vec(s * 0.103, 0.887, 0).applyMatrix4(body.matrix);
      axis.copy(ankle).sub(hip);
      const bend = Math.sqrt(
        Math.max(0.001, 0.401 ** 2 - 0.25 * axis.lengthSq()),
      );
      axis.normalize();
      pole.set(s * 0.32, 0, 1);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      joint.copy(ankle).lerp(hip, 0.5).addScaledVector(pole, bend);
      align(thigh, joint, hip);
      align(calf, ankle, joint);
    }
    function reach(
      target: T.Vector3,
      u: number,
      q: T.Quaternion | undefined,
      strike: number,
      time: number,
      dance: number,
      fist: number,
    ) {
      const closing = reachFor(u);
      const holding = u > gripAt;
      free.palm.visible = !holding;
      if (grip) grip.visible = holding;
      if (grip && held && q && u > 0) {
        grip.position.copy(target);
        grip.quaternion.copy(
          mic ? gripRotation(vec(0, 1, 0).applyQuaternion(q), s, true) : q,
        );
        held.fingers.forEach((finger, j) => {
          finger.rotation.x = neck
            ? (s < 0 ? -0.27 : 0.22) *
              (1 - strike * (0.75 + 0.25 * Math.cos(j * 1.9)))
            : -0.18 + 0.52 * strike;
        });
        wrist.copy(held.wrist).applyQuaternion(grip.quaternion).add(target);
      }
      if (!holding) {
        wrist.copy(
          free.pose(
            target,
            time,
            dance,
            fist,
            closing,
            grip?.quaternion,
            held?.wrist,
          ),
        );
      }
      axis.copy(wrist).sub(shoulder);
      const bend = Math.sqrt(
        Math.max(0.002, 0.339 ** 2 - 0.25 * axis.lengthSq()),
      );
      axis.normalize();
      pole.set(s * (0.31 + 0.34 * closing), -1, -0.55);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      joint.copy(shoulder).lerp(wrist, 0.5).addScaledVector(pole, bend);
      align(upper, shoulder, joint);
      align(lower, joint, wrist);
      if (!holding) free.follow(joint, wrist, closing);
    }
    return { placeFoot, reach, shoulder };
  });
  weld(fixed);
  let home = seat(id);
  const phase = id * 2.39996;
  const focus = vec(0, 0, 0);
  let ready = new Float32Array(0);
  function prepare(frames: Cue[], bill: BillOrder) {
    home = seat(bill.places[id]);
    dock.place(stageMark(bill, id), mic ? 0.12 : 0.18);
    if (guitar || !stageMark(bill, id)) {
      ready = new Float32Array(0);
      return;
    }
    ready = readiness(frames, (a, i) =>
      mic
        ? bill.lines.some(
            ([who, , start, end]) =>
              who === id && i / fps >= start && i / fps < end,
          )
          ? 1
          : 0
        : a[g.source],
    );
  }
  function animate(
    t: number,
    a: Motion,
    quiet: boolean,
    mark: number,
    route: Walk | undefined,
    duration: number,
    voice: number,
    micLevel: number,
  ) {
    const progress = passage(t, duration, route);
    const away = t > duration / 2;
    const on = clamp((progress - 0.71) / 0.29);
    const walk = ease(progress, 0, 0.14) * (1 - ease(progress, 0.68, 0.86));
    // The landings are flat. Keep the body moving forward through all
    // six stairs and let the feet and shoulders take the individual steps.
    const stair = ((progress - 0.15) * 7) / 0.46;
    const leadFoot = route?.leadFoot ?? 0;
    const stridePhase = ((away ? -1 : 1) * stair + leadFoot) * Math.PI;
    const stride = Math.sin(stridePhase),
      support = Math.cos(stridePhase);
    const mount = clamp(stair / 7);
    const bar = Math.floor(a.beat / 8);
    const variant = (offset: number) => phrase(seed + phase, bar + offset);
    const choose = mix(variant(-1), variant(0), ease(a.beat % 8, 0, 1.55));
    const b = a.beat * Math.PI,
      time = b + phase;
    const intensity =
      (quiet ? 0.16 : 1) * (0.28 + 0.56 * a.energy + 0.23 * a.drop);
    // Crossfade between gestures at phrase boundaries. Each performer
    // favors one signature move, with an independent tempo and dominant side.
    const dance = intensity * (1 - walk);
    const gesture = (move: number) => {
      const weight = (v: number) =>
        (v < 0.31 ? id % 6 : Math.floor(((v - 0.31) * 6) / 0.69)) === move
          ? 1
          : 0;
      return (
        dance *
        mix(weight(variant(-1)), weight(variant(0)), ease(a.beat % 8, 0, 1.55))
      );
    };
    const wave = gesture(0),
      punch = gesture(1),
      bang = gesture(2),
      shuffle = gesture(3),
      cross = gesture(4),
      pop = gesture(5);
    const roll = robot ? Math.tanh(4 * Math.sin(time)) : Math.sin(time);
    const groove = roll * intensity,
      hit = Math.cos(2 * time) * intensity;
    const side = Math.sin(time * 0.5 + phase);
    const sway = groove * (0.44 + choose + shuffle * 0.47) * (1 - walk);
    const up =
      clamp(a.handsUp + (choose > 0.68 ? ease(choose, 0.68, 0.93) : 0)) *
      intensity;
    const bounce = quiet
      ? 0
      : Math.max(0, hit - 0.51) * (0.095 + 0.19 * choose) * (1 - walk);
    const lateral = quiet
      ? 0
      : walk *
        (0.033 * stride +
          0.041 * Math.sin(phase) * Math.sin(progress * Math.PI));
    const z =
      stair < 0
        ? mix(home.z, 3.275, progress / 0.15)
        : stair < 7
          ? 3.275 - 0.29 * stair
          : mix(1.245, mic ? -0.39 : 0.18, ease(progress, 0.61, 0.9));
    root.position.set(
      home.x + 0.066 * sway + lateral,
      -1.09 + 1.09 * mount,
      z + 0.047 * groove * (1 - walk),
    );
    shadow.visible = stair < 0 || stair > 7;
    const facing = Math.PI * 2 - mark * 0.087;
    // Approach the outside stand from the nearer shoulder, avoiding a
    // full spin as the performer turns from the stairs toward the crowd.
    const entryYaw = (guitar ? mark > 0 : mark < 0) ? 3 * Math.PI : Math.PI;
    const floorYaw =
      (away ? Math.PI : entryYaw) + home.x * 0.082 + 0.25 * side * intensity;
    // Face the stairs before descending, then turn back toward the band.
    // On the way up finish the turn on the landing, clear of the risers.
    const heading = away ? 2 * Math.PI : entryYaw;
    root.rotation.y =
      mix(
        mix(floorYaw, heading, ease(progress, 0, 0.15)),
        facing,
        ease(progress, 0.61, 0.88),
      ) +
      0.27 * sway;
    const playing = mic
      ? micLevel
      : g.source === "kit"
        ? Math.max(...a.kitStrike)
        : g.source === "pads"
          ? Math.max(...a.padStrike)
          : g.source === "effects"
            ? a.tap
            : a[g.source];
    const engaged = guitar ? on : Math.min(atTime(ready, t), on);
    const turn = approach(engaged);
    root.position.lerp(dock.spot, turn);
    root.rotation.y = mix(
      root.rotation.y,
      2 * Math.PI + dock.base.rotation.y,
      turn,
    );
    const snap = voice * 0.12 + 0.05 * playing;
    const rock =
      ((id % 3 === 2 ? 0.17 : 0.064) * hit + bang * (0.1 + 0.14 * roll)) *
      (1 - walk);
    const lock = pop * Math.tanh(5 * Math.cos(time));
    body.rotation.set(
      0.086 + rock + 0.12 * intensity - 0.13 * micLevel,
      0.23 * sway + 0.08 * side + 0.19 * lock,
      -0.13 * sway,
    );
    body.rotation.x = mix(body.rotation.x, 0.145, turn);
    body.rotation.y *= 1 - turn;
    body.rotation.z *= 1 - turn;
    body.position
      .copy(vec(0, -0.9, 0).applyQuaternion(body.quaternion))
      .add(
        vec(
          0.057 * sway,
          0.9 + bounce - 0.058 * intensity - 0.042 * hit - snap * 0.26,
          0,
        ),
      );
    body.position.y = mix(body.position.y, -0.028, turn);
    body.position.x *= 1 - turn;
    const walking = walk * (1 - turn);
    if (walking) {
      body.rotation.y += 0.092 * stride * walking;
      body.position.y += walking * (0.028 * Math.abs(support) - 0.049);
    }
    body.updateMatrix();
    const step = time + engaged * 4 * Math.PI;
    const anim = expression(5 + id, t, a, voice, playing, quiet);
    anim.smile += 0.17 * Math.sin(time * 0.25) * intensity;
    head.rotation.set(
      0.05 +
        rock +
        0.139 * hit -
        0.17 * voice +
        0.1 * anim.y +
        0.21 * bang * roll,
      0.19 * anim.x + 0.18 * side * intensity,
      0.17 * groove - 0.15 * lock,
    );
    head.rotation.x = mix(head.rotation.x, 0.4, turn);
    head.rotation.y *= 1 - turn;
    head.rotation.x = mix(head.rotation.x, away ? 0.26 : 0.065, walking);
    face(anim, voice, a.round);
    led.color
      .copy(color)
      .multiplyScalar(0.58 + 0.39 * a.energy + 0.36 * playing + 0.22 * a.kick);
    const targets = play(a, head, playing, engaged, voice, time, quiet, mark);
    for (let i = 0; i < 2; i++) {
      const limb = limbs[i],
        s = i ? 1 : -1;
      limb.placeFoot(
        mix(Math.sin(step), stride, walking),
        mix(Math.cos(step), support, walking),
        bounce * (1 - turn),
        Math.max(walk, intensity * (0.12 + 0.32 * choose) + shuffle * 0.43) *
          (1 - turn) +
          0.53 * Math.sin(Math.PI * turn),
        sway,
        stair,
        away,
        leadFoot,
      );
      const target = i ? targets?.left : targets?.right;
      const lag = Math.sin(time * 0.82 + s * 0.7);
      const accent = clamp(
        0.31 * voice + 0.3 * up + 0.23 * side * intensity + 0.17 * s * groove,
      );
      const hand = vec(
        s * (0.285 + 0.054 * lag * dance + 0.18 * accent),
        0.785 + 0.054 * dance * (1 + hit) + 0.67 * accent,
        0.115 + 0.105 * lag * dance + 0.28 * accent,
      );
      const dominant = id % 2 === i;
      if (dominant) {
        hand.lerp(vec(s * 0.31 + 0.34 * roll, 1.97, 0.14), wave);
        hand.lerp(vec(s * 0.22, 1.42 + 0.49 * Math.abs(roll), 0.36), punch);
      }
      hand.lerp(vec(-s * 0.124, 1.28 + s * 0.093, 0.25), cross);
      hand.lerp(vec(s * 0.52, 1.32 + s * 0.31 * lock, 0.31), pop);
      hand.lerp(vec(s * 0.305, 0.89, 0.11 - s * 0.24 * stride), walk);
      // Give the off hand a job during a verse, or rest it at the hip.
      if (mic && i)
        hand.lerp(
          vec(0.27 + 0.12 * lag, 1.29 + 0.17 * groove, 0.38 + 0.13 * hit),
          voice * 0.78,
        );
      if (!dominant) hand.lerp(vec(s * 0.217, 1.025, 0.114), 0.65 * shuffle);
      hand.lerp(vec(0.3 * s, 0.87, 0.17), turn * 0.7);
      hand.sub(limb.shoulder).clampLength(0, 0.67).add(limb.shoulder);
      const u = target ? engaged : 0;
      if (target) hand.lerp(target, reachFor(u));
      limb.reach(
        hand,
        u,
        targets?.rotation,
        id === 4 ? a.pluck : id === 3 ? a.pick : playing,
        time,
        dance,
        clamp(punch + 0.48 * bang),
      );
    }
    head.getWorldPosition(focus);
    return { root, focus, engaged, playing };
  }
  return { prepare, animate };
}

export function ensemble(scene: T.Scene, f: Forms) {
  backline(scene, f);
  const seed = Math.random() * 900;
  const rigs = guests.map((_, i) => performer(scene, f, i, seed));
  let last: Cue[] | undefined;
  return (
    t: number,
    a: Motion,
    quiet: boolean,
    bill: BillOrder,
    frames: Cue[],
    voices: number[],
    mics: number[],
  ) => {
    if (last !== frames) {
      rigs.forEach((r) => r.prepare(frames, bill));
      last = frames;
    }
    return rigs.map((r, i) =>
      r.animate(
        t,
        a,
        quiet,
        stageMark(bill, i),
        bill.walks[i],
        frames.length / fps,
        voices[i] ?? 0,
        mics[i] ?? 0,
      ),
    );
  };
}
