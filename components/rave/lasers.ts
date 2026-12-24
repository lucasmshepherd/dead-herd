import * as T from "three";
import { vec } from "./forms";
import type { Motion } from "./score";

// One camera-facing ribbon per beam. Each instance carries the emitter
// position and the end-to-end ray vector in the robot's local frame.
export function laserShow(body: T.Group, station: T.Group) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: 0 } },
    vertexShader: `
      varying vec2 v;
      varying vec3 tint;
      void main(){
        v=uv;
        tint=instanceColor;
        vec3 origin=(modelViewMatrix*instanceMatrix[3]).xyz;
        vec3 ray=mat3(modelViewMatrix)*instanceMatrix[2].xyz;
        vec3 side=normalize(cross(ray,origin)+vec3(.0001));
        vec3 p=origin+ray*uv.y+side*position.x*(.11+.26*uv.y);
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float power;
      varying vec2 v;
      varying vec3 tint;
      void main(){
        float x=abs(v.x-.5)*2.;
        float core=1.-smoothstep(.045,.16+fwidth(x),x);
        float haze=exp(-4.8*x);
        vec3 color=tint*(.76*haze+core)+vec3(.56)*core;
        gl_FragColor=vec4(color,power*(1.-smoothstep(.48,1.,v.y)));
      }`,
  });
  const beams = new T.InstancedMesh(new T.PlaneGeometry(), material, 12);
  beams.name = "Palm lasers";
  beams.frustumCulled = false;
  beams.visible = false;
  body.add(beams);
  const matrix = new T.Matrix4(),
    ray = new T.Vector3();
  for (let i = 0; i < 12; i++) {
    beams.setColorAt(
      i,
      new T.Color([0xff207f, 0x23ffef, 0x23ffef, 0xff207f][Math.floor(i / 3)]),
    );
    beams.setMatrixAt(i, matrix);
  }
  return (hands: T.Vector3[], a: Motion, dance: number) => {
    beams.visible = dance > 0.28;
    if (!dance) return;
    const phase = a.beat * Math.PI;
    const fan = 0.5 + 0.5 * Math.cos(phase * 0.25);
    const sweep = Math.sin(phase * 0.5);
    material.uniforms.power.value =
      T.MathUtils.smoothstep(dance, 0.28, 0.85) *
      (0.64 + 0.29 * a.kick + 0.2 * a.drop);
    hands.forEach((hand, i) => {
      const s = i < 2 ? -1 : 1,
        upper = i % 2 === 1;
      const wave = Math.sin(phase * 0.5 + s * 1.25);
      // Alternate wide fans, a four-arm ripple and crossing scissors.
      const pose = upper
        ? vec(
            s * (0.48 + 0.24 * wave),
            1.86 + 0.182 * s * sweep + 0.07 * fan,
            0.285 + 0.076 * wave,
          )
        : vec(
            s * (0.816 + 0.071 * wave),
            1.24 + 0.11 * Math.cos(phase + s * 1.5),
            0.12 + 0.06 * fan,
          );
      // The cymbals and keys stay put while the torso twists. Guide the
      // lower pair up and behind the keyboard before they spread outward.
      if (!upper) {
        station.worldToLocal(body.localToWorld(pose));
        pose.y = Math.max(1.235, pose.y);
        pose.z = Math.min(0.254, pose.z);
        body.worldToLocal(station.localToWorld(pose));
      }
      hand.lerp(pose, upper ? dance : T.MathUtils.smoothstep(dance, 0.28, 1));
      for (let j = -1; j <= 1; j++) {
        const yaw =
          s * (0.3 + (upper ? 1 : -1) * 0.83 * sweep) + j * (0.07 + 0.21 * fan);
        const lift = (upper ? 0.31 : 0.13) + 0.19 * wave + j * 0.075;
        ray
          .set(Math.sin(yaw), lift, Math.cos(yaw))
          .normalize()
          .multiplyScalar(17);
        matrix.identity().setPosition(hand);
        matrix.elements[8] = ray.x;
        matrix.elements[9] = ray.y;
        matrix.elements[10] = ray.z;
        beams.setMatrixAt(i * 3 + j + 1, matrix);
      }
    });
    beams.instanceMatrix.needsUpdate = true;
  };
}
