import * as T from "three";
import type { Motion } from "./score";

const ease = T.MathUtils.smoothstep;

// Poses blend on phrase boundaries. The channels are brow lift, outer brow
// tilt, lid closure, lip corners and asymmetry. Negative closure widens eyes.
const poses = {
  intent: [-0.12, 0.36, 0.12, -0.17, 0],
  defiant: [-0.26, 0.66, 0.27, -0.34, 0.1],
  grin: [0.42, -0.22, 0.26, 1, 0.14],
  surprise: [0.95, -0.24, -0.36, 0.18, 0],
  smirk: [0.23, 0.13, 0.09, 0.42, 0.74],
  tender: [0.54, -0.68, 0.25, 0.08, 0.1],
  bliss: [0.32, -0.32, 0.88, 0.68, -0.09],
  roar: [0.05, 0.7, 0.38, -0.24, -0.24],
  skeptical: [0.18, -0.15, 0.23, -0.1, -0.85],
  bright: [0.55, 0.05, -0.17, 0.72, -0.26],
};
const soft = [poses.intent, poses.tender, poses.smirk, poses.skeptical];
const loud = [poses.defiant, poses.grin, poses.roar, poses.bright, poses.bliss];

export function expression(
  id: number,
  t: number,
  a: Motion,
  voice: number,
  accent: number,
  quiet: boolean,
) {
  const phrase = a.beat / 4 + id * 1.37;
  const bar = Math.floor(phrase);
  const mix = ease(phrase - bar, 0, 0.23);
  const energy = ease(a.energy + 0.27 * voice + 0.35 * a.drop, 0.25, 1);
  const amount = quiet ? 0.35 : 1;
  function channel(n: number) {
    function pose(index: number) {
      return T.MathUtils.lerp(
        soft[index % soft.length][n],
        loud[index % loud.length][n],
        energy,
      );
    }
    const base = T.MathUtils.lerp(pose(bar), pose(bar + 1), mix);
    return amount * T.MathUtils.lerp(base, poses.surprise[n], a.drop * 0.79);
  }
  // Irregular intervals and a faster close than reopen. Use media time,
  // never timers, so a paused performance and an exact seek agree.
  const phase = t + id * 1.79 + 0.36 * Math.sin(0.93 * t + id);
  const age = phase % (3.21 + 0.23 * id);
  const blink = ease(age, 0.5, 0.573) * (1 - ease(age, 0.594, 0.72));
  const glance = t * 0.84 + id * 2.71 + 0.22 * Math.sin(1.67 * t);
  const gaze = (offset: number) => {
    const k = Math.floor(glance);
    return T.MathUtils.lerp(
      Math.sin(k * 2.4 + offset),
      Math.sin((k + 1) * 2.4 + offset),
      ease(glance - k, 0, 0.105),
    );
  };
  const playing =
    id === 1
      ? a.guitarReach
      : id === 2
        ? a.bassReach
        : id === 3
          ? a.padReady
          : id === 4
            ? a.kitReady
            : 0;
  const down = playing * (1 - voice) * ease(Math.sin(phrase * 2.6), -0.4, 0.6);
  return {
    brow: channel(0) + amount * (0.25 * voice + 0.18 * accent),
    tilt: channel(1),
    lid: T.MathUtils.lerp(channel(2) + amount * 0.1 * accent, 1, blink),
    smile: channel(3) * (1 - 0.5 * voice),
    skew: channel(4),
    x: amount * (0.83 * gaze(0.8) + 0.17 * Math.sin(a.beat * 1.57 + id)),
    y: amount * (0.44 * gaze(2) + 0.65 * down - 0.23 * voice),
  };
}

// Iris centers, half-width and half-height in the original skin, plus
// camera roll. Keeping the lash line fixed lets the irises look around
// independently of the lids without rendering a second pair of eyes.
const eyes = [
  [316, 381, 604, 381, 67, 24, 0],
  [215, 125, 259, 118, 9.2, 3.4, -0.16],
  [235, 157, 269, 146, 7.2, 3, -0.3],
  [1208, 347, 1470, 346, 62, 22, 0],
];

export function animateEyes(
  material: T.MeshPhongMaterial,
  id: number,
  landmarks?: number[],
) {
  const [lx, ly, rx, ry, w, h, slope] = landmarks ?? eyes[id];
  const gaze = new T.Vector3();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.centers = { value: new T.Vector4(lx, ly, rx, ry) };
    shader.uniforms.socket = { value: new T.Vector3(w, h, slope) };
    shader.uniforms.gaze = { value: gaze };
    shader.uniforms.contacts = { value: id === 1 };
    shader.uniforms.bassist = { value: id === 2 };
    shader.fragmentShader =
      `
      uniform vec4 centers;
      uniform vec3 socket, gaze;
      uniform bool bassist, contacts;
    ` +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      vec2 size = vec2(textureSize(map, 0));
      vec2 pixel = vec2(vMapUv.x, 1.0-vMapUv.y)*size;
      vec2 eye = pixel.x < (centers.x+centers.z)*.5 ? centers.xy : centers.zw;
      vec2 local = pixel - eye;
      local.y -= local.x * socket.z;
      vec2 p = local / socket.xy;
      float span = 1.0 - smoothstep(.48, 1.17, abs(p.x));
      float closure = gaze.z * span;
      // Compress the visible aperture toward the lower lid, stretching
      // upper-lid skin down to the seam on a full blink.
      float seam = .46*closure;
      float dy = p.y - seam;
      float opening = max(.015, 1.0-closure);
      float lid = clamp(dy/opening,-1.0,1.0);
      float y = dy + lid*(1.0-opening);
      // Pin the brow and cheek. Only stretch the narrow strip of skin
      // between the eyelid and those anchors as the lashes come together.
      float anchor = dy < 0.0 ? -2.55 : 2.4;
      float edge = seam + sign(dy)*opening;
      float fade = clamp((p.y-edge)/(anchor-edge),0.0,1.0);
      p.y = mix(y,p.y,fade);
      float iris = (1.0-smoothstep(.44,.97,abs(p.x))) *
                   (1.0-smoothstep(.44,1.02,abs(p.y)));
      p -= gaze.xy * vec2(.27,.33) * iris;
      vec2 delta = p * socket.xy;
      delta.y += delta.x * socket.z;
      vec2 uv = (eye + delta) / size;
      vec4 skin = texture2D(map, vec2(uv.x,1.0-uv.y));
      // Suppress the silver highlights of the old septum hoop baked
      // into the low-resolution photo behind the new nostril piercing.
      if (bassist && distance(pixel, vec2(261.5,176.5)) < 6.5) {
        float silver = smoothstep(.33,.54,skin.g/(skin.r+.001)) * smoothstep(.005,.023,skin.b);
        skin.rgb = mix(skin.rgb, vec3(.019,.012,.009), silver);
      }
      skin.rgb *= 1.0 - .72 * smoothstep(.62,1.0,closure) * (1.0-smoothstep(.01,.14,abs(dy)));
      diffuseColor *= skin;
    `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `totalEmissiveRadiance *= skin.rgb;
      if(contacts) {
        float radius=length(p*vec2(socket.x/socket.y,1.));
        float lens=smoothstep(.14,.38,radius)*(1.-smoothstep(.56,.98,radius));
        totalEmissiveRadiance+=vec3(.12,1.65,1.95)*lens*(1.-smoothstep(.47,.97,closure));
      }`,
        );
  };
  return (pose: ReturnType<typeof expression>) =>
    gaze.set(pose.x, pose.y, Math.max(-0.4, Math.min(1, pose.lid)));
}
