import * as T from "three";
import { group, shadeDanceFloor, vec, weld, type Forms } from "./forms";
import { venueSmoke } from "./smoke";
import { marks } from "./movement";
import type { Motion } from "./score";

const vertexShader = `
 varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const screenShader = `
 varying vec2 v;
 uniform float time,hit,level,dream,laugh,bookend;
 uniform vec3 hue;
 float hash(vec2 p){return fract(sin(dot(p,vec2(43.2,103.7)))*4783.16);}
 void main(){
    vec2 p=(v-.5)*vec2(3.2,2.);
    p.y-=.16*laugh;
    float angle=atan(p.y,p.x);
    float radius=length(p);
    float ripples=sin(angle*12.+time*2.)*.042+sin(angle*6.-time)*.055;
    float r=radius+ripples*dream;
    float grain=hash(floor(p*280.));
    float rays=hash(vec2(floor(angle*143.),1.))*.6+.4;
    float edge=.654+hit*.025+level*.04;
    float d=abs(r-edge);
    float energy=.016/(.009+d)+.4*exp(-d*6.)+max(0.,.1+r-edge)*rays*exp(-d*2.);
    float ring=pow(max(0.,cos((r-edge)*52.-time*(1.6+dream*6.))),24.);
    energy+=ring*(.09+dream*.82)*smoothstep(.3,.64,r);
    energy+=smoothstep(edge,edge+.02,r)*rays*exp(-d*3.)*(.72+hit);
    vec3 c=hue*energy*(.74+grain*.32);
    c+=vec3(1.,.82,.58)*(1.-smoothstep(.001,.015,d))*.89;
    c+=vec3(.08,.045,.06)*grain+dream*vec3(.33,.12,.68)*ring;
    // The counting sections shrink the halo to a cold, breathing eclipse.
    float iris=.41+.067*sin(time*1.75)+.08*level;
    c=mix(c,vec3(.29,.48,.87)*(.01/(.013+abs(radius-iris))+
      .23*exp(-6.*abs(radius-iris))*(.5+rays)),bookend);
    if(laugh>0.){
      // A pinched pair of eyes and a toothy, pulsing laugh inside the halo.
      float pulse=.5+.5*sin(time*26.+sin(time*9.));
      vec2 q=vec2(abs(p.x),p.y-.03*pulse);
      float eye=abs(q.y-.14+.76*abs(q.x-.24));
      float eyes=(1.-smoothstep(.022,.038,eye))*(1.-smoothstep(.35,.39,q.x))*smoothstep(.09,.12,q.x);
      float u=q.x/.43;
      float lip=-.16+.14*u*u;
      float depth=(lip-q.y)/max(.01,(1.-u*u)*(.18+.16*pulse));
      float mouth=(1.-smoothstep(.98,1.,u))*smoothstep(-.02,.01,depth)*(1.-smoothstep(.98,1.01,depth));
      float teeth=(1.-smoothstep(.23,.26,depth))*smoothstep(.035,.09,abs(fract(q.x*13.)-.5));
      vec3 ink=vec3(1.,.83,.57);
      c*=.34+.66*smoothstep(.55,.65,radius);
      c+=ink*eyes+vec3(.87,.21,.04)*exp(-eye*34.)*(1.-smoothstep(.34,.44,q.x));
      c=mix(c,ink*teeth+vec3(.91,.13,.05)*smoothstep(.66,.85,depth),mouth);
      float rim=min(abs(depth),abs(depth-1.));
      c+=vec3(1.,.31,.08)*(1.-smoothstep(.015,.08,rim))*(1.-smoothstep(.95,1.,u));
      c+=ink*(1.-smoothstep(.006,.016,abs(radius-.61)))*.82;
    }
    c*=.77+.23*smoothstep(.05,.4,fract(v.y*260.));
    c*=1.-smoothstep(.82,1.,abs(p.x)/1.6);
    gl_FragColor=vec4(c*(1.-.78*bookend),1.);
 }`;
const floorShader = `
 varying vec2 v;
 uniform float time,hit,level,dream,bookend;
 uniform vec3 hue;
 float hash(vec2 p){return fract(sin(dot(p,vec2(37.1,71.1)))*8537.73);}
 void main(){
   vec2 p=(v-.5)*vec2(14.,7.);
   float grit=hash(floor(p*vec2(63.,620.)));
   float x=p.x+grit*.221;
   float stripe=pow(.5+.5*cos(x*3.8),7.);
   float wash=.06+stripe*.185+(.42+.19*hit)*exp(-abs(x)*.92);
   wash*=.35+grit*.7;
   vec3 col=hue*wash+vec3(.08,.09,.12)*grit;
   vec2 tiles=fract(p*vec2(.85,1.64));
   col*=.5+.5*step(.009,min(tiles.x,tiles.y));
   gl_FragColor=vec4(col*(1.-.91*bookend),1.);
 }`;

export function venue(scene: T.Scene, f: Forms) {
  const {
    mesh,
    line,
    block,
    ring,
    oval,
    cylinder,
    dark,
    metal,
    texture,
    white,
  } = f;
  scene.background = new T.Color(0x09060e);
  const fog = new T.FogExp2(0x130c19, 0.047);
  scene.fog = fog;
  const smoke = venueSmoke(scene);
  const steel = group(scene);
  const cones = group(scene);
  cones.name = "Midrange domes";
  const tint = new T.Color(0xff4514),
    ice = new T.Color(0x70bbff);
  const neon = f.lit(0xff6221);
  const uniforms = {
    time: { value: 0 },
    level: { value: 0 },
    hit: { value: 0 },
    dream: { value: 0 },
    laugh: { value: 0 },
    bookend: { value: 0 },
    hue: { value: new T.Vector3(1, 0.27, 0.07) },
  };
  const wall = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: screenShader,
    uniforms,
  });
  mesh(scene, wall, new T.PlaneGeometry(12, 7.5), 0, 3.02, -5.56);
  const brand = new T.MeshBasicMaterial({
    map: texture("wordmark.webp"),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  mesh(scene, brand, new T.PlaneGeometry(5.37, 1.79), 0, 3.3, -5.48);
  const floor = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: floorShader,
    uniforms,
  });
  mesh(scene, floor, new T.PlaneGeometry(14, 7), 0, -0.002, -2.11).rotation.x =
    -Math.PI / 2;
  block(steel, dark, 0, -0.579, -2.11, 14, 1.14, 7);
  block(steel, neon, 0, -0.067, 1.406, 13.96, 0.045, 0.012);
  block(steel, neon, 0, -0.87, 1.405, 13.96, 0.016, 0.016);
  const danceFloor = f.fabric(0x17151c);
  shadeDanceFloor(danceFloor);
  shadeDanceFloor(neon);
  block(steel, danceFloor, 0, -1.15, 6, 35, 0.117, 30);
  for (let i = -8; i <= 8; i++)
    block(steel, neon, i * 1.36, -1.083, 10, 0.014, 0.01, 17);
  for (let i = 0; i < 9; i++)
    block(steel, neon, 0, -1.084, i * 2.1 + 1.81, 23, 0.008, 0.015);
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [loc, alpha] of [
    [0, 1],
    [0.055, 0.96],
    [0.135, 0.49],
    [0.34, 0.175],
    [0.7, 0.036],
    [1, 0],
  ])
    gradient.addColorStop(loc, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(glowCanvas);
  const halo = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const frost = halo.clone();
  frost.color.copy(ice);
  function flare(x: number, y: number, z: number, size: number, cold = false) {
    const light = new T.Sprite(cold ? frost : halo);
    scene.add(light);
    light.position.set(x, y, z);
    light.scale.set(size, size, 1);
  }
  const shadows = marks.map(([x, y, z]) => {
    const shadow = new T.MeshBasicMaterial({
      map: glow,
      color: 0,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
    const plane = mesh(
      scene,
      shadow,
      new T.PlaneGeometry(2.5, 1.72),
      x,
      y + 0.004,
      z,
    );
    plane.rotation.x = -Math.PI / 2;
    return plane;
  });
  for (const s of [-1, 1]) {
    const x = s * 1.56;
    block(steel, 0x151419, x, 0.233, -3.04, 2.57, 0.49, 2.25);
    block(steel, neon, x, 0.42, -1.909, 2.56, 0.027, 0.015);
    for (let j = 0; j < 11; j++)
      block(
        steel,
        metal,
        x + (j - 5) * 0.214,
        0.218,
        -1.91,
        0.014,
        0.335,
        0.01,
      ).rotation.z = j % 2 ? 0.56 : -0.56;
    for (const z of [-4.9, 1, 6, 11, 16]) {
      const tx = s * (z < 0 ? 5.8 : 8.55);
      for (const d of [-1, 1])
        block(steel, 0x393643, tx + d * 0.207, 3, z, 0.069, 8, 0.069);
      for (let j = 0; j < 16; j++)
        block(
          steel,
          0x393643,
          tx,
          j * 0.5 - 0.78,
          z,
          0.042,
          0.65,
          0.043,
        ).rotation.z = j % 2 ? 0.709 : -0.709;
      block(steel, neon, tx - s * 0.25, 3, z, 0.03, 7.2, 0.03);
      if (z > 0) {
        block(steel, neon, 0, 6.83, z, 17, 0.032, 0.034);
        for (let i = 0; i < 6; i++)
          flare(tx, 1 + i * 0.9, z, 1.67, i % 3 === 0);
      }
    }
    for (let i = 0; i < 7; i++) {
      const sx = s * (4.45 + i * 0.37);
      block(steel, 0x19151c, sx, 2.56, -5, 0.327, 6.35, 0.11);
      for (let j = 0; j < 12; j++)
        block(
          steel,
          (i + j) % 7 ? neon : white,
          sx,
          0.36 + j * 0.453,
          -4.926,
          0.069,
          0.355,
          0.038,
        );
    }
    for (let i = 0; i < 4; i++) {
      const cabinet = group(steel, 5.177 * s, 0.479 + i * 0.979, -1.234);
      block(cabinet, 0x16151a, 0, 0, 0, 1.016, 0.949, 0.624);
      for (const d of [-1, 1])
        for (const k of [-1, 1]) {
          oval(
            cabinet,
            0x07070a,
            d * 0.235,
            k * 0.218,
            0.309,
            0.196,
            0.196,
            0.041,
          );
          ring(cabinet, 0x49434b, d * 0.235, k * 0.218, 0.33, 0.193, 0.012);
          // Weld the moving dust caps independently from the rigid cabinets.
          const dome = group(
            cones,
            5.177 * s + d * 0.235,
            0.479 + i * 0.979 + k * 0.218,
            -1.234 + 0.344,
          );
          oval(dome, 0x383741, 0, 0, 0, 0.086, 0.086, 0.036);
          ring(dome, 0x665956, 0, 0, 0.009, 0.082, 0.004);
        }
    }
    for (const x of [1.14, 3.91]) {
      const monitor = group(steel, x * s, 0.137, 0.89);
      monitor.rotation.x = 0.4;
      block(monitor, dark, 0, 0, 0, 0.76, 0.317, 0.482);
      for (let i = -10; i <= 10; i++)
        block(monitor, 0x37323d, i * 0.034, 0, 0.245, 0.015, 0.25, 0.008);
    }
    for (let i = 0; i < 9; i++) {
      const x = s * (0.53 + i * 0.71);
      block(steel, metal, x, 5.83, -3.55, 0.34, 0.26, 0.29);
      cylinder(steel, dark, x, 5.597, -3.55, 0.168, 0.31);
      oval(steel, white, x, 5.433, -3.53, 0.127, 0.049, 0.127);
      flare(x, 5.37, -3.52, 2.46, i % 3 === 1);
      flare(x, 0.063, 1.421, 1.022);
    }
    for (const z of [-3.37, -3.73])
      block(steel, 0x312d3a, 0, 6, z, 14, 0.072, 0.064);
    for (const x of [1, 2.44, 3.65, 4.22]) {
      oval(steel, white, x * s, 0.355, -3.93, 0.099, 0.099, 0.099);
      flare(x * s, 0.362, -3.81, 3.6, x === 2.44);
    }
  }
  weld(steel);
  weld(cones);
  const hemi = new T.HemisphereLight(0xffebe2, 0x765c8e, 1.24);
  const key = new T.DirectionalLight(0xffe9da, 2.03);
  key.position.set(-3, 6, 4);
  const back = new T.DirectionalLight(0xff5a26, 3.6);
  back.position.set(1.2, 2.1, -4);
  const fill = new T.DirectionalLight(0x7fbaff, 1.6);
  fill.position.set(4, 2, -1);
  scene.add(hemi, key, back, fill);
  const beams = Array.from({ length: 28 }, (_, i) => {
    const sign = i % 2 ? 1 : -1,
      j = Math.floor(i / 2),
      laser = j >= 8;
    const origin = vec(
      sign * (laser ? 4.33 : 0.52 + j * 0.71),
      laser ? 0.5 : 5.416,
      laser ? -3.9 : -3.54,
    );
    const material = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { color: { value: new T.Color() }, power: { value: 0.7 } },
      vertexShader,
      fragmentShader: `
      varying vec2 v;
      uniform vec3 color;
      uniform float power;
      void main(){
        float d=(v.x-.5)*2.;
        float w=mix(.092,1.,v.y);
        float beam=exp(-3.*d*d/(w*w));
        gl_FragColor=vec4(color,power*beam*pow(1.-v.y,1.48));
      }`,
    });
    const ray = mesh(scene, material, new T.PlaneGeometry(1, 1));
    const side = new T.Vector3(),
      dir = vec(0, 0, 0);
    return (t: number, a: Motion, cam: T.Camera, amount: number) => {
      const phase = t * 0.78 + j * 1.27;
      const end = laser
        ? vec(
            sign * (j - 13) * 3,
            2.5 + (j - 8) * 1.11 + Math.sin(t + j * 0.19) * 1.87,
            9,
          )
        : vec(
            sign * (Math.sin(phase) * 4.43 + 2.5),
            -1.16,
            1.16 + 5 * (1 + Math.cos(phase)),
          );
      dir.copy(end).sub(origin);
      ray.position.copy(origin).lerp(end, 0.5);
      side.copy(cam.position).sub(origin).cross(dir).normalize();
      ray.scale.set(laser ? 0.058 : 3.9, dir.length(), 1);
      dir.normalize();
      ray.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(side, dir, side.clone().cross(dir)),
      );
      material.uniforms.color.value.copy(j % 3 === 1 ? ice : tint);
      material.uniforms.power.value =
        amount *
        (laser
          ? 0.48 + a.hat * 0.32 + a.drop * 0.3
          : 0.42 + 0.39 * a.energy + 0.48 * a.kick);
    };
  });
  const p = new Float32Array(3200 * 3);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = Math.random() * 26 - 13;
    p[i + 1] = Math.random() * 10 - 1;
    p[i + 2] = Math.random() * 22 - 7;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(p, 3));
  const sparks = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xffb06a,
      size: 0.014,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(sparks);
  const tunnel = Array.from({ length: 19 }, () => {
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const hoop = mesh(scene, mat, new T.TorusGeometry(1, 0.007, 5, 8));
    return { hoop, mat };
  });
  const seed = Math.random() * 12;
  return (
    t: number,
    a: Motion,
    cam: T.Camera,
    quiet: boolean,
    positions: T.Vector3[],
    smokeLevel = 0,
  ) => {
    shadows.forEach((shadow, i) => {
      shadow.position.copy(positions[i]);
      shadow.position.y += 0.004;
    });
    const dim = 1 - 0.93 * a.bookend;
    const power = (quiet ? 0.28 : 1) * dim;
    const drive = T.MathUtils.smoothstep(a.energy, 0.22, 0.84) * a.mids;
    cones.position.z = quiet
      ? 0
      : drive * (0.012 + 0.009 * Math.sin(t * 71) + 0.004 * Math.sin(t * 39));
    white.color.setHex(0xfff6da).multiplyScalar(dim);
    const clock = t * (quiet ? 0.18 : 1) + seed;
    const dream = a.drop * power;
    uniforms.laugh.value = a.laugh;
    uniforms.bookend.value = a.bookend;
    brand.opacity = (1 - a.laugh) * (1 - a.bookend);
    hemi.intensity = 1.24 * dim;
    key.intensity = 2.03 * dim;
    const hue =
      0.032 +
      0.021 * Math.sin(clock * 0.38) +
      0.025 * a.bass +
      0.029 * a.brightness +
      dream * (0.37 + 0.26 * Math.sin(clock * 1.5));
    ice.setHSL(0.57 + 0.14 * a.brightness, 0.95, 0.7, T.SRGBColorSpace);
    frost.color.copy(ice);
    tint.setHSL(hue, 1, 0.55, T.SRGBColorSpace);
    tint.lerp(ice, a.bookend);
    const density = smokeLevel * (quiet ? 0.5 : 1);
    fog.density = 0.047 + 0.024 * density;
    smoke(clock, density, tint, ice, dim);
    neon.color.copy(tint).multiplyScalar(0.65 * dim + power * a.kick * 0.9);
    halo.color.copy(tint);
    halo.opacity = 0.6 + power * (a.energy * 0.28 + a.kick * 0.33);
    frost.opacity = 0.48 + power * a.snare * 0.48;
    halo.opacity *= 1 - 0.88 * a.bookend;
    frost.opacity *= 1 - 0.8 * a.bookend;
    back.color.copy(tint);
    back.intensity = 2.2 * dim + power * (a.bass * 1.8 + a.kick * 1.6);
    fill.intensity = 0.88 * dim + power * (a.hat + a.lead);
    uniforms.time.value = clock;
    uniforms.dream.value = dream;
    uniforms.hit.value = a.kick * power;
    uniforms.level.value = a.energy * power;
    uniforms.hue.value.set(
      tint.r + 0.02,
      Math.sqrt(tint.g) * 0.83 + 0.047,
      Math.sqrt(tint.b) + 0.038,
    );
    sparks.position.y = Math.sin(clock * 0.63) * 0.73;
    sparks.rotation.y = 0.1 * Math.sin(clock * 0.23);
    sparks.material.size = 0.014 + power * (0.014 * a.hat + 0.038 * dream);
    sparks.material.opacity = 0.65 * dim + power * 0.3 * a.energy;
    for (const ray of beams) ray(clock, a, cam, power);
    tunnel.forEach(({ hoop, mat }, i) => {
      const q = (i / 19 + clock * 0.24) % 1;
      hoop.visible = dream > 0.012;
      hoop.position.set(0, 2, -5.4 + q * 21);
      hoop.rotation.z = q * 3 + clock * 0.76;
      hoop.scale.setScalar(3.83 + Math.sin(clock * 2 + q * 7) * 0.7);
      mat.color.setHSL((hue + q * 0.58) % 1, 1, 0.61);
      mat.opacity = Math.sin(q * Math.PI) * dream * 0.85;
    });
  };
}
