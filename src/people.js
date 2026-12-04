// Visiteurs et gardien du musée : personnages animés (squelette + animations), chargés à la volée.
// Modèles : exemples officiels de three.js (Soldier, Xbot, Michelle — personnages et animations Mixamo,
// voir README « Ressources tierces »). Ils ne sont PAS copiés dans le dépôt. — Code sous licence MIT.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { blobShadow } from './textures.js';

const BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/';
const angleTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];

export function createPeople(scene, world, player) {
  const people = [];
  const loader = new GLTFLoader();
  const load = name => new Promise((res, rej) => loader.load(BASE + name, res, undefined, rej));
  const shadowMat = new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

  function spawn(gltf, { height = 1.75, x, z, tint, clips, speed = 1.2, brain, yawOffset = 0 }) {
    const root = SkeletonUtils.clone(gltf.scene);
    const size = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3());
    root.scale.setScalar(height / (size.y || 1));
    root.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      if (tint) {
        o.material = o.material.clone();
        if (/body/i.test(o.material.name)) { o.material.color.lerp(new THREE.Color(tint), 0.55); o.material.emissive?.set(tint); o.material.emissiveIntensity = 0.12; }
      }
    });
    const holder = new THREE.Group(); holder.add(root); root.rotation.y = yawOffset;
    holder.position.set(x, 0, z); scene.add(holder);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), shadowMat);
    blob.rotation.x = -Math.PI / 2; scene.add(blob);

    const mixer = new THREE.AnimationMixer(root), actions = {};
    for (const [key, name] of Object.entries(clips)) {
      const clip = gltf.animations.find(a => a.name === name);
      if (clip) actions[key] = mixer.clipAction(clip);
    }
    for (const k of ['agree', 'shake']) if (actions[k]) { actions[k].setLoop(THREE.LoopOnce); actions[k].clampWhenFinished = false; }
    const obstacle = { x, z, r: 0.38 };
    world.obstacles.push(obstacle);
    const p = { holder, blob, mixer, actions, obstacle, state: null, path: [], wait: rand(1, 4), speed, brain, look: null, blocked: false };
    play(p, 'idle', 0);
    p.mixer.setTime(Math.random() * 3); // pas tous synchronisés
    people.push(p);
    return p;
  }

  function play(p, key, fade = 0.35) {
    const a = p.actions[key] || p.actions.idle;
    if (!a || p.state === key) return;
    const prev = p.state && p.actions[p.state];
    a.reset().setEffectiveWeight(1).play();
    if (prev && prev !== a) prev.crossFadeTo(a, fade, false); else a.fadeIn(fade);
    p.state = key;
  }

  // gestes additifs (hocher la tête, approuver) par-dessus la pose de repos
  function gesture(p) {
    const k = pickOne(['agree', 'shake']), a = p.actions[k];
    if (a) a.reset().setEffectiveWeight(1).play();
  }

  // ---------- comportements
  const views = world.exhibits.map(e => ({ x: e.view.x, z: e.view.z, look: e.pos, room: e.room.id }));
  function roomBrain(roomId) {
    const spots = views.filter(v => v.room === roomId);
    let last = null;
    return () => {
      const v = pickOne(spots.filter(s => s !== last)); last = v;
      const side = (Math.random() - 0.5) * 1.6; // pas exactement à la place du visiteur humain
      const dx = v.look.x - v.x, dz = v.look.z - v.z, L = Math.hypot(dx, dz);
      return { path: [new THREE.Vector2(v.x + (-dz / L) * side, v.z + (dx / L) * side)], look: v.look, wait: rand(5, 11) };
    };
  }
  const HALL_SPOTS = [
    [-3.1, -42, -6, -42], [3.1, -42, 6, -42], [-3.1, -82, -6, -82], [3.1, -82, 6, -82],
    [-2.8, -118, -6, -121], [2.8, -118, 6, -121], [0, -112, 0, -130], [-1.5, -60, -6, -62], [1.5, -100, 6, -102],
  ].map(([x, z, lx, lz]) => ({ x, z, look: new THREE.Vector3(lx, 1.6, lz) }));
  function hallBrain() {
    let last = null;
    return () => {
      const s = pickOne(HALL_SPOTS.filter(h => h !== last)); last = s;
      return { path: [new THREE.Vector2(s.x + rand(-0.3, 0.3), s.z + rand(-0.4, 0.4))], look: s.look, wait: rand(4, 9) };
    };
  }
  function guardBrain() {
    const loop = [[2.6, -8], [2.6, -118], [-2.6, -118], [-2.6, -8]];
    let i = 0;
    return () => {
      const [x, z] = loop[i = (i + 1) % loop.length];
      const n = loop[(i + 1) % loop.length];
      return { path: [new THREE.Vector2(x, z)], look: new THREE.Vector3(n[0], 1.6, n[1]), wait: rand(3, 6), patrol: true };
    };
  }

  // ---------- chargement (non bloquant : le musée reste utilisable sans eux)
  const ready = (async () => {
    const [xbot, soldier, michelle] = await Promise.allSettled([load('Xbot.glb'), load('Soldier.glb'), load('Michelle.glb')]);
    if (soldier.status === 'fulfilled') {
      spawn(soldier.value, { x: 2.6, z: -10, height: 1.82, speed: 1.15, clips: { idle: 'Idle', walk: 'Walk' }, brain: guardBrain(), yawOffset: Math.PI });
    }
    if (xbot.status === 'fulfilled') {
      const g = xbot.value;
      // les gestes sont des animations « additives » qui s'ajoutent à la pose
      for (const n of ['agree', 'headShake']) {
        const c = g.animations.find(a => a.name === n);
        if (c && c.blendMode !== THREE.AdditiveAnimationBlendMode) THREE.AnimationUtils.makeClipAdditive(c);
      }
      const clips = { idle: 'idle', walk: 'walk', agree: 'agree', shake: 'headShake' };
      ['ia', 'sante', 'espace', 'planete'].forEach(id => {
        const r = world.roomInfo.find(r => r.id === id); if (!r) return;
        spawn(g, { x: r.center.x, z: r.center.z + rand(-2, 2), height: rand(1.62, 1.86), tint: r.color, clips, speed: rand(1.0, 1.3), brain: roomBrain(id) });
      });
      for (const [x, z, tint] of [[-2, -30, 0xffd34d], [2, -95, 0x2ad4c9]]) {
        spawn(g, { x, z, height: rand(1.65, 1.85), tint, clips, speed: rand(1.05, 1.3), brain: hallBrain() });
      }
    }
    if (michelle.status === 'fulfilled') {
      const r = world.roomInfo.find(r => r.id === 'nuit');
      if (r) {
        const d = spawn(michelle.value, { x: r.center.x, z: r.center.z, height: 1.68, clips: { idle: 'SambaDance' }, brain: null });
        d.dancer = true; d.obstacle.r = 0.55;
      }
    }
    return people.length;
  })();

  const tmp = new THREE.Vector2();
  function update(dt, calm) {
    for (const p of people) {
      const h = p.holder, pos = h.position;
      const far = (pos.x - player.x) ** 2 + (pos.z - player.z) ** 2;
      if (far > 55 * 55) continue; // hors de vue : on ne calcule pas
      const near = far < 1.5 * 1.5;

      if (p.dancer) { if (!calm) h.rotation.y += dt * 0.25; p.mixer.update(calm ? 0 : dt); }
      else if (p.path.length) {
        const t = p.path[0];
        tmp.set(t.x - pos.x, t.y - pos.z);
        const d = tmp.length();
        if (near && p.blocked === false) p.blocked = true;
        if (p.blocked) {
          // le visiteur s'arrête poliment et regarde la personne en face
          play(p, 'idle');
          turnToward(p, Math.atan2(player.x - pos.x, player.z - pos.z), dt);
          if (far > 2.2 * 2.2) p.blocked = false;
        } else if (d < 0.15) {
          p.path.shift();
          if (!p.path.length) { play(p, 'idle'); p.wait = p.plan.wait; if (Math.random() < 0.5) setTimeout(() => gesture(p), rand(1200, 3500)); }
        } else {
          play(p, 'walk');
          const step = Math.min(d, p.speed * dt);
          pos.x += (tmp.x / d) * step; pos.z += (tmp.y / d) * step;
          turnToward(p, Math.atan2(tmp.x, tmp.y), dt);
        }
      } else {
        // pause devant une œuvre
        if (p.plan?.look) turnToward(p, Math.atan2(p.plan.look.x - pos.x, p.plan.look.z - pos.z), dt);
        p.wait -= dt;
        if (p.wait <= 0 && p.brain && !near) { p.plan = p.brain(); p.path = p.plan.path.slice(); }
      }
      if (!p.dancer) p.mixer.update(dt);
      p.obstacle.x = pos.x; p.obstacle.z = pos.z;
      p.blob.position.set(pos.x, 0.005, pos.z);
    }
  }
  function turnToward(p, target, dt) {
    p.holder.rotation.y += angleTo(p.holder.rotation.y, target) * Math.min(1, dt * 5);
  }

  return { update, ready, list: people };
}
