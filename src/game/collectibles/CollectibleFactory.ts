import * as THREE from "three";
import { POWERUPS } from "@/data/powerups";
import { box, cone, cyl, m, mat, sph, torus } from "@/game/core/Shared";
import type { CollectKind, PowerType } from "@/game/core/types";

let starGeometry: THREE.ExtrudeGeometry | null = null;
let coinGeometry: THREE.CylinderGeometry | null = null;

export function coinGeo(): THREE.CylinderGeometry {
  if (!coinGeometry) {
    coinGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18);
    coinGeometry.rotateX(Math.PI / 2);
  }
  return coinGeometry;
}
function starGeo(): THREE.ExtrudeGeometry {
  if (!starGeometry) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.22 : 0.52;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    starGeometry = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false });
    starGeometry.translate(0, 0, -0.07);
  }
  return starGeometry;
}
export function disposeCollectibleGeos() {
  starGeometry?.dispose();
  coinGeometry?.dispose();
  starGeometry = null;
  coinGeometry = null;
}

export function buildCollectible(kind: Exclude<CollectKind, "coin">, power?: PowerType): THREE.Group {
  const g = new THREE.Group();
  switch (kind) {
    case "milk":
      m(cyl(0.2, 0.2, 0.5, 12), "#f4fbff", 0, 0, 0, g, { emissive: "#223344" });
      m(cyl(0.21, 0.21, 0.16, 12), "#6ec6ff", 0, 0.03, 0, g);
      m(cyl(0.22, 0.22, 0.07, 12), "#ff8fab", 0, 0.3, 0, g);
      m(cone(0.12, 0.2, 10), "#ffb3c6", 0, 0.44, 0, g);
      g.scale.setScalar(1.35);
      break;
    case "toy": {
      m(sph(0.3, 10, 8), "#ffd23a", 0, 0, 0, g, { emissive: "#553f00" });
      m(sph(0.2, 10, 8), "#ffd23a", 0.0, 0.3, 0.12, g, { emissive: "#553f00" });
      m(box(0.16, 0.06, 0.14), "#ff8a1f", 0, 0.28, 0.32, g);
      m(sph(0.03, 5, 4), "#222", 0.09, 0.36, 0.28, g);
      m(sph(0.03, 5, 4), "#222", -0.09, 0.36, 0.28, g);
      m(sph(0.14, 8, 6), "#ffd23a", 0, 0.05, -0.28, g, { emissive: "#553f00" });
      g.scale.setScalar(1.3);
      break;
    }
    case "star": {
      g.add(new THREE.Mesh(starGeo(), mat("#ffe14d", { emissive: "#8a6a00" })));
      g.scale.setScalar(1.4);
      break;
    }
    case "gift":
      m(box(0.55, 0.45, 0.55), "#ff4d6d", 0, 0, 0, g, { emissive: "#330010" });
      m(box(0.6, 0.12, 0.6), "#ff8fab", 0, 0.2, 0, g);
      m(box(0.12, 0.47, 0.57), "#ffd23a", 0, 0, 0, g);
      m(box(0.57, 0.47, 0.12), "#ffd23a", 0, 0, 0, g);
      m(sph(0.12, 8, 6), "#ffd23a", -0.1, 0.34, 0, g);
      m(sph(0.12, 8, 6), "#ffd23a", 0.1, 0.34, 0, g);
      g.scale.setScalar(1.3);
      break;
    case "power": {
      const def = POWERUPS[power!];
      m(sph(0.78, 16, 12), def.color, 0, 0, 0, g, { opacity: 0.3 });
      m(torus(0.82, 0.04, 20), def.color, 0, 0, 0, g, { emissive: def.color });
      switch (power) {
        case "magnet": {
          const u = m(torus(0.3, 0.1, 14), "#ff4d6d", 0, 0.05, 0, g, { emissive: "#661022" });
          u.rotation.z = Math.PI;
          u.scale.set(1, 1, 1);
          m(box(0.2, 0.3, 0.2), "#ffffff", -0.3, -0.15, 0, g);
          m(box(0.2, 0.3, 0.2), "#ffffff", 0.3, -0.15, 0, g);
          break;
        }
        case "sneakers":
          m(box(0.34, 0.26, 0.6), "#4dabff", 0, -0.05, 0, g, { emissive: "#0a2a55" });
          m(box(0.36, 0.1, 0.62), "#ffffff", 0, -0.2, 0, g);
          m(box(0.2, 0.2, 0.2), "#ffffff", 0, 0.12, -0.15, g);
          break;
        case "jetpack":
          for (const sx of [-0.15, 0.15]) {
            m(cyl(0.11, 0.11, 0.55, 10), "#c9d1d9", sx, 0, 0, g);
            m(cone(0.11, 0.18, 10), "#ff4d6d", sx, 0.36, 0, g);
            m(cone(0.09, 0.25, 8), "#ff9f1c", sx, -0.38, 0, g, { emissive: "#aa5500" }).rotation.x = Math.PI;
          }
          break;
        case "shield":
          m(box(0.5, 0.55, 0.12), "#5ef2c4", 0, 0.05, 0, g, { emissive: "#0b5f49" });
          m(cone(0.25, 0.25, 4), "#5ef2c4", 0, -0.35, 0, g, { emissive: "#0b5f49" }).rotation.x = Math.PI;
          m(box(0.12, 0.34, 0.14), "#ffffff", 0, 0.05, 0, g);
          m(box(0.34, 0.12, 0.14), "#ffffff", 0, 0.1, 0, g);
          break;
        case "double":
          m(cyl(0.28, 0.28, 0.08, 14), "#ffd23a", -0.16, 0.05, 0.05, g, { emissive: "#7a5800" }).rotation.x = Math.PI / 2;
          m(cyl(0.28, 0.28, 0.08, 14), "#ffe27a", 0.16, -0.05, -0.05, g, { emissive: "#7a5800" }).rotation.x = Math.PI / 2;
          m(box(0.36, 0.08, 0.06), "#ffffff", 0, 0.38, 0.1, g);
          break;
        case "boost":
          m(cone(0.22, 0.5, 4), "#b05cff", 0.05, 0.2, 0, g, { emissive: "#38106b" });
          m(cone(0.22, 0.5, 4), "#d6a8ff", -0.05, -0.2, 0, g, { emissive: "#38106b" }).rotation.z = Math.PI;
          break;
      }
      break;
    }
  }
  return g;
}
