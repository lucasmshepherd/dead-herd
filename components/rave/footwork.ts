import type { Dancer } from "./dance-floor";

const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const smooth = (u: number) => u * u * (3 - 2 * u);

// Advance after each fixed physics tick so a collision changes the next
// footfall even on a slow display. The supporting shoe stays in world space.
export function footwork(runner: Dancer) {
  const feet = [-1, 1].map((side) => ({ side, x: 0, z: 0, yaw: 0, lift: 0 }));
  const pose = { feet, yaw: Math.PI, phase: 0 };
  let x = 0,
    z = 0,
    heading = Math.PI,
    dx = 0,
    dz = 0;
  let startX = 0,
    startZ = 0,
    startYaw = 0;
  function startSwing() {
    const foot = feet[Math.floor(pose.phase) % 2];
    startX = foot.x;
    startZ = foot.z;
    startYaw = foot.yaw;
  }
  function reset() {
    x = runner.x;
    z = runner.z;
    dx = dz = pose.phase = 0;
    pose.yaw = heading = Math.PI;
    for (const foot of feet) {
      foot.x = x - foot.side * 0.13;
      foot.z = z;
      foot.lift = 0;
      foot.yaw = heading;
    }
    startSwing();
  }
  reset();
  function step(beat: number, beatDelta: number, energy: number) {
    const travel = Math.hypot(runner.x - x, runner.z - z);
    dx += 0.24 * (runner.x - x - dx);
    dz += 0.24 * (runner.z - z - dz);
    x = runner.x;
    z = runner.z;
    const speed = Math.hypot(dx, dz);
    const bearing = speed > 0.012 ? Math.atan2(dx, dz) : Math.PI;
    heading += Math.max(
      -0.085,
      Math.min(0.085, turn(bearing - heading) * 0.12),
    );
    const spin =
      smooth(Math.max(0, Math.min(1, ((beat % 10) - 3.6) / 2.8))) * 2 * Math.PI;
    const yawDelta = turn(heading + spin - pose.yaw);
    pose.yaw += yawDelta;

    // Shorten the planted phase when running, sidestepping or pirouetting.
    const advance = Math.min(
      0.17,
      Math.max(beatDelta, travel / 0.59, Math.abs(yawDelta) / 1.1),
    );
    const index = Math.floor(pose.phase);
    const foot = feet[index % 2];
    pose.phase += advance;
    const u = Math.min(1, pose.phase - index);
    const arc = Math.sin(Math.PI * u);
    const side = foot.side * (0.13 + arc * 0.045);
    const lead = Math.min(0.29 / Math.max(0.001, speed), 10);
    const targetX = x + dx * lead + side * Math.cos(pose.yaw);
    const targetZ = z + dz * lead - side * Math.sin(pose.yaw);
    const blend = smooth(u);
    foot.x = startX + (targetX - startX) * blend;
    foot.z = startZ + (targetZ - startZ) * blend;
    foot.yaw = startYaw + turn(pose.yaw - startYaw) * blend;
    foot.lift = arc * (0.085 + 0.166 * energy);
    if (u === 1) {
      foot.lift = 0;
      startSwing();
    }
  }
  return { pose, reset, step };
}
