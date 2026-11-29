import * as THREE from "three";
import { THEMES } from "@/data/environments";
import { box, cone, cyl, m, mat, pick, rand, sph, torus } from "@/game/core/Shared";
import type { ThemeId } from "@/game/core/types";

export interface PropDef {
  kind: string;
  radius: number; // half footprint, used to keep props off the road
  center?: boolean;
  weight: number;
  build: (palette: string[]) => THREE.Group;
}

let facadeTex: THREE.CanvasTexture | null = null;
const facadeMats = new Map<string, THREE.Material>();
function facadeMat(color: string, rows: number): THREE.Material {
  if (!facadeTex) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 64, 64);
    for (const x of [8, 36]) {
      g.fillStyle = "#3b5b86";
      g.fillRect(x, 10, 20, 38);
      g.fillStyle = "rgba(255,255,255,0.35)";
      g.fillRect(x, 10, 8, 38);
      g.fillStyle = "#e9eef5";
      g.fillRect(x - 2, 48, 24, 4);
    }
    facadeTex = new THREE.CanvasTexture(c);
    facadeTex.colorSpace = THREE.SRGBColorSpace;
    facadeTex.wrapS = facadeTex.wrapT = THREE.RepeatWrapping;
  }
  const key = `${color}|${rows}`;
  let mm = facadeMats.get(key);
  if (!mm) {
    const t = facadeTex.clone();
    t.repeat.set(1.5, rows);
    t.needsUpdate = true;
    mm = new THREE.MeshLambertMaterial({ color, map: t });
    facadeMats.set(key, mm);
  }
  return mm;
}
export function disposeFacades() {
  facadeMats.forEach((x) => {
    (x as THREE.MeshLambertMaterial).map?.dispose();
    x.dispose();
  });
  facadeMats.clear();
  facadeTex?.dispose();
  facadeTex = null;
}

function building(palette: string[], rows: number): THREE.Group {
  const g = new THREE.Group();
  const h = rows * 3.2;
  const color = pick(palette);
  const body = new THREE.Mesh(box(5.5, h, 5.5), facadeMat(color, rows));
  body.position.y = h / 2;
  g.add(body);
  m(box(5.8, 0.4, 5.8), "#f4f0ea", 0, h + 0.2, 0, g);
  if (Math.random() < 0.5) m(cyl(0.8, 0.8, 1.2, 8), "#8d99ae", 1.2, h + 1, 1, g);
  return g;
}
const tree = (r = 1): THREE.Group => {
  const g = new THREE.Group();
  m(cyl(0.22 * r, 0.3 * r, 1.8 * r, 6), "#7a4b2a", 0, 0.9 * r, 0, g);
  m(sph(1.2 * r, 8, 6), "#4fbf5a", 0, 2.6 * r, 0, g);
  m(sph(0.85 * r, 8, 6), "#63d36e", 0.5 * r, 3.5 * r, 0.2 * r, g);
  return g;
};
const lamp = (): THREE.Group => {
  const g = new THREE.Group();
  m(cyl(0.12, 0.16, 5, 6), "#5b6475", 0, 2.5, 0, g);
  m(box(1.2, 0.12, 0.12), "#5b6475", 0.55, 5, 0, g);
  m(sph(0.25, 8, 6), "#fff3b0", 1.1, 4.9, 0, g, { emissive: "#c9a400" });
  return g;
};
const lolly = (c: string): THREE.Group => {
  const g = new THREE.Group();
  m(cyl(0.12, 0.12, 4, 6), "#ffffff", 0, 2, 0, g);
  const d = m(cyl(1.3, 1.3, 0.3, 16), c, 0, 4.5, 0, g);
  d.rotation.x = Math.PI / 2;
  const d2 = m(cyl(0.8, 0.8, 0.34, 14), "#ffffff", 0, 4.5, 0, g);
  d2.rotation.x = Math.PI / 2;
  const d3 = m(cyl(0.4, 0.4, 0.38, 12), c, 0, 4.5, 0, g);
  d3.rotation.x = Math.PI / 2;
  return g;
};
const balloonCluster = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.8;
    const y = 4 + (i % 2) * 0.8;
    m(sph(0.7, 10, 8), palette[i % palette.length], x, y, 0, g).scale.y = 1.2;
    m(cyl(0.02, 0.02, y - 0.5, 4), "#eeeeee", x * 0.5, (y - 0.5) / 2, 0, g);
  }
  return g;
};
const shopFront = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  const c = pick(palette);
  m(box(5.5, 6.5, 5), pick(["#f1d9a8", "#e8c58f", "#f6e4c1", "#e7b98a"]), 0, 3.25, 0, g);
  m(box(5.7, 0.9, 1.2), c, 0, 4.1, 2.6, g);
  m(box(4.6, 1.1, 0.3), "#2b2b33", 0, 1.7, 2.6, g);
  for (let i = 0; i < 6; i++) m(box(0.92, 0.45, 1.6), i % 2 ? "#ffffff" : c, -2.3 + i * 0.92 + 0.46, 3.0, 3.1, g).rotation.x = 0.4;
  m(box(1.2, 1.2, 0.2), pick(palette), 0, 5.6, 2.55, g);
  return g;
};
const mosque = (): THREE.Group => {
  const g = new THREE.Group();
  m(box(6, 4, 6), "#f6efe0", 0, 2, 0, g);
  const dome = m(sph(2.4, 14, 10), "#2a9d8f", 0, 4.2, 0, g);
  dome.scale.y = 0.95;
  m(cone(0.18, 1.2, 6), "#ffd23a", 0, 7.2, 0, g);
  for (const sx of [-1, 1]) {
    m(cyl(0.4, 0.5, 7, 8), "#f6efe0", sx * 3.6, 3.5, 2.4, g);
    m(cone(0.5, 1.2, 8), "#2a9d8f", sx * 3.6, 7.6, 2.4, g);
  }
  m(box(1.6, 2.4, 0.2), "#1d7874", 0, 1.3, 3.05, g);
  return g;
};
const rickshaw = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  const c = pick(palette);
  m(box(1.5, 1.0, 2.2), c, 0, 0.9, 0, g);
  m(box(1.6, 0.12, 2.0), "#ffd23a", 0, 1.9, -0.1, g);
  m(box(0.08, 1.0, 0.08), "#222", 0.7, 1.4, 0.8, g);
  m(box(0.08, 1.0, 0.08), "#222", -0.7, 1.4, 0.8, g);
  for (const [x, z] of [[-0.7, 0.8], [0.7, 0.8], [0, -0.9]] as const) m(cyl(0.32, 0.32, 0.2, 10), "#222", x, 0.32, z, g).rotation.z = Math.PI / 2;
  return g;
};
const bus = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  m(box(2.6, 2.6, 7.5), pick(palette), 0, 1.9, 0, g);
  m(box(2.7, 0.5, 7.6), "#ffd23a", 0, 2.1, 0, g);
  m(box(2.7, 0.5, 7.6), "#e63946", 0, 1.2, 0, g);
  for (let i = 0; i < 4; i++) m(box(2.72, 0.7, 1.1), "#7fb8e8", 0, 2.8, -2.6 + i * 1.7, g);
  for (const z of [-2.4, 2.4]) for (const x of [-1.3, 1.3]) m(cyl(0.5, 0.5, 0.3, 10), "#222", x, 0.5, z, g).rotation.z = Math.PI / 2;
  return g;
};
const bear = (): THREE.Group => {
  const g = new THREE.Group();
  const b = "#b9783d";
  m(sph(1.7, 12, 9), b, 0, 1.7, 0, g);
  m(sph(0.9, 10, 8), "#d9a066", 0, 1.5, 1.25, g);
  m(sph(1.15, 12, 9), b, 0, 3.8, 0, g);
  m(sph(0.45, 8, 6), b, -0.95, 4.7, 0, g);
  m(sph(0.45, 8, 6), b, 0.95, 4.7, 0, g);
  m(sph(0.5, 8, 6), "#d9a066", 0, 3.5, 0.85, g);
  m(sph(0.16, 6, 5), "#222", 0, 3.7, 1.3, g);
  m(sph(0.12, 6, 5), "#222", -0.4, 4.1, 1.0, g);
  m(sph(0.12, 6, 5), "#222", 0.4, 4.1, 1.0, g);
  m(sph(0.6, 8, 6), b, -1.6, 2.2, 0.3, g);
  m(sph(0.6, 8, 6), b, 1.6, 2.2, 0.3, g);
  return g;
};
const blocks = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) m(box(2, 2, 2), palette[(i + Math.floor(Math.random() * 3)) % palette.length], (i === 2 ? 0 : (i - 0.5) * 2.1), i === 2 ? 3.1 : 1, 0, g);
  m(box(0.9, 0.9, 0.1), "#ffffff", 0, 1, 1.01, g);
  return g;
};
const bigBall = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  const c = pick(palette);
  m(sph(1.8, 14, 10), c, 0, 1.8, 0, g);
  m(torus(1.8, 0.12, 24), "#ffffff", 0, 1.8, 0, g);
  const t = m(torus(1.8, 0.12, 24), "#ffffff", 0, 1.8, 0, g);
  t.rotation.y = Math.PI / 2;
  return g;
};
const toyHouse = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  m(box(4, 3, 4), pick(palette), 0, 1.5, 0, g);
  const roof = m(cone(3.2, 2, 4), "#ff595e", 0, 4, 0, g);
  roof.rotation.y = Math.PI / 4;
  m(box(1, 1.6, 0.1), "#fff3b0", 0, 0.8, 2.02, g);
  m(box(0.9, 0.9, 0.1), "#8ecae6", 1.2, 2, 2.02, g);
  return g;
};
const toyTrain = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    m(box(2, 1.6, 2.6), palette[i % palette.length], 0, 1.2, i * 3, g);
    for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) m(cyl(0.4, 0.4, 0.2, 10), "#333", x * 1.0, 0.4, i * 3 + z, g).rotation.z = Math.PI / 2;
  }
  m(cyl(0.4, 0.4, 1.2, 8), "#222", 0, 2.6, 0, g);
  return g;
};
const donut = (c: string): THREE.Group => {
  const g = new THREE.Group();
  const t = m(torus(1.6, 0.8, 20), "#e0a96d", 0, 2.4, 0, g);
  t.rotation.y = Math.PI / 2;
  const f = m(torus(1.6, 0.82, 20), c, 0, 2.55, 0, g);
  f.rotation.y = Math.PI / 2;
  f.scale.set(1, 1, 0.75);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    m(box(0.1, 0.1, 0.3), ["#fff", "#ffd23a", "#6ee7ff"][i % 3], 0, 2.5 + Math.sin(a) * 1.6, Math.cos(a) * 1.6, g);
  }
  return g;
};
const cupcake = (c: string): THREE.Group => {
  const g = new THREE.Group();
  m(cyl(1.5, 1.0, 1.8, 12), "#d9a066", 0, 0.9, 0, g);
  m(sph(1.6, 12, 9), c, 0, 2.3, 0, g).scale.y = 0.8;
  m(sph(1.0, 10, 8), c, 0, 3.4, 0, g);
  m(sph(0.35, 8, 6), "#e63946", 0, 4.3, 0, g);
  return g;
};
const choco = (): THREE.Group => {
  const g = new THREE.Group();
  m(box(4.4, 2.2, 3), "#6b3a1e", 0, 1.1, 0, g);
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) m(box(1.2, 0.9, 0.1), "#84492a", -1.4 + x * 1.4, 0.55 + y * 1.1, 1.52, g);
  m(box(3, 1.6, 2.4), "#7a4426", 0.4, 3.0, 0, g);
  return g;
};
const gumdrop = (c: string): THREE.Group => {
  const g = new THREE.Group();
  m(sph(1.5, 12, 9), c, 0, 0.8, 0, g).scale.set(1, 1.1, 1);
  return g;
};
const candyCane = (): THREE.Group => {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) m(cyl(0.22, 0.22, 0.7, 8), i % 2 ? "#ffffff" : "#e63946", 0, 0.35 + i * 0.7, 0, g);
  const t = m(torus(0.7, 0.22, 12), "#e63946", 0.7, 4.2, 0, g);
  t.rotation.z = 0;
  return g;
};
const flowers = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const x = rand(-1.5, 1.5);
    const z = rand(-1.5, 1.5);
    const h = rand(0.7, 1.3);
    m(cyl(0.04, 0.04, h, 4), "#3a9d4f", x, h / 2, z, g);
    m(sph(0.3, 6, 5), palette[i % palette.length], x, h + 0.1, z, g);
    m(sph(0.12, 5, 4), "#ffd93d", x, h + 0.3, z, g);
  }
  return g;
};
const slide = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  const c = pick(palette);
  m(box(1.6, 0.2, 1.4), "#ffd93d", 0, 2.6, 0, g);
  for (const sx of [-0.7, 0.7]) m(cyl(0.07, 0.07, 2.6, 6), "#4d96ff", sx, 1.3, -0.5, g);
  const ramp = m(box(1.2, 0.12, 3.6), c, 0, 1.3, 2.4, g);
  ramp.rotation.x = 0.55;
  m(box(0.9, 0.2, 0.2), "#4d96ff", 0, 1.2, -0.7, g);
  return g;
};
const swing = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (const sz of [-1.4, 1.4]) {
    const a = m(cyl(0.08, 0.08, 3.6, 6), "#ff6b6b", -1.2, 1.7, sz, g);
    a.rotation.z = 0.35;
    const b = m(cyl(0.08, 0.08, 3.6, 6), "#ff6b6b", 1.2, 1.7, sz, g);
    b.rotation.z = -0.35;
  }
  m(cyl(0.09, 0.09, 3.2, 6), "#ff6b6b", 0, 3.2, 0, g).rotation.x = Math.PI / 2;
  for (const sz of [-0.5, 0.5]) {
    m(cyl(0.02, 0.02, 2.3, 4), "#555", 0, 2.0, sz, g);
    m(box(0.2, 0.06, 0.6), pick(palette), 0, 0.8, sz, g).scale.x = 1;
  }
  return g;
};
const bench = (): THREE.Group => {
  const g = new THREE.Group();
  m(box(2.4, 0.15, 0.8), "#b5793c", 0, 0.8, 0, g);
  m(box(2.4, 0.7, 0.12), "#b5793c", 0, 1.3, -0.4, g);
  for (const sx of [-1, 1]) m(box(0.12, 0.8, 0.7), "#444", sx * 1.1, 0.4, 0, g);
  return g;
};
const fence = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    m(box(0.35, 1.4, 0.2), palette[i % palette.length], 0, 0.7, i * 0.8 - 2.4, g);
    m(cone(0.2, 0.3, 4), palette[i % palette.length], 0, 1.55, i * 0.8 - 2.4, g);
  }
  m(box(0.12, 0.12, 5.6), "#ffffff", 0, 0.5, 0, g);
  return g;
};
const billboard = (palette: string[]): THREE.Group => {
  const g = new THREE.Group();
  for (const sz of [-1.6, 1.6]) m(cyl(0.14, 0.14, 4, 6), "#5b6475", 0, 2, sz, g);
  m(box(0.3, 2.2, 4.8), pick(palette), 0, 4.8, 0, g);
  m(box(0.34, 0.8, 3.6), "#ffffff", 0, 4.9, 0, g);
  return g;
};
const bridge = (): THREE.Group => {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    m(box(0.8, 7, 0.8), "#c7ced8", sx * 7.3, 3.5, 0, g);
    m(box(0.3, 0.9, 0.3), "#ff6b6b", sx * 7.3, 7.2, 0, g);
  }
  m(box(16.4, 0.6, 2.2), "#aab3c2", 0, 7, 0, g);
  m(box(16.4, 0.9, 0.12), "#ffd166", 0, 7.7, 1.05, g);
  m(box(16.4, 0.9, 0.12), "#ffd166", 0, 7.7, -1.05, g);
  return g;
};

const P = (kind: string, radius: number, weight: number, build: PropDef["build"], center = false): PropDef => ({ kind, radius, weight, build, center });
const th = (id: ThemeId) => THEMES.find((t) => t.id === id)!.palette;

export const PROPS: Record<ThemeId, PropDef[]> = {
  city: [
    P("b9", 3, 3, (p) => building(p, 3)),
    P("b12", 3, 3, (p) => building(p, 4)),
    P("b15", 3, 2, (p) => building(p, 5)),
    P("lamp", 1, 3, () => lamp()),
    P("tree", 1.5, 2, () => tree()),
    P("board", 2.5, 1, billboard),
    P("bridge", 8, 0.4, () => bridge(), true),
  ],
  toy: [
    P("bear", 2.4, 2, () => bear()),
    P("blocks", 2.4, 2, blocks),
    P("ball", 2, 2, bigBall),
    P("house", 2.5, 2, toyHouse),
    P("train", 2, 1.5, toyTrain),
    P("lolly", 1.4, 1, () => lolly(pick(th("toy")))),
  ],
  candy: [
    P("lolly", 1.4, 3, () => lolly(pick(th("candy")))),
    P("donut", 2.4, 2, () => donut(pick(["#ff6fb5", "#b388ff", "#6ee7d5"]))),
    P("cup", 1.8, 2, () => cupcake(pick(th("candy")))),
    P("choco", 2.5, 2, () => choco()),
    P("gum", 1.6, 2, () => gumdrop(pick(th("candy")))),
    P("cane", 1, 2, () => candyCane()),
  ],
  park: [
    P("tree", 1.8, 4, () => tree(1.3)),
    P("flowers", 2, 3, flowers),
    P("slide", 2, 1.5, slide),
    P("swing", 2, 1.5, swing),
    P("balloon", 1.5, 2, balloonCluster),
    P("bench", 1.4, 1.5, () => bench()),
    P("fence", 1, 2, fence),
  ],
  karachi: [
    P("shop", 3, 4, shopFront),
    P("mosque", 3.5, 1.2, () => mosque()),
    P("rick", 1.2, 2, rickshaw),
    P("bus", 1.5, 1.2, bus),
    P("lamp", 1, 2, () => lamp()),
    P("tree", 1.5, 1.2, () => tree(0.9)),
  ],
};

export const SKY_PALETTES = THEMES;
export { mat };
