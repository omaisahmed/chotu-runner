import type { AnimMode } from "@/game/core/types";
import type { BabyRig } from "./BabyModel";

export interface AnimInput {
  mode: AnimMode;
  speed: number; // m/s
  lean: number; // -1..1 lateral velocity
  flip: number; // 0..1 progress of a double-jump flip (<0 = none)
  pump: number; // 0..1 coin-collect arm pump
  time: number;
}

interface Pose {
  armLx: number; armRx: number; armLz: number; armRz: number;
  elbowL: number; elbowR: number;
  legLx: number; legRx: number; kneeL: number; kneeR: number;
  bodyX: number; bodyY: number; headX: number; headZ: number;
  roll: number; pitch: number; mouth: number;
}
const J = ["armLx","armRx","armLz","armRz","elbowL","elbowR","legLx","legRx","kneeL","kneeR","bodyX","bodyY","headX","headZ","roll","pitch","mouth"] as const;
const cur: Pose = Object.fromEntries(J.map((k) => [k, 0])) as unknown as Pose;
cur.bodyY = 0.37;
cur.mouth = 1;
const tgt: Pose = { ...cur };
let primed = false;

/** Reset blending so a freshly built rig starts from a clean pose. */
export function resetAnimation() {
  primed = false;
}

// Joint targets are blended with exponential smoothing, so every transition between
// idle / run / jump / slide / fall is eased rather than snapping.
export function animateBaby(rig: BabyRig, a: AnimInput, dt: number) {
  const t = a.time;
  const run = Math.min(1, a.speed / 10);
  rig.phase += dt * (7 + a.speed * 0.42) * (a.mode === "run" ? 1 : 0.2);
  const p = rig.phase;
  const s = Math.sin(p);

  const T = tgt;
  T.armLz = 0.12; T.armRz = -0.12; T.legLx = 0; T.legRx = 0; T.kneeL = 0; T.kneeR = 0;
  T.armLx = 0; T.armRx = 0; T.elbowL = -0.1; T.elbowR = -0.1; T.bodyX = 0; T.bodyY = 0.37;
  T.headX = 0; T.headZ = 0; T.roll = 0; T.pitch = 0; T.mouth = 1;
  let k = 14; // blend rate

  switch (a.mode) {
    case "idle":
      T.bodyY = 0.37 + Math.sin(t * 2.4) * 0.01;
      T.armLx = Math.sin(t * 1.6) * 0.15; T.armRx = -Math.sin(t * 1.6) * 0.15;
      T.headZ = Math.sin(t * 1.3) * 0.08; T.headX = Math.sin(t * 0.9) * 0.05;
      T.armLz = 0.2; T.armRz = -0.2;
      k = 8;
      break;
    case "run":
      T.legLx = -s * 1.05; T.legRx = s * 1.05;
      T.kneeL = Math.max(0, Math.sin(p + 1.9)) * 1.5 + 0.1; T.kneeR = Math.max(0, Math.sin(p + 1.9 + Math.PI)) * 1.5 + 0.1;
      T.armLx = s * 0.95; T.armRx = -s * 0.95;
      T.elbowL = -1.1; T.elbowR = -1.1;
      T.bodyY = 0.37 + Math.abs(Math.cos(p)) * 0.055 * run - 0.02;
      T.bodyX = 0.18 * run;
      T.headX = -0.12 * run; T.roll = Math.sin(p) * 0.06;
      k = 18;
      break;
    case "jump":
      T.legLx = -0.7; T.legRx = 0.5; T.kneeL = 1.2; T.kneeR = 0.9;
      T.armLx = -2.6; T.armRx = -2.6; T.armLz = 0.45; T.armRz = -0.45; T.elbowL = -0.3; T.elbowR = -0.3;
      T.bodyX = 0.05; T.headX = -0.2;
      k = 16;
      break;
    case "doubleJump":
      T.legLx = -1.2; T.legRx = -1.2; T.kneeL = 1.6; T.kneeR = 1.6;
      T.armLx = -1.6; T.armRx = -1.6; T.armLz = 0.2; T.armRz = -0.2; T.elbowL = -1.4; T.elbowR = -1.4;
      T.bodyX = 0.2;
      k = 20;
      break;
    case "slide":
      T.bodyX = -1.15; T.bodyY = 0.2;
      T.legLx = -0.25; T.legRx = -0.45; T.kneeL = 0.2; T.kneeR = 0.4;
      T.armLx = -1.9; T.armRx = -1.9; T.armLz = 0.6; T.armRz = -0.6; T.elbowL = -0.2; T.elbowR = -0.2;
      T.headX = 0.9;
      k = 20;
      break;
    case "fall":
      T.armLx = -2.5 + Math.sin(t * 22) * 0.7; T.armRx = -2.5 - Math.sin(t * 22) * 0.7;
      T.armLz = 0.8; T.armRz = -0.8;
      T.legLx = Math.sin(t * 20) * 0.9; T.legRx = -Math.sin(t * 20) * 0.9; T.kneeL = 0.8; T.kneeR = 0.8;
      T.mouth = 2;
      k = 22;
      break;
    case "hit":
      T.bodyX = -0.45; T.headX = -0.4; T.headZ = Math.sin(t * 30) * 0.18;
      T.armLx = -0.5; T.armRx = -0.5; T.armLz = 1.1; T.armRz = -1.1; T.elbowL = -0.4; T.elbowR = -0.4;
      T.legLx = -0.5; T.legRx = 0.3; T.kneeL = 0.5; T.kneeR = 0.7;
      T.mouth = 2.2;
      k = 24;
      break;
    case "celebrate":
      T.bodyY = 0.37 + Math.abs(Math.sin(t * 6)) * 0.12;
      T.armLx = -2.9 + Math.sin(t * 8) * 0.3; T.armRx = -2.9 - Math.sin(t * 8) * 0.3;
      T.armLz = 0.5; T.armRz = -0.5; T.elbowL = -0.2; T.elbowR = -0.2;
      T.legLx = Math.sin(t * 6) * 0.2; T.legRx = -Math.sin(t * 6) * 0.2;
      T.headZ = Math.sin(t * 6) * 0.12; T.mouth = 1.5;
      k = 12;
      break;
    case "gameover":
      T.bodyX = 0.38; T.bodyY = 0.3; T.headX = 0.55; T.headZ = Math.sin(t * 1.5) * 0.04;
      T.armLx = 0.3; T.armRx = 0.3; T.armLz = 0.05; T.armRz = -0.05; T.elbowL = -0.05; T.elbowR = -0.05;
      T.legLx = -1.1; T.legRx = -1.1; T.kneeL = 1.1; T.kneeR = 1.1;
      T.mouth = 0.45;
      k = 5;
      break;
    case "powerup":
      T.armLx = -3.0; T.armRx = -3.0; T.armLz = 0.35; T.armRz = -0.35; T.elbowL = -0.1; T.elbowR = -0.1;
      T.legLx = -s * 1.05; T.legRx = s * 1.05; T.kneeL = 0.6; T.kneeR = 0.6;
      T.bodyY = 0.4; T.mouth = 1.6;
      k = 22;
      break;
  }
  // coin collect: a quick arm pump layered over running
  if (a.pump > 0 && (a.mode === "run" || a.mode === "jump")) {
    T.armRx -= a.pump * 1.6;
    T.headZ += a.pump * 0.12;
    T.mouth = Math.max(T.mouth, 1.4);
  }
  // lane change: lean into the turn
  T.roll += -a.lean * 0.38;
  T.headZ += -a.lean * 0.12;

  if (!primed) {
    Object.assign(cur, T);
    primed = true;
  }
  const f = 1 - Math.exp(-k * dt);
  for (const j of J) cur[j] += (T[j] - cur[j]) * f;

  rig.armL.rotation.set(cur.armLx, 0, cur.armLz);
  rig.armR.rotation.set(cur.armRx, 0, cur.armRz);
  rig.elbowL.rotation.x = cur.elbowL;
  rig.elbowR.rotation.x = cur.elbowR;
  rig.legL.rotation.x = cur.legLx;
  rig.legR.rotation.x = cur.legRx;
  rig.kneeL.rotation.x = cur.kneeL;
  rig.kneeR.rotation.x = cur.kneeR;
  rig.body.rotation.x = cur.bodyX;
  rig.body.position.y = cur.bodyY;
  rig.head.rotation.set(cur.headX, 0, cur.headZ);
  rig.mouth.scale.set(1.35, 0.9 * cur.mouth, 0.5);
  rig.pivot.rotation.z = cur.roll;

  // double jump flip, layered on the pivot so it is continuous
  rig.pivot.rotation.x = a.flip >= 0 ? a.flip * Math.PI * 2 : 0;

  // secondary motion
  if (rig.cape) rig.cape.rotation.x = 0.25 + Math.min(1, a.speed / 25) * 0.6 + Math.sin(t * 14) * 0.08;
  if (rig.dupatta) rig.dupatta.rotation.x = Math.sin(t * 10) * 0.12 * run;
  if (rig.tail) rig.tail.position.y = Math.sin(t * 12) * 0.02;

  // blinking
  rig.blinkT -= dt;
  const blink = rig.blinkT < 0.12 && rig.blinkT > 0 ? 0.1 : 1;
  if (rig.blinkT < -0.01) rig.blinkT = 2 + Math.random() * 3;
  for (const e of rig.eyes) e.scale.y = blink;
}
