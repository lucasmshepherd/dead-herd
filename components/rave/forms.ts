import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];
export const vec = (...p: Point) => new T.Vector3(...p);
export type Paint = T.Material | number;
const up = vec(0, 1, 0);
export function align(o: T.Object3D, a: T.Vector3, b: T.Vector3) {
  const delta = b.clone().sub(a);
  o.position.copy(a).lerp(b, 0.5);
  o.scale.y = delta.length();
  o.quaternion.setFromUnitVectors(up, delta.normalize());
}
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}

// Stage light fades across the audience, independent of the camera. Interpolate
// depth before shading so even the long, unsegmented grid lines fade smoothly.
export function shadeDanceFloor(material: T.Material) {
  material.onBeforeCompile = (shader) => {
    const depth = "varying float vFloorZ;\n";
    shader.vertexShader =
      depth +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
       vec4 floorPosition = vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         floorPosition = instanceMatrix * floorPosition;
       #endif
       vFloorZ = (modelMatrix * floorPosition).z;`,
      );
    shader.fragmentShader =
      depth +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float spill = 1.0 - clamp((vFloorZ - 1.5) / 14.5, 0.0, 1.0);
       outgoingLight *= mix(0.035, 1.0, spill * spill);
       #include <opaque_fragment>`,
      );
  };
}

// Batch rigid decorations within one moving part.
export function weld(g: T.Group) {
  const buckets = new Map<T.Material, T.BufferGeometry[]>();
  g.updateWorldMatrix(true, true);
  const inverse = g.matrixWorld.clone().invert();
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const geo = o.geometry
      .clone()
      .applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    if (!geo.index)
      geo.setIndex(
        Array.from({ length: geo.attributes.position.count }, (_, i) => i),
      );
    const batch = buckets.get(o.material) ?? [];
    batch.push(geo);
    buckets.set(o.material, batch);
  });
  g.clear();
  for (const [m, parts] of buckets)
    g.add(new T.Mesh(mergeGeometries(parts), m));
  return g;
}

export function forms() {
  const materials = new Map<number, T.Material>();
  const cube = new T.BoxGeometry(),
    orb = new T.SphereGeometry(1, 16, 12),
    rod = new T.CylinderGeometry(1, 1, 1, 16);
  const grain = weave();
  const metal = fabric(0xb9ae9e);
  metal.specular.setHex(0xd1c4b7);
  metal.shininess = 38;
  const dark = 0x111115;
  const maps = new Map<string, T.Texture>();
  const panels = new Map<string, T.Texture[]>();
  function texture(name: string) {
    const cached = maps.get(name);
    if (cached) return cached;
    const map = new T.TextureLoader().load("/images/" + name, () => {
      for (const panel of panels.get(name) ?? []) panel.needsUpdate = true;
      panels.delete(name);
    });
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    maps.set(name, map);
    return map;
  }
  // Sample a panel of the wardrobe photograph with a separate fine grain bump.
  function panel(
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    color = 0xffffff,
  ) {
    // clone() requests an upload even while the image is still loading.
    // Share the source, but keep each crop's UVs and upload timing separate.
    const path = "band/" + name + ".png";
    const photo = texture(path);
    const map = new T.Texture();
    map.source = photo.source;
    map.colorSpace = photo.colorSpace;
    map.anisotropy = photo.anisotropy;
    if (map.image) map.needsUpdate = true;
    else {
      const pending = panels.get(path) ?? [];
      pending.push(map);
      panels.set(path, pending);
    }
    map.repeat.set(w / 556, h / 695);
    map.offset.set(x / 556, 1 - (y + h) / 695);
    const material = fabric(color);
    material.map = map;
    material.emissiveMap = map;
    material.emissive.setHex(0x584d45);
    return material;
  }
  // Project the front of the coat over the curved torso. Wrap each half back
  // to the centre seam behind the performer so no background leaks in.
  function coat(
    p: T.Group,
    name: string,
    width: number,
    top: number,
    bottom: number,
    cx: number,
    half: number,
  ) {
    const mat = panel(name, cx - half, top, 2 * half, bottom - top);
    const o = shape(
      p,
      mat,
      [0.968, 0.174, 0.119],
      [1, 0.182, 0.126],
      [1.025, 0.166, 0.113],
      [1.093, 0.152, 0.098],
      [1.207, width * 0.83, 0.124],
      [1.29, width * 0.94, 0.145],
      [1.412, width, 0.11],
      [1.453, width * 0.86, 0.086],
      [1.49, 0.068, 0.067],
    );
    const uv = o.geometry.attributes.uv,
      pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      uv.setXY(
        i,
        0.5 + 0.499 * Math.sin(uv.getX(i) * 2 * Math.PI),
        (pos.getY(i) - 0.968) / 0.522,
      );
    return o;
  }
  function lit(color: number) {
    return new T.MeshBasicMaterial({ color });
  }
  const orange = lit(0xff5519),
    white = lit(0xfff6da);
  function weave() {
    const n = 256;
    const values = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      const x = i % n,
        y = Math.floor(i / n);
      const twill = ((x + y * 2) % 6 < 3 ? 1 : -1) * 17;
      const fade =
        35 *
        Math.cos(x * 0.07 + Math.sin(y * 0.05)) *
        Math.sin(y * 0.17 + x * 0.08);
      const pit = Math.random() < 0.042 ? -102 : 0;
      values.fill(
        Math.max(
          0,
          Math.min(255, 157 + Math.random() * 83 + twill + fade + pit),
        ),
        i * 4,
        i * 4 + 3,
      );
      values[i * 4 + 3] = 255;
    }
    const map = new T.DataTexture(values, n, n);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(3, 1.6);
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }
  function fabric(color: number) {
    return new T.MeshPhongMaterial({
      color,
      map: grain,
      specular: 0x19171c,
      shininess: 9,
      bumpMap: grain,
      bumpScale: 0.007,
    });
  }
  function mesh(
    p: T.Object3D,
    m: Paint,
    geo: T.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
  ) {
    if (typeof m === "number") {
      if (!materials.has(m)) materials.set(m, fabric(m));
      m = materials.get(m)!;
    }
    const o = new T.Mesh(geo, m);
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function block(
    p: T.Object3D,
    m: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = mesh(p, m, cube, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function oval(
    p: T.Object3D,
    m: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = mesh(p, m, orb, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function cylinder(
    p: T.Object3D,
    m: Paint,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    const o = mesh(p, m, rod, x, y, z);
    o.scale.set(r, h, r);
    return o;
  }
  function line(p: T.Object3D, m: Paint, a: Point, b: Point, r: number) {
    const o = cylinder(p, m, 0, 0, 0, r, 1);
    align(o, vec(...a), vec(...b));
    return o;
  }
  function cable(p: T.Object3D, m: Paint, r: number, ...points: Point[]) {
    return mesh(
      p,
      m,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((a) => vec(...a))),
        points.length * 4,
        r,
        6,
        false,
      ),
    );
  }
  function ring(
    p: T.Object3D,
    m: Paint,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
  ) {
    return mesh(p, m, new T.TorusGeometry(r, t, 6, 40), x, y, z);
  }
  // Elliptical cross sections, from bottom to top.
  function shape(
    p: T.Object3D,
    m: Paint,
    ...rows: [number, number, number, number?][]
  ) {
    const geo = new T.LatheGeometry(
      rows.map(([y, w]) => new T.Vector2(w, y)),
      24,
    );
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [, w, d, z = 0] = rows[i % rows.length];
      pos.setZ(i, (pos.getZ(i) * d) / (w || 1) + z);
    }
    geo.computeVertexNormals();
    return mesh(p, m, geo);
  }
  return {
    mesh,
    shape,
    block,
    oval,
    cylinder,
    line,
    cable,
    ring,
    metal,
    dark,
    lit,
    orange,
    white,
    texture,
    fabric,
    coat,
    panel,
  };
}
export type Forms = ReturnType<typeof forms>;
