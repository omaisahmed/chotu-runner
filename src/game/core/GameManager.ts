import * as THREE from "three";
import {
  BAND, DOUBLE_JUMP_V, GRAVITY, JUMP_BUFFER, JUMP_V, LANE_W, QUALITY, SLIDE_H, SLIDE_TIME, SNEAKER_JUMP_V, STAND_H,
  START_SPEED, difficulty, laneX, speedAt, type QualityPreset,
} from "@/data/config";
import type { Selection } from "@/data/items";
import { POWERUPS, POWER_ORDER } from "@/data/powerups";
import { animateBaby, resetAnimation } from "@/game/character/CharacterAnimations";
import { buildBaby, shadowMaterial, disposeShadow, type BabyRig } from "@/game/character/BabyModel";
import { CollectibleManager, type Collectible } from "@/game/collectibles/CollectibleManager";
import { EnvironmentManager } from "@/game/environment/EnvironmentManager";
import { ObstacleManager, type Obstacle } from "@/game/obstacles/ObstacleManager";
import { PowerUpManager } from "@/game/powerups/PowerUpManager";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore, type RunSummary } from "@/store/gameStore";
import { useHudStore } from "@/store/hudStore";
import { input } from "./InputManager";
import { Particles } from "./Particles";
import { disposeShared, plane, rand } from "./Shared";
import type { AnimMode, PowerType, Settings } from "./types";
import { disposeCollectibleGeos } from "@/game/collectibles/CollectibleFactory";

type State = "menu" | "run" | "dying" | "over";

interface Player {
  x: number;
  y: number;
  vy: number;
  lane: number;
  grounded: boolean;
  sliding: boolean;
  slideT: number;
  slideQueued: boolean;
  doubleUsed: boolean;
  flipT: number;
  jumpBuf: number;
  grace: number;
  powerAnim: number;
  pump: number;
  falling: boolean;
}

interface RunStats {
  coins: number;
  bank: number;
  coinScore: number;
  milk: number;
  toys: number;
  stars: number;
  gifts: number;
  jumps: number;
  magnet: number;
  powerups: number;
  shieldBreaks: number;
  time: number;
}

const freshPlayer = (): Player => ({
  x: 0, y: 0, vy: 0, lane: 0, grounded: true, sliding: false, slideT: 0, slideQueued: false, doubleUsed: false,
  flipT: -1, jumpBuf: 0, grace: 0, powerAnim: 0, pump: 0, falling: false,
});
const freshStats = (): RunStats => ({ coins: 0, bank: 0, coinScore: 0, milk: 0, toys: 0, stars: 0, gifts: 0, jumps: 0, magnet: 0, powerups: 0, shieldBreaks: 0, time: 0 });

export class GameManager {
  readonly root = new THREE.Group();
  readonly env = new EnvironmentManager();
  readonly obstacles = new ObstacleManager();
  readonly items = new CollectibleManager();
  readonly powers = new PowerUpManager();
  readonly particles = new Particles(260);
  private shadow: THREE.Mesh;
  rig: BabyRig | null = null;
  private appearance = "";

  state: State = "menu";
  paused = false;
  settings: Settings | null = null;
  p: Player = freshPlayer();
  stats: RunStats = freshStats();
  z = 0;
  dist = 0;
  speed = 0;
  time = 0;
  private menuZ = 0;
  private menuCam = 1;
  private menuSide = 0;
  private menuUp = 0;
  private dyingT = 0;
  private deathReason: "crash" | "fall" = "crash";
  private shake = 0;
  private hudT = 0;
  private coinSfxT = 0;
  private lastStep = 0;
  private yaw = 0;
  private lastTheme = "";
  private camPos = new THREE.Vector3(0, 3, 8);
  private camLook = new THREE.Vector3();
  private fov = 62;
  private overAnim: AnimMode = "gameover";
  private quality: QualityPreset = QUALITY.medium;

  constructor() {
    this.root.add(this.env.root, this.obstacles.root, this.items.root, this.particles.points);
    this.shadow = new THREE.Mesh(plane(1.3, 1.3), shadowMaterial());
    this.shadow.rotation.x = -Math.PI / 2;
    this.root.add(this.shadow);
    this.enterMenu();
  }

  // ------------------------------------------------------------------ setup
  setQuality(q: QualityPreset) {
    this.quality = q;
    this.env.setQuality(q);
    this.particles.setMax(q.particles);
  }

  setAppearance(sel: Selection) {
    const key = JSON.stringify(sel);
    if (key === this.appearance && this.rig) return;
    this.appearance = key;
    if (this.rig) this.root.remove(this.rig.root);
    resetAnimation();
    this.rig = buildBaby(sel);
    this.root.add(this.rig.root);
  }

  /** Menu / shop: baby idles on the road in a random themed street. */
  enterMenu() {
    this.state = "menu";
    this.paused = false;
    input.enabled = false;
    input.clear();
    this.powers.clear();
    this.stopFx();
    this.obstacles.enabled = false;
    this.obstacles.reset(0);
    this.items.reset();
    const theme = Math.floor(Math.random() * 5);
    this.dist = theme * BAND + 120;
    this.z = -this.dist;
    this.menuZ = this.z;
    this.p = freshPlayer();
    this.speed = 0;
    this.env.reset(this.dist);
    this.yaw = 0;
    this.time = 0;
    if (this.rig) this.rig.root.rotation.y = 0;
  }

  startRun() {
    this.state = "run";
    this.paused = false;
    input.enabled = true;
    input.clear();
    this.z = 0;
    this.dist = 0;
    this.speed = START_SPEED * 0.7;
    this.p = freshPlayer();
    this.stats = freshStats();
    this.powers.clear();
    this.stopFx();
    this.obstacles.enabled = true;
    this.obstacles.reset(0);
    this.items.reset();
    this.env.reset(0);
    this.lastTheme = this.env.themeName;
    this.shake = 0;
    this.lastStep = 0;
    this.yaw = this.rig?.root.rotation.y ?? 0;
    useHudStore.getState().set({ score: 0, distance: 0, coins: 0, speed: 0, powers: [], theme: this.env.themeName });
    useHudStore.getState().showBanner("Run, baby, run!");
  }

  private stopFx() {
    if (!this.rig) return;
    const f = this.rig.fx;
    f.shield.visible = f.magnet.visible = f.boost.visible = f.double.visible = f.jet.visible = false;
  }

  // ------------------------------------------------------------------ run logic
  private activate(type: PowerType) {
    this.powers.activate(type);
    this.stats.powerups++;
    if (type === "magnet") this.stats.magnet++;
    this.p.powerAnim = 0.55;
    audio.power();
    useHudStore.getState().showBanner(`${POWERUPS[type].name}!`);
    this.particles.burst(this.p.x, this.p.y + 0.6, this.z, POWERUPS[type].color, 22, 5, 3);
    if (type === "jetpack") {
      this.p.vy = 0;
      this.p.sliding = false;
      this.items.skyTrail(this.z - 18, this.p.lane, 42);
    }
  }

  private onPick = (c: Collectible) => {
    const s = this.stats;
    const mult = this.powers.has("double") ? 2 : 1;
    const hud = useHudStore.getState();
    const col = { coin: "#ffd23a", milk: "#9fe0ff", toy: "#ffd23a", star: "#fff08a", gift: "#ff8fab", power: "#ffffff" }[c.kind];
    this.particles.burst(c.x, c.y, c.z, c.kind === "power" ? POWERUPS[c.power!].color : col, c.kind === "coin" ? 5 : 14, 3, 2);
    this.p.pump = 1;
    switch (c.kind) {
      case "coin":
        s.coins++;
        s.bank += mult;
        s.coinScore += 10 * mult;
        if (this.time - this.coinSfxT > 0.05) {
          audio.coin();
          this.coinSfxT = this.time;
        }
        break;
      case "milk":
        s.milk++;
        s.bank += 10 * mult;
        s.coinScore += 50;
        audio.milk();
        hud.showBanner(`Milk! +${10 * mult}`);
        break;
      case "toy":
        s.toys++;
        s.bank += 5 * mult;
        s.coinScore += 30;
        audio.special();
        hud.showBanner(`Toy! +${5 * mult}`);
        break;
      case "star":
        s.stars++;
        s.bank += 3 * mult;
        s.coinScore += 100;
        audio.special();
        hud.showBanner("Star! +100");
        break;
      case "gift": {
        s.gifts++;
        audio.special();
        if (Math.random() < 0.65) {
          const n = Math.floor(rand(20, 50)) * mult;
          s.bank += n;
          hud.showBanner(`Gift! +${n} coins`);
        } else {
          this.activate(POWER_ORDER[Math.floor(Math.random() * POWER_ORDER.length)]);
        }
        break;
      }
      case "power":
        this.activate(c.power!);
        break;
    }
  }

  private jump() {
    const p = this.p;
    const sneakers = this.powers.has("sneakers");
    p.vy = sneakers ? SNEAKER_JUMP_V : JUMP_V;
    p.grounded = false;
    p.sliding = false;
    p.slideT = 0;
    p.doubleUsed = false;
    audio.jump();
    this.particles.burst(p.x, 0.1, this.z, "#e8e0d0", 5, 1.6, 0.8);
  }

  private handleInput() {
    const p = this.p;
    for (const a of input.drain()) {
      if (a === "left" && p.lane > -1) p.lane--;
      else if (a === "right" && p.lane < 1) p.lane++;
      else if (a === "jump") {
        if (this.powers.has("jetpack")) continue;
        if (p.grounded) this.jump();
        else if (!p.doubleUsed) {
          p.doubleUsed = true;
          p.vy = (this.powers.has("sneakers") ? SNEAKER_JUMP_V : DOUBLE_JUMP_V) * 0.9;
          p.flipT = 0;
          audio.doubleJump();
          this.particles.burst(p.x, p.y + 0.3, this.z, "#ffffff", 8, 2, 1);
        } else p.jumpBuf = JUMP_BUFFER;
      } else if (a === "slide") {
        if (this.powers.has("jetpack")) continue;
        if (p.grounded) {
          if (!p.sliding) audio.slide();
          p.sliding = true;
          p.slideT = SLIDE_TIME;
        } else {
          p.vy = Math.min(p.vy, -24);
          p.slideQueued = true;
        }
      }
    }
  }

  private updateRun(dt: number) {
    const p = this.p;
    const st = useGameStore.getState();
    void st;
    this.stats.time += dt;
    this.handleInput();

    const jet = this.powers.has("jetpack");
    const boost = this.powers.has("boost");

    // speed
    const target = speedAt(this.dist) * (boost ? 1.5 : 1);
    this.speed += (target - this.speed) * Math.min(1, 1.6 * dt);
    this.z -= this.speed * dt;
    this.dist = Math.max(this.dist, -this.z);

    // lateral
    p.x += (laneX(p.lane) - p.x) * Math.min(1, 15 * dt);

    // vertical
    const wasGrounded = p.grounded;
    if (jet) {
      p.y += (3.6 - p.y) * Math.min(1, 4 * dt);
      p.vy = 0;
      p.grounded = false;
      p.doubleUsed = false;
      p.flipT = -1;
    } else {
      p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y <= 0 && !p.falling) {
        p.y = 0;
        if (!p.grounded && p.vy < -5) {
          audio.land();
          this.particles.burst(p.x, 0.1, this.z, "#e8e0d0", 7, 2.2, 0.8);
        }
        p.vy = 0;
        p.grounded = true;
        p.flipT = -1;
        if (p.slideQueued) {
          p.slideQueued = false;
          p.sliding = true;
          p.slideT = SLIDE_TIME;
          audio.slide();
        }
        if (p.jumpBuf > 0) {
          p.jumpBuf = 0;
          this.jump();
        }
      } else if (p.y > 0.001) p.grounded = false;
    }
    void wasGrounded;
    if (p.jumpBuf > 0) p.jumpBuf -= dt;
    if (p.flipT >= 0) {
      p.flipT += dt / 0.55;
      if (p.flipT >= 1) p.flipT = -1;
    }
    if (p.sliding) {
      p.slideT -= dt;
      if (p.slideT <= 0 || !p.grounded) p.sliding = p.grounded && p.slideT > 0;
    }
    if (p.grace > 0) p.grace -= dt;
    if (p.powerAnim > 0) p.powerAnim -= dt;
    p.pump = Math.max(0, p.pump - dt * 3);

    // power-up timers
    for (const ended of this.powers.update(dt)) {
      audio.powerEnd();
      if (ended === "jetpack" || ended === "boost") p.grace = Math.max(p.grace, 1.6);
    }

    // world
    this.env.update(this.dist, this.z, dt);
    const rows = this.obstacles.update(dt, this.z, this.dist, this.speed);
    for (const r of rows) this.items.placeRow(r, -r.rowZ, this.powers.has("jetpack"));
    this.items.update(dt, p.x, p.y, this.z, this.speed, this.powers.has("magnet"), this.onPick);

    if (this.env.themeName !== this.lastTheme) {
      this.lastTheme = this.env.themeName;
      useHudStore.getState().showBanner(`Welcome to ${this.lastTheme}`);
    }

    this.collide();

    // footsteps
    if (p.grounded && !p.sliding && this.rig) {
      const n = Math.floor(this.rig.phase / Math.PI);
      if (n !== this.lastStep) {
        this.lastStep = n;
        audio.step();
      }
    }
  }

  private collide() {
    const p = this.p;
    const jet = this.powers.has("jetpack");
    const boost = this.powers.has("boost");
    const h = p.sliding ? SLIDE_H : STAND_H;
    const y0 = p.y;
    const y1 = p.y + h;
    for (const o of this.obstacles.list) {
      const dz = Math.abs(o.z - this.z);
      if (!o.counted && o.z > this.z + o.len / 2) {
        o.counted = true;
        if ((o.cat === "low" || o.cat === "gap") && Math.abs(o.x - p.x) < 1.7 && p.y > 0.3) this.stats.jumps++;
      }
      if (dz > o.len / 2 + 0.3) continue;
      if (o.cat === "gap") {
        if (Math.abs(o.x - p.x) < 1.25 && p.y < 0.12 && p.grace <= 0 && !jet && !boost) {
          this.die("fall");
          return;
        }
        continue;
      }
      if (Math.abs(o.x - p.x) > o.width / 2 + 0.42) continue;
      if (!(y1 > o.y0 + 0.05 && y0 < o.y1 - 0.05)) continue;
      // overlap
      if (jet || p.grace > 0) continue;
      if (boost) {
        this.smash(o);
        continue;
      }
      if (this.powers.has("shield")) {
        this.powers.end("shield");
        this.stats.shieldBreaks++;
        p.grace = 1.6;
        this.shake = 0.7;
        audio.shieldBreak();
        useHudStore.getState().showBanner("Shield broke!");
        this.smash(o);
        return;
      }
      this.die("crash");
      return;
    }
  }

  private smash(o: Obstacle) {
    this.particles.burst(o.x, 1.2, o.z, "#ffffff", 18, 6, 3);
    this.particles.burst(o.x, 1.2, o.z, "#ffd23a", 10, 5, 3);
    o.view.visible = false;
    o.y0 = 99;
    o.y1 = 99;
    o.cat = "moving";
  }

  private die(reason: "crash" | "fall") {
    if (this.state !== "run") return;
    this.state = "dying";
    this.deathReason = reason;
    this.dyingT = reason === "fall" ? 1.1 : 1.05;
    this.p.falling = reason === "fall";
    this.shake = 1;
    input.enabled = false;
    audio.hit();
    this.particles.burst(this.p.x, 0.8, this.z, "#ff6b6b", 16, 5, 3);
    this.particles.burst(this.p.x, 0.8, this.z, "#ffd23a", 10, 4, 3);
    if (reason === "fall") this.p.vy = -2;
    else this.speed = -4; // knock back so the baby bounces off instead of passing through
  }

  private updateDying(dt: number) {
    const p = this.p;
    this.dyingT -= dt;
    this.speed *= Math.exp(-(this.deathReason === "fall" ? 2 : 5) * dt);
    this.z -= this.speed * dt;
    if (this.deathReason === "fall") {
      p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
    }
    this.obstacles.update(dt, this.z, this.dist, 0);
    if (this.dyingT <= 0) this.finish(this.deathReason);
  }

  private finish(reason: "crash" | "fall" | "quit") {
    const s = this.stats;
    const dist = Math.floor(this.dist);
    const score = dist + s.coinScore;
    const distanceBonus = Math.floor(dist / 100);
    const store = useGameStore.getState();
    const summary: RunSummary = {
      distance: dist,
      score,
      coinsPicked: s.coins,
      bank: s.bank,
      distanceBonus,
      total: s.bank + distanceBonus,
      milk: s.milk, toys: s.toys, stars: s.stars, gifts: s.gifts, jumps: s.jumps,
      magnetUses: s.magnet, powerups: s.powerups, shieldBreaks: s.shieldBreaks,
      time: s.time,
      reason,
      newBest: false,
    };
    this.state = "over";
    input.enabled = false;
    this.powers.clear();
    this.stopFx();
    const isBest = score > store.bestScore && score > 0;
    this.overAnim = isBest ? "celebrate" : "gameover";
    if (reason === "quit") {
      store.finishRun(summary);
      this.enterMenu();
      return;
    }
    store.finishRun(summary);
    if (isBest) audio.record();
    else audio.gameOver();
    this.p.falling = false;
    this.p.y = 0;
    this.p.vy = 0;
  }

  quit() {
    if (this.state === "run" || this.state === "dying") this.finish("quit");
  }

  // ------------------------------------------------------------------ per frame
  frame(dt: number, camera: THREE.PerspectiveCamera, aspect: number) {
    dt = Math.min(dt, 1 / 20);
    const rig = this.rig;
    if (!rig) return;
    if (!this.paused) {
      this.time += dt;
      if (this.state === "run") this.updateRun(dt);
      else if (this.state === "dying") this.updateDying(dt);
      else if (this.state === "menu") this.env.update(this.dist, this.z, dt);
      else if (this.state === "over") this.env.update(this.dist, this.z, dt);
      this.particles.update(dt);
    }
    const p = this.p;

    // ---- rig transform
    const run = this.state === "run" || this.state === "dying";
    const targetYaw = run ? Math.PI : 0;
    this.yaw += (targetYaw - this.yaw) * Math.min(1, 9 * dt);
    const lean = (laneX(p.lane) - p.x) / LANE_W;
    rig.root.position.set(this.state === "menu" || this.state === "over" ? (this.state === "over" ? p.x : 0) : p.x, p.y, this.z);
    rig.root.rotation.y = this.yaw + (run ? lean * 0.35 : 0);

    // ---- animation
    let mode: AnimMode = "idle";
    if (this.state === "run") {
      if (p.powerAnim > 0) mode = "powerup";
      else if (this.powers.has("jetpack")) mode = "jump";
      else if (p.sliding) mode = "slide";
      else if (!p.grounded) mode = p.flipT >= 0 ? "doubleJump" : "jump";
      else mode = "run";
    } else if (this.state === "dying") mode = this.deathReason === "fall" ? "fall" : "hit";
    else if (this.state === "over") mode = this.overAnim;
    if (!this.paused) {
      animateBaby(rig, { mode, speed: this.state === "run" ? this.speed : 0, lean, flip: p.flipT, pump: p.pump, time: this.time }, dt);
      const f = rig.fx;
      const t = this.time;
      f.shield.visible = this.powers.has("shield");
      if (f.shield.visible) {
        f.shield.rotation.y = t;
        f.shield.scale.setScalar(1 + Math.sin(t * 6) * 0.03);
      }
      f.magnet.visible = this.powers.has("magnet");
      f.magnet.rotation.z = t * 3;
      f.magnet.rotation.x = Math.PI / 2 + Math.sin(t * 2) * 0.3;
      f.jet.visible = this.powers.has("jetpack");
      if (f.jet.visible) for (const fl of f.flames) fl.scale.set(1, 0.7 + Math.random() * 0.8, 1);
      f.boost.visible = this.powers.has("boost");
      f.boost.rotation.z = t * 6;
      f.double.visible = this.powers.has("double");
      f.double.rotation.x = Math.PI / 2;
      f.double.rotation.z = -t * 2;
      f.double.position.y = 0.5 + Math.sin(t * 4) * 0.05;
      if (f.jet.visible && Math.random() < 0.5) this.particles.burst(p.x, p.y + 0.2, this.z + 0.4, "#ffb347", 1, 1.5, -1);
      if (this.powers.has("boost") && Math.random() < 0.6) this.particles.burst(p.x, p.y + 0.5, this.z + 0.6, "#c58bff", 1, 1, 0);
    }
    this.shadow.position.set(rig.root.position.x, 0.05, this.z);
    const hh = Math.max(0, p.y);
    this.shadow.scale.setScalar(Math.max(0.3, 1.05 / (1 + hh * 0.35)));
    this.shadow.visible = p.y > -0.2;

    this.updateCamera(dt, camera, aspect);
    this.syncHud(dt);
  }

  private updateCamera(dt: number, camera: THREE.PerspectiveCamera, aspect: number) {
    const base = this.settings?.fov ?? 62;
    const portraitBoost = aspect < 1.2 ? 1 + (1.2 - aspect) * 0.5 : 1;
    let targetFov = Math.min(92, base * portraitBoost);
    const p = this.p;
    const desired = new THREE.Vector3();
    const look = new THREE.Vector3();
    let k = 8;
    if (this.state === "run" || this.state === "dying") {
      const boost = this.powers.has("boost");
      if (boost) targetFov += 10;
      targetFov += Math.min(8, Math.max(0, (this.speed - 12) * 0.35));
      const slide = p.sliding ? -0.35 : 0;
      const yy = p.falling ? Math.max(p.y, -1) * 0.2 : p.y * 0.45;
      const tall = aspect < 1;
      const back = (tall ? 9.4 : 6.8) + (boost ? 0.8 : 0);
      desired.set(p.x * 0.6, (tall ? 4.4 : 3.5) + yy + slide, this.z + back);
      look.set(p.x * 0.75, 1.1 + (p.falling ? 0 : p.y * 0.3), this.z - 9);
    } else if (this.state === "over") {
      const side = aspect > 1.2 ? 1.3 : 0; // landscape: baby sits right of the result panel
      const up = aspect <= 1.2 ? 0.9 : 0; // portrait: baby sits above the panel
      desired.set(p.x + 0.8 - side, 1.5 - up * 0.2, this.z + 4.3);
      look.set(p.x - side, 0.75 - up, this.z);
      k = 4;
    } else {
      // menu / shop showcase: gentle orbit
      const a = Math.sin(this.time * 0.35) * 0.55;
      const r = (aspect < 1 ? 5.2 : 4.1) * this.menuCam;
      const sx = aspect > 1.2 ? this.menuSide : 0;
      const up = aspect <= 1.2 ? this.menuUp : 0;
      desired.set(Math.sin(a) * r + sx, 1.35 + Math.sin(this.time * 0.5) * 0.06, this.menuZ + Math.cos(a) * r);
      look.set(sx, 0.8 - up, this.menuZ);
      k = 3;
    }
    const f = 1 - Math.exp(-k * dt);
    this.camPos.lerp(desired, f);
    this.camLook.lerp(look, f);
    this.shake *= Math.exp(-5 * dt);
    const sx = (Math.random() - 0.5) * this.shake * 0.6;
    const sy = (Math.random() - 0.5) * this.shake * 0.6;
    camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    camera.lookAt(this.camLook);
    this.fov += (targetFov - this.fov) * Math.min(1, 4 * dt);
    if (Math.abs(camera.fov - this.fov) > 0.05) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }
  }

  /** zoom: camera distance factor; side/up: shift the baby away from a UI panel (landscape: left, portrait: up). */
  setMenuView(zoom: number, side: number, up: number) {
    this.menuCam = zoom;
    this.menuSide = side;
    this.menuUp = up;
  }

  /** snap the chase camera (used when a run starts so it doesn't swoop in) */
  snapCamera() {
    this.camPos.set(this.p.x * 0.6, 3.5, this.z + 8);
    this.camLook.set(0, 1.1, this.z - 9);
  }

  private syncHud(dt: number) {
    this.hudT += dt;
    if (this.hudT < 0.066) return;
    this.hudT = 0;
    if (this.state !== "run" && this.state !== "dying") return;
    const hud = useHudStore.getState();
    const s = this.stats;
    hud.set({
      score: Math.floor(this.dist) + s.coinScore,
      distance: Math.floor(this.dist),
      coins: s.bank,
      speed: Math.round(this.speed * 3.6),
      powers: this.powers.status(),
      theme: this.env.themeName,
    });
  }

  difficulty() {
    return difficulty(this.dist);
  }

  dispose() {
    this.particles.dispose();
    this.items.dispose();
    this.env.dispose();
    (this.shadow.material as THREE.Material).dispose();
    disposeShadow();
    disposeCollectibleGeos();
    disposeShared();
  }
}
