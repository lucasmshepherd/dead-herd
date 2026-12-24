import * as T from "three";
import { group, vec, weld, type Forms } from "./forms";
import { fps, type Cue } from "./score";

const ease = T.MathUtils.smoothstep;

// Resident strings only change hands at song boundaries. Start already
// equipped when the first note comes immediately. A ringing final note
// keeps the instrument in hand until playback has actually ended.
export function guitarTiming(frames: Cue[], channel: "lead" | "bass") {
  const duration = frames.length / fps;
  const ramp = 1.85;
  const edge = Math.ceil((ramp + 0.12) * fps);
  const played = (f: Cue) => f[channel] > 0.025;
  const early = frames.slice(0, edge).some(played);
  const late = frames.slice(-edge).some(played);
  return (time: number, afterEnd = 0) => {
    if (!duration) return 0;
    const fadeIn = early ? 1 : time / ramp;
    const fadeOut = late ? 1 - afterEnd / ramp : (duration - time) / ramp;
    return T.MathUtils.clamp(Math.min(fadeIn, fadeOut), 0, 1);
  };
}

// Merge short gaps before easing either edge. A partial release followed
// immediately by another pickup would leave the instrument halfway up.
export function readiness(
  frames: Cue[],
  active: (f: Cue, i: number) => number,
) {
  const out = new Float32Array(frames.length);
  const ramp = Math.round(1.85 * fps),
    before = Math.round(0.42 * fps),
    after = Math.round(1.12 * fps);
  let start = -1,
    end = -1;
  function write() {
    if (start < 0) return;
    const first = start - before,
      last = end + after;
    for (
      let i = Math.max(0, first - ramp);
      i <= Math.min(out.length - 1, last + ramp);
      i++
    ) {
      out[i] = Math.min(1, (i - first + ramp) / ramp, (last + ramp - i) / ramp);
    }
  }
  frames.forEach((f, i) => {
    if (active(f, i) <= 0.025) return;
    if (start < 0 || i - end > 2 * ramp + before + after + fps * 1.8) {
      write();
      start = i;
    }
    end = i;
  });
  write();
  return out;
}
export function atTime(values: Float32Array, t: number) {
  if (!values.length) return 0;
  const frame = T.MathUtils.clamp(t * fps, 0, values.length - 1);
  const i = Math.floor(frame);
  return T.MathUtils.lerp(values[i], values[i + 1] ?? values[i], frame - i);
}

// Reversing this one timeline closes the whole cycle, including after a seek.
export const reachFor = (u: number) => ease(u, 0.23, 0.46);
export const lifting = (u: number) => ease(u, 0.47, 0.81);
export const gripAt = 0.455;
export function approach(u: number) {
  return ease(u, 0, 0.24) * (1 - ease(u, 0.71, 1));
}

export function stand(
  scene: T.Object3D,
  f: Forms,
  name: string,
  kind: "mic" | "strings" | "deck",
  height = 1,
) {
  const mic = kind === "mic",
    neck = kind === "strings";
  const base = group(scene);
  base.name = name + " stand";
  base.scale.setScalar(height);
  const x = mic ? -0.17 : neck ? -0.105 : 0,
    y = mic ? 1.32 : neck ? 1.04 : 0.99,
    z = mic ? 0.427 : neck ? 0.396 : 0.443;
  const lip = y - (mic ? 0.225 : neck ? 0.228 : 0.085);
  const post = group(base, x, 0, z);
  f.block(post, f.dark, 0, 0.022, 0, mic ? 0.26 : 0.39, 0.044, 0.26);
  f.cylinder(post, f.metal, 0, lip / 2, 0, 0.014, lip);
  f.block(
    post,
    f.dark,
    0,
    lip - 0.018,
    0,
    mic ? 0.09 : neck ? 0.29 : 0.63,
    0.034,
    mic ? 0.09 : neck ? 0.133 : 0.279,
  );
  f.block(
    post,
    f.orange,
    0,
    lip - 0.016,
    mic ? 0.046 : neck ? 0.067 : 0.14,
    mic ? 0.085 : neck ? 0.28 : 0.61,
    0.009,
    0.005,
  );
  if (neck) {
    f.cylinder(post, f.metal, 0.12, lip + 0.17, -0.046, 0.012, 0.34);
    f.block(post, f.dark, 0.12, lip + 0.34, -0.028, 0.112, 0.04, 0.058);
  }
  if (mic) f.cylinder(post, f.dark, 0, lip + 0.015, 0, 0.032, 0.052);
  weld(post);
  const socket = group(base, x, y, z);
  socket.name = name + " shelf";
  socket.rotation.z = neck ? 1.06 : 0;
  const spot = vec(0, 0, 0);
  function place(mark: number, depth: number) {
    base.visible = !!mark;
    const side = Math.sign(mark);
    spot.set(mark + side * (mic ? 0.28 : 0.46), 0, depth);
    base.position.copy(spot);
    base.rotation.y = side * (mic ? 0.98 : 1.11);
  }
  // Convert the fixed stand pose into torso space before the IK pass.
  // The hands close before the item moves. It clears the lip vertically,
  // pivots into the playing position and follows the torso from there.
  const q = new T.Quaternion(),
    home = new T.Quaternion(),
    p = vec(0, 0, 0);
  function transfer(body: T.Group, item: T.Group, u: number) {
    const carried = u > gripAt;
    const parent = carried ? body : socket;
    if (item.parent !== parent) parent.add(item);
    if (u >= 0.81) return item;
    body.worldToLocal(socket.getWorldPosition(p));
    body
      .getWorldQuaternion(q)
      .invert()
      .multiply(socket.getWorldQuaternion(home));
    const lift = lifting(u),
      swing = ease(u, 0.545, 0.81);
    if (!carried) {
      item.position.set(0, 0, 0);
      item.quaternion.identity();
      return { position: p, quaternion: q };
    }
    item.position.lerp(p, 1 - swing);
    item.position.y += Math.sin(lift * Math.PI) * 0.114;
    item.quaternion.slerp(q, 1 - swing);
    return item;
  }
  return { place, transfer, spot, base };
}
