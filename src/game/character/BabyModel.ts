import * as THREE from "three";
import { box, cone, cyl, hemi, m, mat, plane, sph, torus } from "@/game/core/Shared";
import { DEFAULT_SELECTION, type Selection } from "@/data/items";
import { HAIR, OUTFIT_STYLES, SHOE_COLORS, SKIN } from "./CharacterData";

export interface BabyRig {
  root: THREE.Group; // position / facing, set by the game
  pivot: THREE.Group; // centre-of-mass pivot for flips and lean
  body: THREE.Group; // hips
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  eyes: THREE.Mesh[];
  mouth: THREE.Mesh;
  cape: THREE.Group | null;
  dupatta: THREE.Group | null;
  tail: THREE.Object3D | null;
  fx: { shield: THREE.Mesh; magnet: THREE.Mesh; jet: THREE.Group; flames: THREE.Mesh[]; boost: THREE.Mesh; double: THREE.Mesh };
  phase: number;
  blinkT: number;
}

const S = (r: number) => sph(r, 14, 10);
let smile: THREE.SphereGeometry | null = null;
let smileMaterial: THREE.MeshLambertMaterial | null = null;
const smileGeo = () => (smile ??= new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
const smileMat = () => (smileMaterial ??= new THREE.MeshLambertMaterial({ color: "#7a1f2b", side: THREE.DoubleSide }));

function limbSegment(parent: THREE.Object3D, len: number, r: number, color: string, y: number) {
  const g = cyl(r, r * 0.92, len, 8);
  return m(g, color, 0, y, 0, parent);
}

export function buildBaby(sel: Selection = DEFAULT_SELECTION): BabyRig {
  const style = OUTFIT_STYLES[sel.outfit] ?? OUTFIT_STYLES.outfit_original;
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.y = 0.5;
  root.add(pivot);
  const model = new THREE.Group();
  model.position.y = -0.5;
  pivot.add(model);

  const body = new THREE.Group();
  body.position.y = 0.37;
  model.add(body);

  // ---- torso
  const torsoScale = style.extras.includes("puffy") ? 1.22 : 1;
  const torso = m(S(0.24), style.top, 0, 0.14, 0, body);
  torso.scale.set(1.0 * torsoScale, 1.15 * torsoScale, 0.9 * torsoScale);

  // ---- outfit extras (torso)
  let cape: THREE.Group | null = null;
  let dupatta: THREE.Group | null = null;
  let tail: THREE.Object3D | null = null;
  const has = (t: string) => style.extras.includes(t);

  if (has("peplum")) {
    const skirt = m(cyl(0.25, 0.4, 0.22, 14), style.top, 0, 0.02, 0, body);
    skirt.scale.z = 0.9;
    m(torus(0.38, 0.022, 18), "#2a3a66", 0, -0.08, 0, body).rotation.x = Math.PI / 2;
    // tiny floral print
    const flowers = ["#d65a5a", "#e88aa5", "#6aa86a", "#f2c14e"];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rad = 0.32 + (i % 3) * 0.03;
      m(sph(0.022, 6, 5), flowers[i % 4], Math.sin(a) * rad, -0.02 - (i % 3) * 0.03, Math.cos(a) * rad * 0.9, body);
    }
    // straps
    m(box(0.05, 0.2, 0.05), style.top, -0.14, 0.34, 0.02, body);
    m(box(0.05, 0.2, 0.05), style.top, 0.14, 0.34, 0.02, body);
  }
  if (has("pearls")) {
    for (let i = -1; i <= 1; i++) m(sph(0.026, 8, 6), "#fffaf0", i * 0.075, 0.27, 0.215, body, { emissive: "#444444" });
  }
  if (has("hood")) {
    const hood = m(sph(0.2, 12, 8), style.top, 0, 0.42, -0.2, body);
    hood.scale.set(1.45, 0.8, 0.8);
  }
  if (has("pocket")) m(box(0.22, 0.09, 0.03), "#e6b72e", 0, 0.05, 0.23, body);
  if (has("kameez")) {
    m(cyl(0.24, 0.35, 0.34, 14), style.top, 0, -0.04, 0, body);
    m(torus(0.34, 0.02, 18), "#f2c14e", 0, -0.2, 0, body).rotation.x = Math.PI / 2;
    m(torus(0.17, 0.018, 14), "#f2c14e", 0, 0.3, 0.02, body).rotation.x = Math.PI / 2;
  }
  if (has("dupatta")) {
    dupatta = new THREE.Group();
    dupatta.position.set(-0.05, 0.3, 0);
    body.add(dupatta);
    const sash = m(box(0.1, 0.5, 0.05), "#ff6f91", 0.02, -0.18, 0.2, dupatta);
    sash.rotation.z = -0.5;
    m(box(0.1, 0.35, 0.03), "#ff6f91", 0.18, -0.3, -0.24, dupatta);
  }
  if (has("stripe")) {
    m(box(0.1, 0.4, 0.02), "#ffffff", 0, 0.13, 0.22, body);
    m(box(0.1, 0.4, 0.02), "#ffffff", 0, 0.13, -0.22, body);
    m(box(0.06, 0.06, 0.02), "#ffd23a", 0.14, 0.2, 0.215, body);
  }
  if (has("puffy")) {
    for (let i = 0; i < 3; i++) m(torus(0.3, 0.035, 18), "#3a8fe0", 0, 0.02 + i * 0.12, 0, body).rotation.x = Math.PI / 2;
  }
  if (has("scarf")) {
    m(torus(0.15, 0.06, 14), "#ff4d6d", 0, 0.34, 0, body).rotation.x = Math.PI / 2;
    m(box(0.07, 0.2, 0.04), "#ff4d6d", 0.1, 0.2, 0.2, body);
  }
  if (has("belly")) m(sph(0.15, 10, 8), "#ffffff", 0, 0.1, 0.12, body).scale.set(1, 1.1, 0.5);
  if (has("tail")) tail = m(sph(0.09, 8, 6), "#ffffff", 0, 0.0, -0.26, body);
  if (has("emblem")) {
    const star = m(cone(0.09, 0.05, 5), "#ffd23a", 0, 0.16, 0.225, body, { emissive: "#6b4a00" });
    star.rotation.x = Math.PI / 2;
  }
  if (has("cape")) {
    cape = new THREE.Group();
    cape.position.set(0, 0.3, -0.18);
    body.add(cape);
    const c = m(box(0.46, 0.5, 0.03), "#ffd23a", 0, -0.25, -0.02, cape);
    c.scale.set(1, 1, 1);
    m(box(0.46, 0.5, 0.03), "#d62828", 0, -0.25, -0.005, cape);
    m(sph(0.04, 6, 5), "#ffd23a", 0.14, 0, 0.04, cape);
    m(sph(0.04, 6, 5), "#ffd23a", -0.14, 0, 0.04, cape);
  }

  // ---- head
  const head = new THREE.Group();
  head.position.y = 0.38;
  body.add(head);
  const skull = m(S(0.36), SKIN, 0, 0.32, 0, head);
  skull.scale.set(1.02, 0.96, 0.96);
  m(S(0.07), SKIN, -0.36, 0.3, 0, head);
  m(S(0.07), SKIN, 0.36, 0.3, 0, head);
  m(S(0.045), "#d9a07e", 0, 0.27, 0.35, head); // nose
  const eyes: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const eyeG = new THREE.Group();
    eyeG.position.set(sx * 0.135, 0.36, 0.3);
    head.add(eyeG);
    const white = m(S(0.092), "#ffffff", 0, 0, 0, eyeG);
    white.scale.set(1, 1.1, 0.5);
    const iris = m(S(0.07), "#1b1210", 0, 0, 0.03, eyeG);
    iris.scale.set(1, 1.1, 0.6);
    m(S(0.022), "#ffffff", 0.025, 0.03, 0.06, eyeG, { basic: true });
    m(S(0.011), "#ffffff", -0.02, -0.025, 0.06, eyeG, { basic: true });
    eyes.push(eyeG as unknown as THREE.Mesh);
    const brow = m(box(0.1, 0.02, 0.02), "#2a1c14", sx * 0.14, 0.5, 0.29, head);
    brow.rotation.z = sx * -0.15;
  }
  // blush
  for (const sx of [-1, 1]) m(S(0.06), "#f08a7e", sx * 0.23, 0.23, 0.26, head, { opacity: 0.7 }).scale.set(1, 0.7, 0.4);
  // big open smile
  // D-shaped open smile: lower half of a sphere (flat edge on top), dark inside, pink tongue
  const mouth = new THREE.Mesh(smileGeo(), smileMat());
  mouth.position.set(0, 0.185, 0.31);
  head.add(mouth);
  mouth.scale.set(1.35, 0.9, 0.5);
  m(S(0.05), "#ff8aa1", 0, 0.125, 0.325, head).scale.set(1.3, 0.55, 0.35);

  // ---- hair
  const hairStyle = sel.hair;
  const cap = m(hemi(0.375, 0.56), HAIR, 0, 0.33, -0.015, head);
  cap.rotation.x = -0.42;
  cap.scale.set(1.02, 0.97, 1);
  // swept side fringe, like the reference photo
  const fringe = m(S(0.1), HAIR, 0.14, 0.62, 0.17, head);
  fringe.scale.set(1.5, 0.55, 1);
  fringe.rotation.z = -0.5;
  m(S(0.045), HAIR, -0.12, 0.64, 0.2, head).scale.set(1.5, 0.6, 1);
  if (hairStyle === "hair_pigtails") {
    for (const sx of [-1, 1]) {
      m(S(0.13), HAIR, sx * 0.34, 0.5, -0.05, head);
      m(torus(0.06, 0.02, 10), "#ff6fa5", sx * 0.3, 0.55, -0.03, head);
    }
  } else if (hairStyle === "hair_topknot") {
    m(S(0.14), HAIR, 0, 0.74, -0.05, head);
    m(torus(0.09, 0.025, 10), "#ff6fa5", 0, 0.68, -0.04, head).rotation.x = Math.PI / 2;
  }

  // ---- outfit head extras
  const hatId = sel.hat;
  if (has("goggles")) {
    m(box(0.34, 0.05, 0.04), "#222", 0, 0.66, 0.24, head).rotation.x = -0.5;
    for (const sx of [-1, 1]) m(cyl(0.06, 0.06, 0.04, 10), "#6ee7ff", sx * 0.1, 0.66, 0.27, head).rotation.x = Math.PI / 2 - 0.5;
  }
  if (has("headband")) m(torus(0.34, 0.025, 20), "#ffd23a", 0, 0.5, 0, head).rotation.x = Math.PI / 2 - 0.1;
  if (has("pandaEars")) {
    for (const sx of [-1, 1]) m(S(0.11), "#222222", sx * 0.25, 0.68, -0.02, head);
  }
  if (has("beanie") && hatId === "hat_none") {
    const beanie = m(hemi(0.385, 0.5), "#ff4d6d", 0, 0.37, -0.01, head);
    beanie.rotation.x = -0.15;
    m(torus(0.36, 0.045, 20), "#ffffff", 0, 0.52, 0).rotation.x = Math.PI / 2;
    head.children[head.children.length - 1].position.set(0, 0.5, 0);
    m(S(0.09), "#ffffff", 0, 0.76, 0, head);
  }
  if (hatId === "hat_cap") {
    const capTop = m(hemi(0.385, 0.5), "#e63946", 0, 0.38, -0.01, head);
    capTop.rotation.x = -0.1;
    m(box(0.34, 0.025, 0.24), "#c1121f", 0, 0.46, 0.4, head).rotation.x = 0.1;
  } else if (hatId === "hat_bunny") {
    for (const sx of [-1, 1]) {
      const ear = m(S(0.1), "#ffffff", sx * 0.15, 0.95, -0.04, head);
      ear.scale.set(0.6, 2.2, 0.35);
      ear.rotation.z = sx * -0.25;
      const inner = m(S(0.07), "#ffb3c6", sx * 0.15, 0.95, -0.01, head);
      inner.scale.set(0.5, 1.9, 0.3);
      inner.rotation.z = sx * -0.25;
    }
    m(torus(0.3, 0.03, 18), "#ffb3c6", 0, 0.66, -0.02, head).rotation.x = Math.PI / 2;
  } else if (hatId === "hat_crown") {
    m(cyl(0.2, 0.22, 0.1, 12), "#ffd23a", 0, 0.7, 0, head, { emissive: "#6b4a00" });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      m(cone(0.045, 0.12, 6), "#ffd23a", Math.sin(a) * 0.2, 0.8, Math.cos(a) * 0.2, head, { emissive: "#6b4a00" });
      m(sph(0.022, 6, 5), i % 2 ? "#ff4d6d" : "#6ee7ff", Math.sin(a) * 0.2, 0.87, Math.cos(a) * 0.2, head, { basic: true });
    }
  }

  // ---- arms
  const sleeveCol = style.sleeve ?? style.top;
  const makeArm = (sx: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.26, 0.28, 0);
    body.add(shoulder);
    m(S(0.065), style.sleeves ? sleeveCol : SKIN, 0, 0, 0, shoulder);
    limbSegment(shoulder, 0.17, 0.058, style.sleeves ? sleeveCol : SKIN, -0.09);
    const elbow = new THREE.Group();
    elbow.position.y = -0.18;
    shoulder.add(elbow);
    limbSegment(elbow, 0.15, 0.052, style.sleeves === 2 ? sleeveCol : SKIN, -0.075);
    m(S(0.062), SKIN, 0, -0.17, 0, elbow);
    if (style.sleeves === 2 && (has("puffy") || has("hood"))) m(torus(0.05, 0.015, 8), "#ffffff", 0, -0.14, 0, elbow).rotation.x = Math.PI / 2;
    return { shoulder, elbow };
  };
  const aL = makeArm(-1);
  const aR = makeArm(1);

  // ---- legs
  const shoe = SHOE_COLORS[sel.shoes] ?? SHOE_COLORS.shoes_white;
  const makeLeg = (sx: number) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.1, 0.0, 0);
    body.add(hip);
    const thighCol = style.pants >= 1 ? style.bottom : SKIN;
    const thigh = limbSegment(hip, 0.17, style.pants === 1 ? 0.1 : 0.075, thighCol, -0.08);
    thigh.scale.z = 1;
    const knee = new THREE.Group();
    knee.position.y = -0.16;
    hip.add(knee);
    limbSegment(knee, 0.14, 0.065, style.pants === 2 ? style.bottom : SKIN, -0.07);
    if (has("ruffles")) {
      m(torus(0.085, 0.03, 12), "#2a3a66", 0, -0.0, 0, knee).rotation.x = Math.PI / 2;
      m(torus(0.07, 0.015, 10), "#d65a5a", 0, 0.0, 0, knee).rotation.x = Math.PI / 2;
    }
    const foot = new THREE.Group();
    foot.position.set(0, -0.15, 0.04);
    knee.add(foot);
    m(box(0.13, 0.085, 0.22), shoe.main, 0, 0.0, 0.02, foot, { emissive: shoe.emissive });
    m(box(0.135, 0.025, 0.225), "#f2f2f2", 0, -0.04, 0.02, foot);
    m(box(0.14, 0.03, 0.06), shoe.accent, 0, 0.0, 0.1, foot);
    m(box(0.1, 0.03, 0.05), shoe.accent, 0, 0.045, 0.0, foot);
    return { hip, knee };
  };
  const lL = makeLeg(-1);
  const lR = makeLeg(1);

  // ---- backpack
  const pack = sel.backpack;
  if (pack === "pack_blue") {
    m(box(0.3, 0.32, 0.14), "#3a86ff", 0, 0.14, -0.27, body);
    m(box(0.22, 0.14, 0.04), "#1d5fd1", 0, 0.1, -0.35, body);
    m(box(0.05, 0.22, 0.03), "#1d5fd1", -0.1, 0.22, -0.2, body);
    m(box(0.05, 0.22, 0.03), "#1d5fd1", 0.1, 0.22, -0.2, body);
  } else if (pack === "pack_star") {
    m(box(0.28, 0.3, 0.12), "#ffd23a", 0, 0.14, -0.26, body, { emissive: "#5a4300" });
    const st = m(cone(0.13, 0.05, 5), "#ff8fab", 0, 0.15, -0.33, body);
    st.rotation.x = -Math.PI / 2;
    m(box(0.05, 0.22, 0.03), "#e6b72e", -0.1, 0.22, -0.2, body);
    m(box(0.05, 0.22, 0.03), "#e6b72e", 0.1, 0.22, -0.2, body);
  } else if (pack === "pack_wings") {
    for (const sx of [-1, 1]) {
      const w = m(sph(0.16, 10, 8), "#ffffff", sx * 0.2, 0.3, -0.28, body, { emissive: "#333333" });
      w.scale.set(0.5, 1.5, 0.3);
      w.rotation.z = sx * -0.5;
      const w2 = m(sph(0.12, 10, 8), "#f4f9ff", sx * 0.3, 0.15, -0.28, body, { emissive: "#333333" });
      w2.scale.set(0.5, 1.4, 0.3);
      w2.rotation.z = sx * -0.8;
    }
  }

  // ---- power-up visuals (hidden until active)
  const shield = m(sph(0.85, 18, 14), "#5ef2c4", 0, 0.5, 0, root, { opacity: 0.28 });
  shield.visible = false;
  const magnet = m(torus(0.8, 0.05, 24), "#ff4d6d", 0, 0.55, 0, root, { emissive: "#661022" });
  magnet.visible = false;
  const boost = m(torus(0.7, 0.08, 20), "#b05cff", 0, 0.5, -0.3, root, { opacity: 0.55, basic: true });
  boost.visible = false;
  const dbl = m(torus(0.62, 0.04, 20), "#ffd23a", 0, 0.5, 0, root, { basic: true });
  dbl.visible = false;
  const jet = new THREE.Group();
  jet.position.set(0, 0.16, -0.3);
  jet.visible = false;
  body.add(jet);
  const flames: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    m(cyl(0.06, 0.06, 0.3, 10), "#c9d1d9", sx * 0.1, 0.1, 0, jet);
    m(cone(0.06, 0.08, 10), "#ff4d6d", sx * 0.1, 0.3, 0, jet);
    const f = m(cone(0.06, 0.3, 8), "#ff9f1c", sx * 0.1, -0.2, 0, jet, { basic: true });
    f.rotation.x = Math.PI;
    flames.push(f);
  }

  return {
    root,
    pivot,
    body,
    head,
    armL: aL.shoulder,
    armR: aR.shoulder,
    elbowL: aL.elbow,
    elbowR: aR.elbow,
    legL: lL.hip,
    legR: lR.hip,
    kneeL: lL.knee,
    kneeR: lR.knee,
    eyes,
    mouth,
    cape,
    dupatta,
    tail,
    fx: { shield, magnet, jet, flames, boost, double: dbl },
    phase: 0,
    blinkT: 2,
  };
}

/** blob shadow */
let shadowTex: THREE.CanvasTexture | null = null;
export function shadowMaterial(): THREE.Material {
  if (!shadowTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
  }
  return new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
}
export function disposeShadow() {
  shadowTex?.dispose();
  shadowTex = null;
}
export { plane, mat };
