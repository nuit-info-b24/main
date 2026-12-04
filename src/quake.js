// « La grande rupture » (2028 → 2031) : la catastrophe que traverse le voyage vers 2046. — Licence MIT.
// Shaders et chorégraphie portés depuis EarthquakeOceanApocalypse.jsx de l'équipe
// (github.com/nuit-info-b24/main-project) : ici pilotés par le temps et non par le défilement.
// Tout est procédural (aucune texture). FICTION : un scénario imaginé pour le musée.
import * as THREE from 'three';

const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

const COMMON = `
uniform float uTime,uQuake,uReach,uCur,uTurb,uWave,uStorm,uFlood,uP;
uniform vec3 uSun,uEpi; uniform vec3 uV[4]; uniform vec3 uS[3];
varying vec3 vN; varying vec3 vVN; varying vec3 vWP;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
float height(vec3 n){return fbm(n*1.9+3.7)*.8+fbm(n*5.)*.2;}
float seaT(){return .54+uFlood*.11;}
float lit(vec3 n){return smoothstep(-.12,.35,dot(n,normalize(uSun)));}
float dist(vec3 n,vec3 c){return acos(clamp(dot(n,c),-1.,1.));}
float arms(vec3 n,vec3 c,float k,float sp){
 vec3 u=normalize(cross(c,vec3(.1,1.,.2)));vec3 v=cross(c,u);
 float a=atan(dot(n,v),dot(n,u));return sin(a*3.+dist(n,c)*k-uTime*sp)*.5+.5;}
`;
const VERT = `void main(){vN=normalize(position);vVN=normalize(normalMatrix*normal);
 vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const WATER = `float h=height(n),t=seaT();float water=1.-smoothstep(t-.004,t+.004,h);`;

// couches de la planète : [rayon, fragment, options]
const LAYERS = [
  // croûte (avec tremblement tectonique des sommets)
  [1, `void main(){vec3 n=normalize(vN);float h=height(n);
   vec3 land=mix(vec3(.15,.18,.12),vec3(.34,.30,.24),smoothstep(.54,.68,h));
   land=mix(land,vec3(.62,.64,.66),max(smoothstep(.68,.76,h),smoothstep(.82,.97,abs(n.y))));
   vec3 c=mix(vec3(.01,.05,.08),land,smoothstep(.535,.545,h));
   c*=.85+.3*vn(n*60.)*smoothstep(.54,.6,h);
   c=mix(c,vec3(.25,.22,.2),uQuake*.15);
   gl_FragColor=vec4(c*(.03+lit(n)),1.);}`,
  { opaque: true, order: 0, seg: 128, vert: `void main(){vN=normalize(position);vVN=normalize(normalMatrix*normal);
   vec3 p=position+vN*(vn(position*45.+uTime*40.)-.5)*.008*uQuake;
   vec4 w=modelMatrix*vec4(p,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}` }],
  // océan mondial agité, qui monte
  [1, `varying float vW;
   void main(){vec3 n=normalize(vN);float h=height(n),t=seaT();if(h>t)discard;
    vec3 w1=vec3(fbm(n*3.+uTime*.04),fbm(n*3.+4.+uTime*.05),fbm(n*3.+9.));
    float cur=fbm(n*4.+(w1-.5)*uTurb*5.+vec3(0.,uTime*.05,0.));
    float band=pow(abs(sin(cur*26.)),4.);
    vec3 base=mix(vec3(.008,.05,.09),vec3(.02,.16,.2),cur);
    base=mix(base,vec3(.05,.22,.24),smoothstep(.47,t,h)*.7);
    base+=vec3(.05,.11,.13)*band*uCur;
    float f=smoothstep(.6,.78,fbm(n*16.+w1*4.-uTime*.12)+band*.08)*smoothstep(.25,.9,uTurb);
    f+=smoothstep(.004,.02,vW)*uTurb*.5+(1.-smoothstep(0.,.02,t-h))*.6;f=clamp(f,0.,1.);
    vec3 N=normalize(n+(w1-.5)*.25*uTurb),L=normalize(uSun),V=normalize(cameraPosition-vWP);
    float spec=pow(max(dot(reflect(-L,N),V),0.),70.)*(1.-f);
    vec3 col=mix(base,vec3(.82,.88,.9),f*.85);
    col=col*(.03+lit(n))+vec3(.8,.9,1.)*spec*.7*lit(n);
    col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.9,1.,1.05),uP*.35);
    gl_FragColor=vec4(col,1.);}`,
  { opaque: true, order: 1, seg: 160, vert: `varying float vW;
   void main(){vec3 n=normalize(position);
    float w=(vn(n*16.+uTime*.7)-.5)*.010*uTurb+(vn(n*6.-uTime*.35)-.5)*.022*uTurb*uTurb;
    vW=w;vN=n;vVN=n;vec4 wp=modelMatrix*vec4(n*(1.004+uFlood*.02+w),1.);
    vWP=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}` }],
  // failles incandescentes depuis l'épicentre
  [1.0055, `void main(){vec3 n=normalize(vN);
   float f=pow(1.-abs(fbm(n*3.2+11.)*2.-1.),28.);
   float d=dist(n,uEpi),reach=1.-smoothstep(uReach-.6,uReach,d);
   float pulse=.6+.4*sin(uTime*9.+d*14.);
   gl_FragColor=vec4(vec3(1.,.5,.2)*f*reach*pulse*2.2,f*reach*uQuake);}`, { add: true, order: 3 }],
  // ondes de choc
  [1.0075, `void main(){vec3 n=normalize(vN);float d=dist(n,uEpi),a=0.;
   for(int i=0;i<3;i++){float r=fract(uTime*.07+float(i)/3.)*uReach;
    a+=exp(-pow((d-r)*16.,2.))*(1.-r/max(uReach,.01));}
   a*=uQuake*smoothstep(0.,.1,uReach);
   gl_FragColor=vec4(vec3(.7,.9,1.)*a*.9,a*.8);}`, { add: true, order: 4 }],
  // courants océaniques en tourbillons
  [1.0085, `void main(){vec3 n=normalize(vN);${WATER}float a=0.;
   for(int i=0;i<4;i++){float r=dist(n,uV[i]);float s=arms(n,uV[i],22.,(i==0||i==2)?1.1:-1.3);
    a+=pow(s,3.)*exp(-r*r*5.);}
   a*=water*uCur*.4;gl_FragColor=vec4(vec3(.45,.85,.9)*a,a);}`, { add: true, order: 5 }],
  // trains de vagues à l'échelle des océans (tsunamis)
  [1.0095, `void main(){vec3 n=normalize(vN);${WATER}float a=0.;
   for(int k=0;k<2;k++){vec3 c=k==0?uEpi:-uEpi;float d=dist(n,c);
    float s=pow(sin(d*34.-uTime*3.+vn(n*4.)*3.)*.5+.5,6.);
    a+=s*(1.-smoothstep(uWave*3.2-.5,uWave*3.2,d))*(1.-d/3.3);}
   a*=water*uWave*.45;gl_FragColor=vec4(vec3(.8,.92,.95)*a,a);}`, { add: true, order: 6 }],
  // continents inondés et front de submersion
  [1.0125, `void main(){vec3 n=normalize(vN);float h=height(n),t=seaT();
   float wob=(fbm(n*30.+uTime*.2)-.5)*.02;
   float flooded=smoothstep(.535,.55,h)*(1.-smoothstep(t-.012,t,h));
   float edge=exp(-pow((h-t+wob)*45.,2.));
   vec3 c=mix(vec3(.10,.14,.12),vec3(.85,.9,.9),edge);
   float a=(flooded*.5+edge*.8)*uFlood*lit(n);
   gl_FragColor=vec4(c,a);}`, { order: 7 }],
  // nuages et cyclones en spirale
  [1.022, `void main(){vec3 n=normalize(vN);
   float d=fbm(n*4.+vec3(uTime*.01,0.,uTime*.015))*.9;
   float storm=0.;
   for(int i=0;i<3;i++){float r=dist(n,uS[i]);
    storm+=(.35+.65*arms(n,uS[i],14.,.6))*exp(-r*r*3.5);}
   d+=storm*uStorm*.7;
   float a=smoothstep(.52,.85,d)*(.45+.45*uStorm);
   vec3 c=mix(vec3(.85,.88,.9),vec3(.30,.33,.38),clamp(storm*uStorm,0.,1.));
   gl_FragColor=vec4(c*(.04+lit(n)),a);}`, { order: 8 }],
  // atmosphère (halo arrière + liseré)
  [1.13, `void main(){vec3 vn_=normalize(vVN);
   float i=pow(max(.72-dot(vn_,vec3(0.,0.,1.)),0.),3.)*3.;
   float L=smoothstep(-.35,.5,dot(normalize(vN),normalize(uSun)));
   vec3 c=mix(vec3(.25,.5,.9),vec3(.35,.42,.5),uP*.7);
   gl_FragColor=vec4(c*i*L,i*L);}`, { add: true, side: THREE.BackSide, order: 9 }],
  [1.03, `void main(){vec3 vn_=normalize(vVN);
   float i=pow(1.-abs(dot(vn_,vec3(0.,0.,1.))),3.)*.55;
   float L=smoothstep(-.35,.5,dot(normalize(vN),normalize(uSun)));
   vec3 c=mix(vec3(.25,.5,.9),vec3(.35,.42,.5),uP*.7);
   gl_FragColor=vec4(c*i*L,i*L);}`, { add: true, order: 10 }],
];

// caméra : [progression, distance, azimut, élévation] — l'épicentre est vers l'azimut 0
const KEYS = [[0, 7, -.7, .12], [.15, 3.9, -.2, .12], [.3, 3.2, .9, .25], [.45, 2.6, 2, .1],
  [.65, 2.7, 3.1, .3], [.85, 3.7, 4.2, .15], [1, 6.4, 4.9, .25]];

// d'après « La grande rupture (2026–2031) » du PDF (récit d'anticipation)
const STEPS = [
  [0, 2028, 'Des séismes d’une violence inhabituelle le long des grandes failles'],
  [0.28, 2029, 'Les ondes de choc traversent la planète entière'],
  [0.45, 2030, 'Effondrement tectonique : la croûte se fracture, les volcans se réveillent'],
  [0.66, 2030, 'Les côtes s’affaissent et disparaissent sous les eaux'],
  [0.84, 2031, 'Poussière, famine, millions de déplacés… S’adapter pour survivre'],
];

export function playQuake({ calm = false, duration = 10000 } = {}) {
  if (calm) return Promise.resolve();
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return Promise.resolve(); }
  return new Promise(resolve => {
    const root = document.createElement('div'); root.id = 'quake'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'La grande rupture, 2028 – 2031');
    root.innerHTML = `<div class="q-top"><span class="q-alert">Alerte mondiale · La grande rupture</span><span class="q-sub">Voyage vers le futur</span></div>
      <div class="q-year" aria-hidden="true">2028</div>
      <p class="q-cap" role="status"></p>
      <div class="q-bar" aria-hidden="true"><i></i><span>2026</span><span>2046</span></div>
      <button type="button" class="q-skip">Passer ›</button>`;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setClearColor(0x02040a, 1);
    root.prepend(renderer.domElement);
    document.body.appendChild(root);
    const $ = s => root.querySelector(s);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    const U = {
      uTime: { value: 0 }, uQuake: { value: 0 }, uReach: { value: 0 }, uCur: { value: 0 }, uTurb: { value: 0 },
      uWave: { value: 0 }, uStorm: { value: 0 }, uFlood: { value: 0 }, uP: { value: 0 },
      uSun: { value: V3(5, 2, 3) }, uEpi: { value: V3(.18, .15, .97) },
      uV: { value: [V3(.9, .2, .4), V3(-.5, .1, .85), V3(-.8, -.3, -.5), V3(.2, -.5, -.85)] },
      uS: { value: [V3(.3, .5, .8), V3(-.7, -.2, .7), V3(.8, -.3, -.5)] },
    };
    const SUN0 = V3(5, 2, 3);
    const small = Math.min(innerWidth, innerHeight) < 700;
    const geos = [], mats = [];
    for (const [r, frag, o] of LAYERS) {
      // couleurs bornées à [0,1] (certains pilotes logiciels « rebouclent » au-delà)
      const f = COMMON + frag.replace('void main(){', 'void main_(){') + '\nvoid main(){main_();gl_FragColor=clamp(gl_FragColor,0.,1.);}';
      const m = new THREE.ShaderMaterial({
        uniforms: U, vertexShader: COMMON + (o.vert || VERT), fragmentShader: f,
        transparent: !o.opaque, depthWrite: !!o.opaque, side: o.side ?? THREE.FrontSide,
        blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const seg = Math.round((o.seg || 96) * (small ? 0.6 : 1));
      const g = new THREE.SphereGeometry(r, seg, seg);
      const mesh = new THREE.Mesh(g, m); mesh.renderOrder = o.order; scene.add(mesh);
      geos.push(g); mats.push(m);
    }
    const sp = new Float32Array(3000 * 3);
    for (let i = 0; i < 3000; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 40); sp.set([v.x, v.y, v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); geos.push(sg);
    const sm = new THREE.PointsMaterial({ size: 0.25, color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }); mats.push(sm);
    scene.add(new THREE.Points(sg, sm));

    const fit = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
    fit(); addEventListener('resize', fit);

    const t0 = performance.now(); let done = false, step = -1;
    const finish = () => {
      if (done) return; done = true;
      removeEventListener('resize', fit); removeEventListener('keydown', onKey);
      root.classList.add('out');
      setTimeout(() => { geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); renderer.dispose(); renderer.forceContextLoss?.(); root.remove(); }, 450);
      resolve();
    };
    const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } };
    addEventListener('keydown', onKey);
    $('.q-skip').addEventListener('click', finish);
    setTimeout(() => $('.q-skip').focus({ preventScroll: true }), 50);

    function frame() {
      if (done) return;
      const T = (performance.now() - t0) / 1000;
      const p = typeof window.__quakeScrub === 'number' ? window.__quakeScrub : Math.min(1, T * 1000 / duration);
      U.uTime.value = T; U.uP.value = p;
      U.uQuake.value = ss(0, .12, p) * (1 - .5 * ss(.55, .9, p));
      U.uReach.value = ss(.02, .4, p) * 3;
      U.uCur.value = ss(.28, .5, p); U.uTurb.value = ss(.3, .65, p);
      U.uWave.value = ss(.42, .7, p) * (1 - .3 * ss(.85, 1, p));
      U.uStorm.value = ss(.4, .7, p); U.uFlood.value = ss(.62, .88, p);
      // caméra cinématique, avec secousse pendant le séisme
      let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
      const a = KEYS[i], b = KEYS[i + 1], k = ss(a[0], b[0], p), L = j => a[j] + (b[j] - a[j]) * k;
      const d = L(1) * Math.max(1, 0.8 / camera.aspect), az = L(2), el = L(3), s = U.uQuake.value * (1 - U.uFlood.value) * 0.012;
      camera.position.set(Math.sin(az) * Math.cos(el) * d + Math.sin(T * 47) * s, Math.sin(el) * d + Math.cos(T * 53) * s, Math.cos(az) * Math.cos(el) * d);
      camera.lookAt(0, 0, 0);
      // le soleil suit en partie la caméra : la face filmée reste éclairée
      U.uSun.value.copy(SUN0).lerp(camera.position.clone().normalize(), 0.55).normalize();
      // textes
      let n = 0; while (n < STEPS.length - 1 && p >= STEPS[n + 1][0]) n++;
      if (n !== step) {
        step = n; $('.q-year').textContent = STEPS[n][1];
        const c = $('.q-cap'); c.textContent = STEPS[n][2]; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
      }
      const sh = U.uQuake.value * (1 - U.uFlood.value) * 7; $('.q-year').style.transform = `translate(calc(-50% + ${(Math.sin(T * 61) * sh).toFixed(1)}px), ${(Math.cos(T * 47) * sh).toFixed(1)}px)`;
      $('.q-bar i').style.width = (10 + p * 15) + '%'; // 2028 → 2031 sur la frise 2026 – 2046
      renderer.render(scene, camera);
      if (p >= 1) finish(); else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
