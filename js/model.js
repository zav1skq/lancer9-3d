/* Lancer IX (CS3A) 1.6 4G18 MT — процедурная 3D-модель.
   Оси: X — вперёд по ходу, Y — вверх, Z — вправо (руль слева, z < 0).
   Единицы — метры. База 2600 мм, колея ~1470 мм, клиренс 165 мм. */
window.L9Model = function (lib) {
  const { THREE, mergeGeometries, RoundedBoxGeometry } = lib;
  const root = new THREE.Group();
  const parts = {};
  const meta = {};
  const PI = Math.PI;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------------- материалы ---------------- */
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xa9b2bc, metalness: 0.62, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }),
    chrome: std({ color: 0xe6ebf0, metalness: 1, roughness: 0.12 }),
    trim: std({ color: 0x0d0e10, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide }),
    mesh: std({ color: 0x08090b, roughness: 0.8 }),
    plate: std({ color: 0xf2f4f6, roughness: 0.5 }),
    amber: std({ color: 0xffa21a, roughness: 0.2, transparent: true, opacity: 0.85, emissive: 0x3a2000 }),
    refl: std({ color: 0xcfd6de, metalness: 1, roughness: 0.08 }),
    sensor: std({ color: 0x2a2d33, roughness: 0.5, metalness: 0.3 }),
    brass: std({ color: 0xc59a3e, metalness: 0.9, roughness: 0.3 }),
    shell: std({ color: 0x6f7987, metalness: 0.45, roughness: 0.45, side: THREE.DoubleSide }),
    glass: std({ color: 0x0f2230, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
    black: std({ color: 0x1a1c21, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide }),
    plastic: std({ color: 0x2b2f36, roughness: 0.6, metalness: 0.05 }),
    alu: std({ color: 0xb8c0c9, metalness: 0.75, roughness: 0.35 }),
    steel: std({ color: 0x828a93, metalness: 0.8, roughness: 0.38 }),
    iron: std({ color: 0x555b63, metalness: 0.6, roughness: 0.6 }),
    rust: std({ color: 0x6a5446, metalness: 0.5, roughness: 0.75 }),
    dark: std({ color: 0x34383f, metalness: 0.45, roughness: 0.5 }),
    rubber: std({ color: 0x101113, roughness: 0.92 }),
    red: std({ color: 0xa8222e, metalness: 0.3, roughness: 0.42 }),
    hose: std({ color: 0x17191c, roughness: 0.85 }),
    lens: std({ color: 0xdfe8f0, metalness: 0.1, roughness: 0.02, transparent: true, opacity: 0.2, emissive: 0x0b1118, side: THREE.DoubleSide }),
    tail: std({ color: 0x9a1020, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.94, emissive: 0x3a0008, side: THREE.DoubleSide }),
    fabric: std({ color: 0x3b3f47, roughness: 0.95 }),
    dash: std({ color: 0x24272c, roughness: 0.82 }),
    copper: std({ color: 0xb4733d, metalness: 0.8, roughness: 0.35 }),
    filter: std({ color: 0xe4d6a6, roughness: 0.95 }),
    tank: std({ color: 0xe8edf0, roughness: 0.55, transparent: true, opacity: 0.92 }),
    washer: std({ color: 0x3a7bd5, roughness: 0.4, transparent: true, opacity: 0.8 }),
    battery: std({ color: 0x2f3439, roughness: 0.55, metalness: 0.1 }),
    belt: std({ color: 0x0c0d0f, roughness: 0.9 }),
    blue: std({ color: 0x2c5aa0, roughness: 0.45, metalness: 0.3 }),
    yellow: std({ color: 0xd8a51e, roughness: 0.5 }),
    gauge: std({ color: 0x0b0f14, roughness: 0.4, emissive: 0x0b3a4a }),
    bulb: std({ color: 0xffffff, emissive: 0xfff2c0, emissiveIntensity: 0.6 }),
    housing: std({ color: 0xe2e7ed, metalness: 0.85, roughness: 0.16, side: THREE.DoubleSide }),   // хромированный отражатель фары
    hole: std({ color: 0x050607, roughness: 0.9, side: THREE.DoubleSide }),
    card: std({ color: 0x33363c, roughness: 0.88, side: THREE.DoubleSide }),          // обивка дверей и салона (серый пластик)
    cardHi: std({ color: 0x4a4e55, roughness: 0.9, side: THREE.DoubleSide }),         // вставка обивки (ткань)
    carpet: std({ color: 0x1c1e22, roughness: 1, side: THREE.DoubleSide }),           // ковролин
    // днище с антикором; лёгкое свечение — снизу машину почти не освещает свет сцены, иначе рельеф не виден
    under: std({ color: 0x626872, roughness: 0.88, metalness: 0.1, emissive: 0x23272d, side: THREE.DoubleSide }),
    shieldAlu: std({ color: 0xa9adb2, roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide }), // термоэкраны
    loom: std({ color: 0x141518, roughness: 0.55, metalness: 0.05 }),                // гофра жгутов
    conn: std({ color: 0x5b6068, roughness: 0.6 }),                                  // серые разъёмы
    felt: std({ color: 0x2b2c2e, roughness: 1, side: THREE.DoubleSide }),            // шумоизоляция капота
    fuseR: std({ color: 0xd8262f, roughness: 0.35, transparent: true, opacity: 0.9 }),
    fuseB: std({ color: 0x2a62d8, roughness: 0.35, transparent: true, opacity: 0.9 }),
    fuseY: std({ color: 0xf0c419, roughness: 0.35, transparent: true, opacity: 0.9 }),
    fuseG: std({ color: 0x2fa84f, roughness: 0.35, transparent: true, opacity: 0.9 }),
    fuseBr: std({ color: 0x8a5a2b, roughness: 0.35, transparent: true, opacity: 0.9 }),
    fuseP: std({ color: 0xe86fa6, roughness: 0.35, transparent: true, opacity: 0.9 }),
    wireR: std({ color: 0xc0262e, roughness: 0.5 }), wireY: std({ color: 0xd9b21c, roughness: 0.5 }),
    wireG: std({ color: 0x2c8a46, roughness: 0.5 }), wireW: std({ color: 0xd8dadc, roughness: 0.5 }),
    wireB: std({ color: 0x2a5bc4, roughness: 0.5 }), wireK: std({ color: 0x18191b, roughness: 0.5 }),
    label: std({ color: 0xdcdfe2, roughness: 0.7 }),
    slat: std({ color: 0x2a2e34, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }),
    tankClear: std({ color: 0xeef2f4, roughness: 0.35, transparent: true, opacity: 0.5, depthWrite: false }),  // полупрозрачные бачки
    brakeFluid: std({ color: 0xc89a3a, roughness: 0.2 }),                            // тормозная жидкость DOT4
    coolant: std({ color: 0xd9487e, roughness: 0.2 }),                               // антифриз (красно-розовый)
    braid: std({ color: 0x9aa1a8, metalness: 0.85, roughness: 0.5 }),                // плетёные перемычки массы
    // салон
    leather: std({ color: 0x1b1c1f, roughness: 0.62, metalness: 0.05 }),             // руль, рычаги, чехлы
    // потолок (светло-серая ткань); подсветка — свет сцены идёт сверху, снизу потолок иначе чёрный
    headliner: std({ color: 0xa8a59d, roughness: 1, emissive: 0x4a4843, side: THREE.DoubleSide }),
    dashD: std({ color: 0x24272c, roughness: 0.82, side: THREE.DoubleSide }),
    silver: std({ color: 0x9ea4ab, metalness: 0.7, roughness: 0.32 }),               // серебристые накладки
    belt: std({ color: 0x23252a, roughness: 0.85, side: THREE.DoubleSide }),         // лямки ремней
    tick: std({ color: 0xe8eef5, emissive: 0x9fb4c8, emissiveIntensity: 0.6 }),      // шкалы приборов
    needle: std({ color: 0xff5a1f, emissive: 0xff3a00, emissiveIntensity: 0.7 }),    // стрелки
    display: std({ color: 0x07140f, emissive: 0x1a6a52, emissiveIntensity: 0.8, roughness: 0.3 }),
    mat: std({ color: 0x111215, roughness: 0.95 }),                                  // коврики
    seam: std({ color: 0x24262b, roughness: 0.95 }),                                 // строчка/канты обивки
  };
  // предохранители: таблица номиналов из data.js, цвет корпуса по номиналу (флажковые и картриджные)
  const FUSES = (window.L9DATA && window.L9DATA.fuses) || { engine: [], cabin: [], engineRelays: [], cabinRelays: [] };
  const RUSED = Object.fromEntries([...(FUSES.engineRelays || []), ...(FUSES.cabinRelays || [])].map(([n, u]) => [n, u]));
  const FUSE_ATO = { 7.5: M.fuseBr, 10: M.fuseR, 15: M.fuseB, 20: M.fuseY, 30: M.fuseG };
  const FUSE_CART = { 30: M.fuseP, 40: M.fuseG, 50: M.fuseR, 60: M.fuseY };
  // изнанка капота/дверей: тот же цвет кузова, но матовее и с подсветкой — снизу её почти не освещает сцена
  M.paintIn = std({ color: 0xa9b2bc, metalness: 0.35, roughness: 0.5, emissive: 0x23272c, side: THREE.DoubleSide });
  M.felt.color.setHex(0x3a3c40); M.felt.emissive = new THREE.Color(0x1c1e22);
  M.paint.userData.paint = true; M.paintIn.userData.paint = true;

  /* ---------------- примитивы ---------------- */
  function mesh(g, m) { return new THREE.Mesh(g, m); }
  function box(w, h, d, m, x, y, z, r = 0.008) {
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d);
    const o = mesh(g, m); o.position.set(x, y, z); return o;
  }
  function cyl(r, h, m, axis, x, y, z, seg = 24, r2) {
    const g = new THREE.CylinderGeometry(r, r2 === undefined ? r : r2, h, seg);
    if (axis === 'x') g.rotateZ(-PI / 2);
    if (axis === 'z') g.rotateX(PI / 2);
    const o = mesh(g, m); o.position.set(x, y, z); return o;
  }
  function cylBetween(a, b, r, m, seg = 16, r2) {
    const A = V(...a), B = V(...b);
    const len = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, len, seg);
    const o = mesh(g, m);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
    return o;
  }
  function tube(pts, r, m, closed = false, seg = 64, rs = 10, tension = 0.5) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'catmullrom', tension);
    return mesh(new THREE.TubeGeometry(c, seg, r, rs, closed), m);
  }
  // гофра жгута: труба с кольцевыми гребнями (как пластиковая гофротрубка)
  function corr(pts, r, m, pitch = 0.007) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
    const seg = Math.max(8, Math.round(c.getLength() / (pitch / 2))), rs = 8;
    const g = new THREE.TubeGeometry(c, seg, r, rs, false), p = g.attributes.position, P = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      c.getPointAt(i / seg, P); const f = i % 2 ? 1.12 : 0.9;
      for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; p.setXYZ(k, P.x + (p.getX(k) - P.x) * f, P.y + (p.getY(k) - P.y) * f, P.z + (p.getZ(k) - P.z) * f); }
    }
    g.computeVertexNormals(); return mesh(g, m);
  }
  // кольцо (хомут) вокруг точки p с осью dir
  function ring(p, dir, r, t, m) {
    const o = mesh(new THREE.TorusGeometry(r, t, 6, 20), m); o.position.copy(p);
    o.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()); return o;
  }
  // хомуты на концах шланга (по точкам кривой)
  function clamps(pts, r, m) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
    return grp(...[0.03, 0.97].map(u => ring(c.getPointAt(u), c.getTangentAt(u), r * 1.08, 0.0028, m)));
  }
  // болт с шестигранной головкой и шайбой (ось — по нормали n)
  function bolt(p, n, r = 0.0055, m = M.steel) {
    const g = grp(cyl(r * 1.5, 0.0015, m, 'y', 0, 0.00075, 0, 14), cyl(r, r * 0.9, m, 'y', 0, 0.0015 + r * 0.45, 0, 6));
    g.position.set(...p); g.quaternion.setFromUnitVectors(V(0, 1, 0), V(...n).normalize()); return g;
  }
  function sphere(r, m, x, y, z) { const o = mesh(new THREE.SphereGeometry(r, 16, 12), m); o.position.set(x, y, z); return o; }
  function grp(...ch) { const g = new THREE.Group(); ch.forEach(c => c && g.add(c)); return g; }
  function helix(a, b, rad, turns, r, m) {
    const A = V(...a), B = V(...b), ax = B.clone().sub(A); const len = ax.length(); ax.normalize();
    const u = Math.abs(ax.y) < 0.9 ? V(0, 1, 0).cross(ax).normalize() : V(1, 0, 0).cross(ax).normalize();
    const w = ax.clone().cross(u).normalize();
    const pts = []; const n = Math.round(turns * 14);
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = t * turns * 2 * PI;
      const p = A.clone().addScaledVector(ax, t * len).addScaledVector(u, Math.cos(ang) * rad).addScaledVector(w, Math.sin(ang) * rad);
      pts.push(p);
    }
    const c = new THREE.CatmullRomCurve3(pts);
    return mesh(new THREE.TubeGeometry(c, n * 3, r, 6, false), m);
  }
  // замкнутый ремень вокруг набора шкивов (в плоскости XY на высоте z)
  function beltLoop(circles, z, m, width = 0.022) {
    const cx = circles.reduce((s, c) => s + c[0], 0) / circles.length;
    const cy = circles.reduce((s, c) => s + c[1], 0) / circles.length;
    const ordered = circles.slice().sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    const pts = [];
    ordered.forEach(c => {
      const base = Math.atan2(c[1] - cy, c[0] - cx);
      for (let k = -4; k <= 4; k++) {
        const a = base + k * (PI / 9);
        pts.push(V(c[0] + Math.cos(a) * (c[2] + 0.006), c[1] + Math.sin(a) * (c[2] + 0.006), 0));
      }
    });
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const g = new THREE.TubeGeometry(curve, 120, 0.006, 4, true);
    g.scale(1, 1, width / 0.012);
    g.translate(0, 0, z);
    return mesh(g, m);
  }

  /* ---------------- реестр деталей ---------------- */
  function part(id, obj, rm, opt = {}) {
    obj.userData.partId = id;
    parts[id] = obj;
    meta[id] = { rm: rm || null, body: !!opt.body };
    root.add(obj);
    return obj;
  }
  // деталь на шарнире (капот, двери, крышка багажника): геометрия в мировых координатах
  function hinged(id, children, pivot, axis, angle, opt = {}) {
    const g = new THREE.Group();
    g.position.set(...pivot);
    children.forEach(c => { c.position.x -= pivot[0]; c.position.y -= pivot[1]; c.position.z -= pivot[2]; g.add(c); });
    return part(id, g, { type: 'hinge', axis, angle }, opt);
  }
  const mv = (dir, dist) => ({ type: 'move', dir, dist });

  /* ---------------- поверхность кузова (лофт сечений) ---------------- */
  // сечения сверены с фото через откалиброванную камеру: крыша держит высоту до x≈−1.32,
  // заднее стекло ложится до x≈−1.77 на высоте 1.10, крышка багажника к корме чуть опускается
  const KX = [2.24, 2.10, 1.80, 1.30, 0.80, 0.40, 0.00, -0.60, -1.32, -1.56, -1.77, -2.02, -2.26];
  const KYt = [0.80, 0.87, 0.935, 0.985, 1.00, 1.22, 1.43, 1.445, 1.405, 1.26, 1.13, 1.075, 1.00];
  // линия низа окон по фото поднимается к корме («клин»): у задней двери ~1.0 м
  const KYs = [0.74, 0.80, 0.86, 0.90, 0.92, 0.93, 0.945, 0.975, 1.01, 1.015, 1.02, 1.01, 0.96];
  const KZb = [0.30, 0.26, 0.23, 0.21, 0.20, 0.19, 0.19, 0.19, 0.20, 0.22, 0.26, 0.30, 0.36];
  const KW = [0.80, 0.835, 0.851, 0.856, 0.8575, 0.8575, 0.8575, 0.8575, 0.856, 0.853, 0.845, 0.83, 0.79];
  const KWg = [0.66, 0.70, 0.72, 0.73, 0.74, 0.70, 0.645, 0.635, 0.645, 0.69, 0.74, 0.74, 0.70];
  const XF = 2.24, XR = -2.26;
  function interp(arr, x) {
    const n = KX.length;
    if (x >= KX[0]) return arr[0];
    if (x <= KX[n - 1]) return arr[n - 1];
    let i = 0;
    while (i < n - 2 && x < KX[i + 1]) i++;
    const u = (KX[i] - x) / (KX[i] - KX[i + 1]);
    const p0 = arr[Math.max(0, i - 1)], p1 = arr[i], p2 = arr[i + 1], p3 = arr[Math.min(n - 1, i + 2)];
    const u2 = u * u, u3 = u2 * u;
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
  }
  const bz = (a, c, b, u) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * c + u * u * b;
  const sq = v => Math.sqrt(Math.max(0, v));
  // профиль сечения: t=0 — центр крыши, t=1 — центр днища (правая половина)
  function prof(x, t) {
    const Yt = interp(KYt, x), Ys = interp(KYs, x), Zb = interp(KZb, x), W = interp(KW, x), Wg = interp(KWg, x);
    const cr = 0.022;
    const P2y = Math.max(Yt - 0.06, Ys + 0.005);
    let z, y, u;
    if (t < 0.14) { u = t / 0.14; z = bz(0, (Wg - 0.10) * 0.55, Wg - 0.10, u); y = bz(Yt + cr, Yt + cr, Yt, u); }
    else if (t < 0.22) { u = (t - 0.14) / 0.08; z = bz(Wg - 0.10, Wg, Wg + 0.015, u); y = bz(Yt, Yt, P2y, u); }
    else if (t < 0.50) {
      u = (t - 0.22) / 0.28; const z0 = Wg + 0.015, z1 = W - 0.025;
      z = bz(z0, z0 + (z1 - z0) * 0.55 + 0.012, z1, u); y = bz(P2y, (P2y + Ys) / 2, Ys, u);
    }
    // боковина как у оригинала: самое широкое место — «плечо» ~20 см ниже окон, низ заваливается внутрь к порогу
    else if (t < 0.84) { u = (t - 0.50) / 0.34; z = bz(W - 0.03, W + 0.03, W - 0.035, u); y = bz(Ys, Ys - 0.16, Zb + 0.12, u); }
    else if (t < 0.92) { u = (t - 0.84) / 0.08; z = bz(W - 0.035, W - 0.045, W - 0.11, u); y = bz(Zb + 0.12, Zb, Zb, u); }
    else { u = (t - 0.92) / 0.08; z = (W - 0.11) * (1 - u); y = Zb; }
    // скругление носа и кормы (нос в плане скруглённый, как у Lancer IX)
    const front = x > 0;
    const d = front ? XF - x : x - XR;
    // нос шире, без «пузыря»: передняя панель Lancer почти во всю ширину, скруглены только углы
    const Lp = front ? 0.50 : 0.32;
    if (d < Lp) { const up = 1 - d / Lp; z *= 1 - (front ? 0.11 : 0.10) * up * up; }
    const cr0 = front ? 0.85 : 0.78;
    if (d < 0.12) { const kc = sq(1 - (1 - d / 0.12) ** 2); z *= cr0 + (1 - cr0) * kc; }
    // капот Lancer IX: приподнятая середина-«галочка», сужается вперёд и переходит в клюв решётки
    if (front && t < 0.3 && x > 0.95) {
      const w = 0.42 - (0.42 - 0.12) * Math.min(1, (x - 1.0) / 1.2);
      let e = Math.min(1, Math.max(0, (w - Math.abs(z)) / 0.06 + 0.5)); e = e * e * (3 - 2 * e);
      y += 0.012 * e * Math.min(1, (x - 0.95) / 0.15);
    }
    // боковина Lancer IX по фото:
    if (t > 0.45 && t < 0.92) {
      // плечевая линия — острое ребро через ручки дверей, от хвоста фары к носу заднего фонаря (к корме чуть выше)
      const yc = 0.866 - 0.014 * (x / 2.2);
      const fx = sstep((2.02 - x) / 0.22) * sstep((x + 2.18) / 0.2);
      const dy = y - yc;
      z -= 0.085 * (Math.sqrt(dy * dy + 0.004 * 0.004) - 0.004) * Math.exp(-((dy / 0.11) ** 2)) * fx;
      // подрезка над порогом между арками: низ дверей утоплен на 9 мм
      const fl = sstep((x + 0.97) / 0.14) * sstep((0.97 - x) / 0.14);
      z -= 0.009 * sstep((0.455 - y) / 0.022) * fl;
      // буртик по кромке колёсных арок
      for (const ax of ARCH) {
        const r = Math.hypot(x - ax, y - ARCH_Y);
        if (r > ARCH_R - 0.01 && r < ARCH_R + 0.09) z += 0.007 * Math.exp(-(((r - ARCH_R - 0.014) / 0.022) ** 2));
      }
    }
    const ymid = Zb + (Yt - Zb) * 0.45;
    // корма: кромка крышки багажника острее (как на фото), низ бампера круглый
    // нос: низ торца скруглён меньше (бампер почти вертикальный, без «подушки» на углах)
    const Lt = front ? 0.07 : 0.05, Lb = front ? 0.06 : 0.13;
    if (y > ymid && d < Lt) { const k = sq(1 - (1 - d / Lt) ** 2); y = ymid + (y - ymid) * k; }
    if (y <= ymid && d < Lb) { const k = sq(1 - (1 - d / Lb) ** 2); y = ymid + (y - ymid) * k; }
    // сдвиг вдоль машины: на корме всё выше линии бампера (крышка, фонари) утоплено на 3 см — бампер выступает объёмом
    let dx = 0;
    if (!front) dx = 0.032 * sstep((y - (BUMP_R - 0.02)) / 0.04) * (1 - sstep(d / 0.30));
    // на носу наоборот: фары, решётка и кромка капота выше линии бампера (BUMP_F) стоят на 2 см глубже — бампер выступает
    // к углам носа утопление сходит на нет: на скруглении угла ряды точек идут очень плотно, и ступенька
    // поперёк них сминала поверхность под фарой (складка на углу бампера)
    else dx = -0.02 * sstep((y - (BUMP_F - 0.015)) / 0.03) * (1 - sstep(d / 0.25)) * (1 - sstep((z - 0.42) / 0.26));
    return [z, y, dx];
  }
  // выборка по длине: в середине шаг 3 см, у торцов — равномерно по дуге скругления (угол θ),
  // тогда вся высота лицевой панели носа/кормы получает достаточно точек
  const sstep = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  // линия «крышка багажника / задний бампер» по фото (калиброванная камера): сразу под фонарями
  const BUMP_R = 0.725;
  const BUMP_F = 0.645;   // линия «фары и решётка / передний бампер»
  // каждое скругление (верх/низ торца, угол в плане) — свой радиус L: точки d = L(1 − cos φ) с равным шагом по φ
  const arcD = (L, n) => Array.from({ length: n + 1 }, (_, i) => L * (1 - Math.cos(i / n * Math.PI / 2)));
  const uniq = a => a.sort((p, q) => p - q).filter((v, i, s) => i === 0 || v - s[i - 1] > 2e-5);
  // корма: верх торца L=0.05, низ L=0.13; плюс ровный ряд точно на линии бампера (шов получается прямым)
  const dSeamAt = yS => { const ym = 0.36 + (1.0 - 0.36) * 0.45, k = (yS - ym) / (1.0 - ym); return 0.05 * (1 - Math.sqrt(1 - k * k)); };
  const dSeam = dSeamAt(BUMP_R);
  const END_R = uniq([...arcD(0.05, 40), ...arcD(0.13, 40), dSeam - 0.0001, dSeam, dSeam + 0.0001]);
  const dSeamF = 0.07 * (1 - Math.sqrt(1 - ((BUMP_F - 0.525) / (0.80 - 0.525)) ** 2));
  const END_F = uniq([...arcD(0.07, 40), ...arcD(0.06, 40), ...arcD(0.12, 30), dSeamF - 0.0001, dSeamF, dSeamF + 0.0001]);
  const GX = (() => {
    const a = END_R.map(d => XR + d);
    for (let x = XR + 0.16; x < XF - 0.145; x += 0.03) a.push(x);
    END_F.slice().reverse().forEach(d => a.push(XF - d));
    return a;
  })();
  function sampleX(x0, x1) {
    const xs = [x0];
    for (const g of GX) if (g > x0 + 1e-5 && g < x1 - 1e-5) xs.push(g);
    xs.push(x1); return xs;
  }
  const ARCH = [1.30, -1.30], ARCH_R = 0.37, ARCH_Y = 0.31;
  // границы остекления по фото: боковые стёкла поднимаются почти до кромки крыши (верх ~1.36 м),
  // над ними — тонкая чёрная рамка; у основания лобового стекла (x > 0.6) границы прежние — там стык с крылом
  const cabin = x => 1 - sstep((x - 0.1) / 0.5);
  const RT = x => 0.24 - 0.018 * cabin(x);     // край крыши / лобового стекла
  const GT = x => 0.29 - 0.058 * cabin(x);     // верх бокового стекла
  // задняя кромка окна задней двери — дугой вдоль стойки C (верх вперёд), ниже пояса — кромка двери к арке
  const xR = y => -1.37 + 0.205 * Math.pow(Math.min(1, Math.max(0, (y - 1.0) / 0.34)), 2.2);
  const xD = y => -1.37 + (1.01 - y) * 0.45;
  // s ∈ [-1..2): 0 — центр крыши, ±1 — центр днища; s>0 — правая сторона, s<0 (или 1..2) — левая
  // s0/s1 могут быть функциями от x — для деталей с косыми краями (фары, решётка)
  function patch(x0, x1, s0, s1, opt = {}) {
    // opt.dx — свой мелкий шаг вдоль машины (для накладок с вырезом по маске: ровный край)
    const xs = opt.dx ? sampleX(x0, x1).reduce((a, x, i, arr) => {
      if (i === 0) return [x];
      const p = arr[i - 1], n = Math.max(1, Math.ceil((x - p) / opt.dx));
      for (let k = 1; k <= n; k++) a.push(p + (x - p) * k / n);
      return a;
    }, []) : sampleX(x0, x1);
    const S0 = typeof s0 === 'function' ? s0 : () => s0, S1 = typeof s1 === 'function' ? s1 : () => s1;
    let span = 0; for (const x of xs) span = Math.max(span, Math.abs(S1(x) - S0(x)));
    const ns = Math.max(2, Math.ceil(span / (opt.ds || 0.012)));
    const pos = [], cut = [];
    for (let i = 0; i < xs.length; i++) {
      const a0 = S0(xs[i]), a1 = S1(xs[i]);
      for (let j = 0; j <= ns; j++) {
        let s = a0 + (a1 - a0) * j / ns;
        let sn = ((s % 2) + 2) % 2; let t, side;
        if (sn <= 1) { t = sn; side = 1; } else { t = 2 - sn; side = -1; }
        let x = xs[i];
        let [z, y, ddx] = prof(x, t);
        x += ddx;
        if (opt.inset) z -= opt.inset;
        z *= side;
        let inArch = false;
        if (t >= 0.28 && !opt.noArch) {
          for (const ax of ARCH) {
            const dx = x - ax, dy = y - ARCH_Y, dd = Math.hypot(dx, dy);
            if (dd < ARCH_R && dd > 1e-6) { const f = ARCH_R / dd; x = ax + dx * f; y = ARCH_Y + dy * f; inArch = true; }
          }
        }
        pos.push(x, y, z);
        cut.push(inArch);
      }
    }
    const idx = [];
    const P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    const area = (a, b, c) => {
      const A = P(a), B = P(b), C = P(c);
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      return Math.sqrt(cx * cx + cy * cy + cz * cz);
    };
    // opt.mask(x, y, z) — вырезать кусок поверхности по контуру в мировых координатах (фонари, накладки)
    // opt.maskAny — брать треугольник, если в маску попала хоть одна вершина (вторая сторона шва — без дыр)
    const ok = (k) => !opt.mask || opt.mask(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    // opt.snap — гладкий край: берём треугольники, задетые контуром, а вершины снаружи
    // подтягиваем к самой линии контура (бисекция по ребру к вершине внутри)
    const inside = opt.mask ? Array.from({ length: pos.length / 3 }, (_, k) => ok(k)) : null;
    const partner = new Map();
    const tri = (p, q, r) => {
      if (!opt.mask) return true;
      const ip = inside[p], iq = inside[q], ir = inside[r];
      if (opt.snap) {
        if (!(ip || iq || ir)) return false;
        const inn = ip ? p : iq ? q : r;
        for (const v of [p, q, r]) if (!inside[v] && !partner.has(v)) partner.set(v, inn);
        return true;
      }
      return opt.maskAny ? (ip || iq || ir) : (ip && iq && ir);
    };
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < ns; j++) {
        const a = i * (ns + 1) + j, b = a + ns + 1, c = b + 1, d = a + 1;
        if (!(cut[a] && cut[b] && cut[d]) && area(a, b, d) > 1e-7 && tri(a, b, d)) idx.push(a, b, d);
        if (!(cut[b] && cut[c] && cut[d]) && area(b, c, d) > 1e-7 && tri(b, c, d)) idx.push(b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    if (opt.snap) {
      for (const [v, inn] of partner) {
        let ax = pos[inn * 3], ay = pos[inn * 3 + 1], az = pos[inn * 3 + 2];
        let bx = pos[v * 3], by = pos[v * 3 + 1], bz2 = pos[v * 3 + 2];
        for (let it = 0; it < 10; it++) {
          const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz2) / 2;
          if (opt.mask(mx, my, mz)) { ax = mx; ay = my; az = mz; } else { bx = mx; by = my; bz2 = mz; }
        }
        pos[v * 3] = ax; pos[v * 3 + 1] = ay; pos[v * 3 + 2] = az;
      }
    }
    if (opt.mask) {
      // после выреза по маске оставляем только используемые вершины — иначе модель пухнет
      const map = new Map(), np = [];
      for (let k = 0; k < idx.length; k++) {
        const v = idx[k];
        if (!map.has(v)) { map.set(v, np.length / 3); np.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); }
        idx[k] = map.get(v);
      }
      pos.length = 0; pos.push(...np);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const patchMesh = (m, ...list) => mesh(list.length === 1 ? list[0] : mergeGeometries(list), m);
  const Yt = x => interp(KYt, x);
  // точка на поверхности кузова и внешняя нормаль — чтобы «приклеивать» ручки, молдинги, номера
  function surfPt(x, t, side) { const [z, y, dx] = prof(x, t); return V(x + dx, y, side * z); }
  function onBody(obj, x, t, side, off = 0.004) {
    const p = surfPt(x, t, side);
    const a = surfPt(x + 0.006, t, side).sub(p), b = surfPt(x, Math.min(1, t + 0.005), side).sub(p);
    const n = a.cross(b).normalize();
    // точка «внутри кузова» сдвинута к центру машины — чтобы и на торцах (нос, корма) нормаль смотрела наружу
    const c = V(x * 0.85, interp(KZb, x) + (interp(KYt, x) - interp(KZb, x)) * 0.45, 0);
    if (n.dot(p.clone().sub(c)) < 0) n.negate();
    obj.position.copy(p).addScaledVector(n, off);
    obj.lookAt(p.clone().add(n.multiplyScalar(10)));
    return obj;
  }
  // то же, но точка задаётся в метрах на торце носа: высота ty и расстояние от оси ta (ищем ближайшую точку поверхности)
  function onNoseAt(obj, ty, ta, side, off = 0.004, t0 = 0.40, t1 = 1.0) {
    return onSurfAt(obj, (x, y, z) => (y - ty) ** 2 + (z - ta) ** 2 - x * 1e-4, side, off, XF - 0.14, XF, t0, t1);
  }
  // общий поиск: точка поверхности (x ∈ [x0, x1], t ∈ [t0, t1]) с наименьшей ошибкой err(x, y, a)
  function onSurfAt(obj, err, side, off, x0, x1, t0, t1) {
    let best = [x1 - 0.01, 0.9], bd = 1e9;
    for (let i = 0; i <= 96; i++) {
      const x = x0 + (x1 - x0) * i / 96;
      for (let j = 0; j <= 120; j++) {
        const t = t0 + (t1 - t0) * j / 120, [z, y, dx] = prof(x, t), e = err(x + dx, y, z);
        if (e < bd) { bd = e; best = [x, t]; }
      }
    }
    return onBody(obj, best[0], best[1], side, off);
  }
  // копия поверхности, утопленная внутрь кузова на off — корпус фары за стеклом
  function inwardGeo(g, off) {
    const h = g.clone(); const p = h.attributes.position, n = h.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      const ym = interp(KZb, x) + (interp(KYt, x) - interp(KZb, x)) * 0.45;
      if (nx * x * 0.15 + ny * (y - ym) + nz * z < 0) { nx = -nx; ny = -ny; nz = -nz; }
      p.setXYZ(i, x - nx * off, y - ny * off, z - nz * off);
    }
    h.computeVertexNormals(); return h;
  }
  // копия, сдвинутая на off к точке c — устойчиво там, где нормали шумят (узкие клинья)
  function towardGeo(g, c, off) {
    const h = g.clone(); const p = h.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(c.x - p.getX(i), c.y - p.getY(i), c.z - p.getZ(i)).setLength(off);
      p.setXYZ(i, p.getX(i) + v.x, p.getY(i) + v.y, p.getZ(i) + v.z);
    }
    h.computeVertexNormals(); return h;
  }
  // боковая стенка между двумя копиями одной поверхности (стекло фары и корпус за ним): по краевым рёбрам —
  // чтобы через щель между ними не просвечивал моторный отсек. skip(x, y, z) — пропустить ребро (внутренний стык)
  function skirtGeo(a, b, skip) {
    const ia = a.index.array, pa = a.attributes.position, pb = b.attributes.position;
    const cnt = new Map(), edges = [];
    for (let k = 0; k < ia.length; k += 3) {
      for (const [i, j] of [[ia[k], ia[k + 1]], [ia[k + 1], ia[k + 2]], [ia[k + 2], ia[k]]]) {
        const key = i < j ? i * 1e7 + j : j * 1e7 + i;
        cnt.set(key, (cnt.get(key) || 0) + 1); edges.push([i, j, key]);
      }
    }
    const pos = [];
    const A = i => [pa.getX(i), pa.getY(i), pa.getZ(i)], B = i => [pb.getX(i), pb.getY(i), pb.getZ(i)];
    for (const [i, j, key] of edges) {
      if (cnt.get(key) !== 1) continue;
      if (skip && skip((pa.getX(i) + pa.getX(j)) / 2, (pa.getY(i) + pa.getY(j)) / 2, (pa.getZ(i) + pa.getZ(j)) / 2)) continue;
      pos.push(...A(i), ...A(j), ...B(j), ...A(i), ...B(j), ...B(i));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals(); return g;
  }

  /* ================= КУЗОВ ================= */
  // капот доходит до передней кромки и спускается по скруглению носа до самого верха фар и решётки (как на оригинале)
  const XH = 2.20, XB = 2.234;
  // ---- морда по фото 01: камера откалибрована по колёсам и номеру, точки контуров с фото перенесены
  // лучом на поверхность модели (sculpt/unproject.py). Контуры заданы таблицами по «периметру носа» P:
  // от оси машины по торцу наружу (P = a), через угол и дальше назад по боковине (растёт с XF − x)
  const perimP = (x, a) => a + (XF - x);
  const lerpT = (T, p) => {
    if (p <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (p <= T[i][0]) { const [p0, y0] = T[i - 1], [p1, y1] = T[i]; return y0 + (y1 - y0) * (p - p0) / (p1 - p0); }
    return T[T.length - 1][1];
  };
  // кромка капота: над решёткой почти ровная (~0.77–0.79), от наружного угла решётки косо вверх к углу,
  // дальше идёт по верху фары до конца шва «капот/крыло» (P_SEAM) — угол носа капот не накрывает
  const HOOD_E = [[0, 0.772], [0.11, 0.772], [0.25, 0.776], [0.35, 0.783], [0.545, 0.794], [0.738, 0.834], [0.821, 0.855], [0.947, 0.875], [1.079, 0.883], [1.14, 0.881]];
  const P_SEAM = 1.14;
  const hoodY = (x, a) => lerpT(HOOD_E, perimP(x, a));
  const inFront = (x, a) => x > 1.6 && perimP(x, a) < P_SEAM;
  // капот кончается по кромке (без выреза под фару — так фара читается чётче, вариант, понравившийся пользователю)
  const hoodKeep = (x, y, z) => { const a = Math.abs(z); return !inFront(x, a) || y >= hoodY(x, a); };
  const belowHood = (x, y, z, gap = 0.003) => { const a = Math.abs(z); return !inFront(x, a) || y <= hoodY(x, a) - gap; };
  // фара — крупная «капля» в углу носа: верх по кромке капота, внутренний конец острым носиком внизу
  // у решётки (P≈0.55, y≈0.70), низ — по верху бампера (~0.71–0.72), задний край на крыле косой
  const HL_T = [[0.553, 0.703], [0.584, 0.739], [0.621, 0.774], [0.676, 0.806], [0.738, 0.830], [0.821, 0.851], [0.947, 0.871], [1.079, 0.879], [1.14, 0.877], [1.26, 0.869], [1.285, 0.86]];
  const HL_B = [[0.553, 0.703], [0.60, 0.712], [0.75, 0.724], [0.91, 0.722], [1.04, 0.715], [1.10, 0.714], [1.148, 0.728], [1.21, 0.774], [1.265, 0.826], [1.285, 0.856]];
  // growTop — расширение по верху отдельно: верх фары лежит на пологом плече крыла, там 1 мм по высоте — это
  // почти сантиметр по поверхности (иначе окантовка сверху выходит толстой чёрной полосой)
  function hlBand(x, y, a, grow, growTop = grow) {
    const P = perimP(x, a);
    if (P < HL_T[0][0] - grow * 2 || P > HL_T[HL_T.length - 1][0] + grow * 2) return false;
    return y >= lerpT(HL_B, P) - grow && y <= lerpT(HL_T, P) + growTop;
  }
  // маска «краска везде, кроме фары» — в кузове вырезается отверстие точно по контуру
  const noHL = (x, y, z) => !hlBand(x, y, Math.abs(z), 0);
  // верх переднего бампера: на торце — BUMP_F, под фарой — по её низу, за фарой шов уходит вниз к арке колеса
  const bumpTop = (x, a) => {
    const P = perimP(x, a);
    if (P > 1.10) return 0.714 - 0.33 * (P - 1.10);
    return BUMP_F + (lerpT(HL_B, P) - BUMP_F) * sstep((P - 0.45) / 0.15);
  };
  // ниша в нижнем углу переднего бампера (место под противотуманку; у машины пользователя туманок нет — заглушка).
  // По фото: узкая, вытянута к центру и сужается к нему, снаружи — круглая часть под фару. P — по периметру носа
  const NY = 0.45, NP0 = 0.47, NPC = 0.78, NH0 = 0.013, NH1 = 0.034;
  const inNiche = (x, y, z, g = 0) => {
    if (x < XF - 0.25) return false;
    const P = perimP(x, Math.abs(z)), dy = y - NY, pa = NP0 + NH0;
    if ((P - NPC) ** 2 + dy * dy <= (NH1 + g) ** 2) return true;               // круглая часть
    if ((P - pa) ** 2 + dy * dy <= (NH0 + g) ** 2) return true;                // скруглённый внутренний конец
    if (P < pa || P > NPC) return false;
    return Math.abs(dy) <= NH0 + (NH1 - NH0) * (P - pa) / (NPC - pa) + g;
  };
  const HOOD_PIV = [0.93, Yt(0.93) + 0.02, 0], HOOD_ANG = 1.05;
  {
    // капот: наружная панель + изнанка — внутренняя штампованная рамка с бортом по краю, продольные/поперечные
    // усилители, войлочная шумоизоляция на пистонах, ответная часть замка и пятка под упор
    const skinG = patch(0.93, XF - 0.004, -0.24, 0.24, { ds: 0.004, mask: hoodKeep, snap: true });
    const innerG = inwardGeo(patch(0.95, XF - 0.03, -0.225, 0.225, { ds: 0.006, mask: hoodKeep, snap: true }), 0.024);
    const feltG = inwardGeo(patch(1.06, 1.90, -0.165, 0.165, { ds: 0.006 }), 0.034);
    const under = (x, t, h) => { const p = surfPt(x, t, 1); return [p.x, p.y - h, p.z]; };
    const ribs = [
      ...[-0.19, 0.19].map(t => tube([0.97, 1.2, 1.5, 1.8, 2.02].map(x => under(x, Math.abs(t), 0.032)).map(p => [p[0], p[1], Math.sign(t) * Math.abs(p[2])]), 0.012, M.paintIn, false, 24, 8)),
      tube([-0.2, -0.1, 0, 0.1, 0.2].map(t => { const p = under(1.98, Math.abs(t), 0.032); return [p[0], p[1], Math.sign(t) * Math.abs(p[2])]; }), 0.012, M.paintIn, false, 20, 8),
      tube([-0.2, -0.1, 0, 0.1, 0.2].map(t => { const p = under(0.99, Math.abs(t), 0.03); return [p[0], p[1], Math.sign(t) * Math.abs(p[2])]; }), 0.014, M.paintIn, false, 20, 8),
    ];
    const clips = [];
    for (const x of [1.15, 1.48, 1.80]) for (const t of [-0.12, 0, 0.12]) {
      const p = under(x, Math.abs(t), 0.036); clips.push(cyl(0.008, 0.004, M.black, 'y', p[0], p[1], Math.sign(t) * Math.abs(p[2]), 10));
    }
    const strk = under(2.06, 0, 0.03), pad = under(1.72, 0.13, 0.04);
    hinged('hood', [patchMesh(M.paint, skinG), mesh(innerG, M.paintIn), mesh(skirtGeo(skinG, inwardGeo(skinG, 0.022)), M.paintIn), mesh(feltG, M.felt),
      ...ribs, ...clips,
      cylBetween(strk, [strk[0], strk[1] - 0.04, strk[2]], 0.004, M.steel, 8),                        // скоба замка
      cyl(0.014, 0.006, M.rubber, 'y', pad[0], pad[1], -pad[2], 12)                                     // пятка упора
    ], HOOD_PIV, [0, 0, 1], HOOD_ANG, { body: true });
  }
  {
    // высота верха кузова на расстоянии a от оси (поиск t по ширине профиля)
    const topY = (x, a) => { let lo = 0, hi = 0.45; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (prof(x, m)[0] < a) lo = m; else hi = m; } return prof(x, lo)[1]; };
    // решётки забора воздуха в салон: ряды пластиковых ламелей по обе стороны от середины
    const slats = [];
    for (let a = 0.11; a < 0.56; a += 0.022) for (const s of [-1, 1]) {
      const y0 = topY(0.84, a), y1 = topY(0.90, a), b = box(0.062, 0.004, 0.009, M.plastic, 0.87, (y0 + y1) / 2 + 0.003, s * a, 0.0015);
      b.rotation.z = Math.atan2(y1 - y0, 0.06); slats.push(b);
    }
    part('cowl', grp(patchMesh(M.trim, patch(0.80, 0.93, -0.24, 0.24)), ...slats), mv([0.3, 1, 0], 0.3), { body: true });
  }
  {
    // решётка Lancer IX 2003–05 по фото: две половины с частыми вертикальными рёбрами, хромовая окантовка «корытом»
    // снизу и по внутреннему краю; между ними — «клюв» в цвет кузова с эмблемой (книзу шире).
    // Низ каждой половины косой: у клюва ниже всего (0.66), наружу поднимается и дугой уходит вверх к кромке капота
    const aIn = y => 0.124 - (y - 0.66) * 0.15;
    const gBot = a => 0.66 + 0.058 * Math.max(0, (a - 0.124) / 0.232) ** 2;
    const gTop = (x, a) => hoodY(x, a) - 0.006;
    // gt — запас сверху: хром только снизу и по внутреннему краю (П-образно), сверху — кромка капота
    const gMask = (g, gt = g) => (x, y, z) => { const a = Math.abs(z); return x > XF - 0.09 && y >= gBot(a) - g && y <= gTop(x, a) + gt && a >= aIn(y) - g; };
    const slatMask = (x, y, z) => {
      const a = Math.abs(z); if (!(x > XF - 0.09 && y >= gBot(a) + 0.008 && y <= gTop(x, a) - 0.006 && a >= aIn(y) + 0.008)) return false;
      const f = (a - 0.02) / 0.022; return Math.abs(f - Math.round(f)) < 0.17;
    };
    const over = (mask, off, ds = 0.003) => inwardGeo(patch(XH - 0.03, XF, -0.32, 0.32, { ds, dx: 0.004, noArch: true, snap: true, mask }), -off);
    // эмблема — три ромба, сходящиеся в центре (на клюве, по фото центр ~0.70 м)
    const rh = new THREE.Shape([[0, 0], [0.0135, 0.023], [0, 0.046], [-0.0135, 0.023]].map(([u, v]) => new THREE.Vector2(u, v)));
    const rhG = new THREE.ExtrudeGeometry(rh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 1 });
    const badge = onNoseAt(grp(...[0, 1, 2].map(i => { const m = mesh(rhG, M.chrome); m.rotation.z = i * 2 * PI / 3; return m; })), 0.705, 0, 1, 0.002, 0, 1);
    part('grille', grp(
      patchMesh(M.paint, patch(2.10, XF, -0.12, 0.12, { ds: 0.004, mask: (x, y, z) => y >= BUMP_F + 0.002 && belowHood(x, y, z) && noHL(x, y, z), snap: true })),
      mesh(over(gMask(0.009, 0), 0.0012), M.chrome),  // хромированная П-образная окантовка (как у европейской версии)
      mesh(over(gMask(0), 0.0018), M.hole),           // чёрный проём
      mesh(over(slatMask, 0.004, 0.0007), M.slat),    // вертикальные рёбра
      badge
    ), mv([1, 0.2, 0], 0.35), { body: true });
  }
  const FUEL_Y = surfPt(-1.52, 0.57, -1).y;
  for (const s of [-1, 1]) {
    const L = s < 0;
    const sideId = L ? 'l' : 'r';
    const neg = v => (typeof v === 'function' ? x => -v(x) : -v);
    const rng = (a, b) => (L ? [neg(b), neg(a)] : [a, b]);
    // крыло с повторителем поворота
    const rep = onBody(box(0.05, 0.018, 0.006, M.amber, 0, 0, 0, 0.004), 0.98, 0.55, s, 0.003);
    // крыло: от двери до носа, выше шва бампера (bumpTop); в нём отверстие под фару (noHL);
    // спереди сверху — полоса между кромкой капота и фарой/решёткой (угол носа, который капот не накрывает)
    const fenderMask = (x, y, z) => (x <= 1.45 || y >= bumpTop(x, Math.abs(z)) + 0.002) && noHL(x, y, z);
    part('fender-' + sideId, grp(
      patchMesh(M.paint, patch(0.80, 1.45, ...rng(0.24, 0.86), { ds: 0.006 }),
        patch(1.45, XF, ...rng(0.24, 0.86), { ds: 0.005, dx: 0.008, mask: fenderMask, snap: true }),
        patch(1.80, XF, ...rng(0.12, 0.24), { ds: 0.004, dx: 0.006, mask: (x, y, z) => belowHood(x, y, z) && fenderMask(x, y, z), snap: true })),
      rep
    ), mv([0, 0.15, s], 0.45), { body: true });
    // фара (контур hlBand выше): стекло заподлицо с кузовом, в краске под ним отверстие,
    // хромированный отражатель утоплен на 3.5 см — через стекло видна глубина, по краю тёмный зазор.
    // две части: торец носа (за кромкой капота) и клин по крылу строго ниже линии капота (t ≥ 0.25)
    const hlGeo = (grow, off) => inwardGeo(patch(1.70, XF, ...rng(0.0, 0.80), { ds: 0.004, dx: 0.004, noArch: true, snap: true,
      mask: (x, y, z) => hlBand(x, y, Math.abs(z), grow) }), -off);
    // детали внутри фары ставим по фото в метрах (ty — высота, ta — от оси), смотрят вперёд (чуть наружу), как настоящие
    // место задаётся как у контура фары: P — по периметру носа, ty — высота
    const inHL = (obj, ty, tp, depth) => {
      const o = onSurfAt(obj, (x, y, z) => (y - ty) ** 2 + (perimP(x, Math.abs(z)) - tp) ** 2, s, -depth, 1.70, XF, 0.0, 0.8);
      o.lookAt(o.position.clone().add(V(1, 0, s * 0.35))); return o;
    };
    // большая хромовая чаша (ближний/дальний свет): зеркальная «тарелка», хромовое кольцо-труба, тёмный центр с лампой
    const bowl = (ty, ta, r, depth) => {
      const ring = new THREE.CylinderGeometry(r * 0.62, r * 0.66, 0.03, 32, 1, true); ring.rotateX(PI / 2);
      return inHL(grp(
        cyl(r, 0.004, M.refl, 'z', 0, 0, -0.012, 36, r * 0.9),
        mesh(ring, M.chrome),
        cyl(r * 0.36, 0.014, M.dark, 'z', 0, 0, -0.004, 20),
        sphere(r * 0.2, M.bulb, 0, 0, 0.006)
      ), ty, ta, depth);
    };
    // круглый оранжевый поворотник у внутреннего конца фары (по фото — между чашей и решёткой)
    const turn = (ty, ta, r, depth) => inHL(grp(
      cyl(r * 1.35, 0.004, M.refl, 'z', 0, 0, -0.008, 28),
      sphere(r, M.amber, 0, 0, 0)
    ), ty, ta, depth);
    // три хромовые «жалюзи» в наружном углу фары (видны на обоих фото)
    const louvers = (ty, ta, depth) => inHL(grp(
      ...[0, 1, 2].map(i => box(0.05, 0.004, 0.004, M.chrome, 0, i * 0.011, 0, 0.0015))
    ), ty, ta, depth);
    const lensG = hlGeo(0.0, 0.001);
    // тёмная окантовка по контуру стекла (уплотнитель/зазор) — на фото фара читается именно по ней
    const rimMask = (x, y, z) => { const a = Math.abs(z); return hlBand(x, y, a, 0.006) && !hlBand(x, y, a, 0) && belowHood(x, y, z, 0.0005); };
    const rimG = inwardGeo(patch(1.70, XF, ...rng(0.0, 0.80), { ds: 0.002, dx: 0.003, noArch: true, snap: true, mask: rimMask }), -0.0012);
    const housG = towardGeo(lensG, V(1.90, 0.62, s * 0.45), 0.035);
    const hl = grp(
      mesh(lensG, M.lens),                                                  // стекло — заподлицо с кузовом
      mesh(rimG, M.black),                                                  // окантовка
      mesh(housG, M.housing),                                               // светлый отражатель утоплен на 3.5 см
      // стенка по контуру стекла до корпуса — фара глухая, сквозь неё не видно лампу и отсек;
      // стык двух частей стекла (торец и крыло) пропускаем — он внутри фары
      mesh(skirtGeo(lensG, housG, (x, y, z) => hlBand(x, y, Math.abs(z), -0.004)), M.housing),
      bowl(0.80, 0.93, 0.056, 0.03),                                        // большая чаша посередине
      turn(0.772, 0.785, 0.022, 0.022),                                     // поворотник ближе к решётке
      louvers(0.79, 1.17, 0.02)                                             // жалюзи в заднем конце фары
    );
    part('headlight-' + sideId, hl, mv([1, 0.25, s * 0.3], 0.4), { body: true });
    part('bulb-' + sideId, grp(sphere(0.016, M.bulb, 2.03, 0.80, s * 0.64), cyl(0.014, 0.05, M.dark, 'x', 1.99, 0.80, s * 0.64, 12), cyl(0.035, 0.03, M.rubber, 'x', 1.93, 0.80, s * 0.64)), mv([-1, 0.4, 0], 0.25));
    {
      // ниша в углу бампера без противотуманки: стенки и дно утоплены на 2 см, внутри — чёрная решётка-заглушка
      // с горизонтальными рёбрами, на месте фары — круглая заглушка с ободком
      const nPatch = (mask, ds) => patch(XF - 0.25, XF, ...rng(0.0, 1.0), { ds, dx: 0.004, noArch: true, snap: true, mask });
      const mouth = nPatch((x, y, z) => inNiche(x, y, z), 0.003), floor = inwardGeo(mouth, 0.02);
      const ribs = (x, y, z) => inNiche(x, y, z, -0.004) && Math.abs((y - NY) / 0.011 - Math.round((y - NY) / 0.011)) < 0.22;
      const rimC = (x, y, z) => { const d = Math.hypot(perimP(x, Math.abs(z)) - NPC, y - NY); return d <= NH1 - 0.003 && d >= NH1 - 0.009; };
      const discC = (x, y, z) => Math.hypot(perimP(x, Math.abs(z)) - NPC, y - NY) < NH1 - 0.009 && !ribs(x, y, z);
      part('fog-cover-' + sideId, grp(
        mesh(floor, M.hole),                                               // дно ниши
        mesh(skirtGeo(mouth, floor), M.black),                             // стенки ниши
        mesh(inwardGeo(nPatch(ribs, 0.0008), 0.007), M.slat),              // горизонтальные рёбра решётки
        mesh(inwardGeo(nPatch(rimC, 0.0008), 0.004), M.black),             // ободок круглой заглушки
        mesh(inwardGeo(nPatch(discC, 0.0015), 0.012), M.black)             // круглая заглушка под рёбрами
      ), mv([1, -0.3, 0], 0.3));
    }
    // двери: панель, стекло, ручка, молдинг, уплотнитель по линии окна
    const handle = (x, t = 0.535) => onBody(box(0.11, 0.025, 0.018, M.chrome, 0, 0, 0, 0.008), x, t, s, 0.006);
    // молдинги дверей у Elegance в цвет кузова (на фото чёрных нет)
    const molding = (x0, x1) => onBody(box(x1 - x0, 0.026, 0.007, M.paint, 0, 0, 0, 0.004), (x0 + x1) / 2, 0.68, s, 0.004);
    // дверь «в объёме»: наружная панель, внутренняя обивка в 7.5 см глубже, торец между ними (виден, когда дверь открыта),
    // рамка стекла; на обивке — подлокотник, ручка, карман, динамик, кнопки стеклоподъёмника
    const inPt = (x, t, d) => { const p = surfPt(x, t, s); p.z -= s * d; return p; };
    const doorBody = (skinG, glassG) => {
      const inner = inwardGeo(skinG, 0.075);
      return [mesh(inner, M.card), mesh(skirtGeo(skinG, inner), M.paint),
        mesh(skirtGeo(glassG, inwardGeo(glassG, 0.028)), M.trim)];          // рамка-уплотнитель по краю стекла
    };
    const cardBits = (x0, x1, front) => {
      const xm = (x0 + x1) / 2, L = x1 - x0, g = new THREE.Group();
      const put = (o, x, t, d) => { o.position.copy(inPt(x, t, d)); return o; };
      g.add(put(box(L * 0.92, 0.012, 0.018, M.black, 0, 0, 0, 0.004), xm, 0.515, 0.07));             // накладка по верху (подоконник)
      g.add(put(box(L * 0.70, 0.17, 0.008, M.cardHi, 0, 0, 0, 0.004), xm + L * 0.06, 0.60, 0.078));  // тканевая вставка
      g.add(put(box(L * 0.42, 0.045, 0.07, M.card, 0, 0, 0, 0.012), x0 + L * 0.36, 0.68, 0.1));      // подлокотник
      g.add(put(box(L * 0.18, 0.02, 0.03, M.black, 0, 0, 0, 0.006), x0 + L * 0.20, 0.655, 0.1));     // ручка-«чаша» в подлокотнике
      g.add(put(box(0.06, 0.022, 0.016, M.chrome, 0, 0, 0, 0.005), x1 - L * 0.18, 0.565, 0.083));    // ручка открывания
      g.add(put(box(L * 0.55, 0.07, 0.035, M.card, 0, 0, 0, 0.008), x0 + L * 0.40, 0.79, 0.095));    // карман
      const sp = cyl(front ? 0.075 : 0.06, 0.01, M.mesh, 'z', 0, 0, 0, 28);                          // решётка динамика
      g.add(put(sp, x1 - L * 0.24, 0.79, 0.078));
      if (front) g.add(put(grp(box(0.09, 0.012, 0.05, M.black, 0, 0, 0, 0.004),                    // кнопки стеклоподъёмников
        box(0.018, 0.008, 0.02, M.dark, -0.025, 0.008, 0, 0.002), box(0.018, 0.008, 0.02, M.dark, 0.005, 0.008, 0, 0.002)), x0 + L * 0.55, 0.655, 0.11));
      return g;
    };
    const fdSkin = patch(-0.346, 0.78, ...rng(0.50, 0.86), { ds: 0.005 }), fdGlass = patch(-0.31, 0.76, ...rng(GT, 0.50));
    const fd = [
      // щель между дверями ~5 мм, как на фото (раньше было 3 см — читалась толстой чёрной полосой)
      mesh(fdSkin, M.paint),
      mesh(fdGlass, M.glass),
      patchMesh(M.trim, patch(-0.346, 0.78, ...rng(0.495, 0.512), { inset: -0.003 })),
      handle(0.02), molding(-0.30, 0.74),
      ...doorBody(fdSkin, fdGlass),
    ];
    hinged('door-f' + sideId, fd, [0.78, 0.7, s * 0.84], [0, 1, 0], s * 1.05, { body: true });
    // обивка передней двери — отдельная деталь (её снимают), но на той же петле: открывается вместе с дверью
    hinged('trim-f' + sideId, [cardBits(-0.30, 0.74, true)], [0.78, 0.7, s * 0.84], [0, 1, 0], s * 1.05);
    const rdSkin = patch(-1.42, -0.351, ...rng(0.50, 0.86), { ds: 0.005, mask: (x, y) => x > xD(y), snap: true });
    const rdGlass = patch(-1.42, -0.38, ...rng(GT, 0.50), { mask: (x, y) => x > xR(y), snap: true });
    const rd = [
      // задняя кромка двери по фото косая: от пояса (x≈−1.37) вниз-вперёд к арке
      mesh(rdSkin, M.paint),
      // стекло до дуги вдоль стойки C; перегородка между опускным и неподвижным стеклом; чёрная рамка по дуге
      mesh(rdGlass, M.glass),
      ...doorBody(rdSkin, rdGlass), cardBits(-1.30, -0.40, false),
      patchMesh(M.trim,
        patch(-1.37, -0.351, ...rng(0.495, 0.512), { inset: -0.003 }),
        patch(-1.153, -1.137, ...rng(GT, 0.50), { inset: -0.002 }),
        patch(-1.42, -1.10, ...rng(x => GT(x) - 0.012, 0.512), { inset: -0.002, dx: 0.004, ds: 0.004, snap: true,
          mask: (x, y) => x >= xR(y) - 0.018 && x <= xR(y) + 0.004 })),
      handle(-0.86, 0.57), molding(-1.20, -0.40),
    ];
    hinged('door-r' + sideId, rd, [-0.36, 0.7, s * 0.84], [0, 1, 0], s * 1.05, { body: true });
    // заднее крыло доходит до кормы; фонарь — отдельная накладка поверх краски по контуру с фото
    // выше линии бампера (BUMP_R) — крыло, ниже — бампер; между ними зазор 4 мм
    const above = { mask: (x, y) => y >= BUMP_R, snap: true };   // край притянут к линии шва — без дыр и нахлёста
    part('quarter-' + sideId, patchMesh(M.paint, patch(-1.98, -1.77, ...rng(0.29, 0.50)),
      patch(-1.77, -1.10, ...rng(GT, 0.50), { mask: (x, y) => x < xR(y) - 0.015, snap: true }),
      // на левом — проём под лючком бензобака (чуть меньше самого лючка)
      patch(-1.98, -1.05, ...rng(0.50, 0.86), { ds: 0.005, snap: true,
        mask: (x, y) => x < xD(y) - 0.004 && !(L && Math.abs(x + 1.52) < 0.047 && Math.abs(y - FUEL_Y) < 0.047) }),
      patch(XR, -1.98, ...rng(0.24, 0.42), above), patch(XR, -2.10, ...rng(0.10, 0.24), above), patch(-1.98, -1.77, ...rng(0.24, 0.29)),
      patch(XR, -1.98, ...rng(0.42, 0.84), { ...above, ds: 0.005 })), mv([0, 0.1, s], 0.4), { body: true });
    {
      // фонарь Lancer IX 2003–05: горизонтальный клин на углу кормы, заходит на крыло острым носом;
      // внизу по всей длине — белая полоса заднего хода. Контур в мировых координатах (x — вдоль, y — высота, a — от оси)
      // по фото (калиброванная камера): низ фонаря ровный, сразу над швом бампера; верх на боковине
      // опускается к носу — клин с острым концом внизу; на торце внутренний край скошен (внизу ближе к номеру)
      const LB = BUMP_R + 0.013, WS = 0.042;                   // низ фонаря и высота белой полосы заднего хода
      const band = (x, y, a, part) => {                        // part: 0 — весь фонарь, 1 — красное стекло, 2 — белая полоса
        const inY = (yb, yt) => {
          const ws = Math.min(WS, 0.3 * (yt - yb));
          return part === 0 ? y >= yb && y <= yt : part === 1 ? y >= yb + ws && y <= yt : y >= yb && y < yb + ws;
        };
        // q — расстояние вдоль фонаря от угла кормы: < 0 на торце, > 0 на боковине (верх непрерывен через угол)
        const q = (x - XR) - Math.max(0, 0.72 - a);
        if (q > 0.27 || a < 0.42 + 0.17 * (y - LB) / 0.18) return false;
        return inY(LB, q >= 0 ? LB + 0.167 * (1 - Math.pow(q / 0.27, 1.4)) : 0.905 + 0.012 * Math.min(1, -q / 0.3));
      };
      const lamp = (pt, off) => inwardGeo(patch(XR, -1.96, ...rng(0.03, 0.74), { ds: 0.004, dx: 0.005, noArch: true, snap: true,
        mask: (x, y, z) => band(x, y, Math.abs(z), pt) }), -off);
      part('taillight-' + sideId, grp(
        mesh(lamp(1, 0.0035), M.tail),
        mesh(lamp(2, 0.004), M.plate),
        mesh(lamp(0, 0.0015), M.black)
      ), mv([-1, 0.2, s * 0.3], 0.35), { body: true });
    }
    {
      // зеркало по фото: гладкий корпус-«капля» в цвет кузова (к двери сужается), сзади плоское зеркало,
      // стоит на чёрной треугольной «косынке» в переднем углу окна
      const hg = new THREE.SphereGeometry(1, 36, 24), hp = hg.attributes.position;
      for (let i = 0; i < hp.count; i++) {
        let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
        const f = 0.62 + 0.38 * (z + 1) / 2;                 // наружный конец (z=+1) полный, у двери уже
        x = Math.max(x * 0.075 * f, -0.03);                   // сзади срез — под стекло
        y = y * 0.068 * f + 0.008 * (z + 1) / 2;              // наружный конец чуть выше
        hp.setXYZ(i, x, y, z * 0.112 * s);
      }
      hg.computeVertexNormals();
      const mh = mesh(hg, M.paint); mh.position.set(0.615, 1.045, s * 0.965);
      const gg = new THREE.CircleGeometry(1, 32); gg.scale(0.095, 0.055, 1); gg.rotateY(-PI / 2);   // эллипс, смотрит назад
      const mg = mesh(gg, M.refl); mg.position.set(0.584, 1.05, s * 0.975);
      const sail = new THREE.BufferGeometry();
      sail.setAttribute('position', new THREE.Float32BufferAttribute([0.56, 0.99, s * 0.855, 0.72, 0.99, s * 0.85, 0.56, 1.10, s * 0.835, 0.60, 1.03, s * 0.905, 0.68, 1.0, s * 0.90], 3));
      sail.setIndex([0, 1, 2, 0, 3, 1, 1, 4, 3, 2, 3, 0]); sail.computeVertexNormals();
      const mb = grp(mesh(sail, M.trim), box(0.06, 0.05, 0.07, M.trim, 0.615, 1.035, s * 0.895, 0.012));
      part('mirror-' + sideId, grp(mh, mg, mb), mv([0, 0.2, s], 0.3), { body: true });
    }
    // подкрылки
    const lg = new THREE.CylinderGeometry(0.385, 0.385, 0.26, 28, 1, true, PI - 1.95, 3.9);
    lg.rotateX(PI / 2);
    const lm = mesh(lg, M.black); lm.position.set(1.30, 0.31, s * 0.70);
    part('liner-f' + sideId, lm, mv([0, -0.25, s], 0.45));
    const lgr = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 28, 1, true, PI - 1.9, 3.8);
    lgr.rotateX(PI / 2);
    const lmr = mesh(lgr, M.black); lmr.position.set(-1.30, 0.31, s * 0.71);
    part('liner-r' + sideId, lmr, mv([0, -0.25, s], 0.45));
  }
  part('bumper-f', grp(
    // верх бампера: на торце — линия BUMP_F, под фарами — по их низу, за фарами шов уходит вниз к аркам
    patchMesh(M.paint,
      ...[[0.0, 0.86], [-0.86, 0.0]].map(([a, b]) => patch(1.45, XF, a, b, { ds: 0.005, dx: 0.008,
        mask: (x, y, z) => x > 1.45 && y < bumpTop(x, Math.abs(z)) - 0.002 && noHL(x, y, z) && !inNiche(x, y, z), snap: true })),
      patch(1.86, XF, 0.86, 1.14, { ds: 0.006 })),
    // нижний воздухозаборник — широкая чёрная щель внизу бампера с поперечиной (контур в метрах)
    mesh(inwardGeo(patch(2.08, XF, 0.78, 1.22, { ds: 0.003, dx: 0.004, noArch: true, snap: true,
      mask: (x, y, z) => x > XF - 0.07 && Math.abs(z) < 0.46 - (0.42 - y) * 0.6 && y >= 0.325 && y <= 0.42 }), -0.0015), M.hole),
    // в проёме — две поперечины и сотовая сетка (частые вертикальные перемычки)
    mesh(inwardGeo(patch(2.08, XF, 0.78, 1.22, { ds: 0.002, dx: 0.004, noArch: true, snap: true,
      mask: (x, y, z) => { const a = Math.abs(z); if (!(x > XF - 0.07 && a < 0.44 - (0.42 - y) * 0.6 && y >= 0.33 && y <= 0.415)) return false;
        return Math.abs(y - 0.372) <= 0.004 || Math.abs(y - 0.395) <= 0.003 || Math.abs(a / 0.03 - Math.round(a / 0.03)) < 0.1; } }), -0.004), M.slat),
    // номер — высоко на бампере, сразу под решёткой (как у европейской версии)
    box(0.008, 0.11, 0.52, M.plate, 2.247, 0.53, 0, 0.006),
    box(0.006, 0.12, 0.54, M.trim, 2.244, 0.53, 0, 0.006)
  ), mv([1, 0, 0], 0.5), { body: true });
  // задний бампер — объёмный, по всей ширине ниже линии BUMP_R, с катафотами по углам
  const belowR = { mask: (x, y) => y < BUMP_R, snap: true };
  part('bumper-r', grp(
    patchMesh(M.paint, patch(XR, -1.98, 0.42, 1.58, belowR), patch(XR, -1.98, -0.42, 0.42, belowR)),
    // катафоты — внизу на углах бампера (второй аргумент onBody — параметр сечения t, не высота)
    onBody(box(0.10, 0.022, 0.008, M.tail, 0, 0, 0, 0.004), XR + 0.02, 0.80, 1, 0.002),
    onBody(box(0.10, 0.022, 0.008, M.tail, 0, 0, 0, 0.004), XR + 0.02, 0.80, -1, 0.002)
  ), mv([-1, 0, 0], 0.5), { body: true });
  const nRT = x => -RT(x), nGT = x => -GT(x);
  part('windshield', patchMesh(M.glass, patch(0.0, 0.80, nRT, RT)), mv([0.5, 1, 0], 0.45), { body: true });
  // заднее стекло — только плоская часть; перегиб к стойке (C) — уже кузов в цвет (иначе на изгибе стекло давало белую и чёрную полосы)
  part('rear-window', patchMesh(M.glass, patch(-1.77, -1.32, -0.145, 0.145)), mv([-0.5, 1, 0], 0.45), { body: true });
  hinged('trunk-lid', [
    patchMesh(M.paint, patch(-2.10, -1.77, -0.24, 0.24), patch(-2.26, -2.10, -0.10, 0.10, { mask: (x, y) => y >= BUMP_R, snap: true })),
    // на утопленном торце крышки: хромовая планка над номером, номер, рамка
    box(0.012, 0.016, 0.56, M.chrome, -2.222, 0.884, 0, 0.006),
    box(0.008, 0.11, 0.52, M.plate, -2.229, 0.802, 0, 0.006),
    box(0.006, 0.125, 0.545, M.trim, -2.226, 0.802, 0, 0.006),
  ], [-1.77, Yt(-1.77) + 0.01, 0], [0, 0, 1], -1.15, { body: true });
  // лючок бензобака — на заднем левом крыле (по чертежу)
  {
    // лючок: скруглённый квадрат 11×11 см на петле по переднему краю, под ним — ниша с пробкой бензобака
    const rr = (w, h, r) => {
      const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
      sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r);
      sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
      sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh;
    };
    const lid = new THREE.ExtrudeGeometry(rr(0.11, 0.11, 0.022), { depth: 0.005, bevelEnabled: false }); lid.translate(0, 0, -0.002);
    const door = onBody(mesh(lid, M.paint), -1.52, 0.57, -1, 0.002);
    // локальная ось x лючка на левом борту смотрит назад — петля на переднем крае
    const pivot = door.position.clone().add(V(1, 0, 0).applyQuaternion(door.quaternion).multiplyScalar(-0.055));
    hinged('fuel-door', [door], pivot.toArray(), [0, 1, 0], -1.35, { body: true });
    // ниша и пробка (неподвижны, видны при открытом лючке)
    const cup = onBody(grp(
      cyl(0.05, 0.05, M.black, 'z', 0, 0, -0.025, 24),
      cyl(0.03, 0.02, M.black, 'z', 0, 0, -0.012, 20),
      box(0.04, 0.008, 0.012, M.black, 0, 0, -0.002, 0.003)
    ), -1.52, 0.57, -1, -0.004);
    part('fuel-cap', cup, mv([0, 0, -1], 0.1));
  }
  // упор капота: лежит вдоль верхней рамки радиатора в держателе; когда капот открыт — поднимается и упирается
  // в пятку на изнанке капота (точка пятки считается тем же поворотом, что и капот)
  const PROP = (() => {
    const pd = surfPt(1.72, 0.13, -1); pd.y -= 0.04;
    const c = Math.cos(HOOD_ANG), s = Math.sin(HOOD_ANG), rx = pd.x - HOOD_PIV[0], ry = pd.y - HOOD_PIV[1];
    const open = V(HOOD_PIV[0] + rx * c - ry * s, HOOD_PIV[1] + rx * s + ry * c, pd.z);
    const P0 = V(2.016, 0.848, pd.z), d1 = open.clone().sub(P0), L = d1.length(); d1.normalize();
    const d0 = V(0, 0, 1), axis = d0.clone().cross(d1).normalize();
    return { P0, L, axis, ang: Math.acos(d0.dot(d1)) };
  })();
  {
    const { P0, L } = PROP, e = [P0.x, P0.y, P0.z + L];
    hinged('hood-prop', [grp(
      cylBetween(P0.toArray(), e, 0.0045, M.steel, 10),
      cylBetween(e, [e[0], e[1] + 0.018, e[2] - 0.012], 0.0045, M.steel, 10),                       // загнутый конец
      cyl(0.0065, 0.018, M.yellow, 'z', P0.x, P0.y, P0.z + L * 0.55, 12),                             // жёлтая ручка
      sphere(0.008, M.black, P0.x, P0.y, P0.z)
    )], P0.toArray(), PROP.axis.toArray(), PROP.ang);
  }
  part('hood-latch', grp(
    box(0.05, 0.06, 0.10, M.steel, 2.02, 0.79, 0, 0.008),
    box(0.02, 0.01, 0.03, M.yellow, 2.042, 0.81, 0.06, 0.002),                                         // рычажок страховочного крюка
    tube([[2.02, 0.77, -0.03], [1.95, 0.75, -0.55], [1.30, 0.74, -0.72], [0.80, 0.70, -0.72], [0.55, 0.48, -0.70]], 0.004, M.hose, false, 40, 6),
    box(0.02, 0.022, 0.02, M.black, PROP.P0.x, PROP.P0.y - 0.004, PROP.P0.z, 0.004),                 // шарнир упора
    box(0.016, 0.02, 0.012, M.black, PROP.P0.x, PROP.P0.y - 0.004, PROP.P0.z + PROP.L * 0.8, 0.003)  // держатель упора
  ), mv([1, 0.4, 0], 0.25));

  // силовой кузов: крыша, стойки, пороги, пол, щит
  {
    const sh = [
      patch(-1.32, 0.0, nRT, RT),
      patch(-1.77, -1.32, 0.145, RT), patch(-1.77, -1.32, nRT, -0.145),
      patch(-1.77, 0.80, RT, GT), patch(-1.77, 0.80, nGT, nRT),
      patch(-0.92, 0.92, 0.86, 0.92), patch(-0.92, 0.92, -0.92, -0.86),
      patch(0.76, 0.80, 0.29, 0.86), patch(0.76, 0.80, -0.86, -0.29),
    ];
    const s = patchMesh(M.paint, ...sh);
    const pillars = patchMesh(M.trim,
      patch(-0.36, -0.31, GT, 0.50), patch(-0.36, -0.31, -0.50, nGT),
      // чёрная рамка по верху боковых окон (~2 см, как на фото); сзади кончается у дуги окна задней двери
      patch(-1.20, 0.80, x => GT(x) - 0.010, x => GT(x) + 0.006, { inset: -0.002, mask: (x, y) => x > xR(y) - 0.018, snap: true }),
      patch(-1.20, 0.80, x => -GT(x) - 0.006, x => -GT(x) + 0.010, { inset: -0.002, mask: (x, y) => x > xR(y) - 0.018, snap: true }));
    const floor = [
      box(1.26, 0.012, 1.50, M.shell, 0.13, 0.24, 0, 0),       // пол передний
      box(1.18, 0.13, 0.28, M.shell, 0.15, 0.305, 0, 0.01),     // тоннель
      box(0.62, 0.012, 1.50, M.shell, -0.80, 0.445, 0, 0),      // пол под задним сиденьем
      box(0.012, 0.21, 1.50, M.shell, -0.49, 0.34, 0, 0),       // ступень
      box(0.95, 0.012, 1.40, M.shell, -1.58, 0.42, 0, 0),       // пол багажника
      box(0.012, 0.62, 1.44, M.shell, 0.76, 0.62, 0, 0),        // моторный щит
      box(0.42, 0.012, 1.40, M.shell, -1.58, 1.07, 0, 0),       // полка (под удлинённым задним стеклом)
      box(0.05, 0.05, 1.30, M.shell, 2.05, 0.83, 0, 0.01),      // верхняя рамка радиатора
      box(0.05, 0.05, 1.30, M.shell, 2.05, 0.32, 0, 0.01),      // нижняя рамка
      box(1.2, 0.08, 0.06, M.shell, 1.55, 0.32, -0.60, 0.01),   // лонжероны
      box(1.2, 0.08, 0.06, M.shell, 1.55, 0.32, 0.60, 0.01),
    ];
    // моторный отсек: стаканы стоек, брызговики, верхние лонжероны, рамка радиатора, шумоизоляция щита
    const bay = [];
    for (const z of [-1, 1]) {
      bay.push(cyl(0.10, 0.22, M.paint, 'y', 1.22, 0.77, z * 0.60, 24));
      bay.push(cyl(0.125, 0.014, M.paint, 'y', 1.22, 0.885, z * 0.60, 28));
      bay.push(...[0, 2.1, 4.2].map(a => cyl(0.009, 0.02, M.steel, 'y', 1.22 + Math.cos(a) * 0.075, 0.898, z * (0.60 + Math.sin(a) * 0.075), 6)));
      bay.push(cyl(0.05, 0.025, M.rubber, 'y', 1.22, 0.904, z * 0.60, 20));
      // верхний лонжерон брызговика и сам брызговик идут ПОД линией капот/крыло (кузов к носу опускается —
      // прямой брус раньше протыкал крыло у фары)
      const seamY = x => prof(x, 0.24)[1];
      const rail = []; for (let x = 0.98; x <= 1.99; x += 0.05) rail.push([x, seamY(x) - 0.048, z * 0.70]);
      bay.push(tube(rail, 0.022, M.paint, false, 40, 10));
      {
        const pos = [], idx = [], xs = []; for (let x = 1.22; x <= 2.02; x += 0.05) xs.push(x);
        xs.forEach((x, i) => { pos.push(x, 0.70, z * 0.675, x, seamY(x) - 0.075, z * 0.675); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        bay.push(mesh(g, M.shell));
      }
      bay.push(box(0.05, 0.54, 0.06, M.paint, 2.05, 0.59, z * 0.62, 0.01));
    }
    bay.push(box(0.02, 0.40, 1.20, M.black, 0.775, 0.66, 0, 0.006));
    bay.push(box(0.14, 0.012, 1.40, M.paint, 0.84, 0.905, 0, 0.004));
    const floorP = floor.map(b => b);
    floorP[7].material = M.paint; floorP[8].material = M.paint;
    part('body-shell', grp(s, pillars, ...floorP, ...bay), null, { body: true });
  }

  // днище: штампованный пол (карта высот) — тоннель под выхлоп, подъём под задним сиденьем (над баком),
  // ниша запаски в полу багажника, переходы к порогам и колёсным нишам; снизу — лонжероны, поперечины,
  // отбортовки порогов, термоэкраны, подвесы выхлопа, хомуты бака, пробки дренажа
  {
    const W = x => interp(KW, x) - 0.115;
    const base = x => {
      let y = 0.222;
      if (x > 0.60) y += 0.08 * sstep((x - 0.60) / 0.16);                       // наклонный пол под педалями к щиту
      y += (0.425 - 0.222) * sstep((-0.45 - x) / 0.10);                          // подъём под задним сиденьем
      y -= 0.02 * sstep((-1.08 - x) / 0.07);                                     // пол багажника
      y += 0.05 * sstep((-2.10 - x) / 0.06);                                     // задняя панель
      return y;
    };
    const floorY = (x, z) => {
      const a = Math.abs(z), w = W(x);
      let y = base(x);
      if (x > -0.55) y += 0.138 * sstep((0.155 - a) / 0.05) * sstep((x + 0.55) / 0.08);   // тоннель
      if (x > -0.42 && x < 0.58) {                                               // поперечные выштамповки (рёбра жёсткости)
        for (const rx of [0.42, 0.16, -0.12]) y += 0.007 * Math.exp(-(((x - rx) / 0.025) ** 2)) * sstep((a - 0.2) / 0.03) * sstep((w - 0.1 - a) / 0.03);
      }
      const d = Math.hypot(x + 1.78, z);                                         // ниша запасного колеса
      if (d < 0.37) y = Math.min(y, 0.205 + (y - 0.205) * sstep((d - 0.31) / 0.06));
      if (x > -1.71 && x < -0.89) y += (0.70 - y) * sstep((a - 0.575) / 0.02);   // задние колёсные ниши
      return y + (interp(KZb, x) + 0.004 - y) * sstep((a - (w - 0.07)) / 0.07); // к порогу
    };
    const NX = 230, NZ = 90, x0 = -2.16, x1 = 0.76, pos = [], idx = [];
    for (let i = 0; i <= NX; i++) {
      const x = x0 + (x1 - x0) * i / NX, w = W(x);
      for (let j = 0; j <= NZ; j++) { const z = -w + 2 * w * j / NZ; pos.push(x, floorY(x, z), z); }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    // брус между двумя точками (сечение w×h, ребром вниз), для лонжеронов и поперечин
    const beam = (a, b, w, h, m = M.under) => {
      const A = V(...a), B = V(...b), o = box(A.distanceTo(B), h, w, m, 0, 0, 0, Math.min(0.008, h / 3));
      o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(1, 0, 0), B.clone().sub(A).normalize()); return o;
    };
    const ub = [mesh(fg, M.under)];
    for (const s of [-1, 1]) {
      // лонжероны пола: от моторного отсека под передним полом, через подъём — под пол багажника до задней панели
      ub.push(beam([1.0, 0.30, s * 0.60], [0.70, 0.205, s * 0.48], 0.065, 0.05), beam([0.70, 0.205, s * 0.48], [-0.42, 0.2, s * 0.47], 0.065, 0.045),
        beam([-0.42, 0.2, s * 0.47], [-0.62, 0.395, s * 0.52], 0.065, 0.045), beam([-0.62, 0.395, s * 0.52], [-2.10, 0.39, s * 0.52], 0.07, 0.045));
      // отбортовка порога (сварной фланец) и домкратные упоры
      ub.push(beam([0.90, interp(KZb, 0.9) - 0.008, s * (interp(KW, 0) - 0.105)], [-0.90, interp(KZb, -0.9) - 0.008, s * (interp(KW, 0) - 0.105)], 0.004, 0.022));
      for (const jx of [0.62, -0.72]) ub.push(box(0.10, 0.012, 0.03, M.steel, jx, interp(KZb, jx) - 0.016, s * (interp(KW, 0) - 0.105), 0.003));
      // хомуты бака
      ub.push(beam([-0.66 - 0.02 * s, 0.205, -0.48], [-0.66 - 0.02 * s, 0.205, 0.48], 0.03, 0.004, M.steel));
    }
    // поперечины: у подъёма пола и задняя (под панелью)
    ub.push(beam([-0.47, 0.25, -0.70], [-0.47, 0.25, 0.70], 0.07, 0.05), beam([-2.06, 0.40, -0.66], [-2.06, 0.40, 0.66], 0.06, 0.05));
    // термоэкраны над выхлопом: в тоннеле над катализатором/резонатором и над глушителем
    ub.push(beam([0.88, 0.352, 0], [-0.42, 0.352, 0], 0.22, 0.004, M.shieldAlu), beam([-1.64, 0.385, -0.50], [-2.08, 0.385, -0.50], 0.30, 0.004, M.shieldAlu));
    // резиновые подвесы выхлопа
    for (const [x, y0, y1, z] of [[0.15, 0.36, 0.30, 0.04], [-0.32, 0.36, 0.30, -0.04], [-0.95, 0.42, 0.285, -0.56], [-1.72, 0.40, 0.355, -0.38], [-2.02, 0.40, 0.355, -0.62]])
      ub.push(cylBetween([x, y0, z], [x, y1, z], 0.006, M.steel, 6), box(0.035, 0.022, 0.012, M.rubber, x, (y0 + y1) / 2, z, 0.004));
    // дренажные пробки
    for (const [x, z] of [[0.35, 0.32], [0.35, -0.32], [-0.20, 0.38], [-0.20, -0.38], [-1.35, 0.30], [-1.35, -0.30], [-1.78, 0]])
      ub.push(cyl(0.016, 0.006, M.rubber, 'y', x, floorY(x, z) - 0.003, z, 14));
    part('underbody', grp(...ub), null, { body: true });
  }

  /* ================= ДВИГАТЕЛЬ 4G18 ================= */
  const EX = 1.47, CRY = 0.48; // центр мотора по X и ось коленвала по Y
  const CYLZ = [0.005, 0.095, 0.185, 0.275];   // 4-й цилиндр у КПП … 1-й у ремня ГРМ
  // по фото владельца: свечи стоят наклонно со стороны впуска (сзади), колодцы выходят на задний уступ клапанной
  // крышки. PLD — ось колодца (вверх и назад), plugAt(z, s) — точка на оси, s от верха свечи (минус — вниз)
  const PLD = V(-0.355, 0.935, 0), plugAt = (z, s) => V(EX - 0.066, 0.905, z).addScaledVector(PLD, s).toArray();
  part('engine-block', grp(
    box(0.28, 0.36, 0.42, M.iron, EX, 0.57, 0.14, 0.02),
    ...[0.03, 0.12, 0.21, 0.30].map(z => box(0.30, 0.02, 0.012, M.iron, EX, 0.62, z, 0.004))
  ), mv([0, 1, 0], 0.6));
  part('cyl-head', box(0.26, 0.13, 0.42, M.alu, EX, 0.815, 0.14, 0.015), mv([0, 1, 0], 0.5));

  /* ---- внутренности мотора (полный разбор, по капремонту 4G18 из ролика) ---- */
  part('head-gasket', box(0.27, 0.004, 0.42, M.steel, EX, 0.752, 0.14, 0.001), mv([0, 1, 0], 0.4));
  part('head-bolts', grp(...[-0.10, 0.10].flatMap(dx => [-0.035, 0.05, 0.14, 0.23, 0.315].map(z => grp(
    cyl(0.006, 0.16, M.steel, 'y', EX + dx, 0.80, z, 8),
    cyl(0.011, 0.008, M.steel, 'y', EX + dx, 0.884, z, 6)
  )))), mv([0, 1, 0], 0.5));
  part('camshaft', grp(
    cyl(0.014, 0.44, M.steel, 'z', EX, 0.855, 0.14, 16),
    ...CYLZ.flatMap(z => [-0.016, 0.016].map(dz => { const l = cyl(0.021, 0.012, M.steel, 'z', EX, 0.86, z + dz, 12); l.scale.set(0.75, 1.15, 1); return l; }))
  ), mv([0, 1, 0], 0.55));
  part('rockers', grp(
    cyl(0.007, 0.42, M.steel, 'z', EX - 0.035, 0.878, 0.14, 10),
    cyl(0.007, 0.42, M.steel, 'z', EX + 0.035, 0.878, 0.14, 10),
    ...CYLZ.flatMap(z => [-1, 1].flatMap(sx => [-0.016, 0.016].map(dz => grp(
      box(0.05, 0.012, 0.014, M.iron, EX + sx * 0.03, 0.872, z + dz, 0.003),
      cyl(0.006, 0.014, M.copper, 'y', EX + sx * 0.05, 0.866, z + dz, 8)
    ))))
  ), mv([0, 1, 0], 0.45));
  part('valves', grp(...CYLZ.flatMap(z => [-1, 1].flatMap(sx => [-0.016, 0.016].map(dz => grp(
    cylBetween([EX + sx * 0.03, 0.765, z + dz], [EX + sx * 0.05, 0.858, z + dz], 0.0035, M.steel, 6),
    cyl(0.013, 0.003, M.steel, 'y', EX + sx * 0.03, 0.764, z + dz, 12),
    cyl(0.009, 0.034, M.yellow, 'y', EX + sx * 0.045, 0.835, z + dz, 8)
  ))))), mv([0, 1, 0], 0.4));
  part('plug-seals', grp(...CYLZ.map(z => ring(V(...plugAt(z, 0.026)), PLD, 0.0125, 0.003, M.rubber))), mv([-0.355, 0.935, 0], 0.25));
  // клапан вентиляции картера — сверху крышки у заднего края, перед катушкой 2-го цилиндра; шланг через верх назад к ресиверу
  part('pcv-hose', grp(
    cyl(0.01, 0.025, M.black, 'y', EX - 0.035, 0.968, 0.205, 10),
    tube([[EX - 0.035, 0.978, 0.205], [EX - 0.045, 0.998, 0.203], [EX - 0.10, 1.0, 0.195], [1.33, 0.985, 0.18], [1.25, 0.94, 0.16], [1.165, 0.90, 0.14]], 0.007, M.hose, false, 32, 6)
  ), mv([0, 1, 0], 0.2));
  // поршни: 1-й и 4-й в ВМТ, 2-й и 3-й внизу
  const PIN = CYLZ.map((z, i) => (i === 0 || i === 3 ? 1 : -1));
  part('pistons', grp(...CYLZ.map((z, i) => grp(
    cyl(0.038, 0.055, M.alu, 'y', EX, PIN[i] > 0 ? 0.69 : 0.605, z, 24),
    ...[0.012, 0.02].map(dy => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0382, 0.0015, 4, 28), M.steel); r.rotation.x = PI / 2; r.position.set(EX, (PIN[i] > 0 ? 0.69 : 0.605) + dy, z); return r; })
  ))), mv([0, 1, 0], 0.6));
  part('conrods', grp(...CYLZ.map((z, i) => grp(
    cylBetween([EX, PIN[i] > 0 ? 0.675 : 0.59, z], [EX, CRY + PIN[i] * 0.044, z], 0.009, M.steel, 10),
    cyl(0.025, 0.022, M.steel, 'z', EX, CRY + PIN[i] * 0.044, z, 18),
    cyl(0.0225, 0.023, M.copper, 'z', EX, CRY + PIN[i] * 0.044, z, 18)
  ))), mv([0, -1, 0], 0.45));
  part('crankshaft', grp(
    cyl(0.026, 0.46, M.iron, 'z', EX, CRY, 0.14, 18),
    ...CYLZ.map((z, i) => cyl(0.022, 0.026, M.steel, 'z', EX, CRY + PIN[i] * 0.044, z, 16)),
    ...CYLZ.flatMap((z, i) => [-0.02, 0.02].map(dz => box(0.075, 0.12, 0.013, M.iron, EX, CRY + PIN[i] * 0.015, z + dz, 0.01))),
    ...[-0.06, 0.05, 0.14, 0.23, 0.33].map(z => cyl(0.028, 0.012, M.copper, 'z', EX, CRY, z, 18))
  ), mv([0, -1, 0], 0.5));
  part('oil-pump', cyl(0.055, 0.02, M.alu, 'z', EX + 0.01, 0.46, 0.345, 24), mv([0, 0, 1], 0.3));
  part('oil-pickup', grp(
    tube([[EX, 0.40, 0.18], [EX + 0.02, 0.35, 0.16], [EX + 0.03, 0.318, 0.14]], 0.01, M.steel, false, 16, 8),
    cyl(0.04, 0.01, M.steel, 'y', EX + 0.03, 0.31, 0.14, 20)
  ), mv([0, -1, 0], 0.3));
  part('crank-plate', grp(
    cyl(0.05, 0.003, M.steel, 'z', EX, CRY, 0.359, 32),
    ...[0, 1.6, 3.2, 4.8].map(a => box(0.012, 0.012, 0.004, M.steel, EX + Math.cos(a) * 0.055, CRY + Math.sin(a) * 0.055, 0.359, 0.002))
  ), mv([0, 0, 1], 0.3));
  part('release-bearing', grp(
    cyl(0.03, 0.025, M.steel, 'z', EX, CRY, -0.165, 20),
    box(0.02, 0.12, 0.012, M.iron, EX - 0.05, CRY - 0.01, -0.172, 0.004)
  ), mv([0, 0, -1], 0.3));
  // по фото: клапанная крышка серебристая (литьё), крышка маслозаливной горловины чёрная спереди справа
  {
    // клапанная крышка: литая, со скосами по краям, продольными рёбрами, средней «дорожкой» со свечными колодцами,
    // 12 болтов по периметру с шайбами-уплотнителями, маслозаливная крышка с рифлением, клапан вентиляции картера
    // по фото владельца: верх гладкий с литой надписью MITSUBISHI, сзади (со стороны впуска) — уступ ниже верха,
    // на нём выходы свечных колодцев и лежат катушки; маслозаливная крышка у правого торца (ремень ГРМ)
    const vc = [
      box(0.20, 0.05, 0.40, M.alu, EX, 0.905, 0.14, 0.012),                            // нижний пояс, сзади — уступ
      box(0.135, 0.03, 0.37, M.alu, EX + 0.0175, 0.94, 0.14, 0.012),                   // верх со скосами
      box(0.21, 0.008, 0.41, M.dark, EX, 0.878, 0.14, 0.003),                          // прокладка-фланец
      ...CYLZ.map(z => cyl(0.0125, 0.002, M.hole, 'y', ...plugAt(z, 0.0265), 18)),     // свечные колодцы на уступе
      ...[-0.035, 0.065, 0.165, 0.265].map(z => bolt([EX + 0.09, 0.93, z], [0, 1, 0], 0.005)),
      ...[-0.075, 0.05, 0.14, 0.31].map(z => bolt([EX - 0.088, 0.93, z], [0, 1, 0], 0.005)),
      ...[0.14 - 0.19, 0.14 + 0.19].flatMap(z => [0.0, 0.06].map(dx => bolt([EX + dx, 0.928, z], [0, 1, 0], 0.005))),
      // маслозаливная крышка (чёрная, рифлёная) и резиновая втулка клапана вентиляции картера
      cyl(0.028, 0.02, M.black, 'y', EX + 0.02, 0.965, 0.29, 24),
      ...Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6; return box(0.004, 0.018, 0.006, M.black, EX + 0.02 + Math.cos(a) * 0.028, 0.965, 0.29 + Math.sin(a) * 0.028, 0.001); }),
      cyl(0.012, 0.012, M.rubber, 'y', EX - 0.035, 0.958, 0.205, 12),
      // стальные ушки-держатели жгута на передней кромке
      ...[0.03, 0.215].map(z => box(0.003, 0.03, 0.018, M.steel, EX + 0.087, 0.952, z, 0.001)),
    ];
    // литая надпись: штрихи букв (u — вдоль текста к КПП, v — вверх букв, к щиту) и три ромба перед ней
    {
      const GL = {
        M: [[0, 0, 0, 1], [0, 1, 0.3, 0.45], [0.3, 0.45, 0.6, 1], [0.6, 1, 0.6, 0]], I: [[0, 0, 0, 1]], T: [[0, 1, 0.6, 1], [0.3, 1, 0.3, 0]],
        S: [[0.6, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.6, 0.5], [0.6, 0.5, 0.6, 0], [0.6, 0, 0, 0]], U: [[0, 1, 0, 0], [0, 0, 0.6, 0], [0.6, 0, 0.6, 1]],
        B: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0.5, 1, 0.6, 0.82], [0.6, 0.82, 0.6, 0.62], [0.6, 0.62, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.6, 0.38], [0.6, 0.38, 0.6, 0.12], [0.6, 0.12, 0.5, 0], [0.5, 0, 0, 0]],
        H: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.5, 0.6, 0.5]]
      };
      const s = 0.016, z0 = 0.135, xb = EX + 0.026 + s / 2, y = 0.9558;
      const W = (u, v) => [xb - v * s, z0 - u * s];  // [x, z]
      let u = 0;
      for (const ch of 'MITSUBISHI') {
        for (const [u1, v1, u2, v2] of GL[ch]) {
          const [x1, za] = W(u + u1, v1), [x2, zb] = W(u + u2, v2), L = Math.hypot(x2 - x1, zb - za) + 0.0022;
          const o = box(0.0022, 0.0012, L, M.steel, (x1 + x2) / 2, y, (za + zb) / 2, 0); o.rotation.y = Math.atan2(x2 - x1, zb - za); vc.push(o);
        }
        u += ch === 'I' ? 0.45 : 0.95;
      }
      const [lx, lz] = W(-1.0, 0.5);
      for (const a of [PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3]) {
        const du = Math.cos(a), dv = Math.sin(a), g = new THREE.BoxGeometry(0.42 * s, 0.0012, 0.42 * s);
        g.rotateY(PI / 4); g.scale(0.58, 1, 1); g.rotateY(Math.atan2(-dv, -du));
        const o = mesh(g, M.steel); o.position.set(lx - dv * 0.3 * s, y, lz - du * 0.3 * s); vc.push(o);
      }
    }
    part('valve-cover', grp(...vc), mv([0, 1, 0], 0.3));
  }
  // свечи наклонно в колодцах со стороны впуска: резьба, шайба, шестигранник на 16, белый изолятор, контакт
  part('spark-plugs', grp(...CYLZ.map(z => grp(
    cylBetween(plugAt(z, -0.095), plugAt(z, -0.091), 0.002, M.steel, 6),
    cylBetween(plugAt(z, -0.091), plugAt(z, -0.062), 0.007, M.steel, 12),
    cylBetween(plugAt(z, -0.062), plugAt(z, -0.059), 0.0095, M.steel, 16),
    cylBetween(plugAt(z, -0.059), plugAt(z, -0.045), 0.0105, M.steel, 6),
    cylBetween(plugAt(z, -0.045), plugAt(z, -0.007), 0.0065, M.label, 14),
    cylBetween(plugAt(z, -0.007), plugAt(z, 0), 0.003, M.steel, 8)
  ))), mv([-0.355, 0.935, 0], 0.32));
  {
    // по фото владельца: две катушки лежат на заднем уступе клапанной крышки и сидят прямо на свечах
    // (на 2-м и 4-м цилиндрах); второй вывод каждой — высоковольтный провод к парной свече: от катушки 4-го —
    // длинный к 1-му вдоль задней стороны, в стальной пружине; от катушки 2-го — короткий к 3-му.
    // Разъёмы серые: у катушки 2-го смотрит к ремню ГРМ, у катушки 4-го — к КПП
    const CX = EX - 0.078;
    const coilAt = (zp, sg) => {
      const zc = zp + 0.01 * sg;
      return [
        box(0.042, 0.036, 0.07, M.black, CX, 0.953, zc, 0.006),
        box(0.034, 0.006, 0.06, M.black, CX, 0.973, zc, 0.002),
        box(0.032, 0.026, 0.018, M.conn, CX, 0.956, zc + sg * 0.044, 0.003),            // разъём
        box(0.012, 0.005, 0.01, M.black, CX, 0.97, zc + sg * 0.044, 0.001),              // защёлка
        cyl(0.008, 0.016, M.black, 'z', CX, 0.953, zc - sg * 0.043, 12),                  // вывод на парную свечу
        cylBetween(plugAt(zp, 0), plugAt(zp, 0.033), 0.0095, M.rubber, 14)               // наконечник катушки в колодце
      ];
    };
    // наконечник провода (серый) и сам провод
    const boot = z => [cylBetween(plugAt(z, 0), plugAt(z, 0.057), 0.0095, M.conn, 14), cylBetween(plugAt(z, 0.044), plugAt(z, 0.06), 0.0108, M.conn, 14)];
    const [z4, z3, z2, z1] = CYLZ;
    const shortLead = [[CX, 0.953, 0.144], [EX - 0.08, 0.958, 0.128], [EX - 0.085, 0.967, 0.108], [EX - 0.087, 0.965, 0.097], plugAt(z3, 0.062)];
    const longLead = [[CX, 0.953, 0.046], [EX - 0.084, 0.958, 0.062], [EX - 0.105, 0.968, 0.088], [EX - 0.117, 0.971, 0.13], [EX - 0.118, 0.971, 0.20],
      [EX - 0.11, 0.969, 0.25], [EX - 0.094, 0.966, 0.272], plugAt(z1, 0.062)];
    part('ignition', grp(
      ...coilAt(z2, 1), ...coilAt(z4, -1), ...boot(z1), ...boot(z3),
      tube(shortLead, 0.0038, M.hose, false, 24, 8), tube(longLead, 0.0038, M.hose, false, 48, 8),
      corr([[EX - 0.103, 0.968, 0.09], [EX - 0.117, 0.971, 0.13], [EX - 0.118, 0.971, 0.20], [EX - 0.111, 0.969, 0.248]], 0.0062, M.steel, 0.004)
    ), mv([0, 1, -0.2], 0.25));
  }
  // по фото carpod (4G18 в Lancer IX): литой алюминиевый впуск — четыре патрубка дугой от ГБЦ назад
  // к ресиверу вдоль щита, дроссель на левом торце ресивера, к нему шланг от корпуса фильтра
  part('intake-manifold', grp(
    cyl(0.062, 0.44, M.alu, 'z', 1.13, 0.84, 0.12, 28),
    cyl(0.068, 0.014, M.alu, 'z', 1.13, 0.84, 0.345, 28),
    cyl(0.068, 0.014, M.alu, 'z', 1.13, 0.84, -0.105, 28),
    box(0.03, 0.07, 0.40, M.alu, 1.343, 0.785, 0.14, 0.01),
    ...CYLZ.map(z => tube([[1.34, 0.785, z], [1.29, 0.80, z], [1.245, 0.87, z], [1.20, 0.918, z], [1.155, 0.912, z], [1.13, 0.875, z]], 0.026, M.alu, false, 28, 12)),
    ...[0.05, 0.14, 0.23].map(z => box(0.10, 0.012, 0.008, M.alu, 1.23, 0.905, z, 0.003))
  ), mv([-1, 0.6, 0], 0.35));
  part('throttle-body', grp(cyl(0.042, 0.075, M.alu, 'z', 1.13, 0.84, -0.145, 24), cyl(0.012, 0.03, M.steel, 'z', 1.13, 0.84, -0.19, 10)), mv([0, 0.6, -1], 0.25));
  /* ---- датчики системы управления (по схеме мануала 4G15 MPI, семейство 4G1) ---- */
  part('tps', box(0.03, 0.045, 0.026, M.sensor, 1.183, 0.84, -0.145, 0.006), mv([1, 0.3, 0], 0.2));
  part('iac', grp(cyl(0.016, 0.04, M.sensor, 'y', 1.115, 0.90, -0.14, 14), box(0.02, 0.015, 0.02, M.black, 1.115, 0.927, -0.14, 0.004)), mv([0, 1, 0], 0.2));
  part('map-sensor', grp(box(0.04, 0.025, 0.035, M.sensor, 1.095, 0.912, 0.05, 0.006), box(0.015, 0.02, 0.02, M.black, 1.075, 0.93, 0.05, 0.004)), mv([0, 1, 0], 0.2));
  part('ect-sensor', grp(cyl(0.01, 0.035, M.brass, 'z', 1.505, 0.775, -0.098, 12), box(0.022, 0.022, 0.022, M.sensor, 1.505, 0.775, -0.125, 0.004)), mv([0, 0.5, -1], 0.2));
  part('temp-gauge', grp(cyl(0.008, 0.03, M.brass, 'z', 1.545, 0.745, -0.096, 12), cyl(0.006, 0.012, M.steel, 'z', 1.545, 0.745, -0.118, 8)), mv([0.3, 0.3, -1], 0.2));
  part('cam-sensor', grp(cyl(0.016, 0.03, M.sensor, 'z', 1.47, 0.835, -0.083, 14), box(0.02, 0.02, 0.02, M.black, 1.47, 0.86, -0.09, 0.004)), mv([0, 0.4, -1], 0.2));
  part('crank-sensor', grp(box(0.022, 0.032, 0.022, M.sensor, 1.405, 0.445, 0.372, 0.005), tube([[1.405, 0.465, 0.375], [1.38, 0.55, 0.39], [1.36, 0.70, 0.40]], 0.003, M.hose, false, 16, 5)), mv([0, 0, 1], 0.25));
  part('knock-sensor', cyl(0.017, 0.016, M.sensor, 'x', 1.322, 0.53, 0.14, 16), mv([-1, 0, 0], 0.2));
  part('oil-pressure', grp(cyl(0.012, 0.035, M.steel, 'x', 1.625, 0.53, 0.0, 12), cyl(0.009, 0.015, M.black, 'x', 1.65, 0.53, 0.0, 10)), mv([1, 0, 0], 0.2));
  part('fuel-rail', grp(
    cyl(0.011, 0.36, M.steel, 'z', 1.33, 0.875, 0.14, 12),
    ...CYLZ.map(z => cyl(0.008, 0.045, M.dark, 'y', 1.335, 0.845, z, 10))
  ), mv([-0.5, 1, 0], 0.25));
  // по фото: корпус фильтра ближе к центру над КПП, у щита; спереди в него входит широкий воздухозаборник
  part('intake-duct', tube([[1.13, 0.84, -0.18], [1.15, 0.865, -0.225], [1.215, 0.885, -0.27], [1.285, 0.88, -0.30]], 0.036, M.hose, false, 32, 12), mv([0, 1, 0], 0.35));
  part('airbox', box(0.26, 0.09, 0.22, M.black, 1.40, 0.815, -0.37, 0.02), mv([0, 1, -0.3], 0.5));
  part('airbox-cover', grp(
    box(0.26, 0.07, 0.22, M.plastic, 1.40, 0.895, -0.37, 0.02),
    ...[-0.06, 0, 0.06].map(dz => box(0.23, 0.008, 0.012, M.plastic, 1.40, 0.933, -0.37 + dz, 0.003)),
    ...[[1.275, -0.30], [1.275, -0.44], [1.525, -0.30], [1.525, -0.44]].map(([x, z]) => box(0.012, 0.03, 0.02, M.steel, x, 0.86, z, 0.003))
  ), mv([0, 1, 0], 0.45));
  part('air-filter', grp(
    box(0.22, 0.03, 0.18, M.filter, 1.40, 0.862, -0.37, 0.005),
    ...Array.from({ length: 9 }, (_, i) => box(0.004, 0.032, 0.17, M.yellow, 1.30 + i * 0.025, 0.864, -0.37, 0.001))
  ), mv([0, 1, 0], 0.62));
  part('exhaust-manifold', grp(
    ...CYLZ.map(z => tube([[1.60, 0.80, z], [1.665, 0.765, z], [1.685, 0.66, (z + 0.14) / 2], [1.675, 0.57, 0.12]], 0.02, M.rust, false, 20, 8)),
    cyl(0.04, 0.08, M.rust, 'y', 1.675, 0.55, 0.12)
  ), mv([1, 0.4, 0], 0.3));
  {
    // щиток накрывает коллектор спереди и сверху (на фото труб не видно, только штампованный «крест»)
    const r1 = box(0.008, 0.02, 0.40, M.alu, 1.727, 0.71, 0.13, 0.004); r1.rotation.x = 0.55;
    const r2 = box(0.008, 0.02, 0.40, M.alu, 1.727, 0.71, 0.13, 0.004); r2.rotation.x = -0.55;
    const top = box(0.115, 0.01, 0.42, M.alu, 1.668, 0.832, 0.13, 0.004); top.rotation.z = -0.12;
    part('heat-shield', grp(box(0.012, 0.25, 0.42, M.alu, 1.72, 0.705, 0.13, 0.006), top, r1, r2), mv([1, 0.5, 0], 0.35));
  }
  part('o2-rear', grp(cyl(0.011, 0.05, M.steel, 'y', 0.95, 0.31, 0.03, 10), cyl(0.004, 0.12, M.hose, 'x', 0.88, 0.335, 0.03, 6)), mv([0, -1, 0], 0.18));
  part('o2-sensor', grp(cyl(0.011, 0.06, M.steel, 'y', 1.705, 0.60, 0.07, 10), cyl(0.004, 0.10, M.hose, 'y', 1.705, 0.67, 0.07, 6)), mv([1, 0.6, 0], 0.25));
  // пыльник: пластиковый щит от бампера до подрамника, перед приёмной трубой
  part('engine-guard', box(0.32, 0.01, 1.10, M.black, 1.90, 0.245, 0, 0.003), mv([0, -1, 0], 0.35));
  part('oil-pan', box(0.24, 0.10, 0.38, M.alu, 1.49, 0.34, 0.14, 0.02), mv([0, -1, 0], 0.3));
  part('oil-filter', cyl(0.04, 0.085, M.blue, 'x', 1.65, 0.45, 0.08), mv([1, -0.6, 0], 0.3));
  // по фото владельца: жёлтая ручка щупа «ENGINE» спереди у правого торца крышки (сторона ремня ГРМ)
  part('dipstick', grp(cyl(0.004, 0.42, M.steel, 'y', 1.60, 0.69, 0.315, 6), box(0.03, 0.02, 0.01, M.yellow, 1.60, 0.905, 0.315, 0.004)), mv([0, 1, 0], 0.35));
  part('timing-cover-upper', box(0.20, 0.17, 0.03, M.black, EX, 0.80, 0.385, 0.012), mv([0, 0.2, 1], 0.3));
  part('timing-cover-lower', box(0.22, 0.20, 0.03, M.black, EX, 0.60, 0.385, 0.012), mv([0, -0.2, 1], 0.3));
  part('timing-belt', grp(
    beltLoop([[EX, 0.82, 0.065], [EX, CRY, 0.04], [EX - 0.075, 0.66, 0.026]], 0.37, M.belt, 0.026),
    cyl(0.06, 0.026, M.steel, 'z', EX, 0.82, 0.37, 28),
    cyl(0.035, 0.026, M.steel, 'z', EX, CRY, 0.37),
    cyl(0.026, 0.024, M.alu, 'z', EX - 0.075, 0.66, 0.37)
  ), mv([0, 0, 1], 0.3));
  part('crank-pulley', grp(cyl(0.075, 0.035, M.iron, 'z', EX, CRY, 0.43, 32), cyl(0.012, 0.02, M.steel, 'z', EX, CRY, 0.455, 6)), mv([0, 0, 1], 0.3));
  part('pump-pulley', cyl(0.055, 0.02, M.steel, 'z', 1.57, 0.68, 0.43, 28), mv([0, 0, 1], 0.28));
  part('water-pump', grp(cyl(0.045, 0.06, M.alu, 'z', 1.57, 0.68, 0.36), cyl(0.012, 0.04, M.steel, 'z', 1.57, 0.68, 0.40, 8)), mv([0.3, 0, 1], 0.3));
  {
    // генератор: литой корпус с окнами охлаждения, крыльчатка за шкивом, ручьевой шкив, вывод «B+» под красным колпачком,
    // разъём, натяжная планка и болты крепления
    const AX = 1.67, AY = 0.585;
    const alt = [cyl(0.065, 0.11, M.alu, 'z', AX, AY, 0.30, 28),
      ...Array.from({ length: 14 }, (_, i) => { const a = i * 2 * PI / 14, o = box(0.012, 0.004, 0.06, M.dark, AX + Math.cos(a) * 0.064, AY + Math.sin(a) * 0.064, 0.30, 0.001); o.rotation.z = a; return o; }),
      cyl(0.058, 0.012, M.steel, 'z', AX, AY, 0.362, 20),                                 // крыльчатка
      ...Array.from({ length: 10 }, (_, i) => { const a = i * 2 * PI / 10, o = box(0.05, 0.004, 0.01, M.steel, AX + Math.cos(a) * 0.028, AY + Math.sin(a) * 0.028, 0.37, 0.001); o.rotation.z = a; return o; }),
      cyl(0.03, 0.028, M.steel, 'z', AX, AY, 0.43, 20),
      ...[-0.008, 0, 0.008].map(dz => ring(V(AX, AY, 0.43 + dz), V(0, 0, 1), 0.03, 0.0018, M.dark)),
      cyl(0.008, 0.012, M.steel, 'z', AX, AY, 0.448, 6),
      cyl(0.045, 0.02, M.dark, 'z', AX, AY, 0.236, 20),                                   // задняя крышка
      cyl(0.008, 0.02, M.red, 'z', AX - 0.02, AY + 0.02, 0.22, 10),                       // вывод B+
      box(0.025, 0.018, 0.02, M.conn, AX + 0.025, AY + 0.025, 0.228, 0.004),
      box(0.03, 0.012, 0.14, M.steel, AX - 0.06, AY + 0.055, 0.32, 0.003),                // натяжная планка
      ...[0.25, 0.37].map(z => bolt([AX - 0.06, AY + 0.062, z], [0, 1, 0], 0.005))];
    part('alternator', grp(...alt), mv([1, 0, 0.5], 0.35));
  }
  part('ps-pump', grp(cyl(0.045, 0.10, M.alu, 'z', 1.30, 0.66, 0.31), cyl(0.06, 0.02, M.steel, 'z', 1.30, 0.66, 0.43, 24)), mv([-0.3, 0.6, 1], 0.32));
  part('ac-compressor', grp(cyl(0.06, 0.16, M.alu, 'z', 1.67, 0.40, 0.30), cyl(0.055, 0.03, M.steel, 'z', 1.67, 0.40, 0.44, 24)), mv([1, -0.6, 0], 0.35));
  part('drive-belts', grp(
    beltLoop([[EX, CRY, 0.075], [1.67, 0.585, 0.03], [1.57, 0.68, 0.055]], 0.432, M.belt, 0.016),
    beltLoop([[EX, CRY, 0.07], [1.67, 0.40, 0.055], [1.30, 0.66, 0.06]], 0.448, M.belt, 0.016)
  ), mv([0, 0, 1], 0.3));
  // правая опора: чёрный штампованный кронштейн от ГБЦ к подушке на лонжероне
  part('mount-r', grp(
    box(0.09, 0.04, 0.20, M.dark, EX, 0.905, 0.50, 0.01),
    box(0.07, 0.09, 0.05, M.dark, EX, 0.87, 0.415, 0.01),
    cyl(0.05, 0.07, M.rubber, 'z', EX, 0.90, 0.63, 24),
    ...[-0.03, 0.03].map(dx => cyl(0.008, 0.012, M.steel, 'y', EX + dx, 0.93, 0.55, 6))
  ), mv([0, 1, 0.3], 0.3));
  part('mount-l', grp(box(0.12, 0.06, 0.12, M.steel, 1.40, 0.70, -0.48, 0.01), cyl(0.04, 0.05, M.rubber, 'z', 1.40, 0.70, -0.56)), mv([0, 0.3, -1], 0.3));
  part('starter', grp(cyl(0.045, 0.16, M.dark, 'z', 1.28, 0.47, -0.17), cyl(0.025, 0.12, M.steel, 'z', 1.28, 0.53, -0.16)), mv([-1, 0.3, 0], 0.3));
  part('thermostat', grp(cyl(0.035, 0.05, M.alu, 'z', 1.57, 0.68, -0.10), cyl(0.016, 0.05, M.alu, 'x', 1.62, 0.68, -0.10, 10)), mv([0.5, 0.6, -0.4], 0.3));

  /* ================= ОХЛАЖДЕНИЕ ================= */
  // радиатор: соты — частые горизонтальные трубки с пластинами, по бокам пластиковые бачки с рёбрами, кронштейны с подушками
  part('radiator', grp(
    box(0.022, 0.40, 1.04, M.dark, 1.99, 0.58, -0.02, 0.002),
    ...Array.from({ length: 34 }, (_, i) => box(0.026, 0.0035, 1.02, M.alu, 1.99, 0.39 + i * 0.0115, -0.02, 0)),
    box(0.04, 0.42, 0.05, M.black, 1.99, 0.58, -0.565, 0.01),
    box(0.04, 0.42, 0.05, M.black, 1.99, 0.58, 0.525, 0.01),
    ...[-0.565, 0.525].flatMap(z => [0.42, 0.50, 0.58, 0.66, 0.74].map(y => box(0.046, 0.006, 0.054, M.black, 1.99, y, z, 0.002))),
    ...[-0.4, 0.38].map(z => cyl(0.018, 0.02, M.rubber, 'y', 1.99, 0.795, z, 12)),
    cyl(0.01, 0.02, M.yellow, 'x', 2.012, 0.40, 0.50, 8)                                     // сливная пробка
  ), mv([0, 1, 0], 0.6));
  // два вентилятора в кожухе: кожух с кольцами, 7 лопастей с наклоном, моторы на стойках, разъёмы
  part('fans', grp(
    ...[-0.26, 0.24].map(z => {
      // кожух — пластина с круглым окном и отбортовкой; за ним (со стороны мотора) — лопасти, мотор на 4 стойках
      const sh = new THREE.Shape(), w = 0.22, hh = 0.17, r = 0.02;
      sh.moveTo(-w + r, -hh); sh.lineTo(w - r, -hh); sh.quadraticCurveTo(w, -hh, w, -hh + r); sh.lineTo(w, hh - r); sh.quadraticCurveTo(w, hh, w - r, hh);
      sh.lineTo(-w + r, hh); sh.quadraticCurveTo(-w, hh, -w, hh - r); sh.lineTo(-w, -hh + r); sh.quadraticCurveTo(-w, -hh, -w + r, -hh);
      const hole = new THREE.Path(); hole.absarc(0, 0, 0.152, 0, PI * 2, true); sh.holes.push(hole);
      const shG = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false, curveSegments: 40 }); shG.rotateY(PI / 2);
      const plate = mesh(shG, M.black); plate.position.set(1.957, 0.57, z);
      const lipG = new THREE.CylinderGeometry(0.154, 0.154, 0.03, 48, 1, true); lipG.rotateZ(-PI / 2);
      const lip = mesh(lipG, M.black); lip.position.set(1.945, 0.57, z);
      const g = grp(plate, lip,
        cyl(0.04, 0.06, M.dark, 'x', 1.905, 0.57, z, 16), cyl(0.032, 0.03, M.plastic, 'x', 1.935, 0.57, z, 16),
        box(0.025, 0.02, 0.025, M.conn, 1.895, 0.62, z + 0.03, 0.004));
      for (let i = 0; i < 7; i++) {
        const a = i * 2 * PI / 7, bl = box(0.004, 0.11, 0.05, M.plastic, 1.942, 0.57 + Math.sin(a) * 0.085, z + Math.cos(a) * 0.085, 0.002);
        bl.rotation.x = -a + PI / 2; bl.rotateY(0.45); g.add(bl);
      }
      for (const a of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) g.add(cylBetween([1.905, 0.57, z], [1.93, 0.57 + Math.sin(a) * 0.153, z + Math.cos(a) * 0.153], 0.004, M.black, 6));
      return g;
    })
  ), mv([0, 1, 0], 0.55));
  part('condenser', box(0.02, 0.38, 1.10, M.iron, 2.03, 0.58, -0.02, 0.003), mv([1, 0.3, 0], 0.4));
  part('coolant-tank', grp(
    box(0.054, 0.124, 0.084, M.tankClear, 1.925, 0.775, -0.615, 0.012),
    box(0.046, 0.07, 0.076, M.coolant, 1.925, 0.75, -0.615, 0.008),
    ...[0.80, 0.745].map(y => box(0.03, 0.0025, 0.0015, M.black, 1.925, y, -0.5745, 0)),          // FULL / LOW
    cyl(0.016, 0.015, M.black, 'y', 1.925, 0.842, -0.615, 12),
    tube([[1.925, 0.80, -0.575], [1.96, 0.82, -0.40], [1.985, 0.815, -0.23]], 0.005, M.hose, false, 16, 6)
  ), mv([0, 1, 0], 0.3));
  {
    const up = [[1.985, 0.775, -0.18], [1.80, 0.80, -0.15], [1.66, 0.80, -0.12], [1.56, 0.79, -0.09]];
    const lo = [[1.98, 0.40, -0.50], [1.82, 0.46, -0.40], [1.68, 0.62, -0.18], [1.60, 0.68, -0.11]];
    part('rad-hose-upper', grp(tube(up, 0.018, M.hose, false, 30, 10), clamps(up, 0.018, M.steel)), mv([0, 1, 0], 0.25));
    part('rad-hose-lower', grp(tube(lo, 0.018, M.hose, false, 30, 10), clamps(lo, 0.018, M.steel)), mv([0.5, -0.4, -0.5], 0.25));
  }
  part('washer-tank', grp(box(0.12, 0.20, 0.12, M.washer, 1.95, 0.50, 0.68, 0.02), cyl(0.018, 0.20, M.washer, 'y', 1.90, 0.68, 0.70, 10)), mv([0.3, -0.5, 1], 0.35));
  part('ps-reservoir', grp(cyl(0.045, 0.09, M.tank, 'y', 1.62, 0.825, 0.60, 24), cyl(0.03, 0.02, M.black, 'y', 1.62, 0.88, 0.60, 16)), mv([0, 1, 0], 0.25));

  /* ================= ТОРМОЗА (гидравлика) ================= */
  part('brake-booster', cyl(0.12, 0.14, M.black, 'x', 0.85, 0.76, -0.42, 32), mv([0.3, 0.5, -0.4], 0.35));
  // ГТЦ: литой корпус с фланцем к усилителю и двумя выходами (штуцеры с гайками трубок); сверху полупрозрачный
  // бачок — видно уровень жидкости между метками MAX/MIN, крышка с датчиком уровня и разъёмом
  part('master-cyl', grp(
    cyl(0.03, 0.16, M.alu, 'x', 1.0, 0.78, -0.42, 16),
    box(0.016, 0.085, 0.13, M.alu, 0.93, 0.78, -0.42, 0.006),
    ...[-0.05, 0.05].map(dz => cyl(0.009, 0.012, M.steel, 'x', 0.944, 0.78, -0.42 + dz, 6)),
    ...[0.97, 1.03].map(x => grp(cyl(0.012, 0.012, M.alu, 'z', x, 0.775, -0.452, 12), cyl(0.0075, 0.012, M.steel, 'z', x, 0.775, -0.462, 6))),
    box(0.03, 0.02, 0.05, M.alu, 1.0, 0.808, -0.42, 0.004),
    box(0.078, 0.066, 0.104, M.tankClear, 1.0, 0.85, -0.42, 0.012),
    box(0.07, 0.038, 0.096, M.brakeFluid, 1.0, 0.838, -0.42, 0.006),
    ...[0.866, 0.832].map(y => box(0.0015, 0.0025, 0.03, M.black, 1.0395, y, -0.44, 0)),
    cyl(0.026, 0.022, M.black, 'y', 1.0, 0.894, -0.415, 20),
    ...Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5; return box(0.004, 0.018, 0.006, M.black, 1.0 + Math.cos(a) * 0.026, 0.894, -0.415 + Math.sin(a) * 0.026, 0.001); }),
    box(0.016, 0.014, 0.02, M.conn, 1.0, 0.912, -0.415, 0.003),
    tube([[1.0, 0.918, -0.415], [1.02, 0.93, -0.46], [1.06, 0.90, -0.52]], 0.0025, M.wireK, false, 10, 5)
  ), mv([0.6, 0.6, 0], 0.3));

  /* ================= ЭЛЕКТРИКА ================= */
  part('battery', grp(
    box(0.17, 0.19, 0.25, M.battery, 1.78, 0.74, -0.55, 0.01),
    box(0.15, 0.012, 0.23, M.dark, 1.78, 0.838, -0.55, 0.004),
    box(0.002, 0.08, 0.16, M.blue, 1.866, 0.75, -0.55, 0.001),
    ...[-0.015, 0.015].flatMap(dx => [-0.6, -0.2, 0.2, 0.6].map(k => box(0.002, 0.15, 0.008, M.battery, 1.78 + dx * 6, 0.735, -0.55 + k * 0.12, 0.001))),  // рёбра по бокам
    ...Array.from({ length: 6 }, (_, i) => cyl(0.011, 0.006, M.dark, 'y', 1.815, 0.846, -0.63 + i * 0.032, 12)),            // пробки банок
    cyl(0.012, 0.02, M.red, 'y', 1.74, 0.85, -0.46, 10),
    cyl(0.012, 0.02, M.black, 'y', 1.74, 0.85, -0.64, 10),
    // клеммы с болтами и красная крышка «плюса»
    box(0.03, 0.016, 0.035, M.alu, 1.74, 0.862, -0.46, 0.004), box(0.03, 0.016, 0.035, M.alu, 1.74, 0.862, -0.64, 0.004),
    box(0.05, 0.03, 0.05, M.red, 1.74, 0.872, -0.455, 0.008),
    // прижимная планка с J-болтами
    box(0.03, 0.012, 0.27, M.steel, 1.80, 0.848, -0.55, 0.004),
    ...[-0.69, -0.41].map(z => cylBetween([1.80, 0.85, z], [1.80, 0.64, z], 0.004, M.steel, 8)),
    ...[-0.69, -0.41].map(z => cyl(0.008, 0.01, M.steel, 'y', 1.80, 0.86, z, 6)),
    box(0.19, 0.012, 0.27, M.black, 1.78, 0.64, -0.55, 0.004)
  ), mv([0, 1, 0], 0.5));
  {
    // блок предохранителей и реле под капотом (у левой опоры, рядом с АКБ). Раскладка — по руководству
    // (mitsubishiman.ru, «Монтажные блоки», седан с 05.2001, вид сверху, передок слева): ряд реле A-06X…A-10X
    // вдоль мотора, под ним мини-предохранители 1–10, ниже 11–18, плавкие вставки №1–5 по краям, реле
    // вентиляторов A-11X и колодки реле A-12X/A-13X. Каждый предохранитель, вставка и реле — отдельная деталь
    // fe-<номер> с подписью (таблица — L9DATA.fuses). Цвет = номинал: мини 7.5 А коричн., 10 красн., 15 син.,
    // 20 жёлт.; вставки 40 зелён., 50 красн., 60 жёлт.
    const FX = 1.52, FY = 0.865, FZ = -0.60, KX = 0.000422, KZ = 0.000372;
    const fb = [box(0.20, 0.07, 0.15, M.black, FX, FY - 0.035, FZ, 0.01), box(0.19, 0.004, 0.14, M.plastic, FX, FY - 0.004, FZ, 0.002)];
    const at = (ix, iy) => [FX + (550 - ix) * KX, FZ + (230 - iy) * KZ];   // рисунок 450×376: влево — к передку, вверх — к мотору
    const AMP = Object.fromEntries(FUSES.engine.map(([n, a]) => [String(n), a]));
    const FE = [
      ['A-06X', 420, 112, 56, 54], ['A-07X', 480, 112, 56, 54], ['A-08X', 541, 112, 56, 54], ['A-09X', 604, 112, 56, 54], ['A-10X', 666, 112, 56, 54],
      ['A-11X', 380, 355, 46, 56], ['A-12X', 582, 318, 290, 24], ['A-13X', 582, 383, 290, 24],
      ['L1', 368, 122, 26, 44], ['L2', 358, 278, 24, 22], ['L3', 393, 278, 24, 22], ['L4', 742, 168, 24, 22], ['L5', 742, 240, 24, 22],
      ...[[1, 430, 170], [2, 502, 170], [3, 527, 170], [4, 551, 170], [5, 576, 170], [6, 602, 170], [7, 628, 170], [8, 655, 170], [9, 680, 170], [10, 705, 170],
        [11, 445, 238], [12, 445, 265], [13, 528, 237], [14, 528, 265], [15, 598, 237], [16, 598, 265], [17, 672, 240], [18, 697, 240], [19, 755, 117]]
        .map(([n, ix, iy]) => [String(n), ix, iy, 10, 22])
    ];
    for (const [id, ix, iy, w, h] of FE) {
      const [x, z] = at(ix, iy), dx = w * KX * 0.88, dz = h * KZ * 0.88;
      if (id[0] === 'A') {
        if (!RUSED[id]) { part('fe-' + id, box(dx, 0.002, dz, M.hole, x, FY - 0.001, z, 0), mv([0, 1, 0], 0.05)); continue; }   // свободное место
        const hy = w > 100 ? 0.012 : 0.024;
        part('fe-' + id, grp(box(dx, hy, dz, M.black, x, FY - 0.002 + hy / 2, z, 0.002), box(dx * 0.5, 0.001, dz * 0.5, M.label, x, FY - 0.0015 + hy, z, 0)), mv([0, 1, 0], 0.12));
        continue;
      }
      const a = AMP[id], link = id[0] === 'L', hy = link ? 0.014 : 0.011;
      if (!a) { part('fe-' + id, box(dx, 0.002, dz, M.hole, x, FY - 0.001, z, 0), mv([0, 1, 0], 0.05)); continue; }   // пустое гнездо
      part('fe-' + id, grp(box(dx, hy, dz, link ? FUSE_CART[a] : FUSE_ATO[a], x, FY - 0.002 + hy / 2, z, 0.001),
        box(dx * 0.5, 0.0012, dz * 0.4, M.label, x, FY - 0.0015 + hy, z, 0)), mv([0, 1, 0], 0.12));
    }
    { const [x, z] = at(765, 320); fb.push(box(0.006, 0.006, 0.028, M.label, x, FY + 0.001, z, 0.001)); }                  // пинцет
    fb.push(box(0.03, 0.02, 0.03, M.steel, 1.43, FY - 0.01, FZ, 0.004));
    part('fusebox-engine', grp(...fb), mv([0, 1, 0], 0.3));
    // крышка на петле по наружному краю (к крылу); на обратной стороне — схема расположения
    const lid = grp(box(0.205, 0.03, 0.155, M.black, FX, FY + 0.015, FZ, 0.01), box(0.17, 0.002, 0.12, M.label, FX, FY + 0.0005, FZ, 0.001),
      ...[-0.07, 0.07].map(dx => box(0.02, 0.025, 0.008, M.black, FX + dx, FY + 0.002, FZ + 0.079, 0.002)));
    hinged('fusebox-engine-lid', [lid], [FX, FY + 0.005, FZ - 0.078], [1, 0, 0], -1.9);
  }
  // силовые провода: плюс — через блок вставок на клемме к стартеру и блоку, минус — на кузов и мотор
  part('battery-cables', grp(
    box(0.05, 0.03, 0.06, M.black, 1.74, 0.875, -0.43, 0.006),
    tube([[1.74, 0.87, -0.43], [1.66, 0.86, -0.40], [1.50, 0.70, -0.36], [1.36, 0.58, -0.25], [1.29, 0.53, -0.18]], 0.008, M.red, false, 40, 8),
    tube([[1.74, 0.87, -0.43], [1.70, 0.88, -0.52], [1.66, 0.87, -0.60]], 0.005, M.red, false, 16, 6),
    tube([[1.74, 0.865, -0.64], [1.80, 0.84, -0.70], [1.88, 0.70, -0.70], [1.92, 0.60, -0.66]], 0.007, M.hose, false, 24, 6),
    tube([[1.74, 0.865, -0.64], [1.62, 0.80, -0.50], [1.52, 0.66, -0.12], [1.50, 0.62, -0.08]], 0.005, M.hose, false, 24, 6)
  ), mv([0, 1, 0], 0.2));
  // жгут проводов двигателя: вдоль впускной стороны к форсункам, датчикам и через щит к ЭБУ
  // разъём: колодка, защёлка сверху и пара проводов из-под гофры (цвета — как в жгуте Mitsubishi)
  const plug = (p, dir, cols = [M.wireK, M.wireG], w = 0.018) => {
    const g = grp(box(0.014, 0.016, w, M.conn, 0, 0, 0, 0.003), box(0.006, 0.004, w * 0.5, M.black, 0, 0.009, 0, 0.001));
    g.position.set(...p); g.lookAt(V(...p).add(V(...dir))); g.rotateY(PI / 2); return g;
  };
  const wires = (pts, cols, r = 0.0022) => cols.map((m, i) => tube(pts.map(([x, y, z], k) => [x, y + (i - (cols.length - 1) / 2) * r * 2.1 * (k > 0 && k < pts.length - 1 ? 1 : 0.6), z]), r, m, false, Math.max(6, pts.length * 5), 5));
  {
    // жгут двигателя: основной ствол в гофре вдоль впускной стороны над форсунками, от проходки в щите к датчикам
    // слева; отводы в гофре потоньше, на концах — разъёмы, последние сантиметры — цветные провода
    const trunk = [[0.79, 0.80, 0.36], [0.95, 0.875, 0.325], [1.20, 0.935, 0.322], [1.295, 0.908, 0.25], [1.298, 0.908, 0.10], [1.298, 0.908, -0.06], [1.40, 0.884, -0.12], [1.50, 0.81, -0.135]];
    const h = [corr(trunk, 0.012, M.loom), ...[0.30, 0.04, -0.10].map(z => box(0.014, 0.028, 0.012, M.black, 1.296, 0.885, z, 0.003))];
    // форсунки: короткие отводы к разъёмам на корпусах форсунок
    for (const z of CYLZ) {
      h.push(...wires([[1.298, 0.902, z + 0.012], [1.31, 0.895, z + 0.008], [1.316, 0.872, z]], [M.wireK, M.wireR]));
      h.push(plug([1.318, 0.866, z], [1, 0, 0], null, 0.016));
    }
    const br = (pts, cols, end, dir, r = 0.0055) => {
      const k = pts.length - 1, cut = pts.slice(0, k);
      h.push(corr(cut, r, M.loom, 0.005), ...wires([cut[cut.length - 1], pts[k]], cols), plug(end, dir));
    };
    br([[1.298, 0.908, -0.06], [1.25, 0.89, -0.11], [1.222, 0.858, -0.14], [1.21, 0.848, -0.145]], [M.wireK, M.wireY, M.wireG], [1.207, 0.846, -0.145], [1, 0, 0]);      // ДПДЗ
    br([[1.298, 0.908, -0.03], [1.20, 0.95, -0.10], [1.13, 0.948, -0.135], [1.118, 0.94, -0.14]], [M.wireK, M.wireB], [1.115, 0.942, -0.14], [0, 1, 0]);              // РХХ
    br([[1.298, 0.908, 0.05], [1.22, 0.952, 0.05], [1.10, 0.95, 0.05], [1.08, 0.944, 0.05]], [M.wireK, M.wireG, M.wireW], [1.076, 0.944, 0.05], [0, 1, 0]);              // ДАД
    br([[1.40, 0.89, -0.12], [1.45, 0.88, -0.105], [1.465, 0.872, -0.095]], [M.wireK, M.wireW], [1.47, 0.874, -0.09], [0, 1, 0]);                                        // ДПРВ
    br([[1.50, 0.81, -0.135], [1.505, 0.80, -0.14], [1.505, 0.792, -0.14]], [M.wireG, M.wireY], [1.505, 0.79, -0.142], [0, 1, 0]);                                       // ДТОЖ
    br([[1.26, 0.92, 0.30], [1.30, 0.82, 0.38], [1.36, 0.62, 0.40], [1.39, 0.50, 0.39], [1.40, 0.47, 0.38]], [M.wireK, M.wireW], [1.404, 0.468, 0.376], [0, 1, 0]);     // ДПКВ
    br([[1.50, 0.81, -0.135], [1.40, 0.66, -0.10], [1.31, 0.58, 0.06], [1.312, 0.545, 0.125], [1.314, 0.535, 0.135]], [M.wireK, M.wireG], [1.312, 0.53, 0.14], [1, 0, 0]); // ДД
    br([[1.50, 0.81, -0.135], [1.56, 0.68, -0.08], [1.63, 0.565, -0.02], [1.662, 0.535, 0.0]], [M.wireY], [1.665, 0.53, 0.0], [1, 0, 0]);                                  // давление масла
    // датчик кислорода: разъём над щитком коллектора, от него «косичка» вниз мимо края щитка к датчику
    br([[1.50, 0.81, -0.135], [1.58, 0.862, -0.10], [1.64, 0.864, -0.09], [1.662, 0.862, -0.09]], [M.wireK, M.wireW, M.wireB, M.wireR], [1.67, 0.862, -0.09], [1, 0, 0]);
    h.push(tube([[1.678, 0.862, -0.09], [1.70, 0.82, -0.095], [1.705, 0.76, -0.088], [1.705, 0.745, 0.0], [1.705, 0.725, 0.07]], 0.003, M.hose, false, 24, 6));
    // провод «B+» генератора и колодка возбуждения — спереди мотора вниз и к блоку предохранителей
    h.push(tube([[1.65, 0.605, 0.205], [1.74, 0.56, 0.17], [1.74, 0.50, 0.0], [1.71, 0.50, -0.20], [1.64, 0.62, -0.45], [1.58, 0.75, -0.55], [1.56, 0.788, -0.58]], 0.0045, M.wireR, false, 48, 6));
    h.push(...wires([[1.695, 0.62, 0.225], [1.746, 0.566, 0.17], [1.748, 0.506, 0.0], [1.716, 0.506, -0.20], [1.646, 0.628, -0.45]], [M.wireW, M.wireG]));
    // отводы к разъёмам двух катушек зажигания на заднем уступе клапанной крышки
    for (const z of [0.239, -0.049]) {
      const cut = [[1.298, 0.908, z - 0.008], [1.32, 0.93, z - 0.002], [1.345, 0.948, z]];
      h.push(corr(cut, 0.005, M.loom, 0.005), ...wires([cut[2], [1.375, 0.956, z]], [M.wireK, M.wireB, M.wireW]));
    }
    part('engine-harness', grp(...h), mv([0, 1, 0], 0.25));
  }
  {
    // передний жгут: от блока предохранителей вперёд по брызговику и вдоль рамки радиатора к фарам, вентиляторам,
    // звуковому сигналу и насосу омывателя; держатели-клипсы на рамке
    const run = [[1.62, 0.835, -0.60], [1.80, 0.845, -0.625], [1.93, 0.84, -0.60], [2.006, 0.842, -0.45], [2.006, 0.842, 0.0], [2.006, 0.842, 0.45], [1.95, 0.835, 0.62]];
    const h = [corr(run, 0.008, M.loom), ...[-0.30, 0.0, 0.30].map(z => box(0.014, 0.018, 0.012, M.black, 2.006, 0.842, z, 0.003))];
    const br = (pts, cols, end, dir) => { const k = pts.length - 1; h.push(corr(pts.slice(0, k), 0.005, M.loom, 0.005), ...wires([pts[k - 1], pts[k]], cols), plug(end, dir, null, 0.022)); };
    for (const s of [-1, 1]) br([[1.93, 0.84, s * 0.60], [1.915, 0.83, s * 0.63], [1.905, 0.815, s * 0.64]], [M.wireR, M.wireW, M.wireK], [1.902, 0.80, s * 0.64], [1, 0, 0]);  // фары
    for (const z of [-0.23, 0.27]) br([[2.006, 0.842, z], [1.94, 0.81, z], [1.905, 0.72, z], [1.897, 0.645, z]], [M.wireB, M.wireK], [1.895, 0.632, z], [0, 1, 0]);    // вентиляторы
    br([[2.006, 0.842, -0.40], [2.05, 0.80, -0.42], [2.06, 0.60, -0.44], [2.064, 0.52, -0.39], [2.066, 0.505, -0.365]], [M.wireG, M.wireK], [2.066, 0.505, -0.36], [0, 1, 0]); // сигнал
    br([[1.95, 0.835, 0.60], [1.88, 0.66, 0.59], [1.90, 0.48, 0.59], [1.935, 0.44, 0.60], [1.95, 0.43, 0.607]], [M.wireB, M.wireK], [1.955, 0.428, 0.612], [0, 1, 0]);  // омыватель
    part('front-harness', grp(...h), mv([0.4, 1, 0], 0.22));
  }
  // перемычки массы (плетёные): КПП — кузов и ГБЦ — моторный щит
  part('ground-straps', grp(
    corr([[1.50, 0.615, -0.42], [1.53, 0.69, -0.58], [1.55, 0.75, -0.665]], 0.006, M.braid, 0.004),
    bolt([1.50, 0.615, -0.42], [0, 1, 0], 0.006), bolt([1.55, 0.752, -0.672], [0, 0, 1], 0.006),
    corr([[1.336, 0.86, 0.35], [1.20, 0.935, 0.395], [0.96, 0.92, 0.41], [0.792, 0.86, 0.41]], 0.006, M.braid, 0.004),
    bolt([1.338, 0.86, 0.35], [1, 0, 0], 0.006), bolt([0.787, 0.86, 0.41], [1, 0, 0], 0.006)
  ), mv([0, 1, 0], 0.2));
  part('vacuum-hose', tube([[1.12, 0.80, -0.02], [1.02, 0.84, -0.20], [0.94, 0.82, -0.36], [0.93, 0.78, -0.42]], 0.007, M.hose, false, 30, 8), mv([0, 1, 0], 0.18));
  part('throttle-cable', tube([[0.77, 0.66, -0.36], [0.95, 0.80, -0.38], [1.10, 0.86, -0.28], [1.20, 0.84, -0.16], [1.20, 0.80, -0.13]], 0.004, M.black, false, 40, 6), mv([0, 1, 0], 0.18));
  part('ps-hoses', grp(
    tube([[1.62, 0.78, 0.60], [1.52, 0.74, 0.50], [1.40, 0.70, 0.40], [1.32, 0.68, 0.36]], 0.011, M.hose, false, 24, 8),
    tube([[1.30, 0.62, 0.30], [1.20, 0.50, 0.22], [1.15, 0.45, -0.05], [1.12, 0.45, -0.25]], 0.008, M.steel, false, 30, 8),
    tube([[1.12, 0.43, -0.28], [1.10, 0.48, 0.10], [1.30, 0.62, 0.52], [1.58, 0.80, 0.60]], 0.008, M.hose, false, 30, 8)
  ), mv([0, 1, 0.3], 0.2));
  part('ac-lines', grp(
    tube([[1.67, 0.44, 0.22], [1.80, 0.42, 0.40], [1.95, 0.45, 0.52], [2.03, 0.50, 0.52]], 0.008, M.alu, false, 30, 8),
    tube([[1.67, 0.44, 0.20], [1.50, 0.70, 0.46], [1.10, 0.82, 0.48], [0.78, 0.72, 0.40]], 0.01, M.alu, false, 40, 8),
    tube([[2.03, 0.70, 0.50], [1.95, 0.84, 0.56], [1.40, 0.86, 0.62], [0.78, 0.74, 0.44]], 0.006, M.alu, false, 40, 8)
  ), mv([0, 1, 0], 0.2));
  // воздухозаборник от рамки радиатора к корпусу фильтра (над АКБ)
  {
    const duct = tube([[2.0, 0.80, -0.33], [1.85, 0.862, -0.335], [1.66, 0.868, -0.35], [1.535, 0.858, -0.36]], 0.036, M.black, false, 30, 12);
    duct.scale.set(1, 0.8, 1.6); duct.position.set(0, 0.17, 0.205);
    part('air-intake', grp(duct, box(0.06, 0.09, 0.16, M.black, 2.02, 0.82, -0.33, 0.012)), mv([0.4, 1, 0], 0.3));
  }
  {
    const h1 = [[0.76, 0.64, 0.06], [1.0, 0.62, 0.10], [1.20, 0.60, -0.02], [1.33, 0.62, -0.07]];
    const h2 = [[0.76, 0.58, 0.10], [1.0, 0.56, 0.14], [1.22, 0.55, 0.0], [1.33, 0.56, -0.06]];
    part('heater-hoses', grp(tube(h1, 0.012, M.hose, false, 30, 8), tube(h2, 0.012, M.hose, false, 30, 8), clamps(h1, 0.012, M.steel), clamps(h2, 0.012, M.steel)), mv([0, 1, 0], 0.2));
  }
  part('radiator-cap', grp(cyl(0.024, 0.018, M.yellow, 'y', 1.99, 0.81, -0.21, 20), cyl(0.018, 0.03, M.alu, 'y', 1.99, 0.79, -0.21, 16)), mv([0, 1, 0], 0.2));
  part('ecu', box(0.03, 0.15, 0.18, M.alu, 0.565, 0.70, 0.40, 0.006), mv([-1, -0.3, 0], 0.32));
  {
    // монтажный блок в салоне: под панелью слева от рулевой колонки, лицом к ногам водителя; крышка на петле снизу.
    // Раскладка — по руководству (mitsubishiman.ru, «Монтажные блоки»): реле R1–R5 столбцом слева, R6–R8 рядом
    // сверху, сетка 3×6 универсальных предохранителей 1–18, справа крупные 19 и 20 и отдельная группа
    // специальных 20–23 (s20…s23); сверху и снизу — колодки жгутов, сзади — блок ETACS.
    // Каждый предохранитель и реле — отдельная деталь fc-<номер> с подписью
    const CX = 0.455, CY = 0.585, CZ = -0.60, SCc = 0.000333;
    const cb = [box(0.04, 0.15, 0.12, M.plastic, CX + 0.02, CY, CZ, 0.008), box(0.004, 0.14, 0.11, M.dark, CX, CY, CZ, 0.002)];
    const atC = (px, py) => [CY + (210 - py) * SCc, CZ + (px - 135) * SCc];   // схема 270×420: верх — вверх, правый край — к рулю
    const AMPc = Object.fromEntries(FUSES.cabin.map(([n, a]) => [String(n), a]));
    const FC = [
      ...['C-221', 'C-220', 'C-219', 'C-216', 'C-217'].map((n, k) => [n, 41, 193 + k * 42, 40, 38]), ['C-222', 88, 205, 36, 52], ['C-214', 136, 205, 36, 52], ['C-213', 186, 205, 36, 52],
      ...Array.from({ length: 18 }, (_, i) => [String(i + 1), [84, 101, 117, 134, 150, 167][i % 6], [257, 296, 336][Math.floor(i / 6)], 12, 26]),
      ['19', 194, 269, 16, 52], ['20', 194, 332, 16, 52], ['s21', 231, 266, 16, 52], ['s20', 253, 266, 16, 52], ['s23', 231, 329, 16, 52], ['s22', 253, 329, 16, 52]
    ];
    for (const [id, px, py, w, h] of FC) {
      const [y, z] = atC(px, py), dy = h * SCc * 0.86, dz = w * SCc * 0.86;
      if (id[0] === 'C' && !RUSED[id]) { part('fc-' + id, box(0.002, dy, dz, M.hole, CX - 0.0025, y, z, 0), mv([-1, 0, 0], 0.05)); continue; }
      if (id[0] === 'C') { part('fc-' + id, grp(box(0.018, dy, dz, M.black, CX - 0.011, y, z, 0.002), box(0.001, dy * 0.5, dz * 0.6, M.label, CX - 0.0205, y, z, 0)), mv([-1, 0, 0], 0.1)); continue; }
      const a = AMPc[id];
      part('fc-' + id, a ? box(0.009, dy, dz, FUSE_ATO[a], CX - 0.0065, y, z, 0.001) : box(0.002, dy, dz, M.hole, CX - 0.0025, y, z, 0), mv([-1, 0, 0], 0.1));
    }
    // колодки жгутов сверху и снизу блока
    for (const [px, py, w, h] of [[55, 28, 88, 45], [150, 25, 75, 40], [40, 92, 30, 40], [110, 92, 80, 35], [170, 92, 40, 40], [110, 148, 185, 55], [140, 400, 110, 35], [70, 395, 30, 28]]) {
      const [y, z] = atC(px, py); cb.push(box(0.008, h * SCc * 0.9, w * SCc * 0.9, M.black, CX - 0.004, y, z, 0.002));
    }
    cb.push(...[0.035, 0.0, -0.035].map(dz => tube([[CX + 0.04, CY - 0.07, CZ + dz], [CX + 0.06, CY - 0.11, CZ + dz * 1.4], [CX + 0.10, CY - 0.16, CZ + dz * 2]], 0.006, M.loom, false, 12, 6)));
    part('fusebox-cabin', grp(...cb), mv([-1, 0, 0], 0.25));
    const cover = grp(box(0.012, 0.16, 0.13, M.dash, CX - 0.012, CY, CZ, 0.006), box(0.002, 0.12, 0.1, M.label, CX - 0.0055, CY, CZ, 0.001),
      box(0.008, 0.012, 0.05, M.dash, CX - 0.02, CY + 0.075, CZ, 0.003));
    hinged('fusebox-cabin-cover', [cover], [CX - 0.012, CY - 0.08, CZ], [0, 0, 1], 1.7);
  }

  /* ================= ТРАНСМИССИЯ ================= */
  part('gearbox', grp(
    cyl(0.19, 0.13, M.alu, 'z', EX, CRY, -0.135, 32, 0.15),
    box(0.30, 0.28, 0.26, M.alu, 1.42, 0.47, -0.32, 0.04),
    cyl(0.10, 0.24, M.alu, 'z', 1.32, 0.38, -0.30, 24),
    box(0.06, 0.06, 0.06, M.dark, 1.40, 0.635, -0.34, 0.01)
  ), mv([0, -0.6, -1], 0.5));
  part('clutch', grp(
    cyl(0.105, 0.035, M.steel, 'z', EX, CRY, -0.115, 32),
    cyl(0.10, 0.01, M.copper, 'z', EX, CRY, -0.093, 32)
  ), mv([0, 0, -1], 0.3));
  part('flywheel', grp(cyl(0.14, 0.02, M.iron, 'z', EX, CRY, -0.078, 40), new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 6, 48), M.steel)), mv([0, 0, -1], 0.22));
  parts['flywheel'].children[1].position.set(EX, CRY, -0.078);
  for (const s of [-1, 1]) {
    const id = s < 0 ? 'driveshaft-l' : 'driveshaft-r';
    const inner = s < 0 ? [1.32, 0.38, -0.43] : [1.315, 0.38, -0.17];
    const outer = [1.30, 0.31, s * 0.62];
    part(id, grp(
      cylBetween(inner, outer, 0.013, M.steel),
      cylBetween(inner, [inner[0], inner[1], inner[2] + s * 0.07], 0.042, M.rubber, 14, 0.028),
      cylBetween([outer[0], outer[1] + 0.004, outer[2] - s * 0.08], outer, 0.026, M.rubber, 14, 0.042)
    ), mv([0, -0.3, s], 0.3));
  }
  // рычаг МКПП-5: кожаный чехол гармошкой в серебристой рамке, рукоятка-«шар» со схемой передач сверху;
  // снизу — тросы выбора и включения передач к коробке
  const knob = sphere(0.026, M.leather, 0.165, 0.607, 0); knob.scale.set(1, 0.86, 1.05);
  part('shifter', grp(
    cylBetween([0.19, 0.44, 0], [0.168, 0.59, 0], 0.008, M.steel),
    knob, cyl(0.016, 0.002, M.label, 'y', 0.165, 0.629, 0, 20),
    cyl(0.017, 0.07, M.leather, 'y', 0.176, 0.505, 0, 18, 0.048),
    ...[[0.478, 0.046], [0.498, 0.038], [0.518, 0.029]].map(([y, r]) => ring(V(0.177, y, 0), V(0, 1, 0), r, 0.0045, M.leather)),
    box(0.11, 0.012, 0.105, M.silver, 0.18, 0.466, 0, 0.004),
    box(0.10, 0.04, 0.08, M.dark, 0.20, 0.43, 0, 0.01),
    tube([[0.22, 0.42, 0.02], [0.60, 0.40, 0.04], [0.90, 0.48, -0.10], [1.25, 0.62, -0.30], [1.38, 0.66, -0.34]], 0.006, M.hose, false, 40, 6),
    tube([[0.22, 0.42, -0.02], [0.60, 0.39, 0.0], [0.90, 0.47, -0.14], [1.25, 0.61, -0.32], [1.42, 0.66, -0.34]], 0.006, M.hose, false, 40, 6)
  ), mv([0, 1, 0], 0.25));

  /* ================= ПЕРЕДНЯЯ ПОДВЕСКА ================= */
  part('subframe-f', grp(
    cylBetween([1.65, 0.27, -0.55], [1.65, 0.27, 0.55], 0.025, M.iron, 10),
    cylBetween([1.05, 0.29, -0.50], [1.05, 0.29, 0.50], 0.03, M.iron, 10),
    cylBetween([1.65, 0.27, -0.55], [1.05, 0.29, -0.50], 0.025, M.iron, 10),
    cylBetween([1.65, 0.27, 0.55], [1.05, 0.29, 0.50], 0.025, M.iron, 10)
  ), mv([0, -1, 0], 0.3));
  part('stab-f', tube([[1.22, 0.36, -0.56], [1.10, 0.34, -0.45], [1.08, 0.34, 0], [1.10, 0.34, 0.45], [1.22, 0.36, 0.56]], 0.011, M.dark, false, 40, 8), mv([0, -1, 0], 0.25));
  part('steering-rack', grp(
    cyl(0.028, 0.56, M.alu, 'z', 1.12, 0.40, 0),
    cyl(0.036, 0.07, M.rubber, 'z', 1.12, 0.40, -0.31, 12, 0.02),
    cyl(0.036, 0.07, M.rubber, 'z', 1.12, 0.40, 0.31, 12, 0.02),
    cylBetween([1.12, 0.40, -0.34], [1.155, 0.355, -0.52], 0.011, M.steel),
    cylBetween([1.12, 0.40, 0.34], [1.155, 0.355, 0.52], 0.011, M.steel),
    cyl(0.03, 0.08, M.alu, 'y', 1.12, 0.44, -0.30)
  ), mv([-0.4, -1, 0], 0.3));
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'l' : 'r';
    part('tie-rod-end-' + sd, grp(cylBetween([1.155, 0.355, s * 0.52], [1.17, 0.34, s * 0.60], 0.012, M.dark), sphere(0.02, M.dark, 1.17, 0.34, s * 0.60)), mv([-0.5, -0.3, s], 0.22));
    part('stab-link-f' + sd, grp(cylBetween([1.22, 0.36, s * 0.56], [1.25, 0.52, s * 0.60], 0.007, M.steel), sphere(0.014, M.dark, 1.22, 0.36, s * 0.56), sphere(0.014, M.dark, 1.25, 0.52, s * 0.60)), mv([-0.4, 0, s], 0.22));
    part('wheel-cyl-r' + sd, cyl(0.012, 0.06, M.steel, 'x', -1.30, 0.385, s * 0.655, 12), mv([0, 0.6, s], 0.25));
    part('speaker-f' + sd, grp(cyl(0.065, 0.04, M.dark, 'z', 0.50, 0.42, s * 0.79, 24), cyl(0.05, 0.01, M.black, 'z', 0.50, 0.42, s * 0.765, 24)), mv([0, 0.2, -s], 0.25));
  }
  part('brake-lines', grp(
    tube([[1.0, 0.78, -0.40], [1.12, 0.62, -0.52], [1.20, 0.50, -0.60], [1.22, 0.40, -0.63]], 0.004, M.copper, false, 30, 6),
    tube([[1.0, 0.78, -0.44], [0.93, 0.74, -0.10], [0.95, 0.72, 0.35], [1.12, 0.60, 0.52], [1.22, 0.40, 0.63]], 0.004, M.copper, false, 40, 6),
    tube([[0.98, 0.76, -0.42], [0.85, 0.40, -0.48], [0.40, 0.215, -0.46], [-0.80, 0.215, -0.50], [-1.15, 0.30, -0.58], [-1.28, 0.38, -0.64]], 0.004, M.copper, false, 60, 6),
    tube([[0.98, 0.76, -0.44], [0.85, 0.40, -0.44], [0.40, 0.21, -0.42], [-0.40, 0.21, 0.40], [-0.95, 0.21, 0.52], [-1.15, 0.30, 0.58], [-1.28, 0.38, 0.64]], 0.004, M.copper, false, 60, 6),
    // гибкие шланги к суппортам: кронштейн на стойке, резиновый шланг петлёй, банджо-болт на суппорте
    ...[-1, 1].flatMap(s => [
      box(0.016, 0.01, 0.02, M.steel, 1.22, 0.40, s * 0.63, 0.002),
      tube([[1.22, 0.40, s * 0.63], [1.245, 0.455, s * 0.64], [1.215, 0.46, s * 0.66], [1.19, 0.425, s * 0.665]], 0.0055, M.rubber, false, 20, 8),
      cyl(0.008, 0.01, M.steel, 'y', 1.19, 0.42, s * 0.665, 6)])
  ), mv([0, -1, 0], 0.12));
  part('horn', grp(cyl(0.045, 0.03, M.dark, 'x', 2.07, 0.47, -0.36, 24), box(0.01, 0.06, 0.02, M.steel, 2.05, 0.50, -0.36, 0.003)), mv([1, -0.4, 0], 0.25));
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'l' : 'r';
    const z = (v) => s * v;
    part('arm-f' + sd, grp(
      cylBetween([1.30, 0.24, z(0.62)], [1.42, 0.27, z(0.34)], 0.018, M.iron, 10),
      cylBetween([1.30, 0.24, z(0.62)], [1.06, 0.29, z(0.40)], 0.018, M.iron, 10),
      sphere(0.026, M.dark, 1.30, 0.24, z(0.62)),
      cyl(0.025, 0.05, M.rubber, 'x', 1.42, 0.27, z(0.34), 12),
      cyl(0.028, 0.05, M.rubber, 'y', 1.06, 0.29, z(0.40), 12)
    ), mv([0, -1, s * 0.4], 0.25));
    part('knuckle-f' + sd, grp(
      box(0.07, 0.24, 0.05, M.iron, 1.29, 0.34, z(0.605), 0.01),
      cyl(0.045, 0.05, M.steel, 'z', 1.30, 0.31, z(0.625)),
      box(0.12, 0.03, 0.03, M.iron, 1.22, 0.34, z(0.60), 0.008)
    ), mv([0, -0.3, s], 0.3));
    part('strut-f' + sd, grp(
      cylBetween([1.285, 0.43, z(0.62)], [1.245, 0.70, z(0.598)], 0.026, M.dark),
      cylBetween([1.245, 0.70, z(0.598)], [1.222, 0.90, z(0.585)], 0.009, M.steel),
      helix([1.257, 0.58, z(0.605)], [1.226, 0.86, z(0.588)], 0.065, 6, 0.008, M.red),
      cyl(0.065, 0.04, M.rubber, 'y', 1.222, 0.91, z(0.585))
    ), mv([0, 1, s * 0.2], 0.45));
    part('disc-f' + sd, cyl(0.128, 0.022, M.steel, 'z', 1.30, 0.31, z(0.665), 40), mv([0, 0, s], 0.32));
    part('caliper-f' + sd, box(0.06, 0.11, 0.075, M.red, 1.185, 0.36, z(0.665), 0.015), mv([-0.6, 0.3, s], 0.3));
    part('pads-f' + sd, grp(
      box(0.03, 0.08, 0.008, M.copper, 1.19, 0.36, z(0.645), 0.002),
      box(0.03, 0.08, 0.008, M.copper, 1.19, 0.36, z(0.685), 0.002)
    ), mv([-1, 0.6, s * 0.4], 0.25));
  }
  // руль и колонка
  {
    // рулевая колонка: вал с карданом, кожух из двух половин, подрулевые переключатели (слева — свет/поворотники,
    // справа — дворники)
    const shroud = box(0.17, 0.085, 0.105, M.dash, 0.37, 0.868, -0.37, 0.03); shroud.rotation.z = -0.435;
    const seam = box(0.17, 0.003, 0.107, M.seam, 0.37, 0.868, -0.37, 0); seam.rotation.z = -0.435;
    const stalk = (sz, m) => grp(cylBetween([0.335, 0.89, -0.37 + sz * 0.05], [0.31, 0.875, -0.37 + sz * 0.17], 0.0065, m, 10),
      cyl(0.01, 0.035, M.black, 'z', 0.31, 0.875, -0.37 + sz * 0.17, 12));
    part('steering-column', grp(
      tube([[1.12, 0.45, -0.30], [0.95, 0.53, -0.33], [0.78, 0.63, -0.355], [0.58, 0.77, -0.37]], 0.011, M.steel, false, 30, 8),
      cylBetween([0.58, 0.77, -0.37], [0.30, 0.90, -0.37], 0.03, M.plastic),
      shroud, seam, stalk(-1, M.black), stalk(1, M.black)
    ), mv([-1, 0.4, 0], 0.3));
  }
  {
    // руль: 4 спицы (две почти горизонтальные, две вниз «на 5 и 7 часов»), обод с утолщениями под хват,
    // подушка безопасности в ступице
    const sw = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.0185, 12, 64), M.leather);
    ring.rotation.y = PI / 2; sw.add(ring);
    sw.add(cyl(0.06, 0.05, M.black, 'x', 0.025, 0, 0, 24));
    const pad = box(0.05, 0.13, 0.155, M.leather, -0.02, 0.005, 0, 0.022); sw.add(pad);
    sw.add(box(0.004, 0.02, 0.05, M.silver, -0.046, 0.01, 0, 0.002));                                  // шильдик
    for (const a of [1.42, -1.42, 0.52, -0.52]) {
      const len = 0.13, sp = box(0.018, len, a === 1.42 || a === -1.42 ? 0.04 : 0.03, M.black, -0.004, -Math.cos(a) * 0.118, Math.sin(a) * 0.118, 0.006);
      sp.rotation.x = -a; sw.add(sp);
    }
    sw.position.set(0.24, 0.93, -0.37); sw.rotation.z = -0.445;
    part('steering-wheel', sw, mv([-1, 0.3, 0], 0.35));
  }

  /* ================= ЗАДНЯЯ ПОДВЕСКА / ТОРМОЗА ================= */
  part('subframe-r', grp(
    cylBetween([-1.25, 0.30, -0.55], [-1.25, 0.30, 0.55], 0.03, M.iron, 10),
    cylBetween([-1.05, 0.33, -0.55], [-1.40, 0.30, -0.55], 0.025, M.iron, 10),
    cylBetween([-1.05, 0.33, 0.55], [-1.40, 0.30, 0.55], 0.025, M.iron, 10)
  ), mv([0, -1, 0], 0.3));
  part('stab-r', grp(
    tube([[-1.40, 0.29, -0.52], [-1.44, 0.28, -0.40], [-1.45, 0.28, 0], [-1.44, 0.28, 0.40], [-1.40, 0.29, 0.52]], 0.009, M.dark, false, 40, 8),
    cylBetween([-1.40, 0.29, -0.52], [-1.33, 0.25, -0.55], 0.006, M.steel),
    cylBetween([-1.40, 0.29, 0.52], [-1.33, 0.25, 0.55], 0.006, M.steel)
  ), mv([0, -1, 0], 0.25));
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'l' : 'r';
    const z = (v) => s * v;
    part('arms-r' + sd, grp(
      cylBetween([-1.25, 0.27, z(0.30)], [-1.32, 0.24, z(0.62)], 0.016, M.iron, 10),
      cylBetween([-0.85, 0.33, z(0.66)], [-1.28, 0.29, z(0.66)], 0.016, M.iron, 10),
      cylBetween([-1.22, 0.47, z(0.46)], [-1.30, 0.46, z(0.60)], 0.013, M.iron, 10),   // верхний — внутри колёсной арки
      box(0.06, 0.20, 0.05, M.iron, -1.30, 0.34, z(0.62), 0.01),
      cyl(0.105, 0.004, M.steel, 'z', -1.30, 0.31, z(0.632), 32)
    ), mv([0, -1, s * 0.3], 0.25));
    part('shock-r' + sd, grp(
      cylBetween([-1.36, 0.30, z(0.60)], [-1.40, 0.62, z(0.56)], 0.024, M.dark),
      cylBetween([-1.40, 0.62, z(0.56)], [-1.41, 0.82, z(0.55)], 0.008, M.steel),
      helix([-1.385, 0.48, z(0.575)], [-1.408, 0.78, z(0.552)], 0.06, 5.5, 0.008, M.red),
      cyl(0.055, 0.035, M.rubber, 'y', -1.41, 0.83, z(0.55))
    ), mv([0, 1, 0], 0.4));
    // внутренняя колёсная арка (как по заводу): горб в багажнике от спинки сиденья до пола, внутри — колесо и
    // стойка с пружиной; над стойкой — чашка (стакан) опоры, сверху резиновая опора и гайки, под обивкой багажника
    {
      const R = 0.37, CXW = -1.30, CYW = 0.31, a0 = Math.acos((-1.10 - CXW) / R), a1 = PI - Math.asin((0.42 - CYW) / R);
      const sh = new THREE.Shape(); sh.moveTo(-1.10, 0.42);
      for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; sh.lineTo(CXW + R * Math.cos(a), CYW + R * Math.sin(a)); }
      sh.lineTo(-1.10, 0.42);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.27, bevelEnabled: false, curveSegments: 24 });
      g.translate(0, 0, s < 0 ? -0.70 : 0.43);
      part('wheelhouse-r' + sd, grp(
        mesh(g, M.shell),
        cyl(0.09, 0.17, M.shell, 'y', -1.405, 0.73, z(0.555), 28),                    // чашка стойки
        cyl(0.094, 0.006, M.shell, 'y', -1.405, 0.812, z(0.555), 28),
        ...[0, 2.1, 4.2].map(a => bolt([-1.405 + Math.cos(a) * 0.065, 0.815, z(0.555 + Math.sin(a) * 0.065)], [0, 1, 0], 0.005))
      ), null, { body: true });
    }
    part('drum-r' + sd, cyl(0.10, 0.06, M.iron, 'z', -1.30, 0.31, z(0.665), 36), mv([0, 0, s], 0.3));
    const sh = new THREE.Group();
    [0.25, PI + 0.25].forEach(a0 => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.012, 6, 24, PI * 0.78), M.copper); t.rotation.z = a0; sh.add(t); });
    sh.position.set(-1.30, 0.31, z(0.665));
    part('shoes-r' + sd, sh, mv([0, 0.4, s], 0.3));
  }
  part('handbrake', grp(
    // рычаг стояночного тормоза между сиденьями (как у владельца): ось сзади у подлокотника, ручка в коже
    // вперёд-вверх к рычагу КПП, кнопка фиксатора на переднем торце
    cylBetween([-0.26, 0.435, 0.0], [-0.15, 0.475, 0.0], 0.012, M.black),
    cylBetween([-0.15, 0.475, 0.0], [-0.045, 0.512, 0.0], 0.016, M.leather, 14),
    cylBetween([-0.045, 0.512, 0.0], [-0.035, 0.515, 0.0], 0.008, M.silver, 12),
    box(0.11, 0.03, 0.05, M.leather, -0.25, 0.43, 0, 0.012),
    tube([[-0.26, 0.25, 0], [-0.50, 0.20, 0.30], [-0.95, 0.21, 0.56], [-1.27, 0.30, 0.62]], 0.004, M.steel, false, 30, 6),
    tube([[-0.26, 0.25, 0], [-0.50, 0.20, -0.30], [-0.95, 0.21, -0.56], [-1.27, 0.30, -0.62]], 0.004, M.steel, false, 30, 6)
  ), mv([0, 1, 0], 0.22));

  // прикол владельца: сабвуфер в багажнике у спинки заднего сиденья — короб в ковролине, динамик назад
  // с хромовым кольцом, сверху на лицевой стенке большими буквами «УДАВ», клеммник сбоку и красный силовой провод
  {
    const BX = -1.33, FXs = BX - 0.17, BY = 0.646, CYs = 0.575;
    const sub = [box(0.34, 0.44, 0.64, M.carpet, BX, BY, 0, 0.015)];
    // динамик: хромовое кольцо, резиновый подвес, конус, пылезащитный колпачок, болты по кольцу
    sub.push(ring(V(FXs - 0.004, CYs, 0), V(1, 0, 0), 0.132, 0.008, M.chrome));
    sub.push(ring(V(FXs - 0.004, CYs, 0), V(1, 0, 0), 0.112, 0.013, M.rubber));
    sub.push(cylBetween([FXs + 0.05, CYs, 0], [FXs - 0.002, CYs, 0], 0.035, M.black, 28, 0.1));
    { const cap = sphere(0.038, M.black, FXs - 0.004, CYs, 0); cap.scale.set(0.45, 1, 1); sub.push(cap); }
    sub.push(...Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4; return bolt([FXs - 0.004, CYs + Math.sin(a) * 0.126, Math.cos(a) * 0.126], [-1, 0, 0], 0.004, M.chrome); }));
    // надпись: штрихи букв на лицевой стенке (u — вправо, если смотреть из-за машины, т. е. к +z; v — вверх)
    const GL = {
      'У': [[0, 1, 0.3, 0.45], [0.6, 1, 0.12, 0]],
      'Д': [[0.12, 0.18, 0.24, 1], [0.24, 1, 0.52, 1], [0.52, 1, 0.52, 0.18], [-0.05, 0.18, 0.65, 0.18], [-0.05, 0.18, -0.05, -0.08], [0.65, 0.18, 0.65, -0.08]],
      'А': [[0, 0, 0.3, 1], [0.3, 1, 0.6, 0], [0.13, 0.4, 0.47, 0.4]],
      'В': [[0, 0, 0, 1], [0, 1, 0.45, 1], [0.45, 1, 0.58, 0.88], [0.58, 0.88, 0.58, 0.62], [0.58, 0.62, 0.45, 0.52], [0, 0.52, 0.47, 0.52],
        [0.47, 0.52, 0.6, 0.4], [0.6, 0.4, 0.6, 0.12], [0.6, 0.12, 0.47, 0], [0.47, 0, 0, 0]]
    };
    const s = 0.11, st = 0.016, z0 = -(4 * 0.6 + 3 * 0.32) * s / 2, y0 = 0.735;
    let u = 0;
    for (const ch of 'УДАВ') {
      for (const [u1, v1, u2, v2] of GL[ch]) {
        const za = z0 + (u + u1) * s, ya = y0 + v1 * s, zb = z0 + (u + u2) * s, yb = y0 + v2 * s;
        const o = box(0.007, Math.hypot(zb - za, yb - ya) + st, st, M.label, FXs - 0.0035, (ya + yb) / 2, (za + zb) / 2, 0);
        o.rotation.x = Math.atan2(zb - za, yb - ya); sub.push(o);
      }
      u += 0.92;
    }
    // клеммник сбоку и толстый красный провод вперёд под обивку к салону
    sub.push(box(0.06, 0.05, 0.006, M.alu, BX + 0.06, 0.52, 0.323, 0.004));
    sub.push(...[-0.012, 0.012].map(dy => cyl(0.006, 0.012, dy > 0 ? M.red : M.black, 'z', BX + 0.06, 0.52 + dy, 0.33, 10)));
    sub.push(tube([[BX + 0.06, 0.532, 0.336], [BX + 0.10, 0.50, 0.37], [BX + 0.16, 0.44, 0.38], [-1.12, 0.435, 0.38]], 0.006, M.wireR, false, 24, 8));
    sub.push(tube([[BX + 0.06, 0.508, 0.336], [BX + 0.11, 0.47, 0.36], [BX + 0.16, 0.435, 0.36], [-1.12, 0.432, 0.36]], 0.005, M.wireK, false, 24, 8));
    part('subwoofer', grp(...sub), mv([-1, 0.5, 0], 0.4));
  }

  /* ================= ТОПЛИВО ================= */
  part('fuel-tank', box(0.55, 0.20, 0.95, M.dark, -0.80, 0.31, 0, 0.05), mv([0, -1, 0], 0.4));
  part('fuel-pump', grp(cyl(0.07, 0.02, M.black, 'y', -0.80, 0.42, 0.22, 24), cyl(0.05, 0.16, M.plastic, 'y', -0.80, 0.33, 0.22, 20), box(0.03, 0.02, 0.03, M.red, -0.78, 0.44, 0.25, 0.004)), mv([0, 1, 0], 0.5));
  part('fuel-hatch', box(0.20, 0.008, 0.20, M.shell, -0.80, 0.452, 0.22, 0.003), mv([0, 1, 0], 0.18));
  part('fuel-lines', grp(
    tube([[-0.58, 0.38, 0.30], [-0.45, 0.215, 0.33], [0.40, 0.215, 0.33], [0.85, 0.24, 0.33], [1.05, 0.45, 0.30], [1.25, 0.80, 0.33], [1.33, 0.875, 0.33]], 0.005, M.steel, false, 80, 6),
    tube([[-0.58, 0.38, 0.34], [-0.45, 0.215, 0.36], [0.40, 0.215, 0.36], [0.85, 0.24, 0.36], [1.05, 0.45, 0.34]], 0.004, M.steel, false, 60, 6)
  ), mv([0, -1, 0], 0.15));
  part('filler-neck', grp(
    tube([[-0.95, 0.38, -0.42], [-1.20, 0.55, -0.62], [-1.52, 0.80, -0.78]], 0.025, M.hose, false, 30, 10),
    cyl(0.035, 0.03, M.black, 'z', -1.53, 0.81, -0.80)
  ), mv([0, -0.6, -1], 0.25));

  /* ================= ВЫПУСК ================= */
  part('downpipe', grp(
    tube([[1.675, 0.52, 0.12], [1.745, 0.44, 0.11], [1.73, 0.30, 0.06], [1.55, 0.235, 0.02], [1.20, 0.23, 0.0], [0.92, 0.27, 0.0]], 0.024, M.rust, false, 60, 10),
    cyl(0.03, 0.10, M.steel, 'x', 1.32, 0.23, 0.0, 12)
  ), mv([0, -1, 0], 0.25));
  part('catalyst', grp(cyl(0.062, 0.30, M.steel, 'x', 0.72, 0.285, 0), cyl(0.024, 0.06, M.steel, 'x', 0.89, 0.28, 0, 12, 0.06)), mv([0, -1, 0], 0.25));
  part('resonator', grp(
    tube([[0.56, 0.285, 0], [0.20, 0.29, 0], [-0.25, 0.29, 0], [-0.45, 0.28, -0.12], [-0.60, 0.27, -0.56], [-1.10, 0.27, -0.58], [-1.30, 0.36, -0.54], [-1.62, 0.31, -0.50]], 0.022, M.steel, false, 90, 10),
    cyl(0.055, 0.30, M.steel, 'x', -0.05, 0.29, 0)
  ), mv([0, -1, 0], 0.25));
  {
    const muf = cyl(0.11, 0.38, M.steel, 'x', -1.86, 0.30, -0.50, 28);
    muf.scale.set(1, 0.6, 1);
    part('muffler', grp(muf, tube([[-2.04, 0.29, -0.50], [-2.20, 0.27, -0.52], [-2.30, 0.26, -0.52]], 0.024, M.steel, false, 12, 10)), mv([0, -1, 0], 0.25));
  }

  /* ================= САЛОН ================= */
  // ---- панель приборов: литой профиль (вид сбоку) — верх под лобовым стеклом, скруглённая кромка, лицевая
  // поверхность с наклоном, снизу — к щиту; по ширине между дверями, торцы скруглены
  const DASH_F = y => 0.395 + (0.90 - y) * 0.172;            // лицевая поверхность: x на высоте y
  const DASH_A = Math.atan2(0.055, 0.32);                     // её наклон
  // группа «на лицевой поверхности»: локальная −x смотрит в салон
  const onFace = (y, z, ...ch) => { const g = grp(...ch); g.position.set(DASH_F(y), y, z); g.rotation.z = DASH_A; return g; };
  {
    const sh = new THREE.Shape();
    sh.moveTo(0.395, 0.90); sh.lineTo(0.45, 0.58); sh.quadraticCurveTo(0.47, 0.50, 0.56, 0.50); sh.lineTo(0.76, 0.50);
    sh.lineTo(0.772, 0.99); sh.quadraticCurveTo(0.66, 1.0, 0.50, 0.968); sh.quadraticCurveTo(0.40, 0.95, 0.395, 0.90);
    const dg = new THREE.ExtrudeGeometry(sh, { depth: 1.42, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 4, curveSegments: 16 });
    dg.translate(0, 0, -0.71);
    // вентиляционная решётка: рамка, тёмный провал, горизонтальные ламели, «флажок» регулировки
    // b — где лицевая плоскость основания (0 — сама панель, −0.013 — накладка центральной консоли)
    const vent = (w, h, b = 0) => grp(box(0.004, h, w, M.hole, b - 0.003, 0, 0, 0),
      ...[-1, 1].map(k => box(0.016, 0.007, w + 0.014, M.plastic, b - 0.008, k * (h / 2 + 0.0035), 0, 0.002)),
      ...[-1, 1].map(k => box(0.016, h, 0.007, M.plastic, b - 0.008, 0, k * (w / 2 + 0.0035), 0.002)),
      ...Array.from({ length: 5 }, (_, i) => box(0.012, 0.003, w - 0.004, M.slat, b - 0.01, -h / 2 + (i + 0.5) * h / 5, 0, 0)),
      box(0.006, 0.012, 0.008, M.silver, b - 0.019, 0, 0, 0.002));
    const defrost = box(0.05, 0.004, 1.0, M.hole, 0.70, 0.997, 0, 0.001);   // щель обдува стекла
    part('dashboard', grp(mesh(dg, M.dash), defrost,
      // центральная консоль панели: накладка в серебре по контуру, два центральных дефлектора, кнопка «аварийки»
      onFace(0.74, 0, box(0.008, 0.36, 0.27, M.silver, -0.004, 0, 0, 0.003), box(0.01, 0.34, 0.25, M.plastic, -0.008, 0, 0, 0.003)),
      onFace(0.875, -0.065, vent(0.10, 0.06, -0.013)), onFace(0.875, 0.065, vent(0.10, 0.06, -0.013)),
      onFace(0.875, 0, box(0.016, 0.022, 0.022, M.red, -0.014, 0, 0, 0.004)),
      // боковые дефлекторы у дверей и ниша/прикуриватель внизу консоли
      onFace(0.875, -0.62, vent(0.09, 0.06)), onFace(0.875, 0.62, vent(0.09, 0.06)),
      onFace(0.595, -0.03, box(0.016, 0.04, 0.12, M.hole, -0.01, 0, 0, 0.004)),
      onFace(0.595, 0.065, cyl(0.011, 0.016, M.silver, 'x', -0.012, 0, 0, 14), cyl(0.008, 0.017, M.black, 'x', -0.013, 0, 0, 12)),
      // нижняя накладка под рулём (защита коленей) со щитком блока предохранителей рядом
      onFace(0.66, -0.30, box(0.01, 0.12, 0.40, M.dash, -0.005, 0, 0, 0.004)),
      // ниша бардачка — тёмный проём за крышкой (виден, когда бардачок открыт)
      onFace(0.69, 0.39, box(0.004, 0.165, 0.355, M.hole, 0.002, 0, 0, 0))
    ), mv([-1, 0.25, 0], 0.55));
  }
  {
    // щиток приборов: «козырёк» над ним, тахометр слева, спидометр справа, между ними указатели топлива
    // и температуры; хромированные кольца, шкалы с делениями, стрелки, контрольные лампы, стекло
    const CXc = 0.388, CYc = 0.905, CZc = -0.37;
    const dial = (z, y, r, ticks, ang) => {
      const g = [cyl(r, 0.004, M.gauge, 'x', CXc, y, z, 36), ring(V(CXc - 0.004, y, z), V(1, 0, 0), r + 0.002, 0.0028, M.chrome)];
      for (let i = 0; i <= ticks; i++) {
        const a = -2.36 + 4.72 * i / ticks, big = i % 2 === 0;
        const t = box(0.002, big ? r * 0.18 : r * 0.1, 0.0022, M.tick, CXc - 0.003, y + Math.cos(a) * r * (big ? 0.82 : 0.86), z + Math.sin(a) * r * (big ? 0.82 : 0.86), 0);
        t.rotation.x = a; g.push(t);
      }
      const n = box(0.002, r * 0.8, 0.003, M.needle, CXc - 0.005, y + Math.cos(ang) * r * 0.38, z + Math.sin(ang) * r * 0.38, 0); n.rotation.x = ang; g.push(n);
      g.push(cyl(r * 0.14, 0.006, M.black, 'x', CXc - 0.006, y, z, 14));
      return g;
    };
    const visG = new THREE.CylinderGeometry(0.085, 0.085, 0.40, 28, 1, true, PI - 0.9, 1.92); visG.rotateX(PI / 2);
    const visor = mesh(visG, M.dashD); visor.position.set(0.41, CYc, CZc);
    part('cluster', grp(
      visor, ...[-1, 1].map(k => box(0.085, 0.09, 0.012, M.dash, 0.365, CYc + 0.035, CZc + k * 0.194, 0.004)),
      box(0.012, 0.13, 0.37, M.black, 0.394, CYc, CZc, 0.006),
      ...dial(CZc - 0.085, CYc, 0.052, 16, -1.2), ...dial(CZc + 0.085, CYc, 0.052, 18, -1.6),
      ...dial(CZc, CYc + 0.03, 0.022, 4, 0.6), ...dial(CZc, CYc - 0.03, 0.022, 4, -0.2),
      ...[M.fuseR, M.fuseY, M.fuseG, M.fuseB, M.fuseR, M.fuseY].map((m, i) => box(0.002, 0.007, 0.01, m, CXc - 0.003, CYc - 0.056, CZc - 0.05 + i * 0.02, 0)),
      box(0.002, 0.125, 0.36, M.glass, 0.352, CYc, CZc, 0)
    ), mv([-1, 0, 0], 0.25));
  }
  // магнитола 2-DIN: дисплей, щель CD, ручка громкости, ряды кнопок
  part('radio', onFace(0.785, 0,
    box(0.03, 0.10, 0.18, M.black, -0.004, 0, 0, 0.006),
    box(0.003, 0.022, 0.08, M.display, -0.0205, 0.018, 0.02, 0),
    box(0.003, 0.003, 0.11, M.hole, -0.0205, 0.04, 0.0, 0),
    cyl(0.014, 0.014, M.silver, 'x', -0.025, 0.012, -0.062, 20), cyl(0.011, 0.016, M.black, 'x', -0.026, 0.012, -0.062, 18),
    ...Array.from({ length: 6 }, (_, i) => box(0.006, 0.012, 0.022, M.plastic, -0.022, -0.027, -0.068 + i * 0.027, 0.002)),
    ...Array.from({ length: 4 }, (_, i) => box(0.006, 0.01, 0.018, M.plastic, -0.022, 0.0, 0.025 + i * 0.022, 0.002))
  ), mv([-1, 0, 0], 0.25));
  // блок управления отопителем: три крутилки (температура, обдув, направление), кнопки A/C и рециркуляции
  part('hvac-panel', onFace(0.665, 0,
    box(0.014, 0.08, 0.23, M.black, -0.012, 0, 0, 0.005),
    ...[-0.075, 0, 0.075].flatMap((z, i) => [cyl(0.024, 0.008, M.silver, 'x', -0.022, 0.0, z, 24), cyl(0.02, 0.02, M.plastic, 'x', -0.03, 0.0, z, 24),
      box(0.004, 0.014, 0.003, i === 0 ? M.fuseR : M.label, -0.041, 0.01, z, 0)]),
    box(0.006, 0.012, 0.026, M.plastic, -0.022, -0.034, -0.038, 0.002), box(0.006, 0.012, 0.026, M.plastic, -0.022, -0.034, 0.038, 0.002),
    box(0.002, 0.004, 0.006, M.fuseG, -0.026, -0.034, -0.03, 0)
  ), mv([-1, 0, 0], 0.22));
  // бардачок: крышка заподлицо с панелью, ручка-защёлка, короб; ось внизу — открывается вниз на себя
  {
    const gy = 0.60, gz = 0.39, lid = onFace(0.69, gz,
      box(0.02, 0.175, 0.37, M.dash, 0.0, 0, 0, 0.008),
      box(0.006, 0.02, 0.075, M.plastic, -0.012, 0.06, 0, 0.003), box(0.004, 0.012, 0.06, M.silver, -0.016, 0.06, 0, 0.002),
      box(0.17, 0.008, 0.34, M.plastic, 0.09, -0.083, 0, 0.003),
      box(0.17, 0.12, 0.008, M.plastic, 0.09, -0.025, -0.166, 0.003), box(0.17, 0.12, 0.008, M.plastic, 0.09, -0.025, 0.166, 0.003),
      box(0.07, 0.008, 0.10, M.label, 0.06, -0.075, -0.05, 0.002));                                 // книжка по эксплуатации
    hinged('glovebox', [lid], [DASH_F(gy), gy, gz], [0, 0, 1], 0.75);
  }
  part('blower', grp(box(0.16, 0.20, 0.24, M.black, 0.66, 0.62, 0.40, 0.02), cyl(0.07, 0.08, M.dark, 'y', 0.64, 0.48, 0.40, 24)), mv([-0.6, -1, 0], 0.3));
  part('cabin-filter', box(0.15, 0.025, 0.22, M.filter, 0.65, 0.69, 0.40, 0.004), mv([-1, 0, 0], 0.4));
  part('heater', grp(
    box(0.20, 0.26, 0.38, M.black, 0.62, 0.62, 0.02, 0.02),
    box(0.04, 0.18, 0.22, M.copper, 0.62, 0.60, 0.02, 0.004)
  ), mv([-1, -0.2, 0], 0.4));
  {
    // педали (подвесные): сцепление, тормоз — широкие площадки с рифлёными накладками; газ — узкая длинная;
    // слева — площадка отдыха для ноги
    const P_A = -0.36;                                              // наклон площадок к водителю
    const pad = (z, w, h, ribs) => {
      const g = grp(box(0.016, h, w, M.dark, 0, 0, 0, 0.006),
        ...Array.from({ length: ribs }, (_, i) => box(0.006, 0.004, w - 0.01, M.rubber, -0.009, -h / 2 + (i + 0.5) * h / ribs, 0, 0.001)));
      g.position.set(0.55, 0.38, z); g.rotation.z = P_A; return g;
    };
    part('pedals', grp(
      ...[[-0.50, 0.072, 0.07], [-0.38, 0.072, 0.07]].map(([z, w, h]) => grp(cylBetween([0.66, 0.70, z], [0.562, 0.41, z], 0.008, M.steel), pad(z, w, h, 6))),
      cylBetween([0.66, 0.70, -0.25], [0.575, 0.46, -0.25], 0.007, M.steel), (() => { const g = pad(-0.25, 0.048, 0.11, 9); g.position.set(0.56, 0.40, -0.25); return g; })(),
      box(0.10, 0.06, 0.30, M.dark, 0.67, 0.71, -0.38, 0.008),
      (() => { const fr = box(0.012, 0.14, 0.07, M.dark, 0.58, 0.32, -0.62, 0.004); fr.rotation.z = -0.7; return fr; })()
    ), mv([-1, 0, 0], 0.25));
  }
  // центральная консоль на тоннеле: передняя часть до панели (ниша, подстаканники), площадка под рычаг КПП,
  // прорезь ручника, подлокотник-ящик между сиденьями
  part('console', grp(
    box(0.21, 0.20, 0.25, M.dash, 0.355, 0.465, 0, 0.03),
    box(0.06, 0.04, 0.16, M.hole, 0.27, 0.53, 0, 0.006),
    box(0.19, 0.09, 0.23, M.dash, 0.165, 0.415, 0, 0.025),
    box(0.39, 0.075, 0.21, M.dash, -0.125, 0.405, 0, 0.025),
    ...[-0.045, 0.045].map(z => ring(V(0.04, 0.444, z), V(0, 1, 0), 0.034, 0.004, M.black)),
    ...[-0.045, 0.045].map(z => cyl(0.033, 0.004, M.hole, 'y', 0.04, 0.442, z, 20)),
    box(0.16, 0.004, 0.024, M.hole, -0.17, 0.443, 0, 0),
    box(0.22, 0.17, 0.2, M.dash, -0.42, 0.455, 0, 0.03),
    box(0.23, 0.035, 0.21, M.fabric, -0.42, 0.555, 0, 0.015),
    box(0.22, 0.003, 0.2, M.seam, -0.42, 0.539, 0, 0)
  ), mv([0, 1, 0], 0.32));
  // переднее кресло: салазки, каркас, подушка с боковыми валиками и тканевой вставкой с поперечной строчкой,
  // спинка с боковой поддержкой (наклон назад), подголовник на двух штангах, рычаг наклона снаружи,
  // замок ремня изнутри
  const frontSeat = (s) => {
    const g = new THREE.Group(), out = s * 0.215, inn = -s * 0.215;
    g.add(...[-0.16, 0.16].map(z => box(0.48, 0.02, 0.03, M.steel, 0.0, 0.262, z, 0.004)));
    g.add(box(0.42, 0.06, 0.38, M.dark, 0.0, 0.30, 0, 0.01));
    const cush = grp(
      box(0.50, 0.09, 0.40, M.fabric, 0, 0, 0, 0.035),
      box(0.40, 0.012, 0.24, M.cardHi, 0.01, 0.042, 0, 0.004),
      ...[-0.12, -0.04, 0.04, 0.12].map(x => box(0.004, 0.004, 0.24, M.seam, 0.01 + x, 0.049, 0, 0)),
      ...[-1, 1].map(k => box(0.46, 0.07, 0.075, M.fabric, 0.0, 0.035, k * 0.17, 0.03)),
      ...[-1, 1].map(k => box(0.42, 0.004, 0.004, M.seam, 0.0, 0.049, k * 0.125, 0)));
    cush.position.set(0.02, 0.385, 0); cush.rotation.z = 0.06; g.add(cush);
    const back = grp(
      box(0.10, 0.62, 0.44, M.fabric, -0.05, 0.31, 0, 0.04),
      box(0.012, 0.46, 0.24, M.cardHi, 0.003, 0.30, 0, 0.004),
      ...[0.15, 0.25, 0.35, 0.45].map(y => box(0.004, 0.004, 0.24, M.seam, 0.01, y, 0, 0)),
      ...[-1, 1].map(k => box(0.12, 0.50, 0.075, M.fabric, -0.02, 0.27, k * 0.185, 0.03)),
      ...[-1, 1].map(k => cyl(0.0055, 0.09, M.silver, 'y', -0.06, 0.66, k * 0.06, 10)),
      box(0.09, 0.16, 0.25, M.fabric, -0.065, 0.76, 0, 0.04),
      box(0.004, 0.12, 0.17, M.cardHi, -0.018, 0.76, 0, 0.002));
    back.position.set(-0.20, 0.42, 0); back.rotation.z = 0.24; g.add(back);
    g.add(box(0.10, 0.02, 0.014, M.black, -0.14, 0.40, out, 0.006));                                       // рычаг наклона спинки
    g.add(cylBetween([0.245, 0.285, -0.09], [0.245, 0.285, 0.09], 0.006, M.black, 8));                      // скоба салазок
    g.add(box(0.02, 0.09, 0.016, M.black, -0.17, 0.42, inn, 0.004), box(0.026, 0.05, 0.022, M.black, -0.17, 0.48, inn, 0.006),
      box(0.008, 0.014, 0.012, M.red, -0.17, 0.506, inn, 0.002));                                         // замок ремня
    g.position.set(0, 0, s * 0.37);
    return g;
  };
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'l' : 'r';
    part('seat-f' + sd, frontSeat(s), mv([0, 0.25, s], 1.0));
    // стеклоподъёмник внутри двери — тоже на петле двери
    hinged('winreg-f' + sd, [grp(
      box(0.02, 0.40, 0.01, M.steel, 0.05, 0.74, s * 0.80, 0.003),
      box(0.02, 0.40, 0.01, M.steel, 0.42, 0.74, s * 0.80, 0.003),
      box(0.40, 0.025, 0.012, M.steel, 0.235, 0.88, s * 0.80, 0.003),
      cyl(0.04, 0.05, M.dark, 'z', 0.24, 0.60, s * 0.80, 16)
    )], [0.78, 0.7, s * 0.84], [0, 1, 0], s * 1.05);
  }
  {
    // заднее сиденье: подушка с двумя местами по краям и средним (вставки, канты), замки ремней между ними;
    // спинка с теми же вставками и двумя подголовниками
    const c = grp(box(0.48, 0.13, 1.22, M.fabric, 0, 0, 0, 0.045),
      ...[-0.36, 0.36].map(z => box(0.38, 0.012, 0.32, M.cardHi, 0.01, 0.061, z, 0.004)),
      box(0.38, 0.012, 0.18, M.cardHi, 0.01, 0.061, 0, 0.004),
      ...[-0.17, 0.17, -0.55, 0.55].map(z => box(0.40, 0.006, 0.006, M.seam, 0.0, 0.066, z, 0)),
      ...[-0.13, 0.13, -0.19, 0.19].map(z => box(0.026, 0.045, 0.02, M.black, -0.21, 0.08, z, 0.006)));
    c.position.set(-0.78, 0.53, 0); c.rotation.z = 0.04;
    part('seat-r-cushion', c, mv([0, 1, 0], 0.4));
    const rb = grp(box(0.10, 0.58, 1.24, M.fabric, 0, 0, 0, 0.04),
      ...[-0.36, 0.36].map(z => box(0.012, 0.42, 0.32, M.cardHi, 0.05, -0.02, z, 0.004)),
      box(0.012, 0.42, 0.18, M.cardHi, 0.05, -0.02, 0, 0.004),
      ...[-0.17, 0.17, -0.55, 0.55].map(z => box(0.006, 0.44, 0.006, M.seam, 0.056, -0.02, z, 0)),
      ...[-0.36, 0.36].flatMap(z => [...[-0.05, 0.05].map(dz => cyl(0.005, 0.07, M.silver, 'y', -0.01, 0.32, z + dz, 8)),
        box(0.08, 0.12, 0.24, M.fabric, -0.01, 0.40, z, 0.035)]));
    rb.position.set(-1.10, 0.86, 0); rb.rotation.z = 0.3;
    part('seat-r-back', rb, mv([0.3, 1, 0], 0.4));
  }
  // ковролин пола поверх металла: под ногами, на тоннеле, на подъёме к щиту и на ступеньке перед задним
  // сиденьем; резиновые коврики
  part('carpet', grp(
    ...[-1, 1].map(s => box(1.08, 0.012, 0.58, M.carpet, 0.06, 0.252, s * 0.43, 0.004)),
    box(1.14, 0.145, 0.31, M.carpet, 0.15, 0.31, 0, 0.03),
    (() => { const b = box(0.30, 0.012, 1.42, M.carpet, 0.68, 0.375, 0, 0.004); b.rotation.z = 1.0; return b; })(),
    box(0.012, 0.21, 1.44, M.carpet, -0.483, 0.345, 0, 0.003),
    ...[-1, 1].flatMap(s => [box(0.36, 0.008, 0.38, M.mat, 0.40, 0.262, s * 0.40, 0.006), box(0.22, 0.008, 0.40, M.mat, -0.35, 0.262, s * 0.40, 0.006)])
  ), mv([0, 1, 0], 0.3));
  {
    // высота кузова сверху на расстоянии a от оси — для потолка и козырьков
    const roofY = (x, a) => { let lo = 0, hi = 0.3; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (prof(x, m)[0] < a) lo = m; else hi = m; } return prof(x, lo)[1]; };
    // потолок: обивка-«пирог» под крышей, плафон с рассеивателем, ручки над дверями пассажиров
    const handle = (x, s) => { const y = roofY(x, 0.6) - 0.05, z = s * 0.63;
      return tube([[x - 0.09, y + 0.03, z + s * 0.01], [x - 0.07, y - 0.01, z - s * 0.01], [x + 0.07, y - 0.01, z - s * 0.01], [x + 0.09, y + 0.03, z + s * 0.01]], 0.009, M.dash, false, 16, 8); };
    part('headliner', grp(mesh(inwardGeo(patch(-1.30, -0.01, nRT, RT, { ds: 0.01 }), 0.024), M.headliner),
      box(0.11, 0.016, 0.17, M.dash, -0.06, roofY(-0.06, 0) - 0.03, 0, 0.005), box(0.085, 0.006, 0.13, M.tick, -0.06, roofY(-0.06, 0) - 0.039, 0, 0.002),
      handle(0.15, 1), handle(-0.85, 1), handle(-0.85, -1)
    ), mv([0, 1, 0], 0.3), { body: true });
    // козырьки: прижаты к потолку, на оси с кронштейном у стойки и клипсой посередине; у пассажира — зеркало
    const vy = Math.min(roofY(-0.07, 0.18), roofY(-0.07, 0.54)) - 0.024 - 0.012;
    part('sun-visors', grp(...[-1, 1].flatMap(s => [
      box(0.17, 0.016, 0.36, M.headliner, -0.07, vy, s * 0.36, 0.007),
      cylBetween([0.012, vy + 0.004, s * 0.17], [0.012, vy + 0.004, s * 0.55], 0.005, M.headliner, 8),
      box(0.025, 0.02, 0.03, M.dash, 0.012, vy + 0.008, s * 0.56, 0.004),
      box(0.02, 0.012, 0.025, M.dash, 0.0, vy + 0.006, s * 0.17, 0.003)])
    ), mv([0, -1, 0], 0.15));
  }
  {
    // ремни безопасности: передние — от верхней петли на средней стойке вниз к катушке у пола, с пряжкой-«язычком»;
    // задние — от полки по спинке заднего сиденья
    const front = [-1, 1].flatMap(s => { const z = s * 0.728; return [
      box(0.045, 0.74, 0.003, M.belt, -0.335, 0.79, z, 0),
      box(0.055, 0.035, 0.014, M.black, -0.335, 1.18, z, 0.006), cyl(0.008, 0.016, M.silver, 'z', -0.335, 1.18, z - s * 0.008, 10),
      box(0.032, 0.05, 0.006, M.silver, -0.335, 0.56, z - s * 0.004, 0.002),
      box(0.08, 0.12, 0.05, M.dash, -0.335, 0.36, s * 0.715, 0.012)]; });
    const rear = grp(...[-1, 1].flatMap(s => [box(0.003, 0.56, 0.045, M.belt, 0.054, 0.0, s * 0.48, 0),
      box(0.03, 0.02, 0.06, M.black, 0.0, 0.30, s * 0.48, 0.006), box(0.006, 0.05, 0.032, M.silver, 0.058, -0.2, s * 0.48, 0.002)]));
    rear.position.set(-1.10, 0.86, 0); rear.rotation.z = 0.3;
    part('seat-belts', grp(...front, rear), mv([0, 0.3, 0], 0.2));
  }
  {
    // стеклоочистители (левый руль): в покое лежат внизу лобового стекла концами вправо, к пассажиру.
    // Водительская щётка 600 мм, пассажирская 400 мм — каркасные: резинка, металлическая основа,
    // коромысло с двумя малыми коромыслами; поводок — широкая «голова» на оси и тонкая тяга с крюком
    const glassAt = (x, zz) => {
      let bt = 0, bd = 1e9;
      for (let j = 0; j <= 240; j++) { const t = 0.26 * j / 240, d = Math.abs(prof(x, t)[0] - Math.abs(zz)); if (d < bd) { bd = d; bt = t; } }
      const sd = zz < 0 ? -1 : 1, p = surfPt(x, bt, sd);
      const n = surfPt(x + 0.01, bt, sd).sub(p).cross(surfPt(x, Math.min(0.26, bt + 0.005), sd).sub(p)).normalize();
      if (n.y < 0) n.negate();
      return [p, n];
    };
    const at = (x, z, h) => { const [p, n] = glassAt(x, z); return p.addScaledVector(n, h); };
    const seg = (a, b, r, m) => cylBetween(a.toArray(), b.toArray(), r, m, 10);
    const wiper = (pivotZ, armLen, bladeLen, xl) => {
      const g = new THREE.Group(), tipZ = pivotZ + armLen, z0 = tipZ - bladeLen / 2, z1 = tipZ + bladeLen / 2;
      const [pv, pn] = glassAt(0.868, pivotZ);
      // ось с гайкой под колпачком
      const cap = cylBetween(pv.toArray(), pv.clone().addScaledVector(pn, 0.026).toArray(), 0.017, M.black, 20);
      const h0 = pv.clone().addScaledVector(pn, 0.026), h1 = at(0.84, pivotZ + 0.09, 0.042);
      const tip = at(xl - 0.012, tipZ, 0.03), hook = at(xl, tipZ, 0.022);
      g.add(cap, seg(h0, h1, 0.011, M.black), seg(h1, tip, 0.0055, M.black), seg(tip, hook, 0.005, M.black));
      // щётка: резинка и основа идут по изгибу стекла
      const line = (h, n = 10) => Array.from({ length: n + 1 }, (_, i) => at(xl, z0 + (z1 - z0) * i / n, h));
      g.add(tube(line(0.004).map(v => v.toArray()), 0.0035, M.rubber, false, 40, 6));
      g.add(tube(line(0.0085).map(v => v.toArray()), 0.0028, M.black, false, 40, 6));
      // коромысла: главное от середины к двум малым, малые — к основе (по 2 лапки)
      const c = at(xl, tipZ, 0.022), q = bladeLen / 4;
      for (const k of [-1, 1]) {
        const y = at(xl, tipZ + k * q, 0.014);
        g.add(seg(c, y, 0.004, M.black));
        for (const e of [-1, 1]) g.add(seg(y, at(xl, tipZ + k * q + e * q / 2, 0.009), 0.0032, M.black));
      }
      g.add(sphere(0.007, M.black, c.x, c.y, c.z));
      return g;
    };
    part('wipers', grp(wiper(-0.36, 0.46, 0.56, 0.735), wiper(0.16, 0.36, 0.38, 0.772)), mv([0.4, 1, 0], 0.3));
  }
  part('wiper-motor', grp(box(0.08, 0.08, 0.10, M.dark, 0.86, 0.90, -0.20, 0.01), cyl(0.03, 0.06, M.steel, 'z', 0.86, 0.90, -0.28, 16)), mv([0.5, 0.6, 0], 0.25));
  part('washer-pump', grp(cyl(0.016, 0.05, M.black, 'y', 1.955, 0.40, 0.615, 12), cyl(0.004, 0.25, M.hose, 'y', 1.955, 0.55, 0.60, 6)), mv([0.3, -0.5, 1], 0.22));
  part('ign-lock', grp(cylBetween([0.40, 0.855, -0.33], [0.46, 0.83, -0.33], 0.022, M.dark), cyl(0.012, 0.01, M.chrome, 'x', 0.395, 0.857, -0.33, 14)), mv([-1, 0.2, 0], 0.2));
  part('rear-view-mirror', grp(box(0.02, 0.06, 0.21, M.black, 0.22, 1.27, 0, 0.012), box(0.004, 0.05, 0.19, M.refl, 0.209, 1.27, 0, 0.004), cylBetween([0.23, 1.29, 0], [0.26, 1.33, 0], 0.006, M.black)), mv([-1, -0.2, 0], 0.2));

  /* ================= КОЛЁСА ================= */
  // шина — профиль вращения (боковина + протектор), диск — 5 спиц с ободом
  const tireProfile = [];
  [[0.192, -0.082], [0.215, -0.094], [0.262, -0.097], [0.293, -0.088], [0.305, -0.07], [0.3075, -0.04], [0.3075, 0.04], [0.305, 0.07], [0.293, 0.088], [0.262, 0.097], [0.215, 0.094], [0.192, 0.082]]
    .forEach(([r, y]) => tireProfile.push(new THREE.Vector2(r, y)));
  tireProfile.reverse();
  const tireGeo = new THREE.LatheGeometry(tireProfile, 56); tireGeo.rotateX(PI / 2);
  M.tire = std({ color: 0x141518, roughness: 0.88, side: THREE.DoubleSide });
  const grooveGeo = new THREE.TorusGeometry(0.3077, 0.004, 4, 64);
  function wheel(x, z, s) {
    const g = new THREE.Group();
    g.add(mesh(tireGeo, M.tire));
    [-0.035, 0, 0.035].forEach(dz => { const gr = mesh(grooveGeo, M.black); gr.position.z = dz; g.add(gr); });
    const barrel = new THREE.CylinderGeometry(0.19, 0.19, 0.17, 40, 1, true); barrel.rotateX(PI / 2);
    g.add(mesh(barrel, M.dark));
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.01, 8, 48), M.alu); lip.position.z = s * 0.078; g.add(lip);
    const face = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * PI / 5;
      const sp = box(0.032, 0.15, 0.016, M.alu, Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0, 0.006);
      sp.rotation.z = a - PI / 2; face.add(sp);
      const nut = cyl(0.008, 0.012, M.chrome, 'z', Math.cos(a + PI / 5) * 0.05, Math.sin(a + PI / 5) * 0.05, s * 0.006, 6); face.add(nut);
    }
    face.add(cyl(0.045, 0.02, M.alu, 'z', 0, 0, 0, 24));
    face.position.z = s * 0.072;
    g.add(face);
    g.add(cyl(0.022, 0.012, M.chrome, 'z', 0, 0, s * 0.085, 20));
    g.position.set(x, 0.31, z);
    return g;
  }
  part('wheel-fl', wheel(1.30, -0.735, -1), mv([0, 0, -1], 0.55));
  part('wheel-fr', wheel(1.30, 0.735, 1), mv([0, 0, 1], 0.55));
  part('wheel-rl', wheel(-1.30, -0.735, -1), mv([0, 0, -1], 0.55));
  part('wheel-rr', wheel(-1.30, 0.735, 1), mv([0, 0, 1], 0.55));
  {
    const sp = wheel(-1.78, 0, 1); sp.position.set(-1.78, 0.32, 0); sp.rotation.x = PI / 2; sp.scale.setScalar(0.96);
    part('spare-wheel', sp, mv([0, 1, 0], 0.55));
  }

  // материалы нового кузова, вылепленного в Blender: в GLB меш называется <деталь>@<материал>
  const D2 = THREE.DoubleSide;
  const NEW = {
    frame: std({ color: 0x0e0f10, roughness: 0.36, metalness: 0.1, side: D2 }),          // чёрные рамки окон
    alloy: std({ color: 0xb4b9bf, metalness: 0.75, roughness: 0.32, side: D2 }),         // литой диск
    rubber: std({ color: 0x131416, roughness: 0.86, side: D2 }),
    mesh: std({ color: 0x0a0b0d, roughness: 0.8, side: D2 }),
    chrome: std({ color: 0xe6ebf0, metalness: 0.95, roughness: 0.16, side: D2 }),
    iron: std({ color: 0x4a4f55, metalness: 0.6, roughness: 0.6, side: D2 }),
    mirror: std({ color: 0xdfe6ec, metalness: 1, roughness: 0.02 }),
    amber: std({ color: 0xf08a12, roughness: 0.18, emissive: 0x3a1a00, side: D2 }),
    clear: std({ color: 0x05070a, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.10 }),  // стекло фары
    lens: std({ color: 0xa80f1c, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.84, emissive: 0x2a0006, side: D2 }),
    glass: std({ color: 0x0a0f13, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.58, side: D2 }),   // стёкла с лёгкой тонировкой
    red: std({ color: 0xa50f1c, roughness: 0.25, emissive: 0x1c0004, side: D2 }),
    gloss: std({ color: 0x0a0b0c, roughness: 0.38, metalness: 0.1, side: D2 }),
    trim: std({ color: 0x1b1d20, roughness: 0.68, side: D2 }),
  };
  // материалы подкапотки, салона и ходовой: список общий с Blender (blender/body/mats.py)
const LIB = {"coverS":{"c":12896458,"m":0.55,"r":0.4,"o":1,"g":[4,0.9,0.25]},"cast":{"c":10133668,"m":0.6,"r":0.56,"o":1,"g":[4,1.1,0.55]},"castD":{"c":7304569,"m":0.55,"r":0.62,"o":1,"g":[4,1.1,0.6]},"castI":{"c":4869456,"m":0.5,"r":0.72,"o":1,"g":[4,1.3,0.7]},"plB":{"c":1513755,"m":0,"r":0.52,"o":1,"g":[1,1.1,0.22]},"plM":{"c":1974307,"m":0,"r":0.72,"o":1,"g":[1,1.3,0.35]},"rubB":{"c":1250325,"m":0,"r":0.66,"o":1},"rubG":{"c":2434858,"m":0,"r":0.8,"o":1},"shieldS":{"c":11577240,"m":0.75,"r":0.42,"o":1,"g":[4,1.6,0.5]},"zinc":{"c":12633287,"m":0.9,"r":0.34,"o":1},"zincY":{"c":13215840,"m":0.85,"r":0.38,"o":1},"alP":{"c":13225425,"m":0.92,"r":0.28,"o":1},"steelD":{"c":6120039,"m":0.8,"r":0.42,"o":1},"steelS":{"c":11778237,"m":1,"r":0.22,"o":1},"cop":{"c":11825468,"m":0.85,"r":0.36,"o":1},"tankW":{"c":15328986,"m":0,"r":0.42,"o":0.93},"capW":{"c":15000020,"m":0,"r":0.5,"o":1},"batW":{"c":15132906,"m":0,"r":0.42,"o":1},"batB":{"c":1777186,"m":0,"r":0.5,"o":1},"lblW":{"c":15790578,"m":0,"r":0.55,"o":1},"lblY":{"c":15771676,"m":0,"r":0.5,"o":1},"lblB":{"c":2051996,"m":0,"r":0.5,"o":1},"lblG":{"c":3115606,"m":0,"r":0.5,"o":1},"lblR":{"c":12854828,"m":0,"r":0.45,"o":1},"ink":{"c":1513498,"m":0,"r":0.6,"o":1},"yel":{"c":15261616,"m":0,"r":0.5,"o":1},"yelO":{"c":15773728,"m":0,"r":0.45,"o":1},"redP":{"c":12590886,"m":0,"r":0.42,"o":1},"conn":{"c":10132895,"m":0,"r":0.5,"o":1},"connK":{"c":2500651,"m":0,"r":0.5,"o":1},"loomK":{"c":1710877,"m":0,"r":0.58,"o":1},"beltR":{"c":1118739,"m":0,"r":0.82,"o":1},"fin":{"c":7764864,"m":0.7,"r":0.5,"o":1,"g":[6,1.7,1.0]},"springB":{"c":1382170,"m":0.3,"r":0.4,"o":1},"greyC":{"c":8027006,"m":0.25,"r":0.46,"o":1},"ledG":{"c":3129178,"m":0,"r":0.5,"o":1,"e":1739324},"alcan":{"c":2237223,"m":0,"r":0.95,"o":1,"g":[3,1.4,0.6]},"cone":{"c":1052947,"m":0,"r":0.55,"o":1},"dashD":{"c":2237479,"m":0,"r":0.74,"o":1,"g":[1,1.5,0.5]},"greyL":{"c":6579559,"m":0,"r":0.66,"o":1,"g":[1,1.5,0.42]},"greyM":{"c":5461079,"m":0,"r":0.68,"o":1,"g":[1,1.5,0.42]},"leath":{"c":1776670,"m":0,"r":0.56,"o":1,"g":[1,1.9,0.6]},"fabS":{"c":5987424,"m":0,"r":0.96,"o":1,"g":[2,1.6,0.5]},"fabP":{"c":7303285,"m":0,"r":0.97,"o":1,"g":[5,2.2,0.6]},"fabD":{"c":3421755,"m":0,"r":0.96,"o":1,"g":[2,1.8,0.5]},"crpt":{"c":2763566,"m":0,"r":1,"o":1,"g":[3,1.8,1.0]},"roofC":{"c":10000014,"m":0,"r":1,"o":1,"g":[2,1.5,0.35]},"knob":{"c":1184533,"m":0,"r":0.48,"o":1},"silvP":{"c":10199206,"m":0.55,"r":0.38,"o":1},"face":{"c":526602,"m":0,"r":0.5,"o":1},"tickW":{"c":15922422,"m":0,"r":0.6,"o":1,"e":9080982},"needR":{"c":16730902,"m":0,"r":0.5,"o":1,"e":13777416},"lcd":{"c":10464890,"m":0,"r":0.35,"o":1,"e":3751978},"glsC":{"c":658446,"m":0,"r":0.02,"o":0.16},"mirS":{"c":14673644,"m":1,"r":0.03,"o":1},"web":{"c":2763566,"m":0,"r":0.8,"o":1,"g":[2,1.1,0.4]},"matR":{"c":1316118,"m":0,"r":0.85,"o":1,"g":[3,2.0,0.5]}};
  const made = {}, DIM = new Set(['dashD', 'greyL', 'greyM', 'greyC', 'leath', 'fabS', 'fabP', 'fabD', 'crpt', 'roofC', 'web', 'knob']);
  const libMat = m => {
    const q = LIB[m]; if (!q) return null;
    if (!made[m]) {
      made[m] = std({ color: q.c, metalness: q.m, roughness: q.r, transparent: q.o < 1, opacity: q.o, emissive: q.e || 0, side: D2 });
      if (q.g) made[m].userData.grain = q.g;
      if (DIM.has(m)) made[m].envMapIntensity = 0.55;       // в салоне под крышей света меньше
    }
    return made[m];
  };
  const matOf = (id, m) => libMat(m) || (m === 'black' && (/^liner/.test(id) ? M.black : /^(trim|door|cowl|wipers|hood)/.test(id) ? M.trim : NEW.gloss))
    || (m === 'dark' && (/^trim/.test(id) ? M.dark : NEW.mesh)) || NEW[m] || { reflector: M.housing, wheel: NEW.alloy, dash: M.dashD }[m] || M[m] || M.plastic;
  return { root, parts, meta, matOf };
};
