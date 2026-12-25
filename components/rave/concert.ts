import * as T from "three";
import { ensemble } from "./ensemble";
import { lineup, splitVoices } from "./cast";
import { approach, atTime, guitarTiming, readiness } from "./pickup";
import { band } from "./band";
import { forms, vec } from "./forms";
import { crowd } from "./crowd";
import { smokeLevel } from "./smoke";
import { venue } from "./venue";
import { fps, sample, type Cue } from "./score";

type Controls = {
  song: string;
  guest: number;
  frames: Cue[];
  view: number;
  quiet: boolean;
  reset: number;
};
const limit = T.MathUtils.clamp;
export function concert(
  canvas: HTMLCanvasElement,
  audio: HTMLAudioElement,
  controls: Controls,
  ready: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(48, 1, 0.034, 60);
  const f = forms(),
    perform = band(scene, f),
    extras = ensemble(scene, f),
    light = venue(scene, f),
    dance = crowd(scene, f);
  const events = new AbortController(),
    { signal } = events;
  const keys = new Set<string>();
  let zoom = 1,
    yaw = 0,
    pitch = 0,
    drag = false,
    manual = false,
    px = 0,
    py = 0,
    reset = -1;
  const walk = vec(0, 0, 0);
  let travel = 0,
    rally = -100,
    pinch = 0;
  const fingers = new Map<number, T.Vector2>();
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      drag = true;
      travel = 0;
      px = e.clientX;
      py = e.clientY;
      canvas.focus();
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, new T.Vector2(px, py));
      if (fingers.size === 2) {
        const [a, b] = Array.from(fingers.values());
        pinch = a.distanceTo(b);
      }
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || !fingers.has(e.pointerId)) return;
      fingers.get(e.pointerId)!.set(e.clientX, e.clientY);
      travel += Math.hypot(e.clientX - px, e.clientY - py);
      if (travel < 5) return;
      manual = true;
      if (fingers.size === 2) {
        const [a, b] = Array.from(fingers.values());
        const distance = Math.max(1, a.distanceTo(b));
        zoom = limit((zoom * pinch) / distance, 0.42, 1.78);
        pinch = distance;
        return;
      }
      yaw -= (e.clientX - px) * 0.005;
      pitch = limit(pitch - (e.clientY - py) * 0.004, -1.12, 1.12);
      px = e.clientX;
      py = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    () => {
      if (travel < 5 && !controls.quiet) rally = performance.now();
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    (e) => {
      drag = false;
      fingers.delete(e.pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      manual = true;
      zoom = limit(zoom * Math.exp(e.deltaY * 0.001), 0.42, 1.78);
    },
    { signal, passive: false },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d"].includes(k)) {
        keys.add(k);
        manual = true;
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()), {
    signal,
  });
  window.addEventListener("blur", () => keys.clear(), { signal });
  let ratio = Math.min(1.6, window.devicePixelRatio),
    width = 0,
    height = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    cam.aspect = width / Math.max(1, height);
  }
  resize();
  let last = performance.now(),
    horseX = 0,
    lastCut = 0,
    shot = 1,
    frame = 0,
    spent = 0,
    singer = 0,
    lastVocalCut = -1;
  const seed = Math.random() * 6.28;
  const eye = vec(0, 0, 0),
    target = vec(0, 0, 0);
  const direction = vec(0, 0, 0),
    rotation = new T.Euler(0, 0, 0, "YXZ");
  let lastFrames: Cue[] | undefined;
  let bill = lineup(""),
    endedAt: number | undefined,
    guitar: ReturnType<typeof guitarTiming>,
    bass: ReturnType<typeof guitarTiming>,
    microphone: ReturnType<typeof readiness>;
  function draw(now: number) {
    const dt = limit((now - last) * 0.001, 0, 0.2);
    last = now;
    if (width !== canvas.clientWidth || height !== canvas.clientHeight)
      resize();
    // Reduce fill cost on slower GPUs, independent of the audio clock.
    if (!audio.paused && frame > 10) {
      spent += dt;
      if (frame % 55 === 0) {
        if (spent > 1.96 && ratio > 0.66) {
          ratio = Math.max(0.65, ratio * 0.82);
          resize();
        }
        spent = 0;
      }
    }
    const t = audio.currentTime,
      a = sample(controls.frames, t);
    const { view, quiet } = controls;
    if (lastFrames !== controls.frames) {
      if (!view && shot >= 10) shot = 1;
      lastFrames = controls.frames;
      bill = lineup(controls.song);
      endedAt = undefined;
      guitar = guitarTiming(lastFrames, "lead");
      bass = guitarTiming(lastFrames, "bass");
      microphone = readiness(lastFrames, (f, i) =>
        bill.lines.some(
          ([, lane, from, to]) =>
            lane === "seven" && i / fps >= from && i / fps < to,
        )
          ? 0
          : Math.max(f.seven, f.holdMic),
      );
      lastVocalCut = -1;
      singer = 0;
    }

    if (!audio.ended) endedAt = undefined;
    else endedAt ??= now;
    const afterEnd = endedAt === undefined ? 0 : (now - endedAt) / 1000;
    const cast = splitVoices(bill, t, a);
    const party = extras(
      t,
      a,
      quiet,
      bill,
      controls.frames,
      cast.voices,
      cast.mics,
    );
    canvas.style.opacity = String(
      controls.frames.length ? 1 - a.blackout * 0.92 : 0.16,
    );
    const positions = perform(
      t,
      cast.band,
      quiet,
      bill.players.length > 0,
      guitar(t, afterEnd),
      bass(t, afterEnd),
      atTime(microphone, t),
    );
    if (t < lastVocalCut || t - lastVocalCut > 0.95) {
      const next =
        cast.band.bassMic > 0.55 && cast.band.sevenMic < 0.28
          ? 2
          : cast.band.sevenMic > 0.38
            ? 0
            : singer;
      if (next !== singer) {
        singer = next;
        lastVocalCut = t;
      }
    }
    if (reset !== controls.reset) {
      reset = controls.reset;
      yaw = pitch = 0;
      zoom = 1;
      walk.set(0, 0, 0);
      manual = false;
      shot = view || 1;
      lastCut = t;
    }
    if (
      !view &&
      !manual &&
      !quiet &&
      (t - lastCut > 10 ||
        (t - lastCut > 6.8 && a.kick > 0.52) ||
        t < lastCut - 1 ||
        (a.drop > 0.79 && t - lastCut > 4))
    ) {
      const options = [1, 7];
      if (a.sevenMic > 0.5 || a.bassMic > 0.5) options.push(2, 2);
      if (a.guitarReach) options.push(3);
      for (const id of bill.players)
        if (party[id].engaged > 0.9 && party[id].playing > 0.05)
          options.push(10 + id);
      if (a.bassReach) options.push(4);
      if (a.padReady || a.backing) options.push(5);
      if (a.keyReach || a.kitReady || a.laser > 0.6) options.push(6);
      const next = options.filter((i) => i !== shot);
      shot = next[Math.floor(Math.random() * next.length)];
      lastCut = t;
    }
    const drift = quiet || manual ? 0 : Math.sin(t * 0.38 + seed);
    const narrow = cam.aspect < 1;
    let fov = 46;
    const director = !view && !manual && !quiet;
    const stairs =
      director &&
      bill.players.length > 0 &&
      (t < bill.opening || t > controls.frames.length / fps - bill.closing);
    const guest = stairs
      ? -1
      : shot === 8
        ? bill.order[controls.guest]
        : cast.focus >= 0 && (shot === 2 || (director && cast.feature))
          ? cast.focus
          : shot >= 10
            ? shot - 10
            : -1;
    if (director && a.laugh) {
      eye.set(0, 2.54, narrow ? 5.9 : 3.14);
      target.set(0, 3.42, -5.56);
      fov = narrow ? 63 : 46;
    } else if (guest >= 0) {
      const { root, focus } = party[guest];
      const singing = guest < 3 && cast.focus === guest;
      const floor = root.position.y < -0.3;
      const dist = floor ? 1.01 : (singing ? 1.43 : 2.54) * (narrow ? 1.23 : 1);
      target.copy(focus);
      target.y -= floor ? 0.19 : singing ? 0.177 : 0.449;
      const yaw =
        T.MathUtils.lerp(
          root.rotation.y,
          Math.PI * 2,
          approach(party[guest].engaged) * 0.84,
        ) +
        0.15 +
        drift * 0.13;
      eye
        .copy(target)
        .add(vec(Math.sin(yaw) * dist, 0.157, Math.cos(yaw) * dist));
      fov = floor ? 56 : singing ? 41 : 46;
    } else if (stairs) {
      eye.set(0, 3.6, narrow ? 9.6 : 10.4);
      target.set(0, 0.45, 1.32);
      fov = narrow ? 72 : 49;
    } else if (director && a.bookend > 0.5) {
      eye.set(drift * 0.62, 1.78, 5.76);
      target.set(0, 1.93, -2.16);
      fov = narrow ? 64 : 46;
    } else if (director && cast.band.fire) {
      const { x, z } = positions[0];
      eye.set(x + 3.35, 1.89, z + 2.61);
      target.set(x + 0.12, 2.14, z + 0.43);
      fov = narrow ? 67 : 55;
    } else if (shot === 1) {
      eye.set(
        drift * 0.49,
        narrow ? 1.65 : 1.83,
        narrow ? 7.2 : Math.max(6.44, Math.min(11.7, 14.4 / cam.aspect)),
      );
      target.set(0, narrow ? 1.63 : 1.55, -1.6);
      fov = narrow ? 64 : 47;
    } else if (shot === 7) {
      const follow = quiet ? 0 : horseX;
      eye.set(drift * 0.51 + follow * 0.56, 2.37, 0.78);
      target.set(follow, 0.31, 4.85);
      fov = 63;
    } else {
      const { x, y, z } = positions[shot === 2 ? singer : shot - 2];
      const vocal = shot === 2,
        kit = shot >= 5;
      const offset = vocal ? 0.17 : kit ? 0.51 : 0.64;
      const side = shot === 3 || shot === 6 ? -1 : 1;
      const laser = shot === 6 && !quiet ? a.laser : 0;
      eye.set(
        x + side * offset + drift * 0.26,
        y + (kit ? 1.84 : vocal ? 1.56 : 1.33),
        z +
          (kit
            ? (shot === 6 ? 2.73 : 2.18) + 0.46 * laser
            : vocal
              ? 1.32
              : 2.22) *
            (narrow ? 1.39 : 1),
      );
      target.set(
        x + (shot === 3 || shot === 4 ? 0.153 : 0),
        y +
          (vocal
            ? 1.49
            : kit
              ? (shot === 6 ? 0.96 : 1.12) + 0.24 * laser
              : 1.204),
        z + 0.143,
      );
      fov = kit ? 51 : vocal ? 41 : 46;
    }
    if (manual && keys.size) {
      const bearing = Math.atan2(eye.x - target.x, eye.z - target.z) + yaw;
      const move = (pos: string, neg: string) =>
        Number(keys.has(pos)) - Number(keys.has(neg));
      direction
        .set(move("d", "a"), 0, move("s", "w"))
        .normalize()
        .applyAxisAngle(vec(0, 1, 0), bearing);
      walk.addScaledVector(direction, dt * 3.63);
      walk.x = limit(walk.x, -7 - eye.x, 7 - eye.x);
      walk.z = limit(walk.z, -4.6 - eye.z, 14 - eye.z);
    }
    cam.position.copy(eye).add(walk);
    cam.lookAt(target.add(walk));
    rotation.setFromQuaternion(cam.quaternion, "YXZ");
    rotation.y += yaw;
    rotation.x += pitch;
    cam.quaternion.setFromEuler(rotation);
    cam.fov = limit((fov - (quiet ? 0 : a.kick * 1.22)) * zoom, 18, 95);
    cam.updateProjectionMatrix();
    const runner = dance(t, a, cam, (now - rally) / 1000, quiet);
    if (!manual) horseX = T.MathUtils.damp(horseX, runner.x, 4, dt);
    light(
      t,
      a,
      cam,
      quiet,
      positions,
      smokeLevel(controls.song, t, controls.frames.length / fps),
    );
    renderer.render(scene, cam);
    if (!frame++) ready();
  }
  draw(last);
  renderer.setAnimationLoop(draw);
  return () => {
    events.abort();
    renderer.setAnimationLoop(null);
    const resources = new Set<T.Material | T.Texture | T.BufferGeometry>();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (
        o instanceof T.Mesh ||
        o instanceof T.Sprite ||
        o instanceof T.Points
      ) {
        resources.add(o.geometry);
        resources.add(o.material);
        if (o.material.map) resources.add(o.material.map);
        if (o.material.bumpMap) resources.add(o.material.bumpMap);
      }
    });
    resources.forEach((res) => res.dispose());
    renderer.dispose();
  };
}
