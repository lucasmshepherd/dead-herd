import * as T from "three";
import { align, group, vec, weld, type Forms } from "./forms";
import { portrait } from "./portrait";
import { expression } from "./expressions";
import { approach, stand, gripAt, reachFor } from "./pickup";
import { emptyHand, gripRotation, makeHand } from "./hands";
import { laserShow } from "./lasers";
import { fireBreath } from "./fire";
import { percussion, strings } from "./instruments";
import { phrase } from "./cast";
import type { Motion } from "./score";

import { legs, marks, path, pendulum, skull } from "./movement";
export function band(scene: T.Scene, f: Forms) {
  const {
    oval,
    shape,
    cylinder,
    block,
    line,
    cable,
    ring,
    metal,
    orange,
    dark,
    mesh,
  } = f;
  const positions = marks.map(([x, y, z]) => vec(x, y, z));
  const players = marks.map(([x, y, z], id) => {
    const root = group(scene, x, y, z);
    const station = group(scene, x, y, z);
    station.rotation.y = -x * 0.076;
    const lead = id === 0,
      guitar = id === 1,
      bass = id === 2,
      pads = id === 3,
      robot = id === 4;
    const skin = robot ? metal : bass ? 0x804536 : pads ? 0xa96950 : 0xc18770;

    const names = ["Seven", "Guitarist", "Bassist", "Drummer", "Robot"];
    const name = names[id];
    const swatches: [number, number, number, number][] = [
      [224, 144, 27, 105],
      [221, 147, 25, 88],
      [208, 119, 41, 118],
      [243, 186, 29, 89],
      [270, 132, 47, 85],
    ];
    const cloth = f.panel(name, ...swatches[id]);
    const body = group(root),
      fixed = group(body);
    const swings: Array<(time: number) => void> = [];
    const width = robot ? 0.259 : bass ? 0.266 : lead || pads ? 0.194 : 0.216;
    const trousers: [number, number, number, number][] = [
      [206, 410, 38, 130],
      [184, 459, 32, 101],
      [186, 394, 40, 131],
      [196, 400, 39, 144],
      [226, 299, 37, 112],
    ];
    const pants = f.panel(name, ...trousers[id]);
    const step = legs(root, body, f, id, pants, skin);
    shape(
      fixed,
      pants,
      [0.817, 0.09, 0.09],
      [0.86, 0.181, 0.108],
      [0.956, 0.176, 0.114],
      [1.02, 0.142, 0.092],
    );
    const coatPanels: [number, number, number, number][] = [
      [119, 282, 282, 61],
      [115, 262, 273, 55],
      [92, 239, 271, 66],
      [131, 286, 280, 54],
      [113, 228, 287, 49],
    ];
    f.coat(fixed, name, width, ...coatPanels[id]);
    shape(
      fixed,
      skin,
      [1.421, 0.129, 0.102],
      [1.491, 0.067, 0.065],
      [1.544, 0.055, 0.056],
      [1.613, 0.066, 0.068],
    );
    cylinder(fixed, dark, 0, 0.971, 0, 0.179, 0.047).scale.z = 0.12;
    block(fixed, metal, 0, 0.97, 0.122, 0.075, 0.044, 0.016);
    block(fixed, dark, 0, 0.97, 0.132, 0.053, 0.026, 0.008);
    for (const s of [-1, 1]) {
      oval(
        fixed,
        robot || pads ? cloth : skin,
        s * width * 0.919,
        1.384,
        0,
        0.097,
        0.078,
        0.092,
      );

      if (!robot) {
        const strap = pads || bass ? dark : cloth;
        cable(
          fixed,
          strap,
          pads ? 0.013 : 0.008,
          [s * 0.091, 0.993, 0.109],
          [s * 0.079, 1.12, 0.101],
          [s * 0.085, 1.293, 0.128],
          [s * 0.144, 1.414, 0.089],
          [s * 0.097, 1.465, -0.074],
        );
        for (let i = 0; i < 5; i++)
          oval(
            fixed,
            metal,
            s * 0.084,
            1.012 + i * 0.062,
            0.119 + 0.019 * Math.cos(i * 1.5 + 0.64),
            0.005,
            0.005,
            0.004,
          );
        if (lead || pads || bass)
          ring(fixed, metal, s * 0.117, 1.346, 0.121, 0.021, 0.0037);
      }
      if (lead || guitar || robot) {
        for (let i = 0; i < 19; i++) {
          const h = 0.93 + 0.51 * Math.random(),
            length = 0.05 + Math.random() * 0.103;
          const torn = block(
            fixed,
            cloth,
            s * (0.147 + Math.random() * 0.032),
            h,
            0.066,
            0.012 + Math.random() * 0.017,
            length,
            0.012,
          );
          torn.rotation.z = s * (Math.random() - 0.41) * 0.81;
        }
      }
    }
    if (lead) {
      cylinder(fixed, dark, 0, 1.508, 0, 0.067, 0.033);
      ring(fixed, metal, 0, 1.491, 0.071, 0.014, 0.003);
      const bell = group(body, 0, 1.481, 0.096);
      swings.push(pendulum(bell, 12, -0.42));
      mesh(
        bell,
        metal,
        new T.CylinderGeometry(0.013, 0.031, 0.044),
        0,
        -0.025,
        0,
      );
      ring(bell, metal, 0, -0.047, 0, 0.029, 0.003).rotation.x = Math.PI / 2;
      ring(bell, metal, 0, 0, -0.011, 0.012, 0.002).rotation.y = Math.PI / 2;
      weld(bell);
      const chain = group(body, 0, 0.97, 0.118);
      for (let i = 0; i < 17; i++)
        ring(
          chain,
          metal,
          0.079 + i * 0.008,
          -0.11 * Math.sin((i / 16) * Math.PI),
          -i * 0.004,
          0.011,
          0.0026,
        ).rotation.y = i % 2;
      weld(chain);
      const sway = pendulum(chain, 9, -0.15);
      swings.push((t) => {
        sway(t);
        chain.rotation.z = 0;
      });
    }

    if (robot) {
      for (let i = 0; i < 6; i++)
        cable(
          fixed,
          i % 2 ? cloth : dark,
          0.026,
          [-0.182, 1.406, 0.069],
          [0.009, 1.404 - i * 0.021, 0.145],
          [0.191, 1.442, 0.054],
          [0.14, 1.41, -0.077],
        );
      const ribbons = group(body, 0.155, 1.404, 0.096);
      for (let i = 0; i < 8; i++) {
        const length = 0.636 + i * 0.065;
        block(
          ribbons,
          i % 3 ? cloth : 0x661d23,
          i * 0.012,
          -length / 2,
          0,
          0.029,
          length,
          0.019,
        ).rotation.z = 0.125;
      }
      weld(ribbons);
      swings.push(pendulum(ribbons, 6, -0.09));
    }
    weld(fixed);
    const head = group(body, 0, 1.653, 0.027);
    const breathe = lead ? fireBreath(head) : null;
    const face = robot ? skull(head, f, swings) : portrait(head, f, id, swings);
    const tattoo = guitar
      ? f.panel(name, 187, 158, 16, 55)
      : bass
        ? f.panel(name, 177, 143, 19, 64)
        : lead
          ? f.panel(name, 204, 166, 15, 60)
          : skin;
    const instrument = guitar || bass ? strings(body, f, bass) : null;
    const micDock = lead ? stand(scene, f, name, "mic") : null;
    micDock?.place(-0.51, 0.04);
    const dock = micDock ?? instrument?.dock;
    const micRotation = new T.Quaternion();
    const playDrum = pads || robot ? percussion(station, f, robot) : null;
    const lasers = robot ? laserShow(body, station) : null;
    const stationRotation = new T.Quaternion();
    const arms = Array.from({ length: robot ? 4 : 2 }, (_, i) => {
      const sign = (robot ? i < 2 : i === 0) ? -1 : 1;
      const upper = group(body),
        lower = group(body),
        hand = group(body);
      const shoulder = vec(
        sign * width,
        robot ? (i % 2 ? 1.454 : 1.235) : 1.379,
        0,
      );
      const sleeve = robot ? metal : pads ? cloth : tattoo;
      shape(
        upper,
        sleeve,
        [-0.54, 0.059, 0.064],
        [-0.46, 0.071, 0.068],
        [-0.34, 0.066, 0.07],
        [-0.26, 0.075, 0.077],
        [0.21, 0.08, 0.086],
        [0.42, 0.086, 0.082],
        [0.57, 0.076, 0.076],
        [0.695, 0.054, 0.054],
        [0.74, 0.002, 0.002],
      );
      if (pads || robot)
        for (let j = 0; j < 3; j++)
          cylinder(
            upper,
            robot ? dark : sleeve,
            0,
            -0.405 + j * 0.051,
            0,
            0.075,
            0.039,
          ).rotation.z = 0.05 * j;
      oval(lower, robot ? dark : skin, 0, -0.483, 0, 0.061, 0.19, 0.062);
      shape(
        lower,
        robot ? metal : tattoo,
        [-0.5, 0.057, 0.057],
        [-0.32, 0.062, 0.06],
        [0.28, 0.043, 0.043],
        [0.51, 0.039, 0.039],
      );
      cylinder(lower, pads ? 0xd7c8ab : dark, 0, 0.326, 0, 0.048, 0.228);
      for (let j = 0; j < 4; j++)
        cylinder(
          lower,
          pads ? 0xc9b69a : metal,
          0,
          0.223 + j * 0.062,
          0,
          0.049,
          0.014,
        );
      if (robot)
        for (let j = 0; j < 3; j++)
          cylinder(
            lower,
            0x31211e,
            0,
            -0.24 + j * 0.09,
            0,
            0.063 - j * 0.003,
            0.033,
          );
      const playingKeys = robot && i % 2 === 1;
      const fretting = instrument && sign > 0;
      const pose = playingKeys
        ? "keys"
        : playDrum
          ? "stick"
          : fretting
            ? "fret"
            : instrument
              ? bass
                ? "bass"
                : "pick"
              : sign < 0
                ? "mic"
                : "free";
      const {
        wrist: heel,
        fingers,
        gesture,
      } = makeHand(hand, f, skin, sign, pose);
      hand.name = name + " " + pose + (sign < 0 ? " R" : " L");
      // Bend the keyboard arms above the sticks and wrap the picking arm
      // forward over the upper edge of the guitar.
      const free =
        instrument || (lead && sign < 0)
          ? emptyHand(body, f, skin, sign, name)
          : null;
      const bend = playingKeys
        ? vec(sign, 0.76, 0.62)
        : fretting
          ? vec(0.19, -1, -0.7)
          : instrument
            ? vec(-1, 0.43, 0.71)
            : vec(sign * 0.46, -1, robot ? -0.5 : -0.29);
      weld(upper);
      weld(lower);
      return (
        target: T.Vector3,
        a: Motion,
        dance = 0,
        horns = 0,
        open = 0,
        raise = 0,
        equipped = 1,
        quiet = false,
      ) => {
        const stroke = bass ? a.pluck : a.pick;
        hand.position.copy(target);
        if (instrument) {
          hand.rotation.set(0, 0, fretting ? 0 : 0.17 - stroke * 0.23);
          hand.quaternion.premultiply(instrument.rotation);
        } else if (playingKeys) {
          hand.rotation.set(0, -sign * 0.32, 0);
          hand.quaternion.premultiply(stationRotation);
          hand.quaternion.slerp(
            new T.Quaternion().setFromEuler(
              new T.Euler(-0.57, sign * 0.3, sign * 0.51),
            ),
            dance,
          );
        } else if (playDrum) {
          const stick = playDrum.sticks[sign < 0 ? 0 : 1];
          const axis = vec(0, 1, 0)
            .applyQuaternion(stick.quaternion)
            .applyQuaternion(stationRotation);
          hand.quaternion.copy(gripRotation(axis, sign, false));
          if (dance > 0.28)
            hand.quaternion.slerp(
              new T.Quaternion().setFromEuler(
                new T.Euler(0, sign * 0.5, -sign * 1.26),
              ),
              T.MathUtils.smoothstep(dance, 0.28, 1),
            );
        } else if (sign < 0) {
          hand.quaternion.copy(
            gripRotation(vec(0, 1, 0).applyQuaternion(micRotation), sign, true),
          );
        } else {
          gesture?.(horns, open);
          hand.rotation.set(
            2.43 - 0.92 * open - 2.13 * horns - 1.45 * raise,
            -1.05 + 0.74 * horns + 0.87 * raise,
            -0.18 - 0.23 * horns,
          );
        }

        const wrist = heel.clone().applyQuaternion(hand.quaternion).add(target);
        const empty = free && equipped <= gripAt;
        hand.visible = !empty;
        if (free) free.palm.visible = !!empty;
        if (empty && free) {
          const phase = a.beat * Math.PI + id * 1.7 + sign;
          const drive = (quiet ? 0.12 : 1) * (0.23 + 0.73 * a.energy);
          const roll = Math.sin(phase * 0.5);
          const wave =
            drive * T.MathUtils.smoothstep(Math.cos(phase * 0.21), 0.1, 0.94);
          const raiseHand = Math.max(wave, quiet ? 0 : a.handsUp);
          const idle = vec(
            sign * (width + 0.105 + 0.052 * roll * drive + 0.094 * raiseHand),
            0.806 +
              0.065 * drive * (1 + Math.sin(phase)) +
              raiseHand * (0.77 + 0.24 * Math.sin(phase * 0.81)),
            0.113 + 0.105 * drive * roll + 0.22 * raiseHand,
          );
          const reaching = reachFor(equipped);
          idle.lerp(target, reaching);
          const loose = free.pose(
            idle,
            phase,
            drive,
            wave * 0.58,
            reaching,
            hand.quaternion,
            heel,
          );
          wrist.copy(loose);
        }
        // Project the preferred elbow direction perpendicular to the reach.
        const axis = wrist.clone().sub(shoulder),
          length = axis.length();
        axis.normalize();
        const pole = bend.clone();
        if (playingKeys) {
          // Tuck the elbows back as the wrists leave the keyboard. A
          // forward bend here would line up with the resting reach and flip.
          pole.z = T.MathUtils.lerp(-0.55, bend.z, a.keyReach);
          pole.applyQuaternion(stationRotation);
        }
        if (fretting) pole.applyQuaternion(instrument.rotation);
        if (free)
          pole.lerp(
            vec(sign * 0.31, -1, -0.55),
            1 - T.MathUtils.smoothstep(equipped, 0.51, 0.89),
          );
        pole.addScaledVector(axis, -axis.dot(pole)).normalize();
        const elbow = shoulder
          .clone()
          .lerp(wrist, 0.5)
          .addScaledVector(
            pole,
            Math.sqrt(
              Math.max(
                0.003,
                (robot ? 0.39 : 0.328) ** 2 - length * length * 0.25,
              ),
            ),
          );
        align(upper, shoulder, elbow);
        align(lower, elbow, wrist);
        if (empty && free) free.follow(elbow, wrist, reachFor(equipped));
        fingers.forEach((finger, j) => {
          if (playingKeys) {
            // The inside middle finger follows the selected white key.
            const press = j === (sign < 0 ? 2 : 1) ? a.keys : 0;
            finger.rotation.x = -0.18 + 0.56 * press - dance * 0.45;
            finger.rotation.y = (j - 1.5) * (0.068 + 0.125 * dance);
          } else if (fretting) {
            const note = bass ? a.lowNote : a.note;
            const press =
              Math.max(stroke, bass ? a.bass : a.lead) *
              (0.5 + 0.5 * Math.cos(j * 1.57 - note * 12));
            finger.rotation.x = 0.125 * (1 - press);
          } else if (bass && j < 2) {
            const alternate = Math.cos(a.beat * Math.PI) * (j ? -1 : 1);
            finger.rotation.x =
              -0.23 * (1 - stroke * (0.68 + 0.32 * alternate));
          }
        });
      };
    });
    const mic = group(body);
    if (lead) {
      mic.name = "Seven microphone";
      cylinder(mic, dark, 0, -0.109, 0, 0.021, 0.218);
      for (let i = 0; i < 4; i++)
        cylinder(mic, metal, 0, -0.051 - i * 0.047, 0, 0.022, 0.004);
      oval(mic, 0x444347, 0, 0, 0, 0.039, 0.048, 0.039);
      for (let i = -6; i <= 6; i++)
        ring(
          mic,
          metal,
          0,
          i * 0.006,
          0,
          0.04 * Math.sqrt(1 - (i / 8) ** 2),
          0.00115,
        ).rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const wire = ring(mic, metal, 0, 0, 0, 0.04, 0.0008);
        wire.scale.y = 1.18;
        wire.rotation.y = (i * Math.PI) / 12;
      }
      weld(mic);
    }

    const seed = Math.random() * 500;
    return (
      t: number,
      a: Motion,
      quiet: boolean,
      compact: boolean,
      equipped: number,
    ) => {
      const dance = robot && !quiet ? a.laser : 0;
      const sideStep = lead && !quiet ? a.sideStep : 0;
      const fire = lead && !quiet ? a.fire : 0;
      const lean =
        T.MathUtils.smoothstep(fire, 0, 0.54) *
        (1 - T.MathUtils.smoothstep(fire, 1.71, 2.2));
      const breath = breathe?.(fire) ?? 0;
      const active = lead
        ? a.seven
        : bass
          ? a.bass
          : guitar
            ? a.lead
            : pads
              ? Math.max(a.padReady, a.tap)
              : Math.max(a.kitReady, a.keyReach);
      const voice = lead ? a.seven : bass ? a.bassist : pads ? a.backing : 0;
      const micLevel = lead
        ? a.sevenMic
        : bass
          ? a.bassMic
          : pads
            ? a.backing
            : 0;
      const pulse = Math.PI * a.beat,
        groove = Math.sin(pulse + id * 0.87);
      const down = Math.cos(pulse * 2 + id * 0.56);
      const travel = (quiet ? 0.21 : 1) * (1 - 0.69 * a.bookend);
      // The robot has to stay within reach of both tiers of its fixed rig.
      const power =
        travel *
        (robot ? 0.52 : 1) *
        (0.23 + 0.52 * a.energy + 0.22 * a.drop) *
        (1 - 0.87 * lean);
      const accent = robot
        ? Math.max(...a.kitStrike)
        : pads
          ? Math.max(...a.padStrike)
          : bass
            ? a.pluck
            : guitar
              ? a.pick
              : a.strike[0];
      const bar = Math.floor(a.beat / 8);
      const style = T.MathUtils.lerp(
        phrase(seed, bar - 1),
        phrase(seed, bar),
        T.MathUtils.smoothstep(a.beat % 8, 0, 1.4),
      );
      const flourish =
        power *
        (0.53 + style * 0.78) *
        Math.pow(Math.max(0, Math.cos(pulse * 0.25 + id * 1.7)), 4);
      const jump = guitar
        ? 0.24 * flourish * a.guitarReach
        : lead
          ? 0.23 * flourish * (1 - micLevel)
          : 0;
      const stride =
        travel * (compact ? (lead ? 0.52 : instrument ? 0.59 : 1) : 1);
      const turn = dock ? approach(equipped) : 0;
      const pos = path(id, a.beat, stride);
      if (dock) pos.lerp(dock.spot, turn);
      root.position.copy(pos);
      positions[id].copy(pos);
      root.rotation.y =
        -x * 0.076 +
        dance * 0.34 * Math.sin(pulse * 0.5) +
        power * (0.26 * Math.sin(pulse * 0.25 + id) + 0.096 * groove);
      if (dock)
        root.rotation.y = T.MathUtils.lerp(
          root.rotation.y,
          dock.base.rotation.y,
          turn,
        );
      const height =
        0.9 +
        jump -
        power * (0.035 * accent + 0.045 * (1 - down) + 0.034 * active);
      // Rotate around the hips. Keep the hands relative to the moving torso,
      // except for the two stationary drum rigs.
      body.rotation.z =
        -0.14 * sideStep +
        dance * 0.145 * Math.sin(pulse * 0.5 + 0.7) +
        power * (0.135 * groove + flourish * (guitar ? 0.203 : -0.123));
      body.rotation.x =
        -0.235 * lean +
        power *
          (0.1 +
            0.066 * accent +
            0.082 * down +
            0.06 * (pads || robot ? accent : 0) -
            0.144 * micLevel);
      body.rotation.y =
        power * (0.144 * Math.sin(pulse * 0.5 + id) + 0.105 * groove);
      body.position
        .copy(vec(0, -0.9, 0).applyQuaternion(body.quaternion))
        .add(
          vec(
            0.061 * groove * power +
              0.1 * dance * Math.sin(pulse * 0.5) +
              0.055 * sideStep,
            height - 0.055 * dance * (1 - down),
            0,
          ),
        );
      if (turn) {
        body.rotation.x = T.MathUtils.lerp(body.rotation.x, 0.144, turn);
        body.rotation.y *= 1 - turn;
        body.rotation.z *= 1 - turn;
        body.position.lerp(vec(0, -0.028, -0.128), turn);
      }
      step(
        a.beat,
        stride,
        power,
        jump,
        guitar ? flourish * a.guitarReach : 0,
        turn,
        equipped,
      );
      head.rotation.x =
        -0.67 * lean +
        power *
          (0.091 +
            0.175 * down +
            0.12 * accent -
            0.17 * micLevel +
            (1 - micLevel) * 0.16 * groove);
      if (instrument) {
        const drive = power * (bass ? a.bassReach : a.guitarReach);
        const nod = Math.sin(pulse * (bass ? 1 : 2) - 0.62);
        head.rotation.x += drive * (bass ? 0.131 : 0.44) * (0.37 + style) * nod;
        head.rotation.x += drive * 0.055 * groove;
      }
      head.rotation.y =
        Math.sin(t * 1.37 + id) * 0.24 +
        (instrument ? 0.32 * active : 0) -
        0.25 * micLevel * root.rotation.y;
      head.rotation.z = (0.153 + 0.09 * style) * groove * power;
      head.rotation.y += dance * 0.41 * Math.cos(pulse * 0.5);
      head.rotation.y = T.MathUtils.lerp(head.rotation.y, 0.19, lean);
      const pose = expression(id, t, a, voice, accent, quiet);
      head.rotation.x += 0.12 * pose.y;
      head.rotation.y += 0.11 * pose.x;
      head.rotation.x = T.MathUtils.lerp(head.rotation.x, 0.41, turn);
      head.rotation.y *= 1 - turn;
      face(pose, Math.max(voice, 0.85 * breath), a.round);
      for (const swing of swings) swing(t);
      if (lead) {
        const rally = (1 - micLevel) * power;
        const near = vec(-0.052, -0.078, 0.172)
          .applyQuaternion(head.quaternion)
          .add(head.position);
        const out = vec(
          -0.427,
          1.038 + 0.106 * groove + 0.32 * flourish,
          0.292 + 0.237 * rally,
        );
        mic.position.copy(out).lerp(near, micLevel);
        mic.quaternion.setFromUnitVectors(
          vec(0, 1, 0),
          vec(
            0.12 + 0.55 * micLevel,
            0.81 - 0.39 * micLevel,
            0.13 - 0.68 * micLevel,
          ).normalize(),
        );
        const held = micDock!.transfer(body, mic, equipped);
        micRotation.copy(held.quaternion);
        arms[0](
          vec(0, -0.132, 0).applyQuaternion(micRotation).add(held.position),
          a,
          0,
          0,
          0,
          0,
          equipped,
          quiet,
        );
        const pump = 0.5 + 0.5 * Math.sin(pulse * 0.5);
        const raise = quiet ? 0 : a.handsUp;
        const horns = quiet ? 0 : a.horns * (1 - lean) * (1 - raise);
        const open = (1 - horns) * Math.max(lean, pump * power, raise);
        const reach = vec(
          0.325 + 0.083 * power * groove + 0.19 * open + 0.11 * horns,
          0.837 +
            0.061 * groove * power +
            open * (0.51 - 0.24 * lean) +
            horns * (0.94 + 0.12 * pump),
          0.185 + 0.105 * active + 0.251 * open + 0.116 * horns - 0.27 * lean,
        );
        reach.lerp(vec(0.33, 1.99, 0.19), raise);
        const joint = vec(width, 1.379, 0);
        arms[1](
          reach.sub(joint).clampLength(0, 0.65).add(joint),
          a,
          0,
          horns,
          open,
          raise,
        );
      } else {
        const hands = instrument
          ? instrument.play(t, a, quiet, equipped)
          : playDrum!.play(t, a, dance, quiet);
        if (playDrum) {
          body
            .getWorldQuaternion(stationRotation)
            .invert()
            .multiply(station.quaternion);
          hands.forEach((h) => body.worldToLocal(station.localToWorld(h)));
        }
        lasers?.(hands, a, dance);
        hands.forEach((h, i) => arms[i](h, a, dance, 0, 0, 0, equipped, quiet));
      }
    };
  });
  return (
    t: number,
    a: Motion,
    quiet: boolean,
    compact = false,
    guitar = 1,
    bass = 1,
    microphone = 1,
  ) => {
    players.forEach((fn, i) =>
      fn(
        t,
        a,
        quiet,
        compact,
        i === 1 ? guitar : i === 2 ? bass : i === 0 ? microphone : 1,
      ),
    );
    return positions;
  };
}
