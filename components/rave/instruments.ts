import * as T from "three";
import { type Forms, group, weld, vec, type Point } from "./forms";
import { type Motion } from "./score";
import { phrase } from "./cast";
import { pendulum } from "./movement";

export function strings(body: T.Group, f: Forms, bass: boolean) {
  const { mesh, block, line, metal, oval, cable, dark, orange } = f;
  const instrument = group(body, -0.101, 0.98, 0.218),
    g = group(instrument);
  // Tip the face up and bring the neck slightly forward of the torso.
  instrument.rotation.set(-0.085, -0.11, 0);
  const count = bass ? 4 : 6,
    length = bass ? 0.91 : 0.745;
  const outline = new T.Shape();
  outline.moveTo(0.26, 0.19);
  outline.bezierCurveTo(0.16, 0.21, 0.09, 0.12, 0.001, 0.165);
  outline.bezierCurveTo(-0.31, 0.287, -0.306, -0.263, -0.04, -0.19);
  outline.bezierCurveTo(0.137, -0.128, 0.102, -0.092, 0.227, -0.145);
  outline.bezierCurveTo(0.18, -0.059, 0.1, -0.113, 0.135, -0.005);
  outline.bezierCurveTo(0.13, 0.12, 0.25, 0.092, 0.26, 0.19);
  const lacquer = bass
    ? f.panel("Bassist", 205, 265, 25, 13)
    : f.panel("Guitarist", 190, 314, 25, 39);
  lacquer.specular.setHex(0x766e5b);
  lacquer.shininess = 39;
  const shell = new T.ExtrudeGeometry(outline, {
    depth: 0.048,
    bevelSize: 0.009,
    bevelThickness: 0.008,
    bevelSegments: 3,
  });
  const { uv, position } = shell.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.48 + position.getX(i) * 1.79, 0.5 + position.getY(i) * 2.27);
  mesh(g, lacquer, shell, 0, 0, -0.04);
  oval(g, 0x131516, 0.023, -0.026, 0.018, 0.135, 0.116, 0.006);
  const fringe = group(instrument, 0.15, 0.09, 0.02);
  const sway = pendulum(fringe, 8, -0.15);
  if (bass) {
    for (let j = 0; j < 6; j++)
      cable(
        fringe,
        j % 2 ? 0xa74011 : 0xce7025,
        0.006,
        [0.029, 0, 0],
        [-0.006, -0.182, 0.009],
        [-0.052 + j * 0.006, -0.47 - j * 0.018, 0.049],
      );
    weld(fringe);
  }
  block(g, 0x32201f, length / 2 + 0.065, 0, 0, length - 0.13, 0.072, 0.041);
  block(
    g,
    bass ? 0x6f4834 : dark,
    length + 0.047,
    0.01,
    0,
    0.155,
    0.089,
    0.044,
  ).rotation.z = 0.15;
  const bridgeX = -0.127,
    bridgeZ = 0.048;
  const nutX = length + 0.024,
    nutZ = 0.027;
  for (let i = 0; i < count; i++) {
    const y = (i / (count - 1) - 0.5) * 0.052;
    const px = nutX + Math.floor(i / 2) * 0.037,
      py = i % 2 ? 0.063 : -0.052;
    line(g, metal, [px, 0, 0], [px, py, 0], 0.005);
    oval(g, metal, px, py, 0, 0.012, 0.015, 0.01);
    line(g, metal, [bridgeX, y, bridgeZ], [px, y, nutZ], bass ? 0.0019 : 0.001);
  }
  let last = length;
  for (let j = 0; j < 23; j++) {
    const x = (length + 0.13) * Math.pow(2, -j / 12) - 0.13;
    block(g, metal, x, 0, 0.022, 0.003, 0.073, 0.003);
    if ([3, 5, 7, 9, 12, 15, 17, 19].includes(j))
      oval(g, 0xffffef, (last + x) / 2, 0, 0.023, 0.006, 0.006, 0.002);
    last = x;
  }
  for (const x of [-0.121, -0.049, 0.07]) {
    block(g, x === -0.121 ? metal : dark, x, 0, 0.031, 0.033, 0.105, 0.022);
    for (let j = 0; j < count; j++)
      oval(
        g,
        metal,
        x,
        (j / (count - 1)) * 0.058 - 0.029,
        0.042,
        0.003,
        0.003,
        0.003,
      );
  }
  for (const x of [-0.124, -0.07, -0.016])
    oval(g, metal, x, -0.12, 0.025, 0.015, 0.015, 0.017);
  block(g, orange, -0.174, 0.054, 0.025, 0.008, 0.076, 0.004).rotation.z = 0.3;
  weld(g);
  const strap = group(body);
  cable(
    strap,
    0x302726,
    0.027,
    [-0.29, 0.92, 0.16],
    [-0.23, 1.24, -0.19],
    [0.136, 1.485, -0.063],
    [0.194, 1.41, 0.12],
    [0.071, 1.09, 0.19],
  );
  for (let i = 0; i < 8; i++)
    oval(
      strap,
      metal,
      0.183 - i * 0.012,
      1.35 - i * 0.03,
      0.153 + i * 0.006,
      0.005,
      0.005,
      0.006,
    );
  weld(strap);
  const seed = Math.random() * 99;
  const rack = group(body.parent!.parent!, bass ? -5.99 : 5.99, 1.16, 0.17);
  rack.rotation.set(0, bass ? 0.5 : -0.5, 1.35);
  const stand = group(body.parent!.parent!, bass ? -5.99 : 5.99, 0, 0.17);
  block(stand, metal, 0, 0.5, -0.075, 0.041, 1, 0.041);
  block(stand, dark, 0, 0.038, 0, 0.44, 0.072, 0.42);
  block(stand, orange, 0, 0.936, 0, 0.3, 0.025, 0.17);
  weld(stand);
  function play(t: number, a: Motion, quiet = false, equipped = 1) {
    const level = bass ? a.bass : a.lead;
    const ready = bass ? a.bassReach : a.guitarReach;
    const b = Math.PI * a.beat,
      bar = Math.floor(a.beat / 8);
    const choice = T.MathUtils.lerp(
      phrase(seed, bar - 1),
      phrase(seed, bar),
      T.MathUtils.smoothstep(a.beat % 8, 0, 1.5),
    );
    const amount = ready * (quiet ? 0.12 : 1) * (0.37 + 0.63 * a.energy);
    const lift = amount * (0.5 + 0.5 * Math.cos(0.5 * b)) * choice;
    const active = equipped > 0.5;
    const parent = active ? body : rack;
    if (instrument.parent !== parent) parent.add(instrument);
    strap.visible = active;
    instrument.scale.setScalar(Math.abs(equipped * 2 - 1));
    instrument.position.set(
      bass ? -0.116 : -0.094,
      (bass ? 0.929 : 1.018) + lift * 0.068,
      0.216 + amount * 0.031 * Math.sin(b),
    );
    instrument.rotation.set(
      (bass ? -0.074 : -0.16) + amount * 0.065 * Math.sin(b * 0.47),
      (bass ? -0.12 : -0.21) +
        amount * (bass ? 0.074 : 0.147) * Math.cos(b * 0.5),
      (bass ? 0.19 : 0.42) +
        lift * (bass ? 0.12 : 0.27) +
        amount * (bass ? 0.061 : 0.11) * Math.sin(0.5 * b) +
        level * 0.034,
    );
    if (!active) {
      instrument.position.set(0, 0, 0);
      instrument.rotation.set(0, 0, 0);
    }
    if (bass) sway(t);
    const pitch = T.MathUtils.lerp(0.42, bass ? a.lowNote : a.note, ready);
    // Keep the wrist beyond the lower horn even on the highest notes.
    const fret = (bass ? 3 : 4) + pitch * (bass ? 11 : 8) + level;
    const x = (length + 0.13) * Math.pow(2, -fret / 12) - 0.13;
    const stringZ = T.MathUtils.lerp(
      bridgeZ,
      nutZ,
      (x - bridgeX) / (nutX - bridgeX),
    );
    const pluck = bass ? a.pluck : a.pick;
    const strum = 0.088 - ready * 0.022 - pluck * (bass ? 0.056 : 0.104);
    const grips = [
      vec(-0.045, strum, 0.096 + 0.022 * (1 - ready)),
      vec(x, -0.079, stringZ - 0.023),
    ].map((v) =>
      v.applyQuaternion(instrument.quaternion).add(instrument.position),
    );
    const release = 1 - T.MathUtils.smoothstep(equipped, 0.5, 0.94);
    grips.forEach((grip, i) =>
      grip.lerp(
        vec(
          (i ? 1 : -1) * (0.32 + 0.08 * choice),
          0.92 + 0.09 * Math.sin(b + i),
          0.16,
        ),
        release,
      ),
    );
    return grips;
  }
  return { play, rotation: instrument.quaternion };
}

export function percussion(root: T.Group, f: Forms, robot: boolean) {
  const { block, oval, cylinder, ring, line, dark, orange, metal, lit } = f;
  const fixed = group(root);
  const lamps = [lit(0xff6611), lit(0xff6611)];
  const buttons: T.Mesh<T.BoxGeometry, T.MeshBasicMaterial>[][] = [[], []];
  const buttonShape = new T.BoxGeometry(0.044, 0.014, 0.05);
  const brass = f.fabric(0xe7ad5a);
  brass.specular.setHex(0xffdf68);
  brass.shininess = 44;
  const shell = f.panel("Drummer", 218, 326, 92, 46);
  function stand(x: number, h: number, z: number) {
    cylinder(fixed, metal, x, h / 2, z, 0.012, h);
    cylinder(fixed, dark, x, h * 0.51, z, 0.019, 0.06);
    for (let i = 0; i < 3; i++)
      line(
        fixed,
        metal,
        [x, 0.24, z],
        [x + 0.17 * Math.sin(i * 2.094), 0.008, z + 0.17 * Math.cos(i * 2.094)],
        0.009,
      );
  }
  function drum(g: T.Group, r: number, h: number) {
    cylinder(g, shell, 0, 0, 0, r, h);
    for (const sign of [-1, 1]) {
      cylinder(g, metal, 0, (sign * h) / 2, 0, r + 0.009, 0.022);
      cylinder(
        g,
        sign > 0 ? 0xd5c9b4 : dark,
        0,
        sign * (h / 2 + 0.011),
        0,
        r - 0.006,
        0.005,
      );
    }
    for (let i = 0; i < 10; i++)
      cylinder(
        g,
        metal,
        Math.sin(0.628 * i) * (r + 0.005),
        0,
        Math.cos(0.628 * i) * (r + 0.005),
        0.008,
        h,
      );
  }
  const cymbals: T.Group[] = [];
  // Bring the floor toms back beside the waist, clear of the keyboard
  // supports. Use the same coordinates for the mounts and stick contacts.
  const tom = { x: 0.508, y: 0.668, z: 0.234, depth: 0.244 };
  if (robot) {
    const kick = group(fixed, 0, 0.34, 0.491);
    kick.rotation.x = -Math.PI / 2;
    drum(kick, 0.33, 0.44);
    ring(fixed, orange, 0, 0.34, 0.727, 0.255, 0.006);
    const stamp = new T.MeshBasicMaterial({ map: f.texture("band/Kick.png") });
    const logo = f.mesh(
      root,
      stamp,
      new T.CircleGeometry(0.249, 64),
      0,
      0.34,
      0.733,
    );
    logo.name = "Ram kick drum";
    for (const s of [-1, 1]) {
      const crash = group(root, s * 0.754, 1.09, 0.37);
      stand(s * 0.754, 1.12, 0.37);
      oval(crash, brass, 0, 0, 0, 0.238, 0.016, 0.238);
      oval(crash, brass, 0, 0.017, 0, 0.069, 0.028, 0.069);
      for (let i = 1; i < 6; i++)
        ring(crash, brass, 0, 0.011, 0, 0.064 + 0.031 * i, 0.002).rotation.x =
          Math.PI / 2;
      weld(crash);
      cymbals.push(crash);
      drum(group(fixed, s * tom.x, tom.y, tom.z), 0.157, tom.depth);
      stand(s * tom.x, tom.y, tom.z);
    }
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      x = s * 0.195;
    stand(x, 0.84, 0.45);
    if (robot) drum(group(fixed, x, 0.756, 0.45), 0.169, 0.235);
    else {
      cylinder(fixed, dark, x, 0.845, 0.45, 0.182, 0.069);
      cylinder(fixed, 0x302f32, x, 0.889, 0.45, 0.161, 0.015);
      ring(fixed, lamps[i], x, 0.898, 0.45, 0.172, 0.007).rotation.x =
        Math.PI / 2;
      const panel = group(root, s * 0.47, 0.918, 0.407);
      panel.rotation.x = -0.275;
      panel.rotation.y = s * 0.32;
      block(panel, dark, 0, 0, 0, 0.242, 0.069, 0.279);
      for (let j = 0; j < 16; j++) {
        const button = new T.Mesh(buttonShape, lit(0xbb7459));
        panel.add(button);
        button.position.set(
          ((j % 4) - 1.5) * 0.051,
          0.04,
          (Math.floor(j / 4) - 1.5) * 0.058,
        );
        buttons[i].push(button);
      }
      stand(s * 0.47, 0.88, 0.407);
    }
  }
  const keys: T.Mesh[] = [];
  if (robot) {
    const synth = group(fixed, 0, 1.307, 0.49);
    synth.rotation.x = -0.25;
    block(synth, dark, 0, 0, 0, 1.084, 0.087, 0.258);
    for (const s of [-1, 1]) {
      stand(s * 0.47, 0.5, 0.59);
      line(fixed, metal, [s * 0.47, 0.5, 0.59], [s * 0.47, 1.31, 0.52], 0.017);
      block(synth, orange, s * 0.49, 0, 0.131, 0.066, 0.011, 0.004);
    }
    for (let i = 0; i < 28; i++) {
      const x = (i - 13.5) * 0.035;
      const key = block(root, 0xeee5dd, x, 1.37, 0.475, 0.033, 0.025, 0.196);
      key.rotation.x = -0.25;
      keys.push(key);
      if (i % 7 !== 2 && i % 7 !== 6)
        block(synth, dark, x + 0.018, 0.092, -0.061, 0.022, 0.033, 0.12);
    }
    for (let j = 0; j < 20; j++)
      block(
        synth,
        j % 4 ? metal : orange,
        (j - 10) * 0.026,
        0,
        0.13,
        0.013,
        0.011,
        0.008,
      );
  }
  weld(fixed);
  const sticks = [-1, 1].map((s) => {
    const g = group(root);
    g.name =
      (robot ? "Robot" : "Drummer") + " stick shaft " + (s < 0 ? "R" : "L");
    cylinder(g, robot ? metal : 0xd4a575, 0, 0, 0, 0.009, 1);
    oval(g, robot ? orange : 0xf6d4b0, 0, 0.498, 0, 0.012, 0.034, 0.012);
    return g;
  });
  const phaseSeed = Math.random() * 83;
  function play(t: number, a: Motion, dance: number, quiet = false) {
    const hands: T.Vector3[] = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const hit = robot ? a.kitStrike[i] : a.padStrike[i];
      const crash = robot ? a.cymbal[i] : 0;
      const outside = robot ? a.tom[i] : 0;
      const phase = Math.max(hit, robot ? a.brassStrike[i] : 0);
      const ready = robot ? a.kitReady : a.padReady;
      const flourish =
        ready *
        (1 - phase) *
        Math.pow(
          Math.max(0, Math.sin(a.beat * Math.PI * 0.5 + i * Math.PI)),
          5,
        ) *
        (robot ? 0.047 : 0.075 + 0.085 * a.energy);
      // Keep the robot's rebound below the keyboard, including on crashes.
      const lift = 0.07 + ready * (robot ? 0.13 - 0.09 * crash : 0.25);
      const height =
        1.085 + 0.108 * ready - phase * 0.211 + 0.175 * crash - 0.026 * outside;
      const wrist = vec(
        s * (0.271 + 0.136 * crash + 0.066 * outside + flourish * 0.36),
        height + flourish,
        0.239 - 0.15 * outside,
      );
      const end = vec(
        s * (0.172 + 0.458 * crash + (tom.x - 0.172) * outside),
        (robot ? 0.892 : 0.91) +
          0.204 * crash +
          (tom.y + tom.depth / 2 + 0.02 - 0.892) * outside +
          lift * (1 - phase) +
          flourish,
        0.464 - 0.094 * crash + (tom.z - 0.464) * outside,
      );
      // Strike the actual tilted switch with the stick tip, including its
      // travel down into the housing. The other hand can keep the beat.
      buttons[i].forEach((button, j) => {
        const selected = a.button === s * (j + 1);
        button.position.y = 0.04 - (selected ? a.tap * 0.005 : 0);
        button.material.color.setHex(
          selected && a.tap > 0.15
            ? 0xfff7bc
            : j % 5 === 0
              ? 0xff6611
              : 0x843a21,
        );
        if (!selected) return;
        const target = button.position.clone();
        target.y += 0.014 + 0.093 * (1 - a.tap);
        target
          .applyQuaternion(button.parent!.quaternion)
          .add(button.parent!.position);
        end.lerp(target, a.reach);
        wrist.lerp(vec(target.x * 0.81, target.y + 0.125, 0.204), a.reach);
      });
      // Blend out before contact, including the tilt and travel of a pad switch.
      const free =
        (1 - phase) * (1 - a.reach) * (1 - dance) * (quiet ? 0.12 : 1);
      const wave = Math.PI * a.beat + i * 1.68 + phaseSeed;
      const rest = free * (1 - ready);
      const bar = Math.floor(a.beat / 4);
      const choice = T.MathUtils.lerp(
        phrase(phaseSeed + i, bar - 1),
        phrase(phaseSeed + i, bar),
        T.MathUtils.smoothstep(a.beat % 4, 0, 1),
      );
      const rally = robot
        ? 0
        : rest *
          T.MathUtils.smoothstep(choice, 0.39, 0.81) *
          (0.76 + 0.24 * Math.cos(wave * 2));
      const swing =
        free *
        (0.032 + 0.062 * (1 - ready)) *
        Math.sin(wave + 0.32 * Math.cos(t * 2));
      wrist.x += s * (swing + rally * 0.113);
      wrist.y += free * 0.036 * Math.cos(wave) + rally * 0.79;
      end.x += s * (swing * 1.23 + 0.14 * rally);
      end.y += free * 0.042 * Math.sin(wave * 1.37) + rally * 1.13;
      end.z += free * 0.04 * Math.cos(wave) - rally * 0.16;
      // Keep a fixed length from the grip to the tip. The butt extends
      // past the little finger and the whole stick pivots with the grip.
      const dir = end.clone().sub(wrist).normalize();
      const stick = sticks[i];
      const length = robot ? 0.397 : 0.37;
      wrist.copy(end).addScaledVector(dir, -(length - 0.094));
      const extension = 1 - T.MathUtils.smoothstep(dance, 0, 0.28);
      stick.visible = extension > 0;
      stick.position
        .copy(wrist)
        .addScaledVector(dir, extension * (length / 2 - 0.094));
      stick.scale.y = length * extension;
      stick.quaternion.setFromUnitVectors(vec(0, 1, 0), dir);
      hands.push(wrist);
      lamps[i].color.setHex(0x9b2811).lerp(new T.Color(0xffef92), hit);
      if (robot) {
        cymbals[i].rotation.z = s * (0.12 + a.ring[i] * 0.21);
        const key = (i ? 14 : 0) + (i ? a.keyNote : 1 - a.keyNote) * 11 + 1;
        const index = Math.round(key);
        for (let j = i * 14; j < i * 14 + 14; j++)
          keys[j].position.y = 1.37 - (j === index ? a.keys * 0.021 : 0);
        // Angle the fingers in toward the active key while keeping palms apart.
        hands.push(
          vec(
            s * (0.427 + swing),
            1.51 + 0.066 * free * Math.cos(wave),
            0.26 + 0.053 * free * Math.sin(wave),
          ).lerp(
            vec(
              (key - 13.5) * 0.035 + s * 0.027,
              1.461 - 0.018 * a.keys,
              0.413,
            ),
            a.keyReach,
          ),
        );
      }
    }
    return hands;
  }
  return { play, sticks };
}
