import * as THREE from "three";
import { DESPAWN_BEHIND, GRACE_DISTANCE, LANE_W, SPAWN_AHEAD, difficulty, laneX } from "@/data/config";
import { THEMES, themeIndexAt } from "@/data/environments";
import { pick, rand } from "@/game/core/Shared";
import type { ObstacleCat, ObstacleKind, ThemeId } from "@/game/core/types";
import { KIND_SPEC, buildObstacleView } from "./ObstacleFactory";

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  cat: ObstacleCat;
  lane: number;
  x: number;
  z: number;
  len: number;
  width: number;
  y0: number;
  y1: number;
  vz: number;
  patrol: { a: number; b: number; phase: number; speed: number } | null;
  view: THREE.Group;
  poolKey: string;
  counted: boolean;
}

export interface RowInfo {
  rowZ: number;
  safeLane: number;
  nextSafe: number;
  lowLanes: number[];
  full: "low" | "gap" | "overhead" | null;
  spacing: number;
}

type Pattern = "single" | "double" | "fullLow" | "fullOverhead" | "fullGap" | "mixedJump" | "slideSafe" | "moving";

const LOW_KINDS: Record<ThemeId, ObstacleKind[]> = {
  city: ["cone", "barrier", "construction"],
  toy: ["toyblock", "box", "cone"],
  candy: ["toyblock", "cone", "box"],
  park: ["box", "construction", "cone"],
  karachi: ["barrier", "cone", "box", "construction"],
};
const BLOCK_KINDS: Record<ThemeId, ObstacleKind[]> = {
  city: ["car", "bus", "truck", "car"],
  toy: ["tower", "ball", "car", "bus"],
  candy: ["tower", "ball", "car"],
  park: ["ball", "tower", "car"],
  karachi: ["car", "bus", "truck", "car"],
};
const FULL_LOW: Record<ThemeId, ObstacleKind> = { city: "barrier", toy: "toyblock", candy: "toyblock", park: "construction", karachi: "barrier" };

let uid = 1;

export class ObstacleManager {
  readonly root = new THREE.Group();
  list: Obstacle[] = [];
  private pool = new Map<string, THREE.Group[]>();
  private nextRowZ = 0;
  private safeLane = 0;
  private sinceFull = 99;
  private time = 0;
  /** extra obstacles spawn only while this is on (off in the menu) */
  enabled = true;

  reset(startZ: number) {
    for (const o of this.list) this.release(o);
    this.list = [];
    this.nextRowZ = startZ - GRACE_DISTANCE;
    this.safeLane = 0;
    this.sinceFull = 99;
    this.time = 0;
  }

  /** Spawns new rows ahead of the player. Returns the rows created this frame. */
  update(dt: number, playerZ: number, dist: number, speed: number): RowInfo[] {
    this.time += dt;
    const rows: RowInfo[] = [];
    if (this.enabled) {
      while (this.nextRowZ > playerZ - SPAWN_AHEAD) {
        const info = this.spawnRow(this.nextRowZ, -this.nextRowZ, speed);
        rows.push(info);
        this.nextRowZ -= info.spacing;
      }
    }
    for (const o of this.list) {
      if (o.vz !== 0) o.z += o.vz * dt;
      if (o.patrol) {
        const s = 0.5 + 0.5 * Math.sin(this.time * o.patrol.speed + o.patrol.phase);
        o.x = laneX(o.patrol.a) + (laneX(o.patrol.b) - laneX(o.patrol.a)) * s;
        o.view.rotation.z = -(o.x - laneX(o.patrol.a)) * 0.0 + Math.cos(this.time * o.patrol.speed + o.patrol.phase) * 0.2;
      }
      o.view.position.set(o.x, 0, o.z);
    }
    this.list = this.list.filter((o) => {
      if (o.z > playerZ + DESPAWN_BEHIND) {
        this.release(o);
        return false;
      }
      return true;
    });
    void dist;
    return rows;
  }

  private choosePattern(t: number): Pattern {
    const w: [Pattern, number][] = [["single", 5]];
    if (t > 0.1) w.push(["double", 2.5 + 4 * t]);
    if (this.sinceFull >= 1) {
      if (t > 0.04) w.push(["fullLow", 1.6]);
      if (t > 0.12) w.push(["fullOverhead", 1.2]);
      if (t > 0.18) w.push(["fullGap", 1]);
    }
    if (t > 0.22) w.push(["mixedJump", 1.5]);
    if (t > 0.3) w.push(["slideSafe", 1.1]);
    if (t > 0.26) w.push(["moving", 1.5 + 2 * t]);
    let r = Math.random() * w.reduce((a, b) => a + b[1], 0);
    for (const [p, wt] of w) {
      r -= wt;
      if (r <= 0) return p;
    }
    return "single";
  }

  private spawnRow(z: number, dist: number, speed: number): RowInfo {
    const t = difficulty(dist);
    const theme = THEMES[themeIndexAt(dist)].id;
    const safe = this.safeLane;
    const others = [-1, 0, 1].filter((l) => l !== safe);
    const lowLanes: number[] = [];
    let full: RowInfo["full"] = null;

    const low = () => pick(LOW_KINDS[theme]);
    const block = () => pick(BLOCK_KINDS[theme]);
    const put = (kind: ObstacleKind, lane: number, o: Partial<Obstacle> = {}) => this.add(kind, lane, z, theme, o);

    // gentle start: very first rows only have single low obstacles
    const pattern: Pattern = dist < GRACE_DISTANCE + 60 ? "single" : this.choosePattern(t);
    switch (pattern) {
      case "single": {
        const lane = pick(others);
        const useLow = Math.random() < 0.5 - t * 0.2;
        const k = useLow ? low() : block();
        put(k, lane);
        if (useLow) lowLanes.push(lane);
        break;
      }
      case "double": {
        const a = block();
        put(a, others[0]);
        if (Math.random() < 0.6) put(block(), others[1]);
        else {
          put(low(), others[1]);
          lowLanes.push(others[1]);
        }
        break;
      }
      case "fullLow": {
        const k = FULL_LOW[theme];
        for (const l of [-1, 0, 1]) put(k, l);
        lowLanes.push(-1, 0, 1);
        full = "low";
        break;
      }
      case "fullOverhead":
        for (const l of [-1, 0, 1]) put("overhead", l);
        full = "overhead";
        break;
      case "fullGap":
        for (const l of [-1, 0, 1]) put("gap", l);
        full = "gap";
        break;
      case "mixedJump":
        put(low(), safe);
        lowLanes.push(safe);
        for (const l of others) put(block(), l);
        break;
      case "slideSafe":
        put("overhead", safe);
        for (const l of others) put(block(), l);
        break;
      case "moving": {
        // the patrol sweeps between two *adjacent* lanes that are not the safe lane
        if (Math.abs(safe) === 1) {
          const a = others.find((l) => l === 0)!;
          const b = others.find((l) => l !== 0)!;
          put("patrol", a, { patrol: { a, b, phase: rand(0, 6), speed: rand(1.8, 2.6) } });
        } else {
          put("oncoming", others[0], { vz: rand(11, 15) });
          put(block(), others[1]);
        }
        break;
      }
    }

    this.sinceFull = full ? 0 : this.sinceFull + 1;
    // next safe lane moves at most one lane, so it is always reachable in time
    const opts = [safe];
    if (safe > -1) opts.push(safe - 1);
    if (safe < 1) opts.push(safe + 1);
    const nextSafe = Math.random() < 0.3 ? safe : pick(opts);
    this.safeLane = nextSafe;

    let spacing = speed * (2.0 - 0.8 * t);
    spacing = Math.min(44, Math.max(22, spacing)) * (full ? 1.15 : 1);
    return { rowZ: z, safeLane: safe, nextSafe, lowLanes, full, spacing };
  }

  private add(kind: ObstacleKind, lane: number, z: number, theme: ThemeId, o: Partial<Obstacle>) {
    const spec = KIND_SPEC[kind];
    const poolKey = `${kind}:${theme}`;
    let view = this.pool.get(poolKey)?.pop();
    if (!view) view = buildObstacleView(kind, theme);
    view.rotation.set(0, kind === "oncoming" ? Math.PI : Math.PI, 0);
    if (kind === "gap" || kind === "overhead") view.rotation.y = 0;
    const ob: Obstacle = {
      id: uid++,
      kind,
      cat: spec.cat,
      lane,
      x: laneX(lane),
      z,
      len: spec.len,
      width: spec.width,
      y0: spec.y0,
      y1: spec.y1,
      vz: 0,
      patrol: null,
      view,
      poolKey,
      counted: false,
      ...o,
    };
    // an oncoming car faces the player (+z); everything else faces away like normal traffic (-z)
    view.rotation.y = kind === "oncoming" ? 0 : Math.PI;
    if (kind === "gap" || kind === "overhead" || kind === "ball" || kind === "patrol" || kind === "tower" || kind === "box" || kind === "toyblock" || kind === "barrier" || kind === "construction" || kind === "cone") view.rotation.y = 0;
    view.position.set(ob.x, 0, z);
    this.root.add(view);
    this.list.push(ob);
    return ob;
  }

  private release(o: Obstacle) {
    this.root.remove(o.view);
    const p = this.pool.get(o.poolKey) ?? [];
    p.push(o.view);
    this.pool.set(o.poolKey, p);
  }
}
export { LANE_W };
