import * as THREE from "three";
import { BAND, ROAD_HALF, SEG_LEN, SPAWN_AHEAD, DESPAWN_BEHIND, QUALITY, type QualityPreset } from "@/data/config";
import { THEMES, themeBlend, themeIndexAt } from "@/data/environments";
import { box, m, mat, plane, rand, pick, sph } from "@/game/core/Shared";
import { PROPS, disposeFacades, type PropDef } from "./PropFactory";

interface Segment {
  idx: number;
  group: THREE.Group;
}
interface ActiveProp {
  group: THREE.Group;
  key: string;
  z: number;
}

const _a = new THREE.Color();
const _b = new THREE.Color();

/** Endless road, themed roadside props, sky/fog cross-fades and clouds. All objects are pooled. */
export class EnvironmentManager {
  readonly root = new THREE.Group();
  private segs: Segment[] = [];
  private freeSegs: Segment[] = [];
  private props: ActiveProp[] = [];
  private free = new Map<string, THREE.Group[]>();
  private nextPropZ = 0;
  private clouds: THREE.Group[] = [];
  private quality: QualityPreset = QUALITY.medium;

  readonly groundMat = new THREE.MeshLambertMaterial({ color: "#b9c3cf" });
  readonly roadMat = new THREE.MeshLambertMaterial({ color: "#4b5160" });
  readonly curbMat = new THREE.MeshLambertMaterial({ color: "#f4f0e6" });
  readonly lineMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  readonly sky = new THREE.Color("#7ed0ff");
  readonly fog = new THREE.Color("#c4e8ff");
  themeId = THEMES[0].id as string;
  themeName = THEMES[0].name;
  themeIdx = 0;

  constructor() {
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const s = m(sph(1, 8, 6), "#ffffff", (j - 1.5) * 1.1, Math.sin(j * 1.7) * 0.3, 0, c, { opacity: 0.92, basic: true });
        s.scale.set(1.5 + (j % 2) * 0.5, 1, 1);
      }
      c.userData.sp = rand(0.6, 1.6);
      this.root.add(c);
      this.clouds.push(c);
    }
  }

  setQuality(q: QualityPreset) {
    this.quality = q;
  }

  /** Rebuild everything around a given world distance (z = -dist). */
  reset(dist: number) {
    for (const s of this.segs) this.releaseSeg(s);
    this.segs = [];
    for (const p of this.props) this.releaseProp(p);
    this.props = [];
    this.nextPropZ = -dist + 20;
    this.updatePalette(dist);
    this.placeClouds(-dist);
  }

  update(dist: number, z: number, dt: number) {
    this.updatePalette(dist);
    // road segments
    const lo = Math.floor((dist - DESPAWN_BEHIND) / SEG_LEN);
    const hi = Math.floor((dist + SPAWN_AHEAD) / SEG_LEN);
    this.segs = this.segs.filter((s) => {
      if (s.idx < lo || s.idx > hi) {
        this.releaseSeg(s);
        return false;
      }
      return true;
    });
    const have = new Set(this.segs.map((s) => s.idx));
    for (let i = Math.max(lo, 0 - 3); i <= hi; i++) if (!have.has(i)) this.segs.push(this.makeSeg(i));

    // props
    const spawnTo = z - SPAWN_AHEAD;
    while (this.nextPropZ > spawnTo) {
      this.spawnProp(this.nextPropZ);
      this.nextPropZ -= rand(7, 12) * this.quality.props;
    }
    this.props = this.props.filter((p) => {
      if (p.z > z + DESPAWN_BEHIND) {
        this.releaseProp(p);
        return false;
      }
      return true;
    });

    // clouds drift and recycle
    for (const c of this.clouds) {
      c.position.x += c.userData.sp * dt;
      if (c.position.z > z + 40) this.placeCloud(c, z - SPAWN_AHEAD - rand(0, 80));
      if (c.position.x > 90) c.position.x = -90;
    }
  }

  private updatePalette(dist: number) {
    const { a, b, t } = themeBlend(dist);
    const A = THEMES[a];
    const B = THEMES[b];
    const mix = (target: THREE.Color, ca: string, cb: string) => target.set(_a.set(ca).lerp(_b.set(cb), t));
    mix(this.sky, A.sky, B.sky);
    mix(this.fog, A.fog, B.fog);
    this.groundMat.color.copy(_a.set(A.ground).lerp(_b.set(B.ground), t));
    this.roadMat.color.copy(_a.set(A.road).lerp(_b.set(B.road), t));
    this.curbMat.color.copy(_a.set(A.curb).lerp(_b.set(B.curb), t));
    this.lineMat.color.copy(_a.set(A.line).lerp(_b.set(B.line), t));
    const nearIdx = t > 0.5 ? b : a;
    if (nearIdx !== this.themeIdx) {
      this.themeIdx = nearIdx;
      this.themeId = THEMES[nearIdx].id;
      this.themeName = THEMES[nearIdx].name;
    }
  }

  private placeClouds(z: number) {
    for (const c of this.clouds) this.placeCloud(c, z - rand(-20, SPAWN_AHEAD));
  }
  private placeCloud(c: THREE.Group, z: number) {
    const side = Math.random() < 0.5 ? -1 : 1;
    c.position.set(side * rand(14, 70), rand(16, 30), z);
    const s = rand(2.2, 4.5);
    c.scale.set(s, s * 0.8, s);
  }

  // ---- road segments
  private makeSeg(idx: number): Segment {
    let s = this.freeSegs.pop();
    if (!s) {
      const g = new THREE.Group();
      const ground = new THREE.Mesh(plane(140, SEG_LEN), this.groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.04;
      g.add(ground);
      const road = new THREE.Mesh(box(ROAD_HALF * 2, 0.1, SEG_LEN), this.roadMat);
      road.position.y = -0.03;
      g.add(road);
      for (const sx of [-1, 1]) {
        const curb = new THREE.Mesh(box(0.5, 0.22, SEG_LEN), this.curbMat);
        curb.position.set(sx * (ROAD_HALF + 0.25), 0.07, 0);
        g.add(curb);
        const dash = new THREE.Mesh(box(0.14, 0.02, 7), this.lineMat);
        dash.position.set(sx * 1.3, 0.03, -SEG_LEN * 0.25);
        const dash2 = dash.clone();
        dash2.position.z = SEG_LEN * 0.25;
        g.add(dash, dash2);
      }
      s = { idx, group: g };
    }
    s.idx = idx;
    s.group.position.z = -(idx + 0.5) * SEG_LEN;
    s.group.visible = true;
    this.root.add(s.group);
    return s;
  }
  private releaseSeg(s: Segment) {
    this.root.remove(s.group);
    this.freeSegs.push(s);
  }

  // ---- props
  private spawnProp(z: number) {
    const dist = -z;
    const defs = PROPS[THEMES[themeIndexAt(dist)].id];
    const total = defs.reduce((a, d) => a + d.weight, 0);
    let r = Math.random() * total;
    let def: PropDef = defs[0];
    for (const d of defs) {
      r -= d.weight;
      if (r <= 0) {
        def = d;
        break;
      }
    }
    const key = `${THEMES[themeIndexAt(dist)].id}:${def.kind}`;
    const pool = this.free.get(key) ?? [];
    let g = pool.pop();
    if (!g) g = def.build(THEMES[themeIndexAt(dist)].palette);
    this.free.set(key, pool);
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = def.center ? 0 : side * (ROAD_HALF + 1.6 + def.radius + rand(0, 4.5));
    g.position.set(x, 0, z);
    g.rotation.y = def.center ? 0 : (side > 0 ? -Math.PI / 2 : Math.PI / 2) + rand(-0.04, 0.04);
    if (def.center) g.rotation.y = 0;
    this.root.add(g);
    this.props.push({ group: g, key, z });
    // tall buildings often get a neighbour further back, to fill the skyline
    if (!def.center && Math.random() < 0.55 && this.quality.props < 1.5) {
      const kind = pick(defs.filter((d) => !d.center));
      const key2 = `${THEMES[themeIndexAt(dist)].id}:${kind.kind}`;
      const pool2 = this.free.get(key2) ?? [];
      let g2 = pool2.pop();
      if (!g2) g2 = kind.build(THEMES[themeIndexAt(dist)].palette);
      this.free.set(key2, pool2);
      g2.position.set(-side * (ROAD_HALF + 1.6 + kind.radius + rand(0, 6)), 0, z + rand(-3, 3));
      g2.rotation.y = (-side > 0 ? -Math.PI / 2 : Math.PI / 2) + rand(-0.04, 0.04);
      this.root.add(g2);
      this.props.push({ group: g2, key: key2, z });
    }
  }
  private releaseProp(p: ActiveProp) {
    this.root.remove(p.group);
    const pool = this.free.get(p.key) ?? [];
    pool.push(p.group);
    this.free.set(p.key, pool);
  }

  dispose() {
    this.groundMat.dispose();
    this.roadMat.dispose();
    this.curbMat.dispose();
    this.lineMat.dispose();
    disposeFacades();
  }
}
export { BAND, mat };
