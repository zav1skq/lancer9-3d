/* Lancer IX 3D-атлас: сцена, выбор детали, анимация пути доступа. */
window.L9App = async function (lib) {
  const { THREE, OrbitControls, EffectComposer, RenderPass, OutlinePass, OutputPass, RoomEnvironment } = lib;
  const GLB_URL = 'models/lancer9.glb?v=10';
  const D = window.L9DATA;
  const V3 = THREE.Vector3;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const narrow = () => window.innerWidth <= 860;

  /* ---------------- модель из Blender (GLB с запечёнными тенями) ---------------- */
  function setBoot(text) { const el = document.querySelector('#boot > div'); if (el) el.innerHTML = '<b>LANCER IX</b>' + text; }
  // объединяем куски одной детали с одним материалом в один меш — меньше вызовов отрисовки
  function mergePart(obj) {
    const meshes = [];
    obj.traverse(o => { if (o.isMesh) meshes.push(o); });
    if (meshes.length < 2) return [meshes.length, meshes.length];
    obj.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
    const groups = new Map();
    for (const m of meshes) {
      const g = m.geometry;
      const key = m.material.uuid + '|' + Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize + g.attributes[k].array.constructor.name).join(',') + '|' + (g.index ? 'i' : 'n');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    let count = 0;
    for (const list of groups.values()) {
      if (list.length < 2) { count += list.length; continue; }
      const geos = list.map(m => { const g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); return g; });
      const merged = lib.mergeGeometries(geos, false);
      if (!merged) { count += list.length; continue; }
      const nm = new THREE.Mesh(merged, list[0].material);
      nm.name = list[0].name;
      obj.add(nm);
      list.forEach(m => m.parent.remove(m));
      count += 1;
    }
    return [meshes.length, count];
  }
  async function prepareModel(model) {
    // имена мешей как при выгрузке в Blender: <деталь>__<номер>
    for (const id in model.parts) { let i = 0; model.parts[id].traverse(o => { if (o.isMesh) o.name = id + '__' + (i++); }); }
    model.root.updateMatrixWorld(true);
    let swapped = 0, glb = 'нет';
    // ?noglb — встроенная модель без замены (нужно для выгрузки в Blender), ?nomerge — без объединения кусков
    const flags = new URLSearchParams(location.search);
    if (lib.GLTFLoader && lib.DRACOLoader && !flags.has('noglb')) {
      setBoot('Загрузка модели…');
      const draco = new lib.DRACOLoader();
      draco.setDecoderPath('lib/draco/');
      try {
        const loader = new lib.GLTFLoader();
        loader.setDRACOLoader(draco);
        const gltf = await new Promise((res, rej) => {
          // обрываем, только если загрузка встала (нет прогресса 20 с): модель ~6.5 МБ на медленном канале
          // грузится дольше полуминуты, и жёсткий таймаут откатывал сайт на модель без теней
          let to = 0;
          const arm = () => { clearTimeout(to); to = setTimeout(() => rej(new Error('загрузка встала')), 20000); };
          arm();
          loader.load(GLB_URL, g => { clearTimeout(to); res(g); },
            // GitHub Pages отдаёт GLB сжатым: total — сжатый размер, loaded — распакованный, проценты врут (>100%) — пишем мегабайты
            e => { arm(); setBoot(`Загрузка модели · ${(e.loaded / 1048576).toFixed(1)} МБ`); },
            err => { clearTimeout(to); rej(err); });
        });
        gltf.scene.updateMatrixWorld(true);
        const byName = new Map();
        gltf.scene.traverse(o => { if (o.isMesh) byName.set(o.name, o); });
        const rel = new THREE.Matrix4(), inv = new THREE.Matrix4();
        for (const id in model.parts) model.parts[id].traverse(m => {
          if (!m.isMesh) return;
          const g = byName.get(m.name);
          if (!g) return;
          inv.copy(m.matrixWorld).invert();
          const geo = g.geometry.clone();
          geo.applyMatrix4(rel.multiplyMatrices(inv, g.matrixWorld));
          m.geometry = geo;
          swapped++;
        });
        glb = 'да';
      } catch (e) {
        console.warn('GLB не загрузился, остаётся встроенная модель:', e);
      }
      draco.dispose();
    }
    setBoot('Сборка модели…');
    let before = 0, after = 0;
    if (!flags.has('nomerge')) for (const id in model.parts) { const r = mergePart(model.parts[id]); before += r[0]; after += r[1]; }
    return { glb, swapped, meshesBefore: before, meshesAfter: after };
  }

  /* ---------------- рендер ---------------- */
  const canvas = $('#stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // экономный режим: меньше разрешение, без частиц и свечения; включается сам, если мало FPS
  const Q = { low: false, userSet: false };
  try { const v = localStorage.getItem('l9-low'); if (v !== null) { Q.low = v === '1'; Q.userSet = true; } } catch (e) { /* без хранилища */ }
  const pixelRatio = () => (Q.low ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setPixelRatio(pixelRatio());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const BG = 0x05070b;
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 11, 28);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.03, 80);
  const HOME = { pos: new V3(4.9, 2.3, -4.6), tgt: new V3(0.15, 0.55, 0) };
  camera.position.set(10, 5, -9);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.copy(HOME.tgt);
  controls.minDistance = 0.35;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * 0.97;

  scene.add(new THREE.HemisphereLight(0xa8c8ff, 0x0a0d14, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(4, 7, 3); scene.add(key);
  const rimL = new THREE.DirectionalLight(0x48d0ff, 0.8); rimL.position.set(-5, 2.5, -4); scene.add(rimL);
  const warm = new THREE.DirectionalLight(0xff8a6a, 0.3); warm.position.set(-3, 1, 5); scene.add(warm);

  // пол: сетка + свечение под машиной
  const grid = new THREE.GridHelper(40, 160, 0x1d4260, 0x0c1824);
  grid.material.transparent = true; grid.material.opacity = 0.6; grid.material.depthWrite = false;
  scene.add(grid);
  {
    const gc = document.createElement('canvas'); gc.width = gc.height = 256;
    const g = gc.getContext('2d');
    const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, 'rgba(70,175,255,0.38)'); rg.addColorStop(0.45, 'rgba(40,110,210,0.12)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
    const disk = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 5.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false }));
    disk.rotation.x = -Math.PI / 2; disk.position.y = 0.003; scene.add(disk);
    // мягкая тень под машиной
    const sc = document.createElement('canvas'); sc.width = sc.height = 128;
    const s2 = sc.getContext('2d');
    const sg = s2.createRadialGradient(64, 64, 8, 64, 64, 64);
    sg.addColorStop(0, 'rgba(0,0,0,0.85)'); sg.addColorStop(0.6, 'rgba(0,0,0,0.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    s2.fillStyle = sg; s2.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; scene.add(shadow);
  }
  // частицы
  let particles = null;
  const NP = 520;
  const pPos = new Float32Array(NP * 3), pVel = new Float32Array(NP);
  for (let i = 0; i < NP; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 18; pPos[i * 3 + 1] = Math.random() * 5; pPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    pVel[i] = 0.02 + Math.random() * 0.07;
  }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  {
    const dc = document.createElement('canvas'); dc.width = dc.height = 32;
    const g = dc.getContext('2d'); const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
    particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x5fd4ff, size: 0.03, map: new THREE.CanvasTexture(dc), transparent: true, opacity: 0.6, depthWrite: false }));
    scene.add(particles);
  }

  /* ---------------- модель ---------------- */
  const model = window.L9Model(lib);
  const prep = await prepareModel(model);
  console.info('Модель:', prep);
  scene.add(model.root);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const olTarget = new OutlinePass(new THREE.Vector2(2, 2), scene, camera);
  Object.assign(olTarget, { edgeStrength: 5, edgeGlow: 0.9, edgeThickness: 1.6, pulsePeriod: 2.2 });
  olTarget.visibleEdgeColor.set(0xff3048); olTarget.hiddenEdgeColor.set(0x7a1020);
  const olPath = new OutlinePass(new THREE.Vector2(2, 2), scene, camera);
  Object.assign(olPath, { edgeStrength: 4, edgeGlow: 0.5, edgeThickness: 1.2, pulsePeriod: 0 });
  olPath.visibleEdgeColor.set(0xffb340); olPath.hiddenEdgeColor.set(0x5a3a0a);
  composer.addPass(olTarget);
  composer.addPass(olPath);
  composer.addPass(new OutputPass());

  const RED = new THREE.Color(0xff3048), AMBER = new THREE.Color(0xffb340), CYAN = new THREE.Color(0x3fc8ff), BLACK = new THREE.Color(0);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x5ad6ff, transparent: true, opacity: 0.5, depthWrite: false });

  const PT = {};
  for (const id in model.parts) {
    const obj = model.parts[id];
    const meshes = [];
    obj.traverse(o => { if (o.isMesh) meshes.push(o); });
    const mats = [];
    meshes.forEach(m => {
      m.material = m.material.clone();
      const mt = m.material;
      if (m.geometry.attributes.color) mt.vertexColors = true; // запечённые в Blender тени
      mt.userData.base = { opacity: mt.opacity, transparent: mt.transparent, emissive: mt.emissive ? mt.emissive.clone() : null };
      mats.push(mt);
      m.userData.partId = id;
    });
    const isBody = !!(model.meta[id] && model.meta[id].body);
    const edges = [];
    if (isBody) meshes.forEach(m => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 35), edgeMat.clone()); m.add(e); edges.push(e); });
    const box = new THREE.Box3().setFromObject(obj);
    const d = D.parts[id] || { name: id, sys: 'body', steps: [], final: '' };
    const rm = model.meta[id] ? model.meta[id].rm : null;
    PT[id] = {
      id, obj, d, meshes, mats, edges, isBody, rm, box,
      center: box.getCenter(new V3()), size: box.getSize(new V3()).length(),
      basePos: obj.position.clone(), baseQuat: obj.quaternion.clone(),
      hAxis: rm && rm.type === 'hinge' ? new V3(...rm.axis).normalize() : null,
      mv: rm && rm.type === 'move' ? new V3(...rm.dir).normalize().multiplyScalar(rm.dist) : new V3(0, 0.3, 0),
      a: 1, aT: 1, off: 0, offT: 0, glow: 0, glowT: 0, glowCol: new THREE.Color(), col: new THREE.Color(), la: -1, lg: -1,
      ex: 0, exT: 0, exVec: new V3(), exClock: 0,
    };
  }
  const IDS = Object.keys(PT).filter(id => D.parts[id]);
  const CAR_C = new V3(0, 0.6, 0);
  const nameOf = id => (D.parts[id] ? D.parts[id].name : id);
  const sysName = Object.fromEntries(D.systems);

  /* ---------------- состояние ---------------- */
  // view: 'explode' — машина разлетается вокруг выбранной детали; 'path' — машина собрана, деталь подсвечена, путь по шагам
  // scatter — включён ли разлёт при выборе детали (кнопка «Разлёт» в плеере, по умолчанию выключен, запоминается)
  let scatterPref = false;
  try { scatterPref = localStorage.getItem('l9-scatter') === '1'; } catch (e) { /* storage may be blocked */ }
  const S = { bodyMode: 'solid', target: null, steps: [], step: -1, playing: false, timer: 0, hover: null, view: 'path', explodeAll: false, open: new Set(), scatter: scatterPref };
  // что открывается кликом (на петлях): капот, двери, багажник, лючок бензобака
  const OPEN_WORD = { hood: 'капот', 'trunk-lid': 'багажник', 'fuel-door': 'лючок', 'door-fl': 'дверь', 'door-fr': 'дверь', 'door-rl': 'дверь', 'door-rr': 'дверь',
    'fusebox-engine-lid': 'крышку блока', 'fusebox-cabin-cover': 'крышку блока', glovebox: 'бардачок' };
  const STEP_T = 2.9;

  function buildSteps(id) {
    const d = D.parts[id];
    const list = (d.steps || []).map(s => ({ t: s.t, rm: s.rm.filter(x => PT[x]), hl: s.hl.filter(x => PT[x]) }));
    list.push({ t: d.final, rm: [], hl: [], final: true });
    return list;
  }
  function pathSet() {
    const set = new Set();
    S.steps.forEach(s => { s.rm.forEach(x => set.add(x)); s.hl.forEach(x => set.add(x)); });
    return set;
  }

  // вектор разлёта: волной от выбранной детали и/или от центра машины (полная взрыв-схема)
  function computeExplode() {
    const t = S.target && S.view === 'explode' ? PT[S.target] : null;
    for (const id in PT) {
      const p = PT[id];
      const prevT = p.exT;
      p.exVec.set(0, 0, 0);
      let delay = 0;
      if (S.explodeAll) {
        const o = p.center.clone().sub(CAR_C);
        const dir = new V3(o.x * 0.8, o.y * 1.5 + 0.22, o.z * 1.6);
        if (dir.lengthSq() < 1e-4) dir.set(0, 1, 0);
        dir.normalize();
        p.exVec.addScaledVector(dir, 0.3 + o.length() * 0.55 + (p.isBody ? 0.75 : 0));
        delay = o.length() * 0.12;
      }
      if (t && id !== S.target) {
        const d = p.center.clone().sub(t.center);
        const dist = d.length();
        if (dist < 1e-3) d.set(0, 1, 0);
        d.normalize();
        const out = p.center.clone().sub(CAR_C);
        if (out.lengthSq() > 1e-4) out.normalize();
        const dir = d.multiplyScalar(0.72).addScaledVector(out, 0.28); dir.y += 0.18; dir.normalize();
        p.exVec.addScaledVector(dir, 0.22 + 1.5 * Math.exp(-dist / 0.75) + (p.isBody ? 0.55 : 0));
        delay = dist * 0.17;
      }
      p.exT = p.exVec.lengthSq() > 0 ? 1 : 0;
      if (p.exT !== prevT) p.exClock = p.exT ? (reduce ? 0 : delay) : 0;
    }
  }
  // текущее (или конечное) смещение детали от её места
  function offNow(p, final) {
    const o = p.exVec.clone().multiplyScalar(final ? p.exT : p.ex);
    if (!p.hAxis) o.addScaledVector(p.mv, final ? p.offT : p.off);
    return o;
  }

  function applyState() {
    if (S.target && S.view === 'explode') {
      for (const id in PT) {
        const p = PT[id];
        const me = id === S.target;
        p.aT = me ? 1 : p.isBody ? (S.bodyMode === 'hide' ? 0 : 0.28) : 0.55;
        p.offT = 0; p.glowT = me ? 1 : 0; p.glowCol.copy(me ? RED : BLACK);
      }
      olTarget.selectedObjects = [PT[S.target].obj];
      olPath.selectedObjects = [];
      return;
    }
    const removed = new Set(), current = new Set(), future = new Set(), look = new Set();
    if (S.target) {
      S.steps.forEach((st, i) => {
        st.rm.forEach(id => { if (i < S.step) removed.add(id); else if (i === S.step) current.add(id); else future.add(id); });
        if (i === S.step) st.hl.forEach(id => look.add(id));
      });
    }
    const bodyA = S.bodyMode === 'xray' ? 0.13 : S.bodyMode === 'hide' ? 0 : 1;
    for (const id in PT) {
      const p = PT[id];
      let a = p.isBody ? bodyA : 1, off = 0, glow = 0, col = BLACK;
      if (S.target) {
        const inPath = id === S.target || current.has(id) || future.has(id) || look.has(id);
        if (!inPath) a = p.isBody ? Math.min(a, S.bodyMode === 'solid' ? 0.2 : a) : 0.15;
        if (future.has(id) && p.isBody) a = S.bodyMode === 'hide' ? 0.25 : Math.min(a, 0.4);
        if (removed.has(id)) {
          off = 1;
          a = p.hAxis ? (p.isBody ? Math.max(0.18, Math.min(bodyA, 0.45)) : 0.4) : 0.05;
        }
        if (current.has(id)) { glow = 1; col = AMBER; a = Math.max(a, p.isBody ? 0.85 : 1); }
        if (look.has(id) && !current.has(id)) { glow = 0.7; col = CYAN; a = Math.max(a, 0.85); }
        if (id === S.target) {
          glow = 1; col = RED; a = 1;
          if (S.step === S.steps.length - 1) off = p.hAxis ? 0.6 : 0.55;
        }
      }
      p.aT = a; p.offT = off; p.glowT = glow; p.glowCol.copy(col);
    }
    // открытое кликом (капот, двери, багажник, лючок) остаётся открытым
    for (const id of S.open) if (PT[id]) PT[id].offT = Math.max(PT[id].offT, 1);
    // упор капота поднимается, только когда капот открыт полностью
    if (PT['hood-prop'] && PT.hood) PT['hood-prop'].offT = PT.hood.offT >= 1 ? 1 : 0;
    // обивка и стеклоподъёмник передних дверей висят на той же петле — открываются вместе с дверью
    for (const sd of ['l', 'r']) for (const id of ['trim-f' + sd, 'winreg-f' + sd]) {
      const d = PT['door-f' + sd]; if (PT[id] && d) PT[id].offT = Math.max(PT[id].offT, d.offT);
    }
    olTarget.selectedObjects = S.target ? [PT[S.target].obj] : [];
    olPath.selectedObjects = [...current].map(id => PT[id].obj);
  }

  function computeMoves() {
    const tc = S.target ? PT[S.target].center : CAR_C;
    for (const id in PT) {
      const p = PT[id];
      if (p.rm) continue;
      const d = p.center.clone().sub(tc); d.y = Math.max(d.y, 0) + 0.5;
      p.mv = d.normalize().multiplyScalar(0.25 + p.size * 0.3);
    }
  }

  /* ---------------- камера ---------------- */
  const RIGHT_END = [0.35, 0.45, 1];
  const VIEWS = {
    'timing-belt': RIGHT_END, 'timing-cover-upper': RIGHT_END, 'timing-cover-lower': RIGHT_END, 'crank-pulley': RIGHT_END,
    'pump-pulley': RIGHT_END, 'water-pump': RIGHT_END, 'drive-belts': RIGHT_END, 'mount-r': RIGHT_END, 'alternator': [0.8, 0.3, 0.8],
    'ps-pump': RIGHT_END, 'thermostat': [0.7, 0.8, -0.6], 'starter': [-0.6, 0.9, -0.5], 'clutch': [0.2, -0.2, -1], 'flywheel': [0.2, -0.2, -1],
    'gearbox': [0.4, 0.3, -1], 'cabin-filter': [-1, 0.25, 0.35], 'ecu': [-1, 0.25, 0.35], 'blower': [-1, 0.0, 0.35], 'glovebox': [-1, 0.25, 0.3],
    'fuel-pump': [0.2, 1, 0.5], 'fuel-hatch': [0.2, 1, 0.5], 'heater': [-1, 0.3, 0.2], 'pedals': [-0.8, 0.2, -0.6], 'fusebox-cabin': [-0.8, 0.1, -0.7],
    'ect-sensor': [0.6, 0.9, -0.7], 'temp-gauge': [0.6, 0.9, -0.7], 'cam-sensor': [0.4, 0.9, -0.8], 'crank-sensor': RIGHT_END,
    'knock-sensor': [-0.9, 0.2, 0.4], 'map-sensor': [-0.5, 1, -0.3], 'tps': [-0.3, 0.9, -0.6], 'iac': [-0.3, 1, -0.6],
    'oil-pressure': [0.8, -0.5, -0.3], 'bulb-l': [-0.6, 0.8, -0.4], 'bulb-r': [-0.6, 0.8, 0.4], 'ign-lock': [-1, 0.3, -0.2],
    'speaker-fl': [-0.3, 0.3, -1], 'speaker-fr': [-0.3, 0.3, 1], 'wiper-motor': [0.6, 1, -0.3], 'horn': [1, 0.2, -0.3],
    'oil-filter': [0.7, -0.6, 0.3], 'oil-pan': [0.4, -0.8, 0.3], 'spark-plugs': [0.5, 1, 0.2], 'valve-cover': [0.5, 1, 0.2],
  };
  const fly = { t: 1, dur: 1, p0: new V3(), p1: new V3(), t0: new V3(), t1: new V3() };
  function flyTo(tgt, pos, dur = 1.0) {
    fly.p0.copy(camera.position); fly.t0.copy(controls.target); fly.p1.copy(pos); fly.t1.copy(tgt);
    fly.t = 0; fly.dur = reduce ? 0.01 : dur;
  }
  function frameIds(ids, k = 1) {
    const box = new THREE.Box3();
    ids.forEach(id => { if (PT[id]) box.union(PT[id].box.clone().translate(offNow(PT[id], true))); });
    if (box.isEmpty()) return;
    const c = box.getCenter(new V3());
    const r = Math.max(0.16, box.getSize(new V3()).length() / 2);
    const fov = camera.fov * Math.PI / 180;
    const dist = clamp(r / Math.sin(fov / 2) * 1.6 * k / Math.min(1, camera.aspect), 1.5, 9);
    const cur = camera.position.clone().sub(controls.target).normalize();
    // отдельные предохранители и реле смотрим так же, как свой блок
    const view = S.target && (VIEWS[S.target] || (/^fc-/.test(S.target) && VIEWS['fusebox-cabin']) || (/^fe-/.test(S.target) && [0.35, 1, -0.45]));
    const pref = view ? new V3(...view) : c.clone().sub(CAR_C);
    if (!view) {
      pref.y = 0;
      if (pref.lengthSq() < 0.04) pref.copy(cur).setY(0);
      pref.normalize();
      const under = c.y < 0.36 && Math.abs(c.z) < 0.55;
      pref.y = under ? -0.65 : 0.6;
    }
    pref.normalize();
    const dir = cur.multiplyScalar(0.3).add(pref.multiplyScalar(0.7)).normalize();
    flyTo(c, c.clone().addScaledVector(dir, dist));
  }
  function homePos() {
    const dir = HOME.pos.clone().sub(HOME.tgt).normalize();
    const free = narrow() ? 1 : clamp((window.innerWidth - 740) / window.innerWidth, 0.45, 1);
    const dist = 7.6 / Math.min(1.25, camera.aspect * free * 1.25);
    return HOME.tgt.clone().addScaledVector(dir, clamp(dist, 6.5, 14));
  }
  function homeView(dur = 1.2) { flyTo(HOME.tgt, homePos(), dur); }

  function updateViewOffset() {
    const w = window.innerWidth, h = window.innerHeight;
    let ox = 0, oy = 0;
    if (narrow()) {
      const card = $('#card');
      if (card && !card.hidden) oy = card.getBoundingClientRect().height * 0.42;
    } else {
      const lw = $('#catalog').getBoundingClientRect().width + 12;
      const rw = $('#card').hidden ? 0 : $('#card').getBoundingClientRect().width + 12;
      ox = (rw - lw) / 2;
    }
    camera.setViewOffset(w, h, ox, oy, w, h);
  }
  function onResize() {
    // вкладка может стартовать скрытой с нулевым размером — не даём NaN попасть в камеру
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = window.innerWidth > 0 && window.innerHeight > 0 ? w / h : 1.6;
    updateViewOffset();
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);

  /* ---------------- выбор и шаги ---------------- */
  function select(id, opts = {}) {
    if (!PT[id] || !D.parts[id]) return;
    // без разлёта машина остаётся собранной: деталь горит красным, остальное полупрозрачное, сверху маркер
    const ex = S.scatter || S.explodeAll;
    S.target = id; S.steps = buildSteps(id); S.step = -1; S.view = ex ? 'explode' : 'path'; stopPlay();
    computeMoves(); computeExplode(); applyState(); renderCard(); markList(); updatePlayer();
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* frame may block */ }
    if (narrow()) document.body.classList.remove('list-open');
    requestAnimationFrame(() => { updateViewOffset(); camera.updateProjectionMatrix(); frameIds([id], S.explodeAll ? 5 : ex ? 4.2 : 3.2); });
    if (opts.play) startPlay();
  }
  function clearSel() {
    S.target = null; S.steps = []; S.step = -1; S.view = 'path'; stopPlay();
    computeExplode(); applyState(); renderCard(); markList(); updatePlayer();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    // камера остаётся где была — не сбрасываем вид после крестика (для общего вида есть кнопка «↺ Вид»)
    fly.t = 1;
    requestAnimationFrame(() => { updateViewOffset(); camera.updateProjectionMatrix(); });
  }
  // разлёт вокруг выбранной детали (вкл) или сборка обратно для пошагового пути (выкл)
  function setView(v) {
    if (!S.target) return;
    S.view = v;
    if (v === 'path' && S.explodeAll) setExplodeAll(false, true);
    if (v === 'explode') { S.step = -1; stopPlay(); }
    computeExplode(); applyState(); renderSteps(); updatePlayer();
    if (v === 'explode') frameIds([S.target], S.explodeAll ? 5 : 4.2);
  }
  function setExplodeAll(on, silent) {
    S.explodeAll = on;
    $('#b-explode').setAttribute('aria-pressed', String(on));
    $('#b-explode').textContent = on ? 'Собрать машину' : 'Разобрать машину';
    if (silent) return;
    if (on && S.target && S.view === 'path') { S.view = 'explode'; S.step = -1; stopPlay(); }
    computeExplode(); applyState(); renderSteps(); updatePlayer();
    if (S.target) frameIds([S.target], on ? 5 : 4.2);
    else flyTo(HOME.tgt, HOME.tgt.clone().add(homePos().sub(HOME.tgt).multiplyScalar(on ? 1.7 : 1)), 1.4);
  }
  function goStep(i) {
    if (!S.target) return;
    if (S.view !== 'path') { S.view = 'path'; if (S.explodeAll) setExplodeAll(false, true); computeExplode(); }
    S.step = clamp(i, -1, S.steps.length - 1);
    applyState(); renderSteps(); updatePlayer();
    if (S.step < 0) { frameIds([S.target], 2.2); return; }
    const st = S.steps[S.step];
    const ids = st.final ? [S.target] : [...st.rm, ...st.hl, S.target];
    frameIds(ids, st.final ? 2.0 : 1.25);
    const li = document.querySelector(`.steps li[data-i="${S.step}"]`);
    if (li) li.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }
  function startPlay() {
    if (!S.target) return;
    if (S.view !== 'path' || S.step >= S.steps.length - 1) S.step = -1;
    // сначала машина собирается, потом пошли шаги
    const wasExploded = S.view === 'explode';
    S.playing = true; S.timer = wasExploded ? -0.9 : 0; goStep(S.step + 1); updatePlayer();
  }
  function stopPlay() { S.playing = false; updatePlayer(); }

  /* ---------------- UI: каталог ---------------- */
  const listEl = $('#list');
  function buildList() {
    const groups = {};
    IDS.forEach(id => { const s = D.parts[id].sys; (groups[s] = groups[s] || []).push(id); });
    let html = '';
    D.systems.forEach(([key, label]) => {
      const ids = (groups[key] || []).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'ru', { numeric: true }));
      if (!ids.length) return;
      html += `<div class="grp" data-g="${key}"><span>${esc(label)}</span><span>${ids.length}</span></div>`;
      ids.forEach(id => { html += `<button class="item" data-id="${id}" data-g="${key}">${esc(nameOf(id))}</button>`; });
    });
    listEl.innerHTML = html;
    $('#count').textContent = IDS.length;
  }
  function filterList(q) {
    q = q.trim().toLowerCase();
    const seen = new Set();
    listEl.querySelectorAll('.item').forEach(b => {
      const d = D.parts[b.dataset.id];
      const hay = (d.name + ' ' + (sysName[d.sys] || '') + ' ' + (d.where || '')).toLowerCase();
      const ok = !q || hay.includes(q);
      b.hidden = !ok; if (ok) seen.add(b.dataset.g);
    });
    listEl.querySelectorAll('.grp').forEach(g => { g.hidden = !seen.has(g.dataset.g); });
    let em = listEl.querySelector('.empty');
    if (!seen.size) { if (!em) { em = document.createElement('div'); em.className = 'empty'; listEl.appendChild(em); } em.textContent = 'Ничего не нашлось. Попробуйте другое слово: «фильтр», «ремень», «стойка».'; }
    else if (em) em.remove();
  }
  function markList() {
    const ps = S.target ? pathSet() : new Set();
    listEl.querySelectorAll('.item').forEach(b => {
      b.classList.toggle('on', b.dataset.id === S.target);
      b.classList.toggle('path', ps.has(b.dataset.id) && b.dataset.id !== S.target);
    });
    const on = listEl.querySelector('.item.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  listEl.addEventListener('click', e => { const b = e.target.closest('.item'); if (b) select(b.dataset.id); });
  $('#q').addEventListener('input', e => filterList(e.target.value));

  /* ---------------- UI: карточка ---------------- */
  const card = $('#card');
  const QUICK = ['ect-sensor', 'thermostat', 'timing-belt', 'fuel-pump', 'cabin-filter', 'clutch', 'starter', 'pads-fl', 'spark-plugs', 'strut-fl', 'oil-filter', 'bulb-l'];
  const PAINTS = [['Серебристый', 0xa9b2bc], ['Чёрный', 0x15171b], ['Красный', 0x8c1119], ['Синий', 0x1f3f7c], ['Белый', 0xe6e9ec], ['Зелёный', 0x2f4a3c]];
  let paint = PAINTS[0][1];
  try { const v = localStorage.getItem('l9-paint'); if (v) paint = +v; } catch (e) { /* без хранилища */ }
  function setPaint(hex) {
    paint = hex;
    for (const id in PT) PT[id].mats.forEach(m => { if (m.userData.paint) m.color.setHex(hex); });
    try { localStorage.setItem('l9-paint', String(hex)); } catch (e) { /* без хранилища */ }
    if (typeof markDirty === 'function') markDirty();
    document.querySelectorAll('.paints button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.paint === hex)));
  }
  function dots(n) { return '●'.repeat(n) + `<i>${'●'.repeat(3 - n)}</i>`; }
  function renderCard() {
    card.hidden = false;
    card.classList.toggle('mini', !S.target);
    if (!S.target) {
      card.innerHTML = `<div class="c-in hint">
        <div class="c-top"><div><div class="eyebrow">Как пользоваться</div><h1>Выберите деталь</h1></div></div>
        <p>Нажмите на любой узел модели или найдите его в списке. Покажу, где он стоит и что снять по порядку, чтобы до него добраться. Чтобы кликать по узлам внутри, включите «Рентген».</p>
        <div class="paints"><span>Цвет</span>${PAINTS.map(([n, c]) => `<button data-paint="${c}" title="${n}" aria-label="${n}" aria-pressed="${c === paint}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>
        <ol class="how"><li><b>01</b>Клик по детали — она загорится красным прямо на своём месте под маркером, остальное станет полупрозрачным. Кнопка «Разлёт» внизу раздвигает машину вокруг детали — включается и выключается.</li><li><b>02</b>«Как добраться» — машина соберётся, и мешающие детали по шагам подсветятся и уедут. Шаги листаются стрелками ← →.</li><li><b>03</b>«Разобрать машину» — вся машина в разлёте, по деталям можно кликать.</li><li><b>04</b>Клик по капоту, двери, багажнику или лючку бензобака открывает их (к капоту камера переезжает сама). Ещё клик — закрыть.</li></ol>
        <div class="quick">${QUICK.filter(id => PT[id]).map(id => `<button data-go="${id}">${esc(nameOf(id).replace(/ \(.*\)/, ''))}</button>`).join('')}</div>
        <p class="disc">Модель схематичная: узлы стоят на своих местах, формы упрощены. Моменты и номера сверяйте по VIN.</p>
        <div class="quick only-m"><button data-modal="#mod-spec">Паспорт машины</button><button data-modal="#mod-src">Источники</button></div>
      </div>`;
      return;
    }
    const d = D.parts[S.target];
    const nSteps = S.steps.length;
    const srcs = (d.src || []).map(k => D.sources[k]).filter(Boolean);
    card.innerHTML = `<div class="c-in">
      <div class="c-top"><div><div class="eyebrow">${esc(sysName[d.sys] || '')}</div><h1>${esc(d.name)}</h1></div><button class="x" id="c-close" aria-label="Закрыть">×</button></div>
      <dl class="facts">
        <div><dt>Сложность</dt><dd class="dots" title="${d.diff} из 3">${dots(d.diff || 1)}</dd></div>
        <div><dt>Время</dt><dd>${esc(d.time || '—')}</dd></div>
        <div><dt>Шагов</dt><dd>${nSteps}</dd></div>
      </dl>
      <p class="where">${esc(d.where || '')}</p>
      ${d.oem ? `<div class="oem"><small>Оригинальные номера</small>${esc(d.oem)}</div>` : ''}
      ${d.spec ? `<p class="spec">${esc(d.spec)}</p>` : ''}
      <div class="h3"><b>Как добраться</b><span>${nSteps} ${plural(nSteps, 'шаг', 'шага', 'шагов')}</span></div>
      <ol class="steps" id="steps"></ol>
      <div class="legend"><span><i style="background:var(--red)"></i>цель</span><span><i style="background:var(--amber)"></i>снимаем сейчас</span><span><i style="background:var(--cyan)"></i>смотрим</span><span><i style="background:#2a3442"></i>уже снято</span></div>
      ${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
      ${srcs.length ? `<div class="srcs"><b>Источники</b>${srcs.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join('')}</div>` : ''}
    </div>`;
    renderSteps();
    card.scrollTop = 0;
  }
  function plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }
  function renderSteps() {
    const ol = $('#steps'); if (!ol) return;
    ol.innerHTML = S.steps.map((st, i) => {
      const cls = [i < S.step ? 'done' : '', i === S.step ? 'cur' : '', st.final ? 'final' : ''].join(' ');
      const tags = st.rm.map(id => `<button class="tag" data-go="${id}">${esc(nameOf(id))}</button>`).join('') +
        st.hl.map(id => `<button class="tag see" data-go="${id}">${esc(nameOf(id))}</button>`).join('');
      return `<li class="${cls}" data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><p>${st.final ? '<b>Цель. </b>' : ''}${esc(st.t)}</p>${tags ? `<div class="tags">${tags}</div>` : ''}</div></li>`;
    }).join('');
  }
  card.addEventListener('click', e => {
    const pb = e.target.closest('[data-paint]');
    if (pb) { setPaint(+pb.dataset.paint); return; }
    const md = e.target.closest('[data-modal]');
    if (md) { openModal(md.dataset.modal); return; }
    const go = e.target.closest('[data-go]');
    if (go) { e.stopPropagation(); select(go.dataset.go); return; }
    if (e.target.closest('#c-close')) { clearSel(); return; }
    const li = e.target.closest('.steps li');
    if (li) { stopPlay(); goStep(+li.dataset.i); }
  });

  /* ---------------- UI: плеер ---------------- */
  const player = $('#player');
  function updatePlayer() {
    player.hidden = !S.target;
    if (!S.target) return;
    const n = S.steps.length;
    const ex = S.view === 'explode';
    $('#p-label').textContent = ex ? 'Разлёт: деталь на своём месте' : S.step < 0 ? `Шагов: ${n}` : `Шаг ${S.step + 1} / ${n}`;
    $('#p-bar').style.width = ex ? '0%' : `${((S.step + 1) / n) * 100}%`;
    $('#p-exp').setAttribute('aria-pressed', String(ex));
    const pb = $('#p-play');
    pb.textContent = S.playing ? '❚❚ Пауза' : ex || S.step < 0 ? '▶ Как добраться' : S.step >= n - 1 ? '↻ Ещё раз' : '▶ Дальше';
    $('#p-prev').disabled = S.step < 0;
    $('#p-next').disabled = S.step >= n - 1;
  }
  $('#p-play').addEventListener('click', () => { if (S.playing) stopPlay(); else startPlay(); });
  $('#p-prev').addEventListener('click', () => { stopPlay(); goStep(S.step - 1); });
  $('#p-next').addEventListener('click', () => { stopPlay(); goStep(S.step + 1); });
  $('#p-reset').addEventListener('click', () => { stopPlay(); goStep(-1); });
  // «Разлёт» — отдельный переключатель: включил — машина разлетается вокруг детали и при следующих выборах тоже
  $('#p-exp').addEventListener('click', () => {
    S.scatter = S.view !== 'explode';
    try { localStorage.setItem('l9-scatter', S.scatter ? '1' : '0'); } catch (e) { /* ignore */ }
    setView(S.scatter ? 'explode' : 'path');
    if (!S.scatter) frameIds([S.target], 3.2);
  });
  $('#b-explode').addEventListener('click', () => setExplodeAll(!S.explodeAll));

  /* ---------------- UI: верхняя панель и окна ---------------- */
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    S.bodyMode = b.dataset.mode;
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    applyState();
  }));
  $('#b-view').addEventListener('click', () => { if (S.target) frameIds([S.target], 2.2); else homeView(); });
  $('#toggleList').addEventListener('click', () => document.body.classList.toggle('list-open'));
  function openModal(id) { $(id).hidden = false; const x = $(id).querySelector('[data-close]'); if (x) x.focus(); }
  $('#b-spec').addEventListener('click', () => openModal('#mod-spec'));
  $('#b-src').addEventListener('click', () => openModal('#mod-src'));
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.hidden = true; }));
  $('#spec').innerHTML = D.spec.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  $('#srcs').innerHTML = Object.values(D.sources).map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a><span>${esc(s.u)}</span></li>`).join('');

  window.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input')) return;
    if (e.key === 'Escape') {
      const open = [...document.querySelectorAll('.modal')].find(m => !m.hidden);
      if (open) { open.hidden = true; return; }
      if (S.target) clearSel();
    }
    if (!S.target) return;
    if (e.key === 'ArrowRight') { stopPlay(); goStep(S.step + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { stopPlay(); goStep(S.step - 1); e.preventDefault(); }
    if (e.key === ' ' && e.target === document.body) { S.playing ? stopPlay() : startPlay(); e.preventDefault(); }
  });

  /* ---------------- указатель: наведение и клик ---------------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ptr = { x: 0, y: 0, moved: false, inside: false, downX: 0, downY: 0, downT: 0, type: 'mouse' };
  const tip = $('#tip');
  function pick(x, y) {
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const list = [];
    for (const id in PT) { const p = PT[id]; if (p.obj.visible && p.a > 0.1 && D.parts[id]) list.push(...p.meshes); }
    const hits = ray.intersectObjects(list, false);
    let bodyHit = null;
    for (const h of hits) {
      const id = h.object.userData.partId; const p = PT[id];
      if (!p) continue;
      if (p.isBody && p.a < 0.5) { if (!bodyHit) bodyHit = id; continue; }
      return id;
    }
    return bodyHit;
  }
  canvas.addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved = true; ptr.inside = true; ptr.type = e.pointerType; });
  canvas.addEventListener('pointerleave', () => { ptr.inside = false; S.hover = null; tip.hidden = true; canvas.style.cursor = ''; });
  canvas.addEventListener('pointerdown', e => { ptr.downX = e.clientX; ptr.downY = e.clientY; ptr.downT = performance.now(); ptr.type = e.pointerType; });
  canvas.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - ptr.downX, e.clientY - ptr.downY) > 6 || performance.now() - ptr.downT > 600) return;
    const id = pick(e.clientX, e.clientY);
    // клик по капоту, двери, багажнику или лючку — открыть/закрыть (капот — ещё и заглянуть в моторный отсек сверху)
    if (canOpen(id)) { toggleOpen(id); return; }
    if (id) select(id);
  });
  const canOpen = id => !!(id && OPEN_WORD[id] && PT[id] && PT[id].hAxis && !(S.target && S.view === 'explode'));
  function toggleOpen(id, open = !S.open.has(id)) {
    if (open) S.open.add(id); else S.open.delete(id);
    applyState(); markDirty(1.5);
    if (open && id === 'hood') flyTo(new V3(1.42, 0.68, 0), new V3(3.3, 2.3, -0.4), 1.1);
  }

  /* ---------------- маркер выбранной детали ---------------- */
  const pinMat = (o) => new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const pinRing = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.07, 48), pinMat(0.95));
  const pinRing2 = new THREE.Mesh(new THREE.RingGeometry(0.062, 0.068, 48), pinMat(0.7));
  const pinLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0.07, 0), new V3(0, 1, 0)]),
    new THREE.LineBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.85, depthTest: false }));
  const pin = new THREE.Group();
  [pinRing, pinRing2, pinLine].forEach(o => { o.renderOrder = 999; pin.add(o); });
  pin.visible = false;
  scene.add(pin);

  /* ---------------- цикл ---------------- */
  const tag = $('#tag');
  const qTmp = new THREE.Quaternion();
  const vTmp = new V3();
  let last = performance.now(), time = 0, booted = false;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    if (!Number.isFinite(camera.position.x + camera.position.y + camera.position.z)) { fly.t = 1; camera.position.copy(homePos()); controls.target.copy(HOME.tgt); }

    if (fly.t < 1) {
      fly.t = Math.min(1, fly.t + dt / fly.dur);
      const e = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - Math.pow(-2 * fly.t + 2, 3) / 2;
      camera.position.lerpVectors(fly.p0, fly.p1, e);
      controls.target.lerpVectors(fly.t0, fly.t1, e);
    }
    controls.update();

    if (S.playing) {
      S.timer += dt;
      if (S.timer > STEP_T) { S.timer = 0; if (S.step < S.steps.length - 1) goStep(S.step + 1); if (S.step >= S.steps.length - 1) stopPlay(); }
    }

    if (ptr.moved && ptr.inside && ptr.type === 'mouse') {
      ptr.moved = false;
      const id = pick(ptr.x, ptr.y);
      S.hover = id;
      if (id) {
        tip.hidden = false;
        const sub = canOpen(id) ? `клик — ${S.open.has(id) ? 'закрыть' : 'открыть'} ${OPEN_WORD[id]}` : (sysName[D.parts[id].sys] || '');
        tip.innerHTML = `${esc(nameOf(id))}<small>${esc(sub)}</small>`;
        tip.style.left = ptr.x + 'px'; tip.style.top = ptr.y + 'px';
        canvas.style.cursor = 'pointer';
      } else { tip.hidden = true; canvas.style.cursor = ''; }
    }

    const k = 1 - Math.exp(-dt * (reduce ? 60 : 6));
    const pulse = Q.low ? 1 : 0.65 + 0.35 * Math.sin(time * 4.2);
    let moving = false;
    for (const id in PT) {
      const p = PT[id];
      let gT = p.glowT, gc = p.glowCol;
      if (id === S.hover && gT < 0.3) { gT = 0.4; gc = CYAN; }
      if (!moving && (Math.abs(p.aT - p.a) > 0.003 || Math.abs(p.offT - p.off) > 0.003 || Math.abs(p.exT - p.ex) > 0.003 || p.exClock > 0 || Math.abs(gT - p.glow) > 0.01)) moving = true;
      p.a += (p.aT - p.a) * k;
      p.off += (p.offT - p.off) * k * 0.85;
      p.glow += (gT - p.glow) * k;
      p.col.lerp(gc, k);
      // разлёт: волна с задержкой по расстоянию, сборка — сразу
      if (p.exClock > 0) p.exClock -= dt;
      else p.ex += (p.exT - p.ex) * (1 - Math.exp(-dt * (reduce ? 60 : (p.exT > p.ex ? 3.2 : 4.5))));
      if (p.hAxis) {
        qTmp.setFromAxisAngle(p.hAxis, p.rm.angle * p.off);
        p.obj.quaternion.copy(p.baseQuat).multiply(qTmp);
        p.obj.position.copy(p.basePos).addScaledVector(p.exVec, p.ex);
      } else {
        p.obj.position.copy(p.basePos).addScaledVector(p.mv, p.off).addScaledVector(p.exVec, p.ex);
      }
      const vis = p.a > 0.012;
      p.obj.visible = vis;
      if (!vis) continue;
      const g = p.glow * (id === S.target ? pulse : 1);
      if (Math.abs(p.a - p.la) > 0.002 || Math.abs(g - p.lg) > 0.004) {
        p.la = p.a; p.lg = g;
        for (const m of p.mats) {
          const b = m.userData.base;
          m.opacity = b.opacity * p.a;
          const tr = b.transparent || p.a < 0.995;
          if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
          m.depthWrite = !tr || p.a > 0.9;
          if (b.emissive) m.emissive.copy(b.emissive).lerp(p.col, g * 0.55);
        }
        if (p.edges.length) {
          const eo = (S.bodyMode === 'xray' ? 0.5 : p.a > 0.9 ? 0.05 : 0.2) * (p.a < 0.1 ? 0.35 : 1) * (S.bodyMode === 'hide' ? 0.6 : 1);
          p.edges.forEach(e => { e.material.opacity = eo; });
        }
      }
    }

    // частицы (в экономном режиме выключены)
    if (!reduce && !Q.low) {
      for (let i = 0; i < NP; i++) { pPos[i * 3 + 1] += pVel[i] * dt; if (pPos[i * 3 + 1] > 5) pPos[i * 3 + 1] = 0; }
      pGeo.attributes.position.needsUpdate = true;
    }

    // маркер цели: кольца + линия, видны сквозь всё; подпись над линией
    if (S.target) {
      const p = PT[S.target];
      const c = p.center.clone().add(offNow(p, false));
      const camD = camera.position.distanceTo(c);
      const sc = clamp(camD * 0.22, 0.5, 2.2);
      pin.visible = true;
      pin.position.copy(c);
      pinRing.quaternion.copy(camera.quaternion); pinRing2.quaternion.copy(camera.quaternion);
      pinRing.scale.setScalar(sc);
      const ph = (time * 0.9) % 1;
      pinRing2.visible = !Q.low;
      pinRing2.scale.setScalar(sc * (1 + ph * 1.6)); pinRing2.material.opacity = 0.75 * (1 - ph);
      pinLine.scale.set(1, sc * 0.55, 1);
      vTmp.copy(c); vTmp.y += sc * 0.55 + 0.02;
      vTmp.project(camera);
      const sx = (vTmp.x * 0.5 + 0.5) * window.innerWidth, sy = (-vTmp.y * 0.5 + 0.5) * window.innerHeight;
      const ok = vTmp.z < 1 && sx > 0 && sx < window.innerWidth && sy > 0 && sy < window.innerHeight;
      tag.hidden = !ok;
      if (ok) { tag.textContent = nameOf(S.target); tag.style.left = sx + 'px'; tag.style.top = sy + 'px'; }
    } else { tag.hidden = true; pin.visible = false; }

    // рисуем кадр только когда что-то меняется (в обычном режиме — постоянно из-за частиц и пульса маркера)
    const live = !Q.low && !reduce;
    if (live || moving || fly.t < 1 || S.playing || time < dirtyUntil || !booted) {
      composer.render();
      perf.frames++;
    }
    if (!booted) { booted = true; $('#boot').classList.add('off'); }
    // автоопределение слабого железа: первые 4 секунды считаем FPS
    if (!Q.userSet && !perf.done && time > 1) {
      perf.t += dt;
      if (perf.t > 4) {
        perf.done = true;
        const fps = perf.frames / perf.t;
        if (fps < 38) { setLow(true, false); console.info('FPS', fps.toFixed(0), '— включён экономный режим'); }
      }
    } else if (!perf.done && time <= 1) perf.frames = 0;
    requestAnimationFrame(tick);
  }
  const perf = { frames: 0, t: 0, done: false };
  let dirtyUntil = 0;
  function markDirty(s = 0.5) { dirtyUntil = Math.max(dirtyUntil, time + s); }
  controls.addEventListener('change', () => markDirty());
  window.addEventListener('resize', () => markDirty());
  canvas.addEventListener('pointermove', () => markDirty(0.3));
  function setLow(on, byUser) {
    Q.low = on;
    if (byUser) { Q.userSet = true; try { localStorage.setItem('l9-low', on ? '1' : '0'); } catch (e) { /* без хранилища */ } }
    renderer.setPixelRatio(pixelRatio());
    onResize();
    if (particles) particles.visible = !on;
    olTarget.edgeGlow = on ? 0 : 0.9; olTarget.pulsePeriod = on ? 0 : 2.2;
    olPath.edgeGlow = on ? 0 : 0.5;
    $('#b-low').setAttribute('aria-pressed', String(on));
    markDirty(1);
  }
  $('#b-low').addEventListener('click', () => setLow(!Q.low, true));
  if (Q.low) setLow(true, false);

  /* ---------------- старт ---------------- */
  buildList();
  renderCard();
  setPaint(paint);
  applyState();
  onResize();
  const fromHash = decodeURIComponent((location.hash || '').slice(1));
  if (fromHash && PT[fromHash] && D.parts[fromHash]) select(fromHash);
  else homeView(2.2);
  window.addEventListener('hashchange', () => {
    const h = decodeURIComponent((location.hash || '').slice(1));
    if (h && h !== S.target && PT[h] && D.parts[h]) select(h);
  });
  requestAnimationFrame(tick);

  // для отладки
  window.L9 = { PT, S, select, goStep, camera, controls, fly };
};
