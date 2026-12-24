import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { shadeDanceFloor, type Forms } from "./forms";
import type { Motion } from "./score";
import { danceFloor } from "./dance-floor";
import { horse } from "./horse";
import { guests, seat } from "./cast";
import { fist } from "./hands";

export function crowd(scene: T.Scene, f: Forms) {
  const { oval, shape, block, cylinder, line } = f;
  const seats = guests.map((_, id) => seat(id));
  const people: {
    x: number;
    z: number;
    phase: number;
    h: number;
    turn: number;
    up: number;
    style: number;
  }[] = [];
  for (let j = 0; j < 15; j++)
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.86 + (Math.random() - 0.5) * 0.39;
      if (Math.abs(x) < 0.6 || (j < 7 && Math.abs(x) < 1.25 && j > 2)) continue;
      const z = 2.12 + j * 0.87 + Math.random() * 0.42;
      if (
        z < 3.48 &&
        (Math.abs(Math.abs(x) - 1.79) < 0.79 ||
          Math.abs(Math.abs(x) - 5.08) < 0.79)
      )
        continue;
      if (seats.some((p) => Math.hypot(x - p.x, z - p.z) < 0.81)) continue;
      people.push({
        x,
        z,
        phase: Math.random() * 6.28,
        h: 0.87 + Math.random() * 0.18,
        turn: (Math.random() - 0.5) * 0.91,
        up: Math.random(),
        style: Math.floor(Math.random() * 6),
      });
    }
  const suit = 0x1b1820,
    wool = 0xe2dcd2,
    black = 0x080609;
  function batch(g: T.Group) {
    g.updateMatrixWorld();
    const parts: T.BufferGeometry[] = [];
    g.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const geo: T.BufferGeometry = (
        o.geometry instanceof T.SphereGeometry
          ? new T.SphereGeometry(1, 8, 5)
          : o.geometry.clone()
      ).applyMatrix4(o.matrixWorld);
      const arr = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < arr.length; i += 3) o.material.color.toArray(arr, i);
      geo.setAttribute("color", new T.BufferAttribute(arr, 3));
      parts.push(geo);
    });
    const surface = f.fabric(0xffffff);
    surface.vertexColors = true;
    shadeDanceFloor(surface);
    const inst = new T.InstancedMesh(
      mergeGeometries(parts),
      surface,
      people.length,
    );
    inst.frustumCulled = false;
    scene.add(inst);
    return inst;
  }
  const torso = new T.Group(),
    leg = new T.Group();
  shape(
    torso,
    suit,
    [0, 0.154, 0.095],
    [0.16, 0.143, 0.1],
    [0.472, 0.231, 0.126],
    [0.518, 0.19, 0.108],
    [0.57, 0.065, 0.081],
  );
  cylinder(torso, black, 0, 0.595, 0, 0.078, 0.13);
  oval(torso, wool, 0, 0.735, 0.02, 0.131, 0.144, 0.148);
  oval(torso, 0xc6bdb1, 0, 0.679, 0.115, 0.087, 0.119, 0.104).rotation.x =
    -0.43;
  oval(torso, black, 0, 0.643, 0.203, 0.042, 0.023, 0.02);
  for (let i = 0; i < 8; i++)
    oval(
      torso,
      wool,
      Math.cos(i * 2.4) * 0.077,
      0.846 + Math.sin(i * 1.37) * 0.016,
      Math.sin(i * 2.4) * 0.076,
      0.063,
      0.054,
      0.059,
    );
  for (const s of [-1, 1]) {
    oval(
      torso,
      black,
      s * 0.066,
      0.749,
      0.157,
      0.034,
      0.027,
      0.019,
    ).rotation.z = s * 0.27;
    oval(torso, 0xff5b14, s * 0.067, 0.749, 0.174, 0.013, 0.004, 0.005);
    oval(torso, wool, s * 0.182, 0.786, 0, 0.114, 0.043, 0.044).rotation.z =
      -s * 0.224;
    oval(
      torso,
      0x564647,
      s * 0.19,
      0.777,
      0.029,
      0.081,
      0.026,
      0.017,
    ).rotation.z = -s * 0.224;
    line(
      torso,
      0x36323d,
      [s * 0.136, 0.512, 0.062],
      [s * 0.081, 0.077, 0.085],
      0.018,
    );
  }
  block(torso, 0xff4b0b, 0.229, 0.707, 0.022, 0.054, 0.084, 0.022);
  oval(torso, black, 0, 0.88, 0, 0.032, 0.014, 0.032);
  line(leg, suit, [0, 0, 0], [0, 1, 0], 0.082);
  oval(leg, black, 0, 0.036, 0.043, 0.087, 0.068, 0.14);
  const bodies = batch(torso),
    legs = [batch(leg), batch(leg)];
  people.forEach((p, i) =>
    bodies.setColorAt(
      i,
      new T.Color().setHSL(
        0.025 + p.phase * 0.1,
        0.08 + p.up * 0.22,
        0.68 + p.up * 0.31,
      ),
    ),
  );
  const arms = [-1, 1].map((s) => {
    const g = new T.Group();
    line(g, suit, [0, 0, 0], [s * 0.12, 0.289, 0.102], 0.067);
    line(
      g,
      0x28242a,
      [s * 0.12, 0.289, 0.102],
      [s * 0.065, 0.565, 0.148],
      0.049,
    );
    cylinder(g, 0xff5211, s * 0.073, 0.522, 0.145, 0.055, 0.032);
    fist(g, f, 0x805646, s).position.set(s * 0.062, 0.592, 0.145);
    return batch(g);
  });
  const dummy = new T.Object3D(),
    limb = new T.Object3D();
  const pivot = new T.Vector3();
  const foot = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  const floor = danceFloor(people);
  const gallop = horse(scene, f, floor);
  return (
    t: number,
    a: Motion,
    cam: T.Camera,
    waveAge: number,
    quiet: boolean,
  ) => {
    const rhythm = a.beat * Math.PI;
    const sideStep = quiet ? 0 : a.sideStep;
    const power = (quiet ? 0.32 : 1) * (0.38 + 0.62 * a.energy + 0.26 * a.drop);
    floor.update(t, a, quiet);
    gallop(a.beat, power, cam);
    people.forEach(({ phase, h, turn, style }, i) => {
      const { x, z, vx, vz, hop } = floor.dancers[i];
      const groove = Math.sin(rhythm + phase),
        sway = Math.cos(rhythm * 2 + phase * 0.32);
      const shimmy = Math.sin(rhythm * 2 + phase);
      const wave = Math.exp(
        -Math.pow((z + Math.abs(x) * 0.42 - waveAge * 11) * 0.66, 2),
      );
      // Pogo, headbang, alternating punches, overhead claps, shuffle and sway.
      const jump = hop + 0.31 * wave;
      const bob =
        power *
        ((style === 1 ? 0.18 : 0.077) * Math.min(0, sway) - 0.052 * a.snare);
      const lateral =
        0.135 * sideStep +
        power * groove * (style === 4 ? 0.116 : style === 5 ? 0.09 : 0.05);
      const lift = h * (0.889 + bob) + jump;
      const scale =
        Math.hypot(cam.position.x - x - lateral, cam.position.z - z) < 0.55
          ? 0
          : h;
      const heading = Math.PI + turn + 0.09 * x;
      dummy.position.set(x + lateral, -1.09 + lift, z + power * 0.081 * shimmy);
      dummy.rotation.set(
        power * (style === 1 ? 0.42 + 0.59 * shimmy : 0.16 * sway) + vz * 0.075,
        heading + power * (style === 4 ? 0.56 : 0.22) * groove,
        power * (style === 5 ? 0.43 : 0.17) * groove -
          vx * 0.085 -
          0.13 * sideStep,
      );
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);
      legs.forEach((leg, j) => {
        const s = j ? 1 : -1,
          step = Math.max(
            style === 4 ? power * s * groove : 0,
            0.5 * s * sideStep,
            0,
          );
        foot.set(
          x - s * 0.164 + lateral * 0.43,
          -1.09 + jump + 0.177 * step,
          z + 0.18 * step,
        );
        pivot
          .set(s * 0.096, 0.042, 0)
          .applyMatrix4(dummy.matrix)
          .sub(foot);
        limb.position.copy(foot);
        limb.scale.set(scale, scale ? pivot.length() : 0, scale);
        limb.quaternion.setFromUnitVectors(axis, pivot.normalize());
        limb.rotateY(heading);
        limb.updateMatrix();
        leg.setMatrixAt(i, limb.matrix);
      });
      arms.forEach((arm, j) => {
        const s = j ? 1 : -1;
        limb.position.copy(
          pivot.set(s * 0.181, 0.461, 0).applyMatrix4(dummy.matrix),
        );
        limb.rotation.copy(dummy.rotation);
        let reach = 0,
          spread = 0;
        switch (style) {
          case 0:
            reach = 0.52 + 0.47 * shimmy;
            spread = 0.44 + 0.41 * groove;
            break;
          case 1:
            reach = 1.67 + 0.91 * shimmy;
            spread = 0.54 + s * 0.34 * groove;
            break;
          case 2:
            reach = 1.21 + s * 1.17 * groove;
            spread = 0.14 + 0.25 * s * shimmy;
            break;
          case 3:
            reach = 0.27;
            spread = 0.11 - 0.58 * sway;
            break;
          case 4:
            reach = 1.85 + s * groove;
            spread = 0.57 + 0.49 * shimmy;
            break;
          default:
            reach = 0.49 + 0.37 * s * shimmy;
            spread = 0.19 + 0.76 * s * groove;
        }
        const raised = Math.max(
          quiet ? 0 : a.handsUp,
          Math.min(1, wave + 0.55 * a.drop + 0.14 * a.kick),
        );
        limb.rotateX(
          T.MathUtils.lerp(1.94, reach, Math.min(1, power + 0.16)) *
            (1 - raised),
        );
        limb.rotateZ(
          -s * (spread * power * (quiet ? 1 : 1 - a.handsUp) + 0.31 * raised),
        );
        limb.scale.setScalar(scale);
        limb.updateMatrix();
        arm.setMatrixAt(i, limb.matrix);
      });
    });
    for (const mesh of [...legs, bodies, ...arms])
      mesh.instanceMatrix.needsUpdate = true;
    return floor.runner;
  };
}
