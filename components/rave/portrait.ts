import * as T from "three";
import { group, weld, type Forms } from "./forms";
import { pendulum } from "./movement";
import { animateEyes, type expression } from "./expressions";

// Model the forehead, sockets, cheeks, nose, lips and jaw in cross sections.
export function portrait(
  head: T.Group,
  f: Forms,
  id: number,
  swings: Array<(time: number) => void>,
  guest?: {
    eyes: number[];
    mouth: number;
    name: string;
    jaw?: (chin: T.Group) => void;
  },
) {
  const { oval, cable, mesh, metal, texture, ring } = f;
  const lead = id === 0,
    guitar = id === 1,
    bass = id === 2,
    pads = id === 3;
  const singing = !!guest || lead || bass || pads;
  if (!guest) {
    const hair = group(head);
    const base = bass ? 0x784638 : pads ? 0x988c83 : 0x100e13;
    oval(hair, base, 0, 0.037, -0.022, 0.106, 0.128, 0.111);
    oval(
      hair,
      pads ? 0x855142 : 0x976b60,
      0,
      -0.046,
      -0.012,
      0.083,
      0.074,
      0.082,
    );
    if (!bass) oval(hair, base, 0, 0.114, -0.002, 0.101, 0.054, 0.102);
    if (pads) oval(hair, 0xb7b1a5, 0, 0.112, -0.095, 0.078, 0.07, 0.085);
    for (let i = 0; !bass && i < 235; i++) {
      const angle = i * 2.4,
        x = Math.sin(angle),
        z = Math.cos(angle),
        variation = Math.random();
      if (guitar && z > 0.51) continue;
      const color = pads
        ? [0xe1d7c8, 0x989395, 0xc7c1b6][i % 3]
        : lead && x > 0.73 && z > 0.33
          ? 0xb5afb2
          : [0x121014, 0x211d20, 0x08080b][i % 3];
      const fringe = z > 0.51;
      if (guitar) {
        cable(
          hair,
          color,
          0.001 + variation * 0.003,
          [x * 0.04, 0.157, -0.01],
          [x * 0.119, 0.097, z * 0.133],
          [x * 0.132, 0.02, z * 0.136],
          [x * 0.12, -0.074, z * 0.121],
          [
            x * (0.14 + variation * 0.025),
            -0.161 - variation * 0.084,
            z * 0.13,
          ],
        );
        continue;
      }
      const strand =
        pads && z > 0.03
          ? cable(
              hair,
              color,
              0.0007 + variation * 0.002,
              [x * 0.105, 0.052 + z * 0.042, z * 0.088],
              [x * 0.127, 0.109 + variation * 0.026, z * 0.091],
              [
                x * 0.092 + 0.021 * variation,
                0.168 + variation * 0.027,
                z * 0.02 - 0.027,
              ],
              [x * 0.072, 0.13 + variation * 0.04, -0.121],
            )
          : cable(
              hair,
              color,
              0.00065 + variation * 0.0027,
              [x * 0.024, 0.151 + variation * 0.02, z * 0.025 - 0.025],
              [x * 0.087, 0.128 + variation * 0.025, z * 0.085 - 0.013],
              [x * 0.107, 0.081 + variation * 0.02, z * 0.116 - 0.014],
              [
                x * (0.105 + variation * 0.017),
                pads
                  ? 0.02 + variation * 0.07
                  : fringe
                    ? 0.043 + variation * 0.031
                    : -0.17 - variation * 0.115,
                z * 0.119 - (pads ? 0.078 : fringe ? 0.012 : 0.024),
              ],
            );
      const points = strand.geometry.attributes.position;
      const center = new T.Vector3(),
        p = new T.Vector3();
      for (let k = 0; k < points.count; k += 7) {
        center.setScalar(0);
        for (let j = k; j < k + 7; j++)
          center.add(p.fromBufferAttribute(points, j));
        center.divideScalar(7);
        for (let j = k; j < k + 7; j++) {
          p.fromBufferAttribute(points, j).lerp(
            center,
            Math.pow(k / (points.count - 7), 4),
          );
          points.setXYZ(j, p.x, p.y, p.z);
        }
      }
    }
    for (const s of [-1, 1]) {
      const skin = bass ? 0x804536 : pads ? 0xa86754 : 0xc18d7a;
      oval(
        hair,
        skin,
        0.098 * s,
        bass ? 0 : -0.007,
        0,
        0.016,
        bass ? 0.03 : 0.034,
        0.016,
      );
      if (bass) {
        // Stretch the lobe around an open tunnel with flared metal edges.
        const lobe = group(hair, s * 0.107, -0.041, 0.006);
        lobe.rotation.y = s * 0.91;
        ring(lobe, skin, 0, 0, 0, 0.015, 0.005);
        ring(lobe, f.dark, 0, 0, 0, 0.0115, 0.0058);
        for (const z of [-0.005, 0.005])
          ring(lobe, f.lit(0x48ffde), 0, 0, z, 0.013, 0.0026);
      } else if (pads) {
        oval(
          hair,
          f.lit(0xff549e),
          s * 0.108,
          -0.028,
          0.01,
          0.006,
          0.006,
          0.006,
        );
      }
      if (!lead) continue;
      const hook = group(head, s * 0.108, -0.03, 0.011);
      ring(hook, f.lit(0xff8934), 0, -0.014, 0, 0.016, 0.0023).rotation.y =
        s * 0.38;
      swings.push(pendulum(hook, s > 0 ? 13 : 18, 0.52));
      if (s < 0) continue;
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 174;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#467ad7";
      ctx.beginPath();
      ctx.moveTo(0, 174);
      ctx.lineTo(0, 62);
      ctx.lineTo(47, 0);
      ctx.lineTo(81, 0);
      ctx.lineTo(128, 62);
      ctx.lineTo(128, 174);
      ctx.fill();
      ctx.fillStyle = "#150f0b";
      ctx.font = "900 68px Arial";
      ctx.fillText("007", 6, 140);
      ctx.beginPath();
      ctx.arc(64, 22, 8, 0, Math.PI * 2);
      ctx.fill();
      const tag = new T.CanvasTexture(canvas);
      tag.colorSpace = T.SRGBColorSpace;
      mesh(
        hook,
        new T.MeshBasicMaterial({
          map: tag,
          alphaTest: 0.5,
          side: T.DoubleSide,
        }),
        new T.PlaneGeometry(0.042, 0.057),
        0.003,
        -0.051,
        0.002,
      ).rotation.y = 0.17;
    }

    if (bass) {
      // A small hoop wraps the wing of one nostril. Tilt the plane outward
      // along the surface normal and bury the back half in the nose.
      const hoop = ring(head, metal, -0.015, -0.036, 0.105, 0.0054, 0.00095);
      hoop.name = "Bassist nostril hoop";
      hoop.rotation.set(0.32, 0.79, 0);
    }
    if (bass || pads) {
      oval(hair, 0x201c1d, -0.103, 0.009, 0, 0.023, 0.035, 0.029);
      cable(
        hair,
        0x242022,
        0.0038,
        [-0.11, 0, 0.008],
        [-0.116, -0.042, 0.05],
        [-0.078, -0.063, 0.123],
        [-0.048, -0.062, 0.139],
      );
      oval(hair, 0x191518, -0.047, -0.062, 0.139, 0.016, 0.012, 0.012);
    }
    weld(hair);
  }
  const geo = new T.BufferGeometry();
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    jaw: number[] = [],
    lift: number[] = [],
    arch: number[] = [],
    smile: number[] = [],
    smirk: number[] = [];
  const cols = guest ? 48 : 80,
    rows = guest ? 52 : 88,
    split = rows / 4,
    half = Math.round(cols * 0.1625);
  const widths = [
    0.015, 0.054, 0.072, 0.084, 0.092, 0.097, 0.1, 0.101, 0.101, 0.097, 0.091,
    0.072,
  ];
  const gauss = (x: number, w: number) => Math.exp((-x * x) / (w * w));
  const hinge = 0.254;
  const pivot = new T.Vector3(0, -0.022, 0.009),
    axis = new T.Vector3(1, 0, 0);
  // The oral seam is an actual opening in the face. Duplicated edge loops
  // belong to different sides of the hinge; no teeth are painted on the jaw.
  for (let j = 0; j <= rows + 1; j++) {
    const lower = j <= split;
    const row = lower ? j : j - 1;
    const y = (row / rows) * 0.24 - 0.12;
    const r = (row / rows) * 11,
      k = Math.min(10, Math.floor(r));
    const w = T.MathUtils.lerp(widths[k], widths[k + 1], r - k);
    for (let i = 0; i <= cols; i++) {
      const a = (i / cols - 0.5) * Math.PI * 1.1,
        x = w * Math.sin(a),
        ax = Math.abs(x);
      const nose =
        gauss(x, 0.014) *
          (0.021 * gauss(y + 0.028, 0.019) + 0.011 * gauss(y, 0.036)) +
        (bass ? 0.005 * gauss(ax - 0.016, 0.007) * gauss(y + 0.032, 0.007) : 0);
      const eye = gauss(ax - 0.043, 0.023);
      const lip = gauss(x, 0.039) * gauss(y + 0.06, 0.02);
      const z =
        (0.097 - 0.014 * gauss(y + 0.12, 0.011)) * Math.cos(a) +
        nose +
        0.005 * lip +
        eye *
          (0.005 * gauss(y + 0.018, 0.018) -
            0.009 * gauss(y - 0.012, 0.013) +
            0.006 * gauss(y - 0.033, 0.012));
      const chin = y + 0.014 * Math.exp(-j / 6) * Math.sin(a) ** 2;
      vertices.push(x, chin, z);
      let u, v;
      if (guest) {
        // Map this tile by its measured eyes and closed lip seam.
        const [lx, ly, rx, ry] = guest.eyes;
        const cx = (lx + rx) / 2,
          cy = (ly + ry) / 2;
        const up = y + 0.06;
        const top = Math.floor(cy / 313.5) * 313.5;
        const dx = (x * (rx - lx)) / 0.086;
        u =
          T.MathUtils.clamp(
            cx + dx,
            Math.floor(cx / 313.5) * 313.5 + 4,
            Math.floor(cx / 313.5) * 313.5 + 309,
          ) / 1254;
        v = T.MathUtils.clamp(
          guest.mouth -
            up *
              (up < 0
                ? (top + 308 - guest.mouth) / 0.06
                : up < 0.072
                  ? (guest.mouth - cy) / 0.072
                  : 0) +
            ((ry - ly) * dx) / (rx - lx),
          top + 4,
          top + 309,
        );
        if (up >= 0.072)
          v =
            cy -
            ((up - 0.072) * (cy - top - 4)) / 0.108 +
            ((ry - ly) * dx) / (rx - lx);
        v = Math.max(top + 3, v) / 1254;
      } else if (lead || pads) {
        // The closed lip line sits on the shared edge of the two jaw loops.
        const mouthY = lead ? 689 : 639;
        const eyeY = lead ? 378 : 345;
        const vertical = y + 0.06;
        u = ((lead ? 461 : 1344) + x * (lead ? 3390 : 3090)) / 1774;
        v =
          (mouthY -
            vertical * (vertical < 0 ? 2660 : (mouthY - eyeY) / 0.072)) /
          887;
      } else {
        // Undo the roll and foreshortening in the overhead portraits.
        u =
          ((bass ? 253 : 238) +
            x * (bass ? 383 : 466) -
            y * (bass ? 131 : 89)) /
          556;
        v =
          ((bass ? 156 : 128) -
            y * (bass ? 527 : 663) -
            x * (bass ? 116 : 72)) /
          695;
      }
      uv.push(u, 1 - v);
      const p = new T.Vector3(x, chin, z);
      if (singing && lower) {
        const side = 1 - T.MathUtils.smoothstep(ax, 0.012, 0.039);
        const weight = T.MathUtils.lerp(
          side,
          1,
          T.MathUtils.smoothstep(-y, 0.06, 0.115),
        );
        p.sub(pivot)
          .applyAxisAngle(axis, weight * hinge)
          .add(pivot);
      }
      jaw.push(p.x, p.y, p.z);
      const brow =
        gauss(ax - 0.041, 0.031) *
        gauss(y - (lead || guitar ? 0.023 : 0.031), 0.013);
      const cheek = gauss(ax - 0.046, 0.023) * gauss(y + 0.024, 0.021);
      const corner = gauss(ax - 0.032, 0.017) * gauss(y + 0.06, 0.019);
      const side = Math.sign(x);
      lift.push(x, chin + 0.006 * brow, z + 0.001 * brow);
      arch.push(x, chin + 0.005 * brow * ((ax - 0.04) / 0.019), z);
      smile.push(
        x + side * 0.003 * corner,
        chin + 0.006 * corner + 0.003 * cheek,
        z + 0.003 * cheek,
      );
      smirk.push(x, chin + side * (0.004 * corner + 0.004 * brow), z);
      const opening =
        singing && j === split + 1 && Math.abs(i - 0.5 - cols / 2) < half;
      if (i && j && !opening) {
        const n = j * (cols + 1) + i;
        indices.push(n - cols - 2, n - cols - 1, n, n - cols - 2, n, n - 1);
      }
    }
  }
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.morphAttributes.position = [jaw, lift, arch, smile, smirk].map(
    (values) => new T.Float32BufferAttribute(values, 3),
  );
  geo.computeVertexNormals();
  const map = texture(
    guest
      ? "band/Guests.webp"
      : pads || lead
        ? "band/Faces.webp"
        : bass
          ? "band/Bassist-portrait.png"
          : "band/Guitarist-portrait.png",
  );
  const face = mesh(
    head,
    new T.MeshPhongMaterial({
      map,
      color: 0xffffff,
      emissiveMap: map,
      emissive: lead ? 0x594337 : 0x826e62,
      specular: 0x171518,
    }),
    geo,
  );
  face.name =
    (guest?.name ?? ["Seven", "Guitarist", "Bassist", "Drummer"][id]) + " face";
  const look = animateEyes(
    face.material as T.MeshPhongMaterial,
    id,
    guest?.eyes,
  );
  function poseFace(pose: ReturnType<typeof expression>) {
    look(pose);
    const weights = face.morphTargetInfluences!;
    weights[1] = pose.brow;
    weights[2] = pose.tilt;
    weights[3] = pose.smile;
    weights[4] = pose.skew;
  }
  if (!singing) return poseFace;
  const lower = group(head, ...pivot.toArray()),
    chin = group(lower, 0, -pivot.y, -pivot.z);
  guest?.jaw?.(chin);
  // Build the inside of the mouth directly between the moving edge loops.
  // The enamel and tongue recede with the opening, including at the corners.
  const cavity = new T.BufferGeometry();
  const strips = [0, 0.11, 0.29, 0.32, 0.7, 0.9, 1];
  const points = new T.BufferAttribute(
    new Float32Array((half * 2 + 1) * strips.length * 3),
    3,
  );
  const colors: number[] = [],
    triangles: number[] = [];
  for (let i = 0; i <= half * 2; i++) {
    for (let j = 0; j < strips.length; j++) {
      const n = i * strips.length + j;
      const enamel = (j === 1 || j === 2) && Math.abs(i - half) < 0.7 * half;
      const shade = new T.Color(
        enamel ? (i % 3 ? 0xe6d4bf : 0xc8b49d) : j === 5 ? 0x87323a : 0x230b12,
      );
      colors.push(shade.r, shade.g, shade.b);
      if (i && j) {
        const a = n - strips.length;
        triangles.push(a - 1, a, n, a - 1, n, n - 1);
      }
    }
  }
  cavity.setAttribute("position", points);
  cavity.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  cavity.setIndex(triangles);
  const inside = mesh(
    head,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    cavity,
  );
  inside.frustumCulled = false;
  const top = new T.Vector3(),
    bottom = new T.Vector3(),
    pt = new T.Vector3();
  if (bass) {
    const beard = group(chin);
    oval(beard, 0x393331, 0, -0.126, 0.059, 0.071, 0.069, 0.039);
    for (let i = 0; i < 120; i++) {
      const x = (Math.random() - 0.5) * 0.134,
        h = Math.random() * 0.061;
      cable(
        beard,
        [0x322825, 0x605752, 0x99918b, 0x4b403a][i % 4],
        0.0027,
        [x, -0.071, 0.089 - x * x * 10],
        [x * 0.98, -0.113, 0.108 - x * x * 8],
        [x * 0.84, -0.152, 0.107 - x * x * 6],
        [x * 0.61, -0.17 - h, 0.081 + h * 0.39],
      );
    }
    weld(beard);
  }
  return (pose: ReturnType<typeof expression>, open: number, round: number) => {
    poseFace(pose);
    const amount = Math.min(1, open * (1.09 - round * 0.15));
    face.morphTargetInfluences![0] = amount;
    lower.rotation.x = amount * hinge;
    inside.visible = amount > 0;
    if (!inside.visible) return;
    for (let i = 0; i <= half * 2; i++) {
      const offset = split * (cols + 1) + cols / 2 - half + i;
      face.getVertexPosition(offset + cols + 1, top);
      face.getVertexPosition(offset, bottom);
      for (let j = 0; j < strips.length; j++) {
        const t = strips[j];
        pt.lerpVectors(top, bottom, t);
        pt.z -=
          Math.sin(Math.PI * t) * (top.y - bottom.y) * (j === 4 ? 0.49 : 0.17);
        points.setXYZ(i * strips.length + j, pt.x, pt.y, pt.z);
      }
    }
    points.needsUpdate = true;
  };
}
