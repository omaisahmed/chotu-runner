import * as THREE from "three";
import { THEMES } from "@/data/environments";
import { box, cone, cyl, m, pick, sph, torus } from "@/game/core/Shared";
import type { ObstacleCat, ObstacleKind, ThemeId } from "@/game/core/types";

export interface KindSpec {
  cat: ObstacleCat;
  len: number; // z extent
  width: number; // x extent
  y0: number;
  y1: number;
}

export const KIND_SPEC: Record<ObstacleKind, KindSpec> = {
  cone: { cat: "low", len: 0.9, width: 1.0, y0: 0, y1: 0.95 },
  barrier: { cat: "low", len: 0.7, width: 2.1, y0: 0, y1: 0.85 },
  construction: { cat: "low", len: 0.8, width: 2.1, y0: 0, y1: 0.95 },
  box: { cat: "low", len: 1.3, width: 1.5, y0: 0, y1: 1.1 },
  toyblock: { cat: "low", len: 1.4, width: 1.5, y0: 0, y1: 1.2 },
  overhead: { cat: "overhead", len: 0.9, width: 2.3, y0: 0.7, y1: 3.4 },
  car: { cat: "blocker", len: 3.8, width: 2.0, y0: 0, y1: 2.8 },
  bus: { cat: "blocker", len: 8, width: 2.2, y0: 0, y1: 3.4 },
  truck: { cat: "blocker", len: 6.5, width: 2.2, y0: 0, y1: 3.3 },
  tower: { cat: "blocker", len: 1.8, width: 1.9, y0: 0, y1: 3.4 },
  ball: { cat: "blocker", len: 2.4, width: 2.3, y0: 0, y1: 2.8 },
  gap: { cat: "gap", len: 5, width: 2.4, y0: 0, y1: 0 },
  oncoming: { cat: "moving", len: 3.8, width: 2.0, y0: 0, y1: 2.8 },
  patrol: { cat: "moving", len: 2.0, width: 1.9, y0: 0, y1: 2.0 },
};

const wheel = (parent: THREE.Object3D, x: number, z: number, r = 0.55) => {
  m(cyl(r, r, 0.4, 10), "#2b2b33", x, r, z, parent).rotation.z = Math.PI / 2;
};

function carBody(color: string, theme: ThemeId, facing: 1 | -1): THREE.Group {
  const g = new THREE.Group();
  if (theme === "karachi") {
    // auto-rickshaw
    m(box(1.9, 1.3, 3.0), color, 0, 1.0, 0, g);
    m(box(2.1, 0.18, 2.9), "#ffd23a", 0, 2.5, -0.1, g);
    m(box(0.12, 1.2, 0.12), "#222", 0.9, 1.9, facing * 1.2, g);
    m(box(0.12, 1.2, 0.12), "#222", -0.9, 1.9, facing * 1.2, g);
    m(box(1.7, 0.7, 0.1), "#7fb8e8", 0, 1.8, facing * 1.4, g);
    m(box(1.8, 0.4, 0.6), "#2a9d8f", 0, 0.7, facing * 1.6, g);
    wheel(g, -0.95, facing * 1.2);
    wheel(g, 0.95, facing * 1.2);
    wheel(g, 0, -facing * 1.1, 0.5);
    m(sph(0.2, 6, 5), "#fff3b0", 0, 0.9, facing * 1.9, g, { emissive: "#aa8800" });
    return g;
  }
  m(box(2.0, 1.1, 3.8), color, 0, 1.0, 0, g);
  m(box(1.8, 0.95, 2.0), color, 0, 1.95, -0.2 * facing, g);
  m(box(1.82, 0.7, 1.8), "#9fd3ff", 0, 2.0, -0.2 * facing, g);
  m(box(2.02, 0.2, 3.82), "#ffffff", 0, 1.2, 0, g);
  for (const sx of [-0.7, 0.7]) {
    m(sph(0.2, 6, 5), "#fff3b0", sx, 1.0, facing * 1.92, g, { emissive: "#aa8800" });
    m(sph(0.16, 6, 5), "#ff4d4d", sx, 1.0, -facing * 1.92, g, { emissive: "#771111" });
  }
  for (const sx of [-1, 1]) for (const sz of [-1.2, 1.2]) wheel(g, sx * 1.0, sz);
  return g;
}

function busBody(color: string, theme: ThemeId): THREE.Group {
  const g = new THREE.Group();
  m(box(2.2, 2.6, 8), color, 0, 1.9, 0, g);
  m(box(2.24, 0.45, 8.04), theme === "karachi" ? "#ffd23a" : "#ffffff", 0, 1.2, 0, g);
  m(box(2.24, 0.25, 8.04), theme === "karachi" ? "#e63946" : "#444", 0, 2.7, 0, g);
  for (let i = 0; i < 4; i++) m(box(2.26, 0.8, 1.2), "#9fd3ff", 0, 2.1, -2.7 + i * 1.8, g);
  m(box(1.8, 0.8, 0.1), "#9fd3ff", 0, 2.1, 4.02, g);
  if (theme === "karachi") for (let i = 0; i < 6; i++) m(sph(0.2, 6, 5), pick(["#ffd23a", "#2a9d8f", "#e63946", "#3a86ff"]), -1.1 + (i % 3) * 1.1, 3.4, -3 + i * 1.1, g);
  for (const sx of [-1, 1]) for (const sz of [-2.6, 2.6]) wheel(g, sx * 1.0, sz, 0.6);
  return g;
}

function truckBody(color: string, theme: ThemeId): THREE.Group {
  const g = new THREE.Group();
  m(box(2.2, 3.0, 4.2), theme === "karachi" ? "#2a9d8f" : "#f1f1f1", 0, 2.1, -1.1, g);
  m(box(2.24, 0.25, 4.24), color, 0, 3.2, -1.1, g);
  m(box(2.0, 1.8, 1.8), color, 0, 1.5, 2.5, g);
  m(box(1.6, 0.8, 0.1), "#9fd3ff", 0, 2.0, 3.42, g);
  if (theme === "karachi") for (let i = 0; i < 5; i++) m(box(0.4, 0.4, 0.05), pick(["#ffd23a", "#e63946", "#ffffff"]), 1.12, 2.4, -2.4 + i * 0.85, g);
  for (const sx of [-1, 1]) for (const sz of [-2.1, -0.6, 2.5]) wheel(g, sx * 1.0, sz, 0.6);
  return g;
}

export function buildObstacleView(kind: ObstacleKind, theme: ThemeId): THREE.Group {
  const pal = THEMES.find((t) => t.id === theme)!.palette;
  const g = new THREE.Group();
  switch (kind) {
    case "cone":
      m(cone(0.42, 0.95, 10), "#ff7a1a", 0, 0.5, 0, g);
      m(cyl(0.3, 0.3, 0.12, 10), "#ffffff", 0, 0.5, 0, g);
      m(box(1.0, 0.08, 1.0), "#e0661a", 0, 0.04, 0, g);
      break;
    case "barrier":
      m(box(2.1, 0.5, 0.45), "#ffffff", 0, 0.55, 0, g);
      for (let i = 0; i < 4; i++) m(box(0.34, 0.5, 0.47), "#e63946", -0.78 + i * 0.52, 0.55, 0, g);
      for (const sx of [-0.8, 0.8]) m(box(0.12, 0.35, 0.5), "#555", sx, 0.17, 0, g);
      break;
    case "construction":
      m(box(2.1, 0.22, 0.14), "#ffd23a", 0, 0.8, 0, g);
      m(box(2.1, 0.22, 0.14), "#222", 0, 0.5, 0, g);
      for (const sx of [-0.9, 0.9]) {
        m(box(0.1, 0.9, 0.5), "#ffd23a", sx, 0.45, 0, g);
      }
      m(sph(0.12, 6, 5), "#ff4d4d", 0, 1.0, 0, g, { emissive: "#aa0000" });
      break;
    case "box":
      m(box(1.5, 1.1, 1.3), "#c4894a", 0, 0.55, 0, g);
      for (const y of [0.2, 0.9]) m(box(1.54, 0.14, 1.34), "#a56f36", 0, y, 0, g);
      m(box(0.14, 1.12, 1.32), "#a56f36", 0.5, 0.55, 0, g);
      m(box(0.14, 1.12, 1.32), "#a56f36", -0.5, 0.55, 0, g);
      break;
    case "toyblock": {
      const c = pick(pal);
      m(box(1.5, 1.2, 1.4), c, 0, 0.6, 0, g);
      m(box(0.8, 0.8, 0.05), "#ffffff", 0, 0.6, 0.73, g);
      m(box(0.8, 0.8, 0.05), "#ffffff", 0.76, 0.6, 0, g).rotation.y = Math.PI / 2;
      m(cyl(0.2, 0.2, 0.2, 10), pick(pal), -0.4, 1.3, -0.3, g);
      m(cyl(0.2, 0.2, 0.2, 10), pick(pal), 0.4, 1.3, 0.3, g);
      break;
    }
    case "overhead": {
      for (const sx of [-1.15, 1.15]) m(box(0.16, 3.6, 0.16), "#5b6475", sx, 1.8, 0, g);
      m(box(2.5, 1.9, 0.3), pick(pal), 0, 2.45, 0, g);
      m(box(2.2, 0.5, 0.34), "#ffffff", 0, 2.45, 0, g);
      m(box(2.3, 0.14, 0.4), "#ffd23a", 0, 1.5, 0, g);
      for (let i = 0; i < 3; i++) m(sph(0.09, 6, 5), "#ff4d4d", -0.8 + i * 0.8, 1.38, 0.2, g, { emissive: "#aa0000" });
      break;
    }
    case "car":
    case "oncoming":
      g.add(carBody(pick(pal), theme, 1));
      break;
    case "bus":
      g.add(busBody(pick(pal), theme));
      break;
    case "truck":
      g.add(truckBody(pick(pal), theme));
      break;
    case "tower": {
      const c1 = pick(pal);
      const c2 = pick(pal);
      m(box(1.8, 1.7, 1.8), c1, 0, 0.85, 0, g);
      m(box(1.8, 1.7, 1.8), c2, 0, 2.55, 0, g);
      m(box(0.9, 0.9, 0.05), "#ffffff", 0, 0.85, 0.93, g);
      break;
    }
    case "ball": {
      const c = pick(pal);
      m(sph(1.3, 14, 10), c, 0, 1.4, 0, g);
      m(torus(1.3, 0.1, 22), "#ffffff", 0, 1.4, 0, g);
      m(torus(1.3, 0.1, 22), "#ffffff", 0, 1.4, 0, g).rotation.y = Math.PI / 2;
      break;
    }
    case "patrol": {
      const c = pick(pal);
      m(sph(1.0, 14, 10), c, 0, 1.0, 0, g);
      m(torus(1.0, 0.08, 20), "#ffffff", 0, 1.0, 0, g).rotation.x = Math.PI / 2;
      m(torus(1.0, 0.08, 20), "#ffd23a", 0, 1.0, 0, g);
      break;
    }
    case "gap": {
      m(box(2.6, 0.05, 5), "#15121f", 0, 0.045, 0, g);
      for (const sz of [-2.55, 2.55]) {
        for (let i = 0; i < 5; i++) m(box(0.5, 0.2, 0.3), i % 2 ? "#ffd23a" : "#222", -1.0 + i * 0.5, 0.14, sz, g);
      }
      break;
    }
  }
  return g;
}
