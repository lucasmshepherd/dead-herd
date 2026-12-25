import * as T from "three";

const ease = T.MathUtils.smoothstep;

// Use the media clock for both the buildup and the lingering clouds. Seeking
// into a chorus should look the same as letting the intro play through.
export function smokeLevel(song: string, t: number, duration: number) {
  const swell = (start: number, end: number) =>
    ease(t, start - 1, start + 4) * (1 - ease(t, end, end + 12));
  let level: number;
  switch (song) {
    case "hotbox":
      level =
        0.76 +
        0.24 * Math.max(swell(68.3, 94), swell(137, 150), swell(174.8, 218));
      break;
    case "low":
      level =
        0.62 + 0.28 * Math.max(swell(77, 98), swell(156, 176), swell(253, 286));
      break;
    case "deep":
      level = 0.56 + 0.28 * Math.max(swell(36, 51), swell(110, 120));
      break;
    case "snake":
      // Smoke rolling back through the window in the first verse.
      level = 0.73 * swell(65, 72);
      break;
    default:
      return 0;
  }
  return level * ease(t, 0, 14) * ease(duration - t, 0, 10);
}

export function venueSmoke(scene: T.Scene) {
  // One draw for the entire room. Each bank has a different patch of
  // turbulence, with the lights picking up the edges of the rising curls.
  const data = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256;
  const noise = new T.DataTexture(data, 128, 128);
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const uniforms = {
    field: { value: noise },
    time: { value: 0 },
    amount: { value: 0 },
    warm: { value: new T.Color() },
    cool: { value: new T.Color() },
  };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      uniform float time;
      varying vec2 local, flow;
      varying float fade, lightMix;
      void main(){
        float id = float(gl_InstanceID);
        vec4 center = instanceMatrix[3];
        center.x += .84*sin(.21*time + id*1.27);
        center.y += .33*sin(.33*time + id*3.56);
        vec4 eye = modelViewMatrix * center;
        // Fade away before the camera passes through a bank.
        fade = smoothstep(1.35, 4.2, -eye.z);
        lightMix = .5 + .48*sin(center.x*.88 + center.z*.47);
        local = 2.*uv - 1.;
        vec2 size = vec2(instanceMatrix[0].x, instanceMatrix[1].y);
        eye.xy += position.xy * size;
        flow = position.xy * size * vec2(.98, 1.48) + vec2(id*23., id*47.);
        flow -= time*vec2(.16*sin(id*2.), .13);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform sampler2D field;
      uniform float time, amount;
      uniform vec3 warm, cool;
      varying vec2 local, flow;
      varying float fade, lightMix;
      vec4 noiseAt(vec2 p){
        vec2 f = fract(p);
        return texture2D(field,(floor(p)+f*f*(3.-2.*f)+.5)/128.);
      }
      void main(){
        float edge = 1.-smoothstep(.13, 1., dot(local,local));
        if(edge*fade < .001) discard;
        vec2 curl = noiseAt(flow*.64 + time*.034).rg - .5;
        vec2 p = flow + curl*1.38;
        float n = .54*noiseAt(p).b + .27*noiseAt(p*2.2 + time*.08).a
                + .13*noiseAt(p*5.1).g + .06*noiseAt(p*11.).r;
        float vapor = smoothstep(.22, .78, n);
        vec3 color = mix(cool, warm, lightMix)*(.72 + .42*vapor);
        gl_FragColor = vec4(color, amount*edge*fade*vapor);
      }`,
  });
  material.addEventListener("dispose", () => noise.dispose());
  const clouds = new T.InstancedMesh(new T.PlaneGeometry(), material, 42);
  clouds.name = "Concert smoke";
  clouds.frustumCulled = false;
  const matrix = new T.Matrix4();
  for (let i = 0; i < clouds.count; i++) {
    const row = Math.floor(i / 6),
      high = i % 6 >= 3;
    const x = ((i % 3) - 1) * 5.1 + Math.sin(i * 3.7);
    const y = (high ? 3.24 : 0.55) + 0.44 * Math.cos(i * 5.1);
    const z = -4.2 + row * 3.2 + 0.8 * Math.sin(i * 2.3);
    matrix.makeScale(8.7, high ? 4.6 : 2.55, 1);
    matrix.setPosition(x, y, z);
    clouds.setMatrixAt(i, matrix);
  }
  clouds.visible = false;
  scene.add(clouds);
  return (
    time: number,
    level: number,
    tint: T.Color,
    ice: T.Color,
    dim: number,
  ) => {
    clouds.visible = level > 0;
    if (!clouds.visible) return;
    uniforms.time.value = time;
    uniforms.amount.value = level * 0.42;
    uniforms.warm.value
      .setRGB(0.54, 0.47, 0.5)
      .lerp(tint, 0.4)
      .multiplyScalar(dim);
    uniforms.cool.value
      .setRGB(0.49, 0.51, 0.61)
      .lerp(ice, 0.34)
      .multiplyScalar(dim);
  };
}
