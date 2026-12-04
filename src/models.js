// Modèles 3D procéduraux (aucune ressource externe) — Licence MIT.
import * as THREE from 'three';

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.35,
    metalness: 0.3, roughness: 0.4, transparent: true, opacity: 0.95, ...extra,
  });
}
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };

const BUILDERS = {
  phone(c) {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.6, 1.1, 0.08), mat(0x222831));
    const s = add(g, new THREE.PlaneGeometry(0.52, 0.95), mat(c, { emissiveIntensity: 0.9 }), 0, 0, 0.045);
    for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(0.1, 0.1, 0.02), mat(0xffffff, { emissiveIntensity: 0.6 }), -0.15 + (i % 3) * 0.15, 0.25 - Math.floor(i / 3) * 0.18, 0.06);
    s.userData.pulse = true;
    return g;
  },
  brain(c) {
    const g = new THREE.Group();
    const nodes = [];
    for (let i = 0; i < 26; i++) {
      const p = new THREE.Vector3().randomDirection().multiplyScalar(0.35 + Math.random() * 0.2);
      nodes.push(p); add(g, new THREE.SphereGeometry(0.035, 8, 8), mat(c, { emissiveIntensity: 1 }), p.x, p.y, p.z);
    }
    const pts = [];
    nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && a.distanceTo(b) < 0.38) pts.push(a, b); }));
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.6 })));
    g.userData.spin = 0.4;
    return g;
  },
  chat(c) {
    const g = new THREE.Group();
    const b1 = add(g, new THREE.CapsuleGeometry(0.18, 0.45, 6, 12), mat(c), -0.12, 0.15, 0); b1.rotation.z = Math.PI / 2;
    const b2 = add(g, new THREE.CapsuleGeometry(0.15, 0.35, 6, 12), mat(0xffffff, { emissiveIntensity: 0.5 }), 0.15, -0.25, 0.05); b2.rotation.z = Math.PI / 2;
    for (let i = 0; i < 3; i++) add(g, new THREE.SphereGeometry(0.04, 8, 8), mat(0x111111), -0.25 + i * 0.13, 0.15, 0.17);
    g.userData.bob = true;
    return g;
  },
  dna(c) {
    const g = new THREE.Group();
    for (let i = 0; i < 22; i++) {
      const t = i * 0.45, y = -0.55 + i * 0.05;
      const a = new THREE.Vector3(Math.cos(t) * 0.25, y, Math.sin(t) * 0.25);
      const b = a.clone().multiply(new THREE.Vector3(-1, 1, -1));
      add(g, new THREE.SphereGeometry(0.045, 8, 8), mat(c, { emissiveIntensity: 0.9 }), a.x, a.y, a.z);
      add(g, new THREE.SphereGeometry(0.045, 8, 8), mat(0xffffff, { emissiveIntensity: 0.6 }), b.x, b.y, b.z);
      if (i % 2 === 0) {
        const r = add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.5), mat(c), 0, y, 0);
        r.rotation.z = Math.PI / 2; r.rotation.y = -t;
      }
    }
    g.userData.spin = 0.8;
    return g;
  },
  vaccine(c) {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.7, 16), mat(0xffffff, { opacity: 0.5 }));
    add(g, new THREE.CylinderGeometry(0.085, 0.085, 0.45, 16), mat(c, { emissiveIntensity: 1 }), 0, -0.1, 0);
    add(g, new THREE.CylinderGeometry(0.01, 0.01, 0.35), mat(0xcccccc), 0, -0.52, 0);
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.3), mat(0xcccccc), 0, 0.5, 0);
    add(g, new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), mat(0xcccccc), 0, 0.66, 0);
    g.rotation.z = 0.5; g.userData.spin = 0.5;
    return g;
  },
  heart(c) {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(0, -0.3); s.bezierCurveTo(-0.5, 0, -0.35, 0.4, 0, 0.18); s.bezierCurveTo(0.35, 0.4, 0.5, 0, 0, -0.3);
    const m = add(g, new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 }), mat(c, { emissiveIntensity: 0.7 }), 0, 0, -0.09);
    m.userData.beat = true;
    g.userData.spin = 0.4;
    return g;
  },
  cockpit(c) {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(1.0, 0.65, 0.06), mat(0x1b1f27));
    const cols = [0xff5c5c, 0x7ddc5a, c, 0x4f8cff];
    cols.forEach((k, i) => add(g, new THREE.PlaneGeometry(0.42, 0.26), mat(k, { emissiveIntensity: 0.8 }), -0.23 + (i % 2) * 0.46, 0.15 - Math.floor(i / 2) * 0.3, 0.035).userData.pulse = true);
    const sun = add(g, new THREE.SphereGeometry(0.12, 16, 16), mat(0xffd34d, { emissiveIntensity: 1.2 }), 0.45, 0.45, -0.1);
    sun.userData.pulse = true;
    return g;
  },
  drone(c) {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.22, 0.18, 0.22), mat(c));
    add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.5), mat(0xcccccc), 0, 0.3, 0);
    const r1 = add(g, new THREE.BoxGeometry(0.9, 0.01, 0.06), mat(0xffffff), 0, 0.5, 0);
    const r2 = add(g, new THREE.BoxGeometry(0.9, 0.01, 0.06), mat(0xffffff), 0, 0.42, 0);
    r1.userData.rotor = 18; r2.userData.rotor = -18;
    for (let i = 0; i < 4; i++) { const l = add(g, new THREE.CylinderGeometry(0.01, 0.01, 0.35), mat(0xcccccc), Math.cos(i * Math.PI / 2) * 0.18, -0.2, Math.sin(i * Math.PI / 2) * 0.18); l.rotation.z = Math.cos(i * Math.PI / 2) * 0.4; l.rotation.x = -Math.sin(i * Math.PI / 2) * 0.4; }
    g.userData.bob = true;
    return g;
  },
  moonbase(c) {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.6, 0.6, 0.05, 32), mat(0x9a9a9a, { emissiveIntensity: 0.1 }), 0, -0.3, 0);
    add(g, new THREE.SphereGeometry(0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff, { emissiveIntensity: 0.3 }), -0.15, -0.28, 0);
    add(g, new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, { emissiveIntensity: 0.7 }), 0.28, -0.28, 0.1);
    const t = add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 12), mat(0xdddddd), 0.07, -0.18, 0.05); t.rotation.z = Math.PI / 2;
    add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.5), mat(0xcccccc), 0.3, 0, -0.3);
    add(g, new THREE.SphereGeometry(0.035, 8, 8), mat(0xff3b3b, { emissiveIntensity: 1.2 }), 0.3, 0.26, -0.3).userData.pulse = true;
    g.userData.spin = 0.3;
    return g;
  },
  wave(c) {
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry(1.1, 1.1, 28, 28);
    const m = add(g, geo, mat(c, { side: THREE.DoubleSide, wireframe: false, emissiveIntensity: 0.5, flatShading: true }));
    m.rotation.x = -Math.PI / 2.4; m.userData.wave = geo;
    const board = add(g, new THREE.CapsuleGeometry(0.05, 0.45, 4, 8), mat(0xffffff, { emissiveIntensity: 0.6 }), 0, 0.15, 0);
    board.rotation.z = Math.PI / 2; board.scale.z = 0.35; board.userData.surf = true;
    return g;
  },
  globe(c) {
    const g = new THREE.Group();
    add(g, new THREE.SphereGeometry(0.45, 32, 32), mat(0x0b3a6e, { emissiveIntensity: 0.25 }));
    add(g, new THREE.SphereGeometry(0.47, 16, 12), new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.5 }));
    for (let i = 0; i < 8; i++) { const p = new THREE.Vector3().randomDirection().multiplyScalar(0.46); add(g, new THREE.SphereGeometry(0.06, 8, 8), mat(0x7ddc5a), p.x, p.y, p.z); }
    g.userData.spin = 0.3;
    return g;
  },
  drop(c) {
    const g = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.35 * Math.pow(1 - t, 0.25) * (t < 0.5 ? 1 : 1), -0.4 + t * 0.9)); }
    add(g, new THREE.LatheGeometry(pts, 32), mat(c, { opacity: 0.75, emissiveIntensity: 0.6 }));
    for (let i = 0; i < 6; i++) add(g, new THREE.IcosahedronGeometry(0.04), mat(0xffffff, { emissiveIntensity: 1 }), Math.cos(i) * 0.12, -0.15 + (i % 3) * 0.08, Math.sin(i) * 0.12).userData.pulse = true;
    g.userData.spin = 0.5; g.userData.bob = true;
    return g;
  },
  tree(c) {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.05, 0.08, 0.5), mat(0x8b5a2b, { emissiveIntensity: 0.1 }), 0, -0.25, 0);
    [[0, 0.1, 0, 0.35], [0.2, 0.25, 0.1, 0.22], [-0.2, 0.22, -0.05, 0.24], [0, 0.4, 0, 0.22]].forEach(([x, y, z, r]) => add(g, new THREE.IcosahedronGeometry(r, 1), mat(c, { flatShading: true }), x, y, z));
    g.userData.spin = 0.25;
    return g;
  },
  atom(c) {
    const g = new THREE.Group();
    add(g, new THREE.SphereGeometry(0.14, 24, 24), mat(0xffd34d, { emissiveIntensity: 1.3 })).userData.pulse = true;
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Group(); ring.rotation.set(i * 1.05, i * 0.6, 0);
      add(ring, new THREE.TorusGeometry(0.42, 0.008, 6, 64), mat(c));
      const e = add(ring, new THREE.SphereGeometry(0.04, 8, 8), mat(0xffffff, { emissiveIntensity: 1 }), 0.42, 0, 0);
      ring.userData.orbit = 1.5 + i * 0.6; ring.userData.e = e;
      g.add(ring);
    }
    return g;
  },
  panel(c) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const p = add(g, new THREE.BoxGeometry(0.32, 0.02, 0.5), mat(0x1f3c88, { emissiveIntensity: 0.4 }), -0.35 + i * 0.35, -0.1, 0);
      p.rotation.x = -0.6;
      add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.3), mat(0xcccccc), -0.35 + i * 0.35, -0.3, 0);
    }
    const sun = add(g, new THREE.SphereGeometry(0.13, 16, 16), mat(0xffd34d, { emissiveIntensity: 1.3 }), 0, 0.4, -0.2); sun.userData.pulse = true;
    add(g, new THREE.TorusGeometry(0.5, 0.01, 6, 48), mat(c), 0, -0.1, 0).rotation.x = Math.PI / 2;
    return g;
  },
  moon(c) {
    const g = new THREE.Group();
    const m = add(g, new THREE.SphereGeometry(0.4, 32, 32), mat(0xf2e88a, { emissiveIntensity: 0.6 }));
    for (let i = 0; i < 7; i++) { const p = new THREE.Vector3().randomDirection().multiplyScalar(0.38); const cr = add(g, new THREE.CircleGeometry(0.06 + Math.random() * 0.05, 16), mat(0xc9bd5a, { emissiveIntensity: 0.3, side: THREE.DoubleSide }), p.x, p.y, p.z); cr.lookAt(p.clone().multiplyScalar(2)); }
    add(g, new THREE.TorusGeometry(0.55, 0.012, 6, 64), mat(c), 0, 0, 0).rotation.x = 1.2;
    m.userData.pulse = true; g.userData.spin = 0.3;
    return g;
  },
  portal(c) {
    const g = new THREE.Group();
    const t = add(g, new THREE.TorusGeometry(0.45, 0.06, 16, 64), mat(c, { emissiveIntensity: 1 }));
    t.userData.pulse = true;
    add(g, new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    for (let i = 0; i < 12; i++) { const s = add(g, new THREE.OctahedronGeometry(0.03), mat(0xffffff, { emissiveIntensity: 1 })); s.userData.swirl = { a: i / 12 * Math.PI * 2, r: 0.2 + (i % 3) * 0.08 }; }
    return g;
  },
};

export function buildModel(kind, color) {
  const g = (BUILDERS[kind] || BUILDERS.portal)(color);
  g.traverse(o => { if (o.material) { o.material.userData.baseColor = o.material.color.clone(); o.material.userData.baseOpacity = o.material.opacity; } });
  return g;
}

// Animation propre à chaque modèle (désactivable via "mouvement réduit")
export function animateModel(g, t, dt, calm) {
  const speed = calm ? 0.25 : 1;
  if (g.userData.spin) g.rotation.y += g.userData.spin * dt * speed;
  if (g.userData.bob && !calm) g.position.y = g.userData.baseY + Math.sin(t * 1.6) * 0.05;
  g.traverse(o => {
    const u = o.userData;
    if (u.pulse && o.material) o.material.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.3 * speed;
    if (u.rotor) o.rotation.y += u.rotor * dt * speed;
    if (u.beat) { const s = 1 + Math.max(0, Math.sin(t * 6)) * 0.08 * speed; o.scale.set(s, s, s); }
    if (u.orbit) o.rotation.z += u.orbit * dt * speed;
    if (u.swirl) { u.swirl.a += dt * 2 * speed; o.position.set(Math.cos(u.swirl.a) * u.swirl.r, Math.sin(u.swirl.a) * u.swirl.r, 0.02); }
    if (u.surf && !calm) { o.position.y = 0.15 + Math.sin(t * 2) * 0.06; o.rotation.x = Math.sin(t * 2) * 0.2; }
    if (u.wave && !calm) {
      const p = u.wave.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6 + t * 2) * 0.05 + Math.cos(p.getY(i) * 5 + t * 1.5) * 0.04);
      p.needsUpdate = true;
    }
  });
}
