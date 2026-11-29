import * as THREE from "three";
import { COIN_SPACING, DESPAWN_BEHIND, MAX_COINS, MAX_SPECIALS, difficulty, laneX } from "@/data/config";
import { POWER_ORDER } from "@/data/powerups";
import { mat, pick } from "@/game/core/Shared";
import type { CollectKind, PowerType } from "@/game/core/types";
import type { RowInfo } from "@/game/obstacles/ObstacleManager";
import { buildCollectible, coinGeo, disposeCollectibleGeos } from "./CollectibleFactory";

export interface Collectible {
  kind: CollectKind;
  power?: PowerType;
  x: number;
  y: number;
  z: number;
  phase: number;
  slot: number; // coin instance slot, or -1
  view: THREE.Group | null;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

export class CollectibleManager {
  readonly root = new THREE.Group();
  readonly coins: THREE.InstancedMesh;
  list: Collectible[] = [];
  private freeSlots: number[] = [];
  private pool = new Map<string, THREE.Group[]>();
  private specialsActive = 0;
  private sincePower = 0;
  private time = 0;
  private coinMat: THREE.MeshLambertMaterial;

  constructor() {
    this.coinMat = new THREE.MeshLambertMaterial({ color: "#ffd23a", emissive: "#8a6000" });
    this.coins = new THREE.InstancedMesh(coinGeo(), this.coinMat, MAX_COINS);
    this.coins.frustumCulled = false;
    this.root.add(this.coins);
    this.clearSlots();
  }

  private clearSlots() {
    this.freeSlots = [];
    for (let i = MAX_COINS - 1; i >= 0; i--) {
      this.freeSlots.push(i);
      this.coins.setMatrixAt(i, HIDE);
    }
    this.coins.instanceMatrix.needsUpdate = true;
  }

  reset() {
    for (const c of this.list) if (c.view) this.releaseView(c);
    this.list = [];
    this.specialsActive = 0;
    this.sincePower = 0;
    this.clearSlots();
  }

  /** Place collectibles in the corridor after a freshly spawned obstacle row. */
  placeRow(row: RowInfo, dist: number, jetpack: boolean) {
    const z0 = row.rowZ - 7;
    const z1 = row.rowZ - row.spacing + 7;
    const len = z0 - z1;
    if (len < 8) return;
    const n = Math.floor(len / COIN_SPACING);
    const t = difficulty(dist);
    const style = Math.random();
    const from = laneX(row.safeLane);
    const to = laneX(row.nextSafe);

    // arcs over low obstacles reward jumping
    for (const l of row.lowLanes) this.arc(laneX(l), row.rowZ, 7);
    if (row.full === "overhead") for (let i = -3; i <= 3; i++) this.coin(from, 0.45, row.rowZ + i * 1.6);

    if (!jetpack) {
      if (style < 0.5) {
        // straight / lane-change line
        for (let i = 0; i < n; i++) {
          const k = i / Math.max(1, n - 1);
          this.coin(from + (to - from) * smooth(Math.min(1, Math.max(0, (k - 0.35) / 0.4))), 0.55, z0 - i * COIN_SPACING);
        }
      } else if (style < 0.72) {
        // snake path inside the safe corridor
        const amp = Math.min(1.2, 0.5 + t);
        for (let i = 0; i < n; i++) {
          const k = i / Math.max(1, n - 1);
          const base = from + (to - from) * smooth(k);
          this.coin(base + Math.sin(k * Math.PI * 2) * amp * (k < 0.15 || k > 0.85 ? 0.2 : 1), 0.55, z0 - i * COIN_SPACING);
        }
      } else if (style < 0.88) {
        // a hop-hop sequence of arcs in the safe lane
        const mid = (z0 + z1) / 2;
        this.arc(from + (to - from) * 0.3, mid + 5, 6);
        this.arc(from + (to - from) * 0.7, mid - 5, 6);
      } else {
        // reward path: a long, tight line
        for (let i = 0; i < n + 3; i++) this.coin(from + (to - from) * smooth(i / (n + 2)), 0.55, z0 + 3 - i * COIN_SPACING * 0.9);
      }
    }

    // specials
    const midZ = (z0 + z1) / 2;
    const midX = (from + to) / 2;
    const r = Math.random();
    if (r < 0.1) this.special("milk", midX, 0.9, midZ);
    else if (r < 0.17) this.special("toy", midX, 0.9, midZ);
    else if (r < 0.22) this.special("star", midX, 1.0, midZ);
    else if (r < 0.26) this.special("gift", midX, 0.9, midZ);
    this.sincePower += row.spacing;
    if (this.sincePower > 380 && Math.random() < 0.3 && dist > 120) {
      this.sincePower = 0;
      this.special("power", from, 1.0, row.rowZ - row.spacing * 0.5, pick(POWER_ORDER));
    }
  }

  private arc(x: number, zc: number, halfLen: number) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      this.coin(x, 0.9 + Math.sin(k * Math.PI) * 1.9, zc + halfLen - k * halfLen * 2);
    }
  }

  skyTrail(z: number, lane: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.coin(laneX(lane) + Math.sin(i * 0.25) * 2.2, 4.0, z - i * 2.4);
    }
  }

  coin(x: number, y: number, z: number) {
    const slot = this.freeSlots.pop();
    if (slot === undefined) return;
    this.list.push({ kind: "coin", x, y, z, phase: Math.random() * 6, slot, view: null });
  }

  special(kind: Exclude<CollectKind, "coin">, x: number, y: number, z: number, power?: PowerType) {
    if (this.specialsActive >= MAX_SPECIALS) return;
    const key = kind === "power" ? `power:${power}` : kind;
    let view = this.pool.get(key)?.pop();
    if (!view) view = buildCollectible(kind, power);
    view.position.set(x, y, z);
    this.root.add(view);
    this.specialsActive++;
    this.list.push({ kind, power, x, y, z, phase: Math.random() * 6, slot: -1, view });
  }

  private releaseView(c: Collectible) {
    if (!c.view) return;
    this.root.remove(c.view);
    const key = c.kind === "power" ? `power:${c.power}` : c.kind;
    const p = this.pool.get(key) ?? [];
    p.push(c.view);
    this.pool.set(key, p);
    c.view = null;
    this.specialsActive--;
  }

  /**
   * Moves, animates and picks up collectibles. Calls onPick for every collected item.
   * magnet pulls coins from far away towards the player.
   */
  update(dt: number, px: number, py: number, pz: number, speed: number, magnet: boolean, onPick: (c: Collectible) => void) {
    this.time += dt;
    const reachZ = 0.95 + speed * dt;
    const keep: Collectible[] = [];
    let dirty = false;
    for (const c of this.list) {
      if (magnet && (c.kind === "coin" || c.kind === "milk" || c.kind === "toy" || c.kind === "star")) {
        const dx = px - c.x;
        const dy = py + 0.6 - c.y;
        const dz = pz - c.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 12 * 12 && c.z < pz - 1.5) {
          const d = Math.sqrt(d2) || 1;
          const pull = Math.min(d, (26 + speed) * dt);
          c.x += (dx / d) * pull;
          c.y += (dy / d) * pull;
          c.z += (dz / d) * pull;
        }
      }
      const dx = Math.abs(c.x - px);
      const dz = Math.abs(c.z - pz);
      const dy = Math.abs(c.y - (py + 0.55));
      const size = c.kind === "power" ? 1.5 : 1.15;
      if (dx < size && dz < reachZ + (c.kind === "power" ? 0.5 : 0) && dy < (c.kind === "power" ? 1.5 : 1.25)) {
        if (c.slot >= 0) {
          this.coins.setMatrixAt(c.slot, HIDE);
          this.freeSlots.push(c.slot);
          dirty = true;
        }
        this.releaseView(c);
        onPick(c);
        continue;
      }
      if (c.z > pz + DESPAWN_BEHIND) {
        if (c.slot >= 0) {
          this.coins.setMatrixAt(c.slot, HIDE);
          this.freeSlots.push(c.slot);
          dirty = true;
        }
        this.releaseView(c);
        continue;
      }
      if (c.slot >= 0) {
        _e.set(0, this.time * 3.2 + c.phase, 0);
        _q.setFromEuler(_e);
        _p.set(c.x, c.y + Math.sin(this.time * 3 + c.phase) * 0.05, c.z);
        _s.set(1, 1, 1);
        _m.compose(_p, _q, _s);
        this.coins.setMatrixAt(c.slot, _m);
        dirty = true;
      } else if (c.view) {
        c.view.position.set(c.x, c.y + Math.sin(this.time * 2.6 + c.phase) * 0.12, c.z);
        c.view.rotation.y = this.time * (c.kind === "power" ? 1.4 : 2.2) + c.phase;
      }
      keep.push(c);
    }
    this.list = keep;
    if (dirty) this.coins.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.coinMat.dispose();
    this.coins.dispose();
    disposeCollectibleGeos();
  }
}
export { mat };
