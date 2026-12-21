// scene.ts — El pueblo: todo se construye con formas simples por código, sin modelos descargados.
// No sabe nada de React: recibe un canvas y expone unas pocas funciones.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { addDecor } from "./decor";
import { stops } from "./stops";

type V3 = [number, number, number];
export type NodeId = "b" | "c";
export interface Label { id: string; x: number; y: number; visible: boolean }
export interface TownOptions { reduced: boolean; onFrame?: (labels: Label[]) => void }

const C = {
  grass: "#7fb069", grassDark: "#5f9550", soil: "#8a5a3c", road: "#4b5563", line: "#e8e2cf",
  wall: "#fbf4e4", red: "#d9432f", ochre: "#eba937", teal: "#1f8a8a", navy: "#22355c",
  wood: "#8b5535", trunk: "#6b4630", glass: "#a9dfe0", pi: "#2f9e5b", grey: "#a7afb8", pink: "#ef8f84",
};

export function createTown(canvas: HTMLCanvasElement, opts: TownOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  const dynamic = <T extends THREE.Object3D>(o: T): T => { o.userData.dynamic = true; return o; };
  const mats = new Map<string, THREE.MeshLambertMaterial>();
  /** Un material por color; los techos van facetados (flat) y lo demás, suave */
  const mat = (c: string, flat = false) => {
    const key = flat ? `${c}|flat` : c;
    let m = mats.get(key);
    if (!m) mats.set(key, (m = new THREE.MeshLambertMaterial({ color: c, flatShading: flat })));
    return m;
  };
  const windowMat = () => new THREE.MeshLambertMaterial({ color: "#5b7f95", emissive: "#ffc65c", emissiveIntensity: 0 });
  const windows = windowMat();
  const lantern = new THREE.MeshLambertMaterial({ color: "#f05a3c", emissive: "#ff7a3a", emissiveIntensity: 0.15 });
  const houseWindows: Record<"a" | NodeId, THREE.MeshLambertMaterial> = { a: windowMat(), b: windowMat(), c: windowMat() };

  // ---------- formas ----------
  const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, [x, y, z]: V3, cast = true) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };
  /** Caja apoyada en y (no centrada): más fácil de apilar */
  const box = (p: THREE.Object3D, [w, h, d]: V3, m: THREE.Material | string, [x, y, z]: V3, cast = true) =>
    add(p, Math.min(w, h, d) < 0.12 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(0.09, Math.min(w, h, d) * 0.3)), typeof m === "string" ? mat(m) : m, [x, y + h / 2, z], cast);
  const cyl = (p: THREE.Object3D, r1: number, r2: number, h: number, c: string, [x, y, z]: V3, seg = 12) =>
    add(p, new THREE.CylinderGeometry(r1, r2, h, seg * 2), mat(c), [x, y + h / 2, z]);
  const shade = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
  /** Techo a dos aguas: la cumbrera corre a lo largo de x */
  const gable = (p: THREE.Object3D, w: number, h: number, d: number, c: string, [x, y, z]: V3, tiles = true) => {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    g.rotateY(Math.PI / 2);
    const roof = add(p, g, mat(c, true), [x, y, z]);
    if (tiles) {
      const L = Math.hypot(d / 2, h), a = Math.atan2(h, d / 2), n = Math.max(4, Math.round(L / 0.24));
      for (const side of [1, -1]) for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const row = box(p, [w + 0.08, 0.06, (L / n) * 1.12], i % 2 ? c : shade(c, 0.9), [x, 0, z]);
        row.position.set(x, y + h * t + 0.03, z + side * (d / 2) * (1 - t));
        row.rotation.x = side * (a + 0.07);
      }
      box(p, [w + 0.16, 0.12, 0.2], shade(c, 0.8), [x, y + h - 0.02, z]);
    }
    return roof;
  };
  /** Techo a cuatro aguas con alero */
  const hip = (p: THREE.Object3D, w: number, h: number, d: number, c: string, at: V3, top = 0.35) => {
    const g = new THREE.CylinderGeometry(top * 0.7071, 0.7071, h, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(w, 1, d);
    return add(p, g, mat(c, true), [at[0], at[1] + h / 2, at[2]]);
  };
  const group = (x: number, z: number, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
    return g;
  };
  const win = (p: THREE.Object3D, x: number, y: number, z: number, w = 0.42, h = 0.5, m: THREE.Material = windows) => {
    box(p, [w + 0.14, h + 0.14, 0.07], "#fffaf0", [x, y - 0.07, z], false);
    box(p, [w, h, 0.06], m, [x, y, z + 0.03], false);
    const n = Math.max(1, Math.round(w / 0.45));
    for (let i = 1; i < Math.max(2, n); i++) box(p, [0.045, h, 0.03], "#fffaf0", [x - w / 2 + (w * i) / Math.max(2, n), y, z + 0.06], false);
    box(p, [w + 0.24, 0.07, 0.16], "#fffaf0", [x, y - 0.11, z + 0.06]);
  };
  const roundRect = (w: number, d: number, r: number) => {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  const slab = (shape: THREE.Shape, h: number, c: string, top: number, cast = false) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    return add(scene, g, mat(c), [0, top - h, 0], cast);
  };

  /** Tapa con bisagra atrás: lo que se le agregue se levanta al abrir el edificio */
  const lids = new Map<string, THREE.Group>();
  const lid = (id: string, p: THREE.Object3D, y: number, back: number) => {
    const hinge = dynamic(new THREE.Group()), inner = new THREE.Group();
    hinge.position.set(0, y, -back);
    inner.position.set(0, -y, back);
    hinge.add(inner);
    p.add(hinge);
    lids.set(id, hinge);
    return inner;
  };

  // ---------- terreno y calles ----------
  slab(roundRect(36, 27, 4), 0.45, C.grass, 0);
  slab(roundRect(35.5, 26.5, 3.8), 0.35, "#a06a45", -0.35);
  slab(roundRect(35.1, 26.1, 3.7), 1.5, C.soil, -0.6);
  slab(roundRect(40, 31, 6), 1.2, "#f3dfae", -1.25);
  slab(roundRect(37.4, 28.4, 4.8), 0.2, "#ead09a", -1.17);
  const RW = 8.2, RD = 4.9, RR = 1.8; // calle en circuito: medio ancho, medio fondo, radio
  const walk = roundRect(RW * 2 + 2.7, RD * 2 + 2.7, RR + 1.35);
  walk.holes.push(roundRect(RW * 2 - 2.7, RD * 2 - 2.7, RR - 1.35));
  slab(walk, 0.04, "#d9d2c0", 0.03);
  // patios: cada edificio pisa su propio piso
  for (const [x, z, w, d, c] of [[-9.6, -7.4, 6.6, 7, "#e3d6b8"], [-14.2, -5, 3.8, 4.2, "#d9d2c0"], [0.6, -7.7, 5, 4.8, "#e9cfae"], [-4, 0.8, 5, 4.8, "#e3d6b8"],
    [3.9, 0.8, 5.6, 4.8, "#e6c9a0"], [-12.2, 4.4, 6, 5.2, "#cfd6cf"], [-5.6, 9.3, 4.4, 3.4, "#d9d2c0"], [9.4, 9.4, 3.4, 3.2, "#e3d6b8"]] as [number, number, number, number, string][]) {
    slab(roundRect(w, d, 0.5), 0.05, c, 0.022).position.set(x, -0.028, z);
    for (let i = 1; i < d / 0.8; i++) box(scene, [w - 0.2, 0.006, 0.03], shade(c, 0.92), [x, 0.022, z - d / 2 + i * 0.8], false);
  }
  const ring = roundRect(RW * 2 + 1.7, RD * 2 + 1.7, RR + 0.85);
  ring.holes.push(roundRect(RW * 2 - 1.7, RD * 2 - 1.7, RR - 0.85));
  slab(ring, 0.05, C.road, 0.05);
  box(scene, [1.5, 0.05, RD * 2 - 1.6], C.road, [0, 0, 0], false);
  const loop = new THREE.CurvePath<THREE.Vector3>();
  const pts = roundRect(RW * 2, RD * 2, RR).getSpacedPoints(120).map((p) => new THREE.Vector3(p.x, 0.05, -p.y));
  const loopCurve = new THREE.CatmullRomCurve3(pts.slice(0, -1), true);
  loop.add(loopCurve);
  for (let i = 0; i < 44; i++) {
    const p = loopCurve.getPointAt(i / 44), t = loopCurve.getTangentAt(i / 44);
    const d = box(scene, [0.5, 0.01, 0.07], C.line, [p.x, 0.055, p.z], false);
    d.rotation.y = -Math.atan2(t.z, t.x);
  }

  // ---------- dojo y gimnasio ----------
  {
    const g = group(-9.6, -8.6, 0.12);
    box(g, [5, 0.35, 3.8], C.grey, [0, 0, 0]);
    box(g, [4.2, 1.5, 3], C.wall, [0, 0.35, 0]);
    for (const x of [-2.1, -0.7, 0.7, 2.1]) box(g, [0.16, 1.5, 0.16], C.red, [x, 0.35, 1.6]);
    for (const x of [-1.4, 1.4]) win(g, x, 0.75, 1.51, 0.8, 0.75);
    box(g, [0.9, 1.15, 0.08], C.wood, [0, 0.35, 1.52]);
    const top = lid("dojo", g, 1.85, 2.2);
    hip(top, 5.6, 0.75, 4.4, C.navy, [0, 1.85, 0], 0.5);
    box(top, [2.2, 0.55, 1.6], C.wall, [0, 2.55, 0]);
    hip(top, 3.4, 0.9, 2.7, C.navy, [0, 3.05, 0], 0.2);
    for (const x of [-1.85, 1.85]) {
      add(g, new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1.2, 1), lantern, [x, 1.45, 2.05]);
      box(g, [0.14, 0.06, 0.14], C.navy, [x, 1.66, 2.05]);
    }
    cyl(top, 0.02, 0.14, 0.5, C.ochre, [0, 3.9, 0], 8);
    for (const x of [-2.7, 2.7]) for (const z of [-2.1, 2.1]) box(top, [0.3, 0.12, 0.3], C.ochre, [x, 1.8, z]);
    for (let i = 0; i < 3; i++) box(g, [1.5, 0.12 * (3 - i), 0.24], "#c9c4b8", [0, 0, 1.98 + i * 0.24]);
    // torii en la entrada
    for (const x of [-0.8, 0.8]) cyl(g, 0.09, 0.11, 1.5, C.red, [x, 0, 2.9], 8);
    box(g, [2.3, 0.16, 0.22], C.red, [0, 1.5, 2.9]);
    box(g, [1.8, 0.1, 0.14], C.red, [0, 1.15, 2.9]);
    const y = group(-14.2, -5.4, 0.2);
    box(y, [2.8, 1.7, 2.6], C.ochre, [0, 0, 0]);
    box(y, [3, 0.16, 2.8], C.wall, [0, 1.7, 0]);
    win(y, 0, 0.5, 1.31, 2.1, 0.8);
    // mancuerna en el techo del gimnasio
    const bar = cyl(y, 0.07, 0.07, 1.5, C.navy, [0, 1.6, 0], 8);
    bar.rotation.z = Math.PI / 2;
    for (const x of [-0.65, 0.65]) cyl(y, 0.36, 0.36, 0.24, C.navy, [x, 2.23, 0], 14).rotation.z = Math.PI / 2;
  }

  // ---------- panadería ----------
  {
    const g = group(0.6, -8.4);
    box(g, [3.6, 1.7, 2.6], C.pink, [0, 0, 0]);
    gable(g, 3.9, 1.1, 3, C.red, [0, 1.7, 0]);
    win(g, -0.75, 0.45, 1.31, 1.4, 0.75);
    box(g, [0.75, 1.2, 0.08], C.wood, [0.95, 0, 1.31]);
    for (let i = 0; i < 6; i++) {
      const a = box(g, [0.5, 0.07, 0.7], i % 2 ? C.red : C.wall, [-1.25 + i * 0.5, 1.28, 1.6]);
      a.rotation.x = 0.4;
    }
    box(g, [0.5, 1.5, 0.5], C.wood, [-1.1, 1.8, -0.4]);
    // pan gigante sobre el techo
    const b = add(g, new THREE.CapsuleGeometry(0.34, 1, 6, 12), mat(C.ochre), [0.5, 3.05, 0]);
    b.rotation.z = Math.PI / 2;
    for (const x of [0.15, 0.5, 0.85]) box(g, [0.09, 0.06, 0.4], C.wall, [x, 3.35, 0]).rotation.y = 0.5;
  }

  // ---------- pulpería ----------
  {
    const g = group(-4, 0);
    box(g, [3.8, 1.5, 2.8], C.teal, [0, 0, 0]);
    const top = lid("market", g, 1.5, 1.5);
    box(top, [4.1, 0.55, 3.1], C.wall, [0, 1.5, 0]);
    win(g, -0.9, 0.4, 1.41, 1.5, 0.75);
    box(g, [0.8, 1.15, 0.08], C.navy, [0.9, 0, 1.41]);
    for (let i = 0; i < 7; i++) {
      const a = box(g, [0.55, 0.07, 0.8], i % 2 ? C.ochre : C.wall, [-1.65 + i * 0.55, 1.2, 1.75]);
      a.rotation.x = 0.4;
    }
    // lista de compras en el techo, con dos cosas ya tachadas
    const l = new THREE.Group();
    l.position.set(0, 2.05, 0);
    l.rotation.y = 0.35;
    top.add(l);
    box(l, [1.5, 1.9, 0.14], "#ffffff", [0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      box(l, [0.18, 0.18, 0.05], i < 2 ? C.red : C.grey, [-0.5, 1.45 - i * 0.38, 0.08], false);
      box(l, [0.75, 0.08, 0.05], i < 2 ? C.red : C.navy, [0.15, 1.5 - i * 0.38, 0.08], false);
    }
    for (const [x, c] of [[-1.5, C.red], [-1, C.ochre], [-0.5, C.pi]] as [number, string][]) {
      box(g, [0.42, 0.3, 0.42], C.wood, [x, 0, 2.1]);
      box(g, [0.34, 0.12, 0.34], c, [x, 0.3, 2.1]);
    }
  }

  // ---------- escuela ----------
  {
    const g = group(4, -0.3);
    box(g, [4.6, 1.5, 2.2], C.wall, [0, 0, -0.4]);
    box(g, [4.6, 0.35, 2.24], C.navy, [0, 0, -0.4]);
    const top = lid("school", g, 1.5, 1.8);
    gable(top, 4.9, 0.85, 2.8, C.red, [0, 1.5, -0.4]);
    for (const x of [-1.75, -1, 1, 1.75]) win(g, x, 0.65, 0.71, 0.5, 0.55);
    box(g, [1.3, 2.3, 1], C.wall, [0, 0, 0.5]);
    hip(g, 1.6, 0.8, 1.3, C.red, [0, 2.3, 0.5], 0.05);
    cyl(g, 0.3, 0.3, 0.08, C.ochre, [0, 1.6, 1.02], 18).rotation.x = Math.PI / 2;
    box(g, [0.6, 1, 0.08], C.wood, [0, 0, 1.01]);
    cyl(g, 0.04, 0.04, 2.6, C.grey, [2, 0, 1.6], 6);
    ["#22458c", "#ffffff", "#d9432f", "#ffffff", "#22458c"].forEach((c, i) =>
      box(g, [0.9, i === 2 ? 0.2 : 0.1, 0.04], c, [2.47, [2.4, 2.3, 2.1, 2, 1.9][i], 1.6]));
  }

  // ---------- taller: el edificio es una Raspberry Pi ----------
  const leds: THREE.MeshLambertMaterial[] = [];
  {
    const g = group(-12.6, 3.8, 0.25);
    box(g, [4.4, 0.9, 3.1], C.wall, [0, 0, 0]);
    win(g, -1, 0.25, 1.56, 1.2, 0.45);
    box(g, [0.7, 0.8, 0.08], C.wood, [0.9, 0, 1.56]);
    box(g, [4.8, 0.22, 3.4], C.pi, [0, 0.9, 0]);
    box(g, [1, 0.24, 1], C.grey, [-0.5, 1.12, 0.1]);
    box(g, [0.7, 0.16, 0.8], "#1f2937", [0.7, 1.12, -0.1]);
    for (const z of [-1, 0]) box(g, [0.95, 0.62, 0.75], C.grey, [1.95, 1.12, z]);
    box(g, [1, 0.6, 0.75], C.grey, [1.95, 1.12, 1.05]);
    for (let i = 0; i < 12; i++) for (const z of [-1.5, -1.3]) box(g, [0.08, 0.26, 0.08], C.ochre, [-1.9 + i * 0.22, 1.12, z]);
    [C.red, "#39d98a"].forEach((c, i) => {
      const m = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
      leds.push(m);
      box(g, [0.24, 0.16, 0.16], m, [-2.05, 1.12, 0.9 + i * 0.4]);
    });
    cyl(g, 0.04, 0.05, 2.2, C.grey, [-1.9, 1.1, -0.5], 6);
    add(g, new THREE.SphereGeometry(0.13, 10, 8), mat(C.red), [-1.9, 3.35, -0.5]);
  }

  // ---------- Vítrea: un invernadero de vidrio ----------
  {
    const g = group(-5.6, 9.2, 0.1);
    const glass = new THREE.MeshLambertMaterial({ color: C.glass, transparent: true, opacity: 0.45, emissive: "#7fe0d8", emissiveIntensity: 0.05 });
    leds.push(glass);
    box(g, [3.2, 0.25, 2.2], C.grey, [0, 0, 0]);
    box(g, [3, 1.2, 2], glass, [0, 0.25, 0], false);
    gable(lid("vitrea", g, 1.45, 1), 3, 0.8, 2, C.glass, [0, 1.45, 0], false).material = glass;
    for (const x of [-1.5, -0.5, 0.5, 1.5]) for (const z of [-1, 1]) box(g, [0.07, 1.2, 0.07], C.wall, [x, 0.25, z]);
    for (const x of [-1, 0, 1]) cyl(g, 0.02, 0.36, 0.9, C.pi, [x, 0.3, 0], 7);
  }

  // ---------- Firefly III: un frasco con luciérnagas ----------
  const bugs: THREE.Mesh[] = [];
  const bugMat = new THREE.MeshBasicMaterial({ color: "#ffe27a" });
  {
    const g = group(9.4, 9.4);
    const jar = new THREE.MeshLambertMaterial({ color: "#d4f1f0", transparent: true, opacity: 0.34, depthWrite: false });
    cyl(g, 1.25, 1.35, 0.25, C.wood, [0, 0, 0]);
    const wall = new THREE.LatheGeometry([[0, 0], [1, 0], [1.08, 0.12], [1.08, 1.75], [0.98, 2], [0.78, 2.12], [0.78, 2.35]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
    add(g, wall, jar, [0, 0.25, 0], false);
    const top = lid("firefly", g, 2.55, 0.9);
    cyl(top, 0.88, 0.88, 0.3, C.ochre, [0, 2.55, 0], 16);
    cyl(top, 0.94, 0.94, 0.07, shade(C.ochre, 0.85), [0, 2.55, 0], 16);
    cyl(g, 0.95, 0.95, 0.12, C.grassDark, [0, 0.27, 0], 16);
    for (const [x, z, h] of [[-0.35, 0.1, 0.9], [0.3, -0.25, 1.2], [0.2, 0.4, 0.6]]) {
      cyl(g, 0.025, 0.035, h, C.pi, [x, 0.38, z], 5);
      for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.17, 10, 6).scale(1, 0.25, 0.5), mat(C.pi), [x + s * 0.14, 0.3 + h * 0.8, z]);
    }
    for (let i = 0; i < 9; i++) {
      const b = dynamic(new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), bugMat));
      scene.add(b);
      bugs.push(b);
    }
  }

  // ---------- lote en construcción ----------
  const craneArm = dynamic(new THREE.Group());
  {
    const g = group(3.4, 9.3);
    box(g, [5.4, 0.06, 3.2], "#c9a36a", [0, 0, 0], false);
    for (const x of [-1.4, 0, 1.4]) for (const z of [-0.8, 0.8]) box(g, [0.18, 1.5, 0.18], C.grey, [x - 0.6, 0, z]);
    box(g, [3.3, 0.14, 2], C.grey, [-0.6, 0.75, 0]);
    box(g, [1.9, 0.14, 2], C.grey, [-1.3, 1.5, 0]);
    box(g, [0.26, 4, 0.26], C.ochre, [1.9, 0, -0.7]);
    craneArm.position.set(1.9, 4, -0.7);
    g.add(craneArm);
    box(craneArm, [4, 0.18, 0.2], C.ochre, [-1.2, 0, 0]);
    box(craneArm, [0.5, 0.45, 0.4], C.navy, [0.7, -0.2, 0]);
    box(craneArm, [0.03, 1.2, 0.03], C.navy, [-2.6, -1.2, 0]);
    box(craneArm, [0.7, 0.2, 0.3], C.red, [-2.6, -1.4, 0]);
  }

  // ---------- volcán ----------
  {
    const g = group(9.4, -10.2);
    cyl(g, 0.55, 3.5, 4.4, C.grassDark, [0, 0, 0], 11);
    cyl(g, 0.5, 1.32, 1.35, "#6d6a6e", [0, 3.15, 0], 11);
    cyl(g, 0.4, 0.4, 0.05, "#f0683a", [0, 4.48, 0], 9);
    cyl(g, 1.7, 3.9, 0.9, "#6da052", [0, 0, 0], 11);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.2, r = 2.1 + (i % 3) * 0.35, s = 0.5 + (i % 3) * 0.16;
      add(g, new THREE.IcosahedronGeometry(s, 3), mat(i % 2 ? "#4f8a45" : "#5f9550"), [Math.cos(a) * r, 1.95 - (r - 1.6) * 1.2, Math.sin(a) * r]);
    }
  }
  const smoke = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0.7 }));
    dynamic(m).userData.o = i / 4;
    scene.add(m);
    return m;
  });

  // ---------- las tres casas en red ----------
  const HOUSES: Record<"a" | NodeId, [number, number]> = { a: [14.4, 0], b: [11.6, -4.9], c: [11.6, 5.4] };
  (Object.keys(HOUSES) as ("a" | NodeId)[]).forEach((k) => {
    const [x, z] = HOUSES[k];
    const g = group(x, z, k === "a" ? -0.3 : 0);
    const color = { a: C.ochre, b: C.wall, c: C.teal }[k];
    box(g, [2.1, 1.15, 1.8], color, [0, 0, 0]);
    gable(k === "a" ? lid("network", g, 1.15, 1.1) : g, 2.4, 0.8, 2.2, k === "b" ? C.navy : C.red, [0, 1.15, 0]);
    win(g, -0.5, 0.4, 0.91, 0.6, 0.45, houseWindows[k]);
    win(g, 0.55, 0.4, 0.91, 0.5, 0.45, houseWindows[k]);
    cyl(g, 0.05, 0.05, 2.9, C.wood, [0, 0, -1.2], 6);
  });
  const wire = (k: NodeId) => {
    const [ax, az] = HOUSES.a, [bx, bz] = HOUSES[k];
    const c = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ax, 2.85, az - 1.2), new THREE.Vector3((ax + bx) / 2, 2.1, (az + bz) / 2 - 1.2), new THREE.Vector3(bx, 2.85, bz - 1.2));
    add(scene, new THREE.TubeGeometry(c, 20, 0.03, 5), mat(C.navy), [0, 0, 0], false);
    return c;
  };
  const wires: Record<NodeId, THREE.Curve<THREE.Vector3>> = { b: wire("b"), c: wire("c") };
  const off: Record<NodeId, boolean> = { b: false, c: false };
  interface Job { mesh: THREE.Mesh; to: NodeId | null; t: number; wait: number }
  const jobMat = new THREE.MeshLambertMaterial({ color: C.red, emissive: C.red, emissiveIntensity: 0.5 });
  const jobs: Job[] = Array.from({ length: 6 }, (_, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), jobMat);
    dynamic(mesh);
    mesh.castShadow = true;
    scene.add(mesh);
    return { mesh, to: null, t: 0, wait: i * 0.55 };
  });
  let turn = 0;
  const stepJobs = (dt: number) => {
    let queued = 0;
    for (const j of jobs) {
      if (j.to && off[j.to]) {
        // el nodo cayó con el trabajo en camino: pasa al otro o vuelve a la cola
        const other: NodeId = j.to === "b" ? "c" : "b";
        j.to = off[other] ? null : other;
        j.t = 0;
      }
      if (!j.to) {
        j.wait -= dt;
        j.mesh.position.set(HOUSES.a[0] + 1.5, 0.18 + queued * 0.34, HOUSES.a[1] + 0.9);
        queued++;
        if (j.wait <= 0 && !(off.b && off.c)) {
          const next: NodeId = turn++ % 2 ? "b" : "c";
          j.to = off[next] ? (next === "b" ? "c" : "b") : next;
          j.t = 0;
        }
      } else {
        j.t += dt * 0.42;
        if (j.t >= 1) { j.to = null; j.wait = 0.3 + (turn % 3) * 0.35; }
        else j.mesh.position.copy(wires[j.to].getPointAt(j.t));
      }
      j.mesh.rotation.y += dt * 1.6;
    }
  };

  /** Une varias copas en una sola y oscurece la parte de abajo, como si se diera sombra a sí misma */
  const canopy = (parts: THREE.BufferGeometry[]) => {
    const g = mergeGeometries(parts.map((p) => { p.deleteAttribute("uv"); return p; }));
    const y = g.attributes.position, c = new Float32Array(y.count * 3);
    for (let i = 0; i < y.count; i++) c.fill(0.66 + 0.42 * THREE.MathUtils.smoothstep(y.getY(i), -0.45, 0.45), i * 3, i * 3 + 3);
    return g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  };
  const leafMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const busy: [number, number, number][] = [
    [-9.6, -7.6, 4.1], [-14.2, -5.4, 2.8], [0.6, -7.8, 3.3], [-12.4, 4.2, 3.7], [-5.6, 9.2, 2.7], [-4.4, 11.4, 2.4], [-7.4, 11.4, 1.6], [3.4, 9.3, 3.4], [9.4, -10.2, 4], [9.4, 9.4, 2.3],
    [14.4, 0.4, 2.8], [11.6, -4.5, 2.5], [11.6, 5.8, 2.5], [13, -2.5, 1.2], [13, 2.7, 1.2], [-4, 0.6, 3.1], [4, 0.6, 3.4], [-1.2, 12.6, 1.4],
  ];
  const onRoad = (x: number, z: number, m: number) =>
    (Math.abs(x) < RW + m && Math.abs(z) < RD + m && !(Math.abs(x) < RW - m && Math.abs(z) < RD - m)) || (Math.abs(x) < 0.7 + m / 3 && Math.abs(z) < RD);
  // ---------- árboles (una sola geometría repetida) ----------
  {
    const spots: [number, number, number][] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900 && spots.length < 74; i++) {
      const x = -16.6 + rnd() * 33.2, z = -12.2 + rnd() * 24.4, s = 0.7 + rnd() * 0.7;
      if (Math.abs(x) > 14 && Math.abs(z) > 9.6) continue;
      if (onRoad(x, z, 1.75)) continue;
      if (busy.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 1)) continue;
      spots.push([x, z, s]);
    }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 0.6, 6), mat(C.trunk), spots.length);
    const crown = new THREE.InstancedMesh(canopy([[0, 0, 0, 0.5], [0.27, -0.16, 0.12, 0.34], [-0.26, -0.12, -0.08, 0.36], [0.02, 0.24, -0.1, 0.34], [-0.05, -0.17, 0.29, 0.3]]
      .map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 3).translate(x, y, z))), leafMat, spots.length);
    const pines = new THREE.InstancedMesh(canopy([0, 1, 2].map((i) => new THREE.ConeGeometry(0.56 - i * 0.13, 0.72, 14).toNonIndexed().translate(0, -0.2 + i * 0.4, 0))), leafMat, spots.length);
    const m = new THREE.Matrix4(), greens = ["#5a9c4c", "#478852", "#79b35a", "#ee9a62"].map((c) => new THREE.Color(c));
    spots.forEach(([x, z, s], i) => {
      m.makeScale(s, s, s).setPosition(x, 0.3 * s, z);
      trunk.setMatrixAt(i, m);
      m.makeScale(s, s * 1.15, s).setPosition(x, 1.05 * s, z);
      const isPine = i % 4 === 1;
      const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
      crown.setMatrixAt(i, isPine ? hidden : m);
      pines.setMatrixAt(i, isPine ? m : hidden);
      crown.setColorAt(i, greens[i % 13 === 0 ? 3 : i % 3]);
      pines.setColorAt(i, greens[1]);
    });
    for (const o of [trunk, crown, pines]) { o.castShadow = true; o.receiveShadow = true; scene.add(o); }
  }

  // ---------- luciérnagas (Firefly III): solo salen de noche ----------
  const flies = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(36 * 3), 3)),
    new THREE.PointsMaterial({ color: "#ffe27a", size: 0.2, transparent: true, opacity: 0, depthWrite: false }));
  flies.frustumCulled = false;
  scene.add(flies);

  // ---------- carros ----------
  const beam = new THREE.MeshLambertMaterial({ color: "#fff3cf", emissive: "#ffe3a0", emissiveIntensity: 0.2 });
  const car = (body: string, van: boolean) => {
    const g = dynamic(new THREE.Group());
    for (const z of [-0.2, 0.2]) box(g, [0.05, 0.1, 0.12], beam, [van ? 0.66 : 0.56, 0.24, z], false);
    box(g, [van ? 1.36 : 1.16, 0.08, 0.64], "#1f2937", [0, 0.12, 0]);
    box(g, [van ? 0.02 : 0.58, 0.2, van ? 0.44 : 0.56], windows, [van ? 0.28 : -0.05, van ? 0.62 : 0.5, 0], false);
    box(g, [van ? 1.3 : 1.1, 0.34, 0.6], body, [0, 0.14, 0]);
    box(g, [van ? 0.9 : 0.55, van ? 0.5 : 0.28, 0.54], van ? C.wall : body, [van ? -0.18 : -0.05, 0.48, 0]);
    box(g, [0.04, 0.12, 0.44], windows, [van ? 0.65 : 0.55, 0.22, 0], false);
    for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.3]) cyl(g, 0.14, 0.14, 0.1, "#1f2937", [x, 0.09, z], 10).rotation.x = Math.PI / 2;
    scene.add(g);
    return g;
  };
  const cars = [
    { g: car(C.red, true), o: 0.02, v: 0.022, side: 0.38 },
    { g: car(C.navy, false), o: 0.45, v: -0.03, side: 0.38 },
    { g: car(C.ochre, false), o: 0.78, v: 0.022, side: 0.38 },
  ];

  // ---------- luz: el día y la noche son dos juegos de valores ----------
  const hemi = new THREE.HemisphereLight("#ffffff", "#8fae7d", 1.6);
  const sun = new THREE.DirectionalLight("#fff", 2.6);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 1, far: 70 });
  scene.add(hemi, sun);
  const DAY = { bg: new THREE.Color("#a8d5e8"), sky: new THREE.Color("#f4fbff"), sun: new THREE.Color("#fff0d2") };
  const NIGHT = { bg: new THREE.Color("#14204a"), sky: new THREE.Color("#7f97e8"), sun: new THREE.Color("#92a8ff") };
  const bg = new THREE.Color();
  scene.background = bg;
  let night = 0, nightTarget = 0;
  const applyLight = () => {
    bg.lerpColors(DAY.bg, NIGHT.bg, night);
    hemi.color.lerpColors(DAY.sky, NIGHT.sky, night);
    hemi.intensity = 1.7 - night * 0.9;
    sun.color.lerpColors(DAY.sun, NIGHT.sun, night);
    sun.intensity = 2.5 - night * 1.7;
    sun.position.set(-14 + night * 22, 24, 13);
    windows.emissiveIntensity = night * 1.3;
    lantern.emissiveIntensity = 0.15 + night * 1.1;
    beam.emissiveIntensity = 0.2 + night * 1.3;
    houseWindows.a.emissiveIntensity = 0.25 + night;
    for (const k of ["b", "c"] as NodeId[]) {
      houseWindows[k].emissiveIntensity = off[k] ? 0 : 0.25 + night;
      houseWindows[k].color.set(off[k] ? "#1b2230" : "#5b7f95");
    }
    (flies.material as THREE.PointsMaterial).opacity = night;
  };

  let seed2 = 23;
  const decorate = addDecor({
    scene, box, cyl, mat, dynamic, loop: loopCurve,
    random: () => ((seed2 = (seed2 * 16807) % 2147483647) / 2147483647),
    taken: (x, z, m) => onRoad(x, z, 1.4 + m) || busy.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + m - 0.3),
  });

  // Lo que no se mueve se une en una malla por color: cientos de cajas pasan a ser unas decenas de dibujos.
  // De paso cada pared queda un poco más oscura cerca del suelo, que es lo que da volumen.
  {
    scene.updateMatrixWorld(true);
    const byMat = new Map<THREE.Material, THREE.Mesh[]>();
    const visit = (o: THREE.Object3D) => {
      if (o.userData.dynamic) return;
      const m = o as THREE.Mesh;
      if (m.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(m.material)) byMat.set(m.material, [...(byMat.get(m.material) ?? []), m]);
      o.children.forEach(visit);
    };
    visit(scene);
    const shared = new Set<THREE.Material>(mats.values());
    for (const [material, list] of byMat) for (const cast of [true, false]) {
      const group = list.filter((o) => o.castShadow === cast);
      if (!group.length) continue;
      const g = mergeGeometries(group.map((o) => {
        const c = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const k of Object.keys(c.attributes)) if (k !== "position" && k !== "normal") c.deleteAttribute(k);
        return c.applyMatrix4(o.matrixWorld);
      }));
      let m = material;
      if (shared.has(material)) {
        m = material.clone();
        (m as THREE.MeshLambertMaterial).vertexColors = true;
        const p = g.attributes.position, c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          c.fill(y < 0.12 ? (y > 0 || y < -1.1 ? 1 : 0.9) : 0.76 + 0.24 * THREE.MathUtils.smoothstep(y, 0.1, 1.4), i * 3, i * 3 + 3);
        }
        g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      }
      const o = new THREE.Mesh(g, m);
      o.castShadow = cast;
      o.receiveShadow = true;
      scene.add(o);
      for (const x of group) { x.removeFromParent(); x.geometry.dispose(); }
    }
  }

  // ---------- cámara: 0 = vista general, 1..n = paradas, n+1 = vista general ----------
  let W = 1, H = 1, progress = 0, shown = -1;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const view = (i: number) => {
    const portrait = W / H < 0.9;
    if (i <= 0 || i > stops.length) {
      const last = i > stops.length;
      return {
        at: new THREE.Vector3(...((portrait ? [0, 0, 0] : [0, 0, 0]) as V3)),
        from: new THREE.Vector3(last ? -24 : 25, last ? 30 : 27, 37).multiplyScalar(portrait ? 2.1 : 1.3 * Math.max(1, 1.5 / (W / H))),
        ox: portrait ? 0 : last ? 0.17 : 0.2, oy: portrait ? (last ? -0.13 : -0.2) : -0.06,
      };
    }
    const s = stops[i - 1];
    return {
      at: new THREE.Vector3(...s.at),
      from: new THREE.Vector3(...s.from).multiplyScalar(portrait ? (s.id === "network" ? 2.3 : 1.65) : s.id === "network" ? 1.3 : 1.22),
      ox: portrait ? 0 : 0.2, oy: portrait ? (s.id === "network" ? -0.27 : -0.2) : 0,
    };
  };
  const pos = new THREE.Vector3(), at = new THREE.Vector3(), v = new THREE.Vector3();
  const placeCamera = () => {
    const i = Math.floor(shown), f = smooth(shown - i), a = view(i), b = view(i + 1);
    at.lerpVectors(a.at, b.at, f);
    pos.lerpVectors(a.from, b.from, f);
    pos.multiplyScalar(1 + Math.sin(f * Math.PI) * 0.35); // se aleja un poco entre parada y parada
    pos.applyAxisAngle(THREE.Object3D.DEFAULT_UP, mouse.sx * 0.07);
    camera.position.copy(at).add(pos);
    camera.position.y += mouse.sy * 0.6;
    camera.lookAt(at);
    const ox = a.ox + (b.ox - a.ox) * f, oy = a.oy + (b.oy - a.oy) * f;
    camera.setViewOffset(W, H, -ox * W, -oy * H, W, H);
  };
  const labels = () =>
    stops.map((s) => {
      v.set(s.at[0], s.id === "market" ? 4.6 : s.id === "dojo" ? 4.6 : 4, s.at[2]).project(camera);
      return { id: s.id, x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, visible: shown < 0.35 || shown > stops.length + 0.65 };
    });

  // ---------- pantalla que sale del edificio abierto ----------
  const screen = dynamic(new THREE.Group());
  const over = { transparent: true, depthTest: false, depthWrite: false };
  const picture = new THREE.MeshBasicMaterial({ color: "#ffffff", ...over });
  {
    const frame = new THREE.Mesh(new RoundedBoxGeometry(6.02, 3.87, 0.12, 3, 0.06), new THREE.MeshBasicMaterial({ color: "#14204a", ...over }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5.76, 3.6), picture);
    frame.position.z = -0.08;
    frame.renderOrder = 10;
    face.renderOrder = 11;
    screen.add(frame, face);
    screen.visible = false;
    scene.add(screen);
  }
  const loader = new THREE.TextureLoader();
  const pictures = new Map<string, THREE.Texture>();
  let opened: string | null = null, showing: string | null = null, rise = 0, wanted = "";
  const amounts = new Map<string, number>();
  /** Abre un edificio y muestra una captura; con null se cierra */
  const open = (id: string | null, src?: string) => {
    opened = id;
    if (!id || !src) return;
    wanted = src;
    const show = (t: THREE.Texture) => { if (wanted === src) { picture.map = t; picture.needsUpdate = true; } };
    const cached = pictures.get(src);
    if (cached) return show(cached);
    picture.map = null;
    loader.load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      pictures.set(src, t);
      show(t);
    });
  };
  const aim = new THREE.Vector3();
  const stepOpen = (dt: number) => {
    const k = opts.reduced ? 1 : 1 - Math.exp(-dt * 6);
    for (const [id, hinge] of lids) {
      const a = (amounts.get(id) ?? 0) + ((id === opened ? 1 : 0) - (amounts.get(id) ?? 0)) * k;
      amounts.set(id, a);
      hinge.rotation.x = -a * 1.35;
    }
    // si se cambia de edificio, la pantalla baja primero y sube en el otro
    if (showing !== opened && rise < 0.02) showing = opened;
    rise += ((opened && showing === opened ? 1 : 0) - rise) * k;
    const s = stops.find((x) => x.id === showing);
    screen.visible = !!s && rise > 0.02;
    if (!s) return;
    // El destino se calcula en píxeles para no tapar ni el menú ni la tarjeta; el origen es el edificio
    const small = W <= 800 || W / H <= 0.9;
    const px = small ? Math.min(W - 24, (H * 0.27) * 1.6) : Math.min(W * 0.46, (H - 260) * 1.6);
    const cx = small ? W / 2 : (W + 460) / 2, cy = small ? 74 + px / 3.1 : Math.max(96 + px / 3.1, H * 0.42);
    camera.updateMatrixWorld();
    v.set((cx / W) * 2 - 1, 1 - (cy / H) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const depth = pos.length() * 0.8;
    v.multiplyScalar(depth / v.dot(camera.getWorldDirection(aim))).add(camera.position);
    screen.position.set(s.at[0], s.at[1], s.at[2]).lerp(v, rise);
    const perPixel = (2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H;
    screen.scale.setScalar(Math.max(0.001, (rise * px * perPixel) / 6.02));
    screen.quaternion.copy(camera.quaternion);
  };

  let time = 0;
  const tick = (dt: number) => {
    time += dt;
    const ease = opts.reduced ? 1 : 1 - Math.exp(-dt * 5.5);
    shown = shown < 0 ? progress : shown + (progress - shown) * ease;
    if (Math.abs(shown - progress) < 0.0005) shown = progress;
    night += (nightTarget - night) * (opts.reduced ? 1 : 1 - Math.exp(-dt * 2.6));
    mouse.sx += (mouse.x - mouse.sx) * ease;
    mouse.sy += (mouse.y - mouse.sy) * ease;
    applyLight();
    stepJobs(opts.reduced ? dt * 0.5 : dt);
    const t = opts.reduced ? 0 : time;
    for (const c of cars) {
      const u = (((c.o + t * c.v) % 1) + 1) % 1, p = loopCurve.getPointAt(u), g = loopCurve.getTangentAt(u);
      if (c.v < 0) g.negate();
      c.g.position.set(p.x - g.z * c.side, 0.05, p.z + g.x * c.side);
      c.g.rotation.y = -Math.atan2(g.z, g.x);
    }
    bugs.forEach((b, i) => b.position.set(9.4 + Math.sin(t * 0.7 + i * 2.1) * 0.65, 1.35 + Math.sin(t * 0.9 + i * 1.3) * 0.65, 9.4 + Math.cos(t * 0.6 + i * 2.7) * 0.6));
    decorate(t, night, shown < 0.4 || shown > stops.length + 0.6);
    craneArm.rotation.y = Math.sin(t * 0.25) * 0.7;
    leds[1].emissiveIntensity = Math.sin(t * 9) * Math.sin(t * 3.1) > 0 || opts.reduced ? 1.2 : 0.1;
    leds[2].emissiveIntensity = 0.05 + night * 0.6;
    for (const s of smoke) {
      const k = (s.userData.o + t * 0.07) % 1;
      s.position.set(9.4 + k * 1.6, 4.7 + k * 2.6, -10.2);
      s.scale.setScalar(0.4 + k * 1.5);
      (s.material as THREE.MeshLambertMaterial).opacity = 0.75 * (1 - k);
    }
    const fp = flies.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++)
      fp.setXYZ(i, -8.5 + Math.sin(i * 12.9 + t * 0.3) * 5, 1 + Math.sin(i * 4.1 + t * 0.7) * 0.7, 9 + Math.cos(i * 7.7 + t * 0.24) * 2.6);
    fp.needsUpdate = true;
    placeCamera();
    stepOpen(dt);
    renderer.render(scene, camera);
    opts.onFrame?.(labels());
  };

  let raf = 0, last = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    tick(Math.min(0.05, (now - last) / 1000));
    last = now;
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const resize = (w: number, h: number) => {
    W = w; H = h;
    const small = w < 800;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    const size = small ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  return {
    start, stop, resize, open,
    setProgress: (p: number) => { progress = p; },
    setPointer: (x: number, y: number) => { mouse.x = opts.reduced ? 0 : x; mouse.y = opts.reduced ? 0 : y; },
    setNight: (n: boolean, now = false) => { nightTarget = n ? 1 : 0; if (now) night = nightTarget; },
    setNode: (k: NodeId, isOff: boolean) => { off[k] = isOff; },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose: () => {
      stop();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of [m.material].flat()) x?.dispose();
      });
      for (const t of pictures.values()) t.dispose();
      renderer.dispose();
    },
  };
}
