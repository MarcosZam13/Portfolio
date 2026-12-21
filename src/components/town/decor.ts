// decor.ts — Lo que rodea a los edificios: mar, playa, jardines, faroles, gente y gaviotas.
// Separado de scene.ts porque nada de esto representa un proyecto.
import * as THREE from "three";

type V3 = [number, number, number];
export interface Kit {
  scene: THREE.Scene;
  box: (p: THREE.Object3D, size: V3, m: THREE.Material | string, at: V3, cast?: boolean) => THREE.Mesh;
  cyl: (p: THREE.Object3D, r1: number, r2: number, h: number, c: string, at: V3, seg?: number) => THREE.Mesh;
  mat: (c: string, flat?: boolean) => THREE.MeshLambertMaterial;
  /** Marca un objeto que se mueve, para que no se funda con lo estático */
  dynamic: <T extends THREE.Object3D>(o: T) => T;
  loop: THREE.Curve<THREE.Vector3>;
  random: () => number;
  /** true si ahí hay calle o edificio */
  taken: (x: number, z: number, margin: number) => boolean;
}

export const SEA_Y = -1.55;

const seaVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// La distancia a la playa decide todo: agua clara cerca, honda lejos, y espuma que llega a la orilla
const seaFragment = /* glsl */ `
  uniform float uTime, uNight;
  uniform vec3 uShallow, uDeep, uNightShallow, uNightDeep;
  varying vec2 vP;
  float shore(vec2 p) {
    vec2 q = abs(p) - vec2(20.2, 15.7) + 6.0;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0;
  }
  vec2 hash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float cells(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float a = 1.0, b = 1.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y)), o = 0.5 + 0.4 * sin(uTime * 0.5 + 6.283 * hash(i + g));
      float d = length(g + o - f);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return b - a;
  }
  void main() {
    float d = shore(vP) + sin(vP.x * 0.9 + uTime * 0.5) * 0.18 + sin(vP.y * 1.1 - uTime * 0.4) * 0.18;
    float near = exp(-max(d, 0.0) * 0.2);
    vec3 c = mix(mix(uDeep, uShallow, near), mix(uNightDeep, uNightShallow, near), uNight);
    float net = 1.0 - smoothstep(0.02, 0.11, cells(vP * 0.42));
    c += net * (0.05 + near * 0.13) * (1.0 - uNight * 0.75);
    float edge = 1.0 - smoothstep(0.25, 0.42, d);
    float k = fract(uTime * 0.09);
    float wave = smoothstep(0.16, 0.0, abs(d - 2.6 * (1.0 - k) - 0.3)) * k;
    float wave2 = smoothstep(0.12, 0.0, abs(d - 2.6 * (1.0 - fract(k + 0.5)) - 0.3)) * fract(k + 0.5);
    c = mix(c, mix(vec3(1.0), vec3(0.32, 0.42, 0.75), uNight), clamp(edge * 0.9 + (wave + wave2) * 0.75, 0.0, 1.0));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

/** Mancha redonda difuminada: sirve de sombra de contacto y de charco de luz */
function blobTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.45, "rgba(255,255,255,.55)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function addDecor(kit: Kit) {
  const { scene, box, cyl, mat, dynamic, loop, random, taken } = kit;
  const blob = blobTexture();
  const flatPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const spread = (geo: THREE.BufferGeometry, material: THREE.Material, items: { at: V3; s: V3; ry?: number; c?: string }[], cast = true) => {
    const o = new THREE.InstancedMesh(geo, material, items.length);
    items.forEach((it, i) => {
      m4.compose(new THREE.Vector3(...it.at), q.setFromAxisAngle(up, it.ry ?? 0), new THREE.Vector3(...it.s));
      o.setMatrixAt(i, m4);
      if (it.c) o.setColorAt(i, col.set(it.c));
    });
    o.castShadow = cast;
    o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  const free = (n: number, margin: number, hw = 16.8, hd = 12.3) => {
    const out: [number, number][] = [];
    for (let i = 0; i < n * 14 && out.length < n; i++) {
      const x = (random() * 2 - 1) * hw, z = (random() * 2 - 1) * hd;
      if (Math.abs(x) > 14.4 && Math.abs(z) > 10) continue;
      if (!taken(x, z, margin)) out.push([x, z]);
    }
    return out;
  };

  // ---------- mar ----------
  const uniforms = {
    uTime: { value: 0 }, uNight: { value: 0 },
    uShallow: { value: new THREE.Color("#8fe3df") }, uDeep: { value: new THREE.Color("#5fbcd9") },
    uNightShallow: { value: new THREE.Color("#2c4a94") }, uNightDeep: { value: new THREE.Color("#142153") },
  };
  const sea = dynamic(new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms, vertexShader: seaVertex, fragmentShader: seaFragment })));
  sea.position.y = SEA_Y;
  scene.add(sea);

  // ---------- césped: manchas, matas, flores y piedras ----------
  spread(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial(),
    free(26, 0, 15, 10.8).map(([x, z], i) => ({ at: [x, 0.004 + i * 0.0006, z] as V3, s: [1 + random() * 1.7, 1, 0.8 + random() * 1.2] as V3, ry: random() * 3, c: i % 2 ? "#8cbd72" : "#74a660" })), false);
  spread(new THREE.ConeGeometry(0.07, 0.26, 4), mat("#5c9a4c", true), free(300, 0.1).map(([x, z]) => {
    const s = 0.6 + random() * 0.8;
    return { at: [x, 0.11 * s, z] as V3, s: [s, s, s] as V3, ry: random() * 3 };
  }), false);
  const petals = ["#ffffff", "#ffd45e", "#f0776a", "#e58fc0", "#fff0b8"];
  spread(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshLambertMaterial(), free(46, 0.1).flatMap(([x, z], i) =>
    Array.from({ length: 5 }, () => ({ at: [x + (random() - 0.5) * 0.9, 0.13, z + (random() - 0.5) * 0.9] as V3, s: [1, 0.8, 1] as V3, c: petals[i % 5] }))), false);
  spread(new THREE.IcosahedronGeometry(0.34, 2), mat("#5b9a4b"), free(34, 0.2).map(([x, z]) => {
    const s = 0.7 + random() * 0.7;
    return { at: [x, 0.16 * s, z] as V3, s: [s * 1.25, s * 0.85, s] as V3 };
  }));

  // ---------- playa: piedras, palmeras, sombrillas, muelle y barco ----------
  const rim = (u: number, out: number): [number, number] => {
    const a = u * Math.PI * 2, k = 0.42;
    return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** k * (18.2 + out), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** k * (13.7 + out)];
  };
  spread(new THREE.DodecahedronGeometry(0.3, 0), mat("#9aa0a3", true), Array.from({ length: 44 }, () => {
    const [x, z] = rim(random(), 0.4 + random() * 1.7), s = 0.35 + random() * 1.1;
    return { at: [x, -1.32, z] as V3, s: [s * 1.2, s * 0.8, s] as V3, ry: random() * 3 };
  }));
  const leaf = new THREE.SphereGeometry(1, 8, 4);
  leaf.scale(0.62, 0.05, 0.17).translate(0.56, 0, 0);
  const lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setY(i, lp.getY(i) + 0.22 - (lp.getX(i) - 0.42) ** 2 * 0.75);
  leaf.computeVertexNormals();
  const palm = (x: number, z: number, h: number, y: number, lean: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = lean;
    scene.add(g);
    for (let i = 0; i < 5; i++) cyl(g, 0.085 - i * 0.006, 0.105 - i * 0.006, h / 5 + 0.03, i % 2 ? "#a47a50" : "#8f6842", [i * i * 0.035, (i * h) / 5, 0], 5);
    for (let i = 0; i < 8; i++) {
      const l = new THREE.Mesh(leaf, mat(i % 2 ? "#4f9a4b" : "#3f8547"));
      l.position.set(0.62, h, 0);
      l.rotation.y = (i / 8) * Math.PI * 2;
      l.castShadow = true;
      g.add(l);
    }
    for (const a of [0, 2, 4]) box(g, [0.15, 0.15, 0.15], "#7a5232", [0.62 + Math.cos(a) * 0.13, h - 0.17, Math.sin(a) * 0.13]);
  };
  ([[-18.6, 6, 2.6, 2.4], [-18.4, -3.5, 2.2, 3], [10.5, 14.3, 2.6, 5.4], [16.6, 12.4, 2.2, 5.9], [18.8, 7.6, 2.7, 0.2], [18.7, -7.6, 2.3, 0.4]] as number[][])
    .forEach(([x, z, h, r]) => palm(x, z, h, -1.25, r));
  ([[6.4, 14.4, "#d9432f"], [13.6, 14.2, "#eba937"], [-18.8, 1.4, "#1f8a8a"]] as [number, number, string][]).forEach(([x, z, c]) => {
    cyl(scene, 0.03, 0.03, 1.2, "#fbf4e4", [x, -1.25, z], 5);
    cyl(scene, 0.04, 0.75, 0.34, c, [x, -0.2, z], 5);
    box(scene, [0.45, 0.05, 1.05], c, [x + 0.85, -1.22, z]).rotation.y = 0.3;
  });
  for (let i = 0; i < 13; i++) box(scene, [1.25, 0.09, 0.34], i % 2 ? "#a9774a" : "#b98755", [-1.2, -1.02, 13.6 + i * 0.4]);
  for (const x of [-1.75, -0.65]) for (const z of [15.4, 17, 18.4]) cyl(scene, 0.08, 0.08, 1.4, "#6b4630", [x, -2.1, z], 5);
  for (let i = 0; i < 5; i++) box(scene, [1.1, 0.22, 0.32], "#d8c39a", [-1.2, -1.25 + i * 0.22, 14 - i * 0.3]);
  const boat = dynamic(new THREE.Group());
  scene.add(boat);
  {
    const hull = new THREE.Shape();
    hull.moveTo(-1.1, -0.42); hull.lineTo(0.5, -0.42); hull.quadraticCurveTo(1.1, -0.3, 1.4, 0);
    hull.quadraticCurveTo(1.1, 0.3, 0.5, 0.42); hull.lineTo(-1.1, 0.42); hull.closePath();
    const g = new THREE.ExtrudeGeometry(hull, { depth: 0.42, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).rotateX(-Math.PI / 2);
    const h = new THREE.Mesh(g, mat("#d9432f"));
    h.castShadow = true;
    boat.add(h);
    box(boat, [2, 0.07, 0.72], "#fbf4e4", [0, 0.46, 0]);
    box(boat, [0.7, 0.5, 0.52], "#fbf4e4", [-0.35, 0.5, 0]);
    box(boat, [0.85, 0.08, 0.66], "#22355c", [-0.35, 1, 0]);
    cyl(boat, 0.025, 0.025, 1.1, "#8b5535", [0.35, 0.5, 0], 5);
    box(boat, [0.4, 0.22, 0.02], "#eba937", [0.56, 1.36, 0]);
  }

  // ---------- faroles: el charco de luz solo existe de noche ----------
  const bulb = new THREE.MeshLambertMaterial({ color: "#fff3cf", emissive: "#ffcf70", emissiveIntensity: 0 });
  const glow = new THREE.MeshBasicMaterial({ color: "#ffb64d", map: blob, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const pools: V3[] = [];
  for (let i = 0; i < 14; i++) {
    const u = (i + 0.4) / 14, p = loop.getPointAt(u), t = loop.getTangentAt(u), s = i % 2 ? 1.32 : -1.32;
    const x = p.x - t.z * s, z = p.z + t.x * s;
    cyl(scene, 0.04, 0.06, 1.6, "#22355c", [x, 0, z], 5);
    cyl(scene, 0.11, 0.09, 0.08, "#22355c", [x, 1.84, z], 6);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bulb);
    b.position.set(x, 1.73, z);
    scene.add(b);
    pools.push([x, 0.11, z]);
  }
  pools.push([-9.6, 0.12, -5.9], [0.6, 0.12, -6.6], [-4, 0.12, 2.1], [4, 0.12, 1.4], [-12.2, 0.12, 6], [-5.6, 0.12, 9.6], [9.4, 0.12, 9.6]);
  const light = new THREE.InstancedMesh(flatPlane, glow, pools.length);
  pools.forEach((p, i) => light.setMatrixAt(i, m4.makeScale(4.4, 1, 4.4).setPosition(...p)));
  light.renderOrder = 3;
  scene.add(light);

  // ---------- sombra de contacto bajo cada edificio ----------
  const dark = new THREE.MeshBasicMaterial({ color: "#1d3a2a", map: blob, transparent: true, opacity: 0.42, depthWrite: false });
  const feet: number[][] = [[-9.6, -8.6, 8, 6.6], [-14.2, -5.4, 5, 4.8], [0.6, -8.4, 6.4, 5], [-4, 0, 6.6, 5.2], [4, -0.5, 7.6, 4.8], [-12.6, 3.8, 7.6, 5.8], [-5.6, 9.2, 5.4, 4], [14.4, 0, 4, 3.6], [11.6, -4.9, 4, 3.6], [11.6, 5.4, 4, 3.6], [9.4, -10.2, 11, 10], [9.4, 9.4, 3.6, 3.6]];
  const contact = new THREE.InstancedMesh(flatPlane, dark, feet.length);
  feet.forEach(([x, z, w, d], i) => contact.setMatrixAt(i, m4.makeScale(w, 1, d).setPosition(x, 0.075, z)));
  contact.renderOrder = 1;
  scene.add(contact);

  // ---------- mobiliario ----------
  const bench = (x: number, z: number, ry: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.03, z);
    g.rotation.y = ry;
    scene.add(g);
    for (const k of [0, 0.13]) box(g, [0.95, 0.05, 0.1], "#a9774a", [0, 0.24, k]);
    for (const k of [0.36, 0.48]) box(g, [0.95, 0.08, 0.04], "#a9774a", [0, k, -0.08]);
    for (const k of [-0.38, 0.38]) box(g, [0.05, 0.5, 0.22], "#22355c", [k, 0, 0.02]);
  };
  bench(-6.2, 2.9, 0); bench(5.7, 2.7, 0); bench(1.5, 2.6, 0.4); bench(-8, 8.4, 0.2); bench(-6.6, -6.5, 0);
  const fence = (x1: number, z1: number, x2: number, z2: number) => {
    const L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L / 0.36), g = new THREE.Group();
    g.position.set(x1, 0, z1);
    g.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    scene.add(g);
    for (let i = 0; i <= n; i++) box(g, [0.11, 0.46, 0.05], "#fffaf0", [(i * L) / n, 0, 0]);
    for (const y of [0.13, 0.31]) box(g, [L, 0.06, 0.03], "#fffaf0", [L / 2, y, -0.03]);
  };
  for (const [x, z] of [[14.4, 0], [11.6, -4.9], [11.6, 5.4]]) {
    fence(x - 1.7, z + 1.9, x - 0.35, z + 1.9);
    fence(x + 0.35, z + 1.9, x + 1.7, z + 1.9);
    fence(x + 1.7, z + 1.9, x + 1.7, z - 1);
    box(scene, [0.55, 0.04, 1.1], "#e6d9bb", [x, 0, z + 1.5], false);
  }
  fence(6.9, -1.4, 6.9, 1.6);
  // bandas de paso peatonal
  for (const [cx, cz, alongX] of [[-4, 4.9, 1], [4, 4.9, 1], [-8.2, 0, 0], [8.2, 0, 0], [0.6, -4.9, 1]])
    for (let i = -2; i <= 2; i++)
      box(scene, alongX ? [0.2, 0.012, 1.3] : [1.3, 0.012, 0.2], "#fbf4e4", alongX ? [cx + i * 0.36, 0.056, cz] : [cx, 0.056, cz + i * 0.36], false);

  // ---------- gente ----------
  const shirts = ["#d9432f", "#eba937", "#1f8a8a", "#22355c", "#ef8f84", "#fbf4e4"], skins = ["#f0c39b", "#c98d5f", "#8f5b3a"];
  const people = Array.from({ length: 16 }, (_, i) => {
    const g = dynamic(new THREE.Group());
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.17, 4, 10), mat(shirts[i % 6]));
    body.position.y = 0.32;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mat(skins[i % 3]));
    head.position.y = 0.58;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 4 ? "#3a2a22" : "#8b5535"));
    hair.position.y = 0.6;
    const legs = [-0.05, 0.05].map((z) => {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6).translate(0, -0.11, 0), mat("#22355c"));
      l.position.set(0, 0.24, z);
      return l;
    });
    g.add(body, head, hair, ...legs);
    body.castShadow = head.castShadow = true;
    scene.add(g);
    return { g, legs, o: random(), v: (random() > 0.5 ? 1 : -1) * (0.006 + random() * 0.004), side: (i % 2 ? 1 : -1) * (1.06 + random() * 0.14) };
  });

  // ---------- gaviotas ----------
  const wing = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.1, 0, 0, 0.12, 0.62, 0.05, 0.04], 3));
  wing.computeVertexNormals();
  const gull = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  const birds = Array.from({ length: 7 }, (_, i) => {
    const g = dynamic(new THREE.Group());
    const wings = [new THREE.Mesh(wing, gull), new THREE.Mesh(wing, gull)];
    wings[1].scale.x = -1;
    g.add(...wings);
    scene.add(g);
    return { g, wings, o: i * 0.9, r: 21 + (i % 3) * 2.4 };
  });

  return (t: number, night: number, wide: boolean) => {
    uniforms.uTime.value = t;
    uniforms.uNight.value = night;
    bulb.emissiveIntensity = night * 1.4;
    glow.opacity = night * 0.6;
    light.visible = night > 0.01;
    dark.opacity = 0.42 - night * 0.12;
    gull.color.setScalar(1 - night * 0.45);
    boat.position.set(1.6, SEA_Y - 0.12 + Math.sin(t * 1.1) * 0.05, 17.6);
    boat.rotation.set(Math.sin(t * 0.9) * 0.05, 0.35 + Math.sin(t * 0.3) * 0.06, Math.sin(t * 1.2) * 0.03);
    for (const p of people) {
      const u = (((p.o + t * p.v) % 1) + 1) % 1, a = loop.getPointAt(u), g = loop.getTangentAt(u), swing = Math.sin(t * 9 + p.o * 20);
      p.g.position.set(a.x - g.z * p.side, 0.02 + Math.abs(swing) * 0.025, a.z + g.x * p.side);
      p.g.rotation.y = -Math.atan2(g.z, g.x) + (p.v < 0 ? Math.PI : 0);
      p.legs[0].rotation.z = swing * 0.6;
      p.legs[1].rotation.z = -swing * 0.6;
    }
    for (const b of birds) {
      b.g.visible = wide; // de cerca se verían como triángulos gigantes
      const a = b.o + t * 0.1, flap = Math.sin(t * 5 + b.o * 7) * 0.4;
      b.g.position.set(Math.cos(a) * (b.r + 4), 3.4 + Math.sin(t * 0.4 + b.o) * 0.5, Math.sin(a) * b.r);
      b.g.rotation.y = -a;
      b.wings[0].rotation.z = flap;
      b.wings[1].rotation.z = -flap;
    }
  };
}
