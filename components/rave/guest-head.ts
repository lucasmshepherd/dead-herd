import * as T from "three";
import { group, weld, type Forms } from "./forms";
import { portrait } from "./portrait";
import { guests } from "./cast";
import type { expression } from "./expressions";

// Pixel coordinates on Guests.webp: left eye, right eye, closed lip seam.
const landmarks = [
  [104, 116, 228, 116, 245],
  [412, 111, 536, 111, 225],
  [727, 107, 848, 108, 228],
  [1044, 111, 1163, 111, 256],
  [105, 417, 224, 418, 546],
  [409, 417, 537, 417, 546],
  [728, 417, 847, 417, 536],
  [1043, 427, 1159, 427, 553],
  [106, 731, 222, 731, 876],
  [415, 734, 535, 734, 876],
  [729, 731, 850, 731, 860],
  [1043, 735, 1167, 735, 866],
  [100, 1036, 222, 1037, 1173],
  [414, 1043, 535, 1044, 1187],
  [723, 1051, 853, 1051, 1180],
  [1047, 1045, 1166, 1045, 1181],
];

export function guestHead(
  head: T.Group,
  f: Forms,
  id: number,
  led: T.Material,
) {
  const { oval, block, cylinder, cable, line, ring, metal, dark } = f;
  const g = guests[id],
    { style, skin, hair } = g;
  const fixed = group(head);
  if (id >= 16) {
    const box = style === "box";
    if (box) block(fixed, skin, 0, 0.015, 0, 0.26, 0.228, 0.195);
    else oval(fixed, skin, 0, 0.022, 0, 0.131, 0.157, 0.124);
    const visor = group(head, 0, 0.028, 0.111);
    block(visor, dark, 0, 0, 0, 0.226, 0.085, 0.044);
    const optics = group(visor);
    const n = [1, 2, 3, 5][id - 16];
    for (let j = 0; j < n; j++) {
      const x = ((j - (n - 1) / 2) * 0.15) / Math.max(1, n - 1);
      oval(optics, led, x, 0, 0.025, n === 1 ? 0.034 : 0.018, 0.023, 0.011);
      oval(optics, f.white, x, 0.006, 0.035, 0.006, 0.006, 0.003);
    }
    for (const s of [-1, 1]) {
      cylinder(fixed, metal, s * 0.127, 0.018, 0, 0.04, 0.032).rotation.z =
        Math.PI / 2;
      if (style === "fin" || box) {
        line(
          fixed,
          skin,
          [s * 0.124, 0, -0.017],
          [s * (box ? 0.148 : 0.226), box ? 0.21 : 0.25, -0.069],
          box ? 0.006 : 0.023,
        );
        oval(
          fixed,
          led,
          s * (box ? 0.148 : 0.226),
          box ? 0.21 : 0.25,
          -0.069,
          0.015,
          0.025,
          0.015,
        );
      }
      if (style === "dome" && s === 1)
        for (let j = 0; j < 3; j++)
          ring(
            fixed,
            led,
            0,
            0.098 + j * 0.032,
            0,
            0.136 - j * 0.019,
            0.004,
          ).rotation.x = Math.PI / 2;
    }
    const grille = group(head, 0, -0.067, 0.076);
    block(grille, dark, 0, 0, 0, 0.146, 0.065, 0.055);
    for (let i = -3; i <= 3; i++)
      block(
        grille,
        led,
        i * 0.018,
        0,
        0.031,
        0.007,
        0.042 - 0.005 * Math.abs(i),
        0.005,
      );
    weld(fixed);
    weld(optics);
    weld(grille);
    return (p: ReturnType<typeof expression>, voice: number) => {
      optics.scale.y = Math.max(0.05, 1 - p.lid);
      optics.position.set(0.014 * p.x, -0.013 * p.y, 0);
      visor.rotation.z = 0.18 * p.tilt;
      grille.scale.y = 0.62 + 0.42 * p.smile + 0.28 * p.brow + voice;
      grille.rotation.z = 0.08 * p.skew;
    };
  }
  oval(fixed, skin, 0, 0.009, -0.023, 0.101, 0.134, 0.093);
  for (const s of [-1, 1]) {
    oval(fixed, skin, s * 0.102, -0.006, 0, 0.016, 0.035, 0.017);
    ring(
      fixed,
      led,
      s * 0.106,
      -0.043,
      0.009,
      id === 0 ? 0.04 : 0.015,
      0.003,
    ).rotation.y = s * 0.33;
  }
  if (style !== "jaw" && style !== "shades") {
    oval(fixed, hair, 0, 0.088, -0.032, 0.115, 0.095, 0.117);
    oval(fixed, hair, 0, 0.032, -0.048, 0.111, 0.112, 0.091);
  }
  if (style === "braids" || style === "veil" || style === "ponytail") {
    for (let j = 0; j < 22; j++) {
      const x = Math.sin(j * 2.4),
        z = Math.cos(j * 2.4);
      cable(
        fixed,
        j % 7 === 0 ? led : hair,
        style === "braids" ? 0.009 : 0.012,
        [x * 0.03, 0.164, -0.03],
        [x * 0.109, 0.103, z * 0.054 - 0.035],
        [x * 0.113, 0.012, z * 0.079 - 0.046],
        [x * 0.14, -0.14, z * 0.084 - 0.058],
        [x * 0.16, -0.23 - 0.095 * Math.cos(j), z * 0.09 - 0.031],
      );
    }
    if (style === "ponytail")
      oval(fixed, hair, 0, 0.136, -0.156, 0.078, 0.127, 0.084).rotation.x = 1;
  }
  if (style === "buns" || style === "puffs") {
    for (const s of [-1, 1]) {
      const r = style === "buns" ? 0.076 : 0.103;
      oval(fixed, hair, s * 0.106, 0.134, -0.041, r, r, r);
      ring(fixed, led, s * 0.096, 0.118, -0.027, r, 0.004).rotation.x = 1.2;
    }
  }
  if (style === "curls" || style === "frost" || style === "spectacles") {
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4,
        x = Math.sin(a),
        z = Math.cos(a);
      oval(
        fixed,
        hair,
        x * 0.107,
        0.102 + Math.sin(i * 1.4) * 0.033,
        z * 0.097 - 0.028,
        0.031,
        0.046,
        0.033,
      );
    }
  }
  if (style === "cap" || style === "brim") {
    cylinder(fixed, dark, 0, 0.125, 0, 0.126, 0.092);
    oval(
      fixed,
      dark,
      0,
      0.088,
      style === "cap" ? 0.095 : 0,
      style === "cap" ? 0.115 : 0.207,
      0.01,
      0.142,
    );
    cylinder(fixed, led, 0, 0.094, 0, 0.127, 0.008);
    if (style === "cap")
      block(fixed, led, 0, 0.132, 0.126, 0.024, 0.034, 0.006).rotation.z =
        -0.35;
  }
  if (style === "turban" || style === "wrap") {
    for (let i = 0; i < 5; i++) {
      const band = oval(
        fixed,
        i === 3 ? g.coat : hair,
        0,
        0.092 + i * 0.021,
        -0.014,
        0.134 - i * 0.003,
        0.054,
        0.129 - i * 0.005,
      );
      band.rotation.z = (i % 2 ? 1 : -1) * 0.25;
    }
    oval(fixed, led, 0, 0.123, 0.115, 0.014, 0.025, 0.011);
  }
  if (style === "shades" || style === "spectacles") {
    for (const s of [-1, 1]) {
      ring(fixed, metal, s * 0.049, 0.012, 0.102, 0.038, 0.003);
      if (style === "shades")
        oval(fixed, dark, s * 0.049, 0.012, 0.102, 0.036, 0.036, 0.007);
      line(
        fixed,
        metal,
        [s * 0.085, 0.014, 0.102],
        [s * 0.107, 0.009, -0.014],
        0.003,
      );
    }
    block(fixed, metal, 0, 0.024, 0.108, 0.03, 0.005, 0.005);
  }
  if (style === "visor") {
    block(fixed, dark, 0, 0.016, 0.099, 0.205, 0.051, 0.041);
    block(fixed, led, 0, 0.019, 0.121, 0.185, 0.009, 0.006);
  }
  if (style === "crown" || style === "jaw") {
    for (let i = -3; i <= 3; i++) {
      const y = style === "jaw" ? 0.045 : 0.16 - 0.017 * Math.abs(i);
      line(
        fixed,
        i === 0 ? led : metal,
        [0.027 * i, 0.105, 0.072],
        [0.04 * i, 0.105 + y, 0.058],
        0.009,
      );
    }
  }
  const jaw =
    style === "jaw"
      ? (chin: T.Group) => {
          const mask = group(chin);
          mask.name = "Rivet jaw";
          for (const s of [-1, 1]) {
            line(
              mask,
              metal,
              [s * 0.096, -0.021, 0.02],
              [s * 0.055, -0.106, 0.089],
              0.018,
            );
            ring(mask, led, s * 0.093, -0.027, 0.041, 0.019, 0.004).rotation.y =
              s * 0.72;
            block(
              mask,
              metal,
              s * 0.044,
              -0.103,
              0.088,
              0.066,
              0.053,
              0.041,
            ).rotation.y = s * 0.45;
          }
          block(mask, 0x373a40, 0, -0.11, 0.108, 0.093, 0.048, 0.018);
          for (let i = -3; i <= 3; i++)
            block(
              mask,
              i % 2 ? metal : led,
              i * 0.012,
              -0.109,
              0.12,
              0.005,
              0.034,
              0.006,
            );
          weld(mask);
        }
      : undefined;
  weld(fixed);
  const [lx, ly, rx, ry, mouth] = landmarks[id];
  const eyes = [
    lx,
    ly,
    rx,
    ry,
    (rx - lx) * 0.259,
    id === 8 || id === 13 ? 8 : 12,
    (ry - ly) / (rx - lx),
  ];
  return portrait(head, f, 5 + id, [], { name: g.name, eyes, mouth, jaw });
}
