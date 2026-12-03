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
    lens: std({ color: 0xdfe8f0, metalness: 0.1, roughness: 0.02, transparent: true, opacity: 0.32, emissive: 0x111a22, side: THREE.DoubleSide }),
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
    housing: std({ color: 0xcdd4dc, metalness: 0.3, roughness: 0.3, side: THREE.DoubleSide }),
    hole: std({ color: 0x050607, roughness: 0.9, side: THREE.DoubleSide }),
    slat: std({ color: 0x2a2e34, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }),
  };
  M.paint.userData.paint = true;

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
  const KX = [2.24, 2.10, 1.80, 1.30, 0.80, 0.40, 0.00, -0.60, -1.15, -1.45, -1.70, -2.00, -2.26];
  const KYt = [0.80, 0.87, 0.935, 0.985, 1.00, 1.22, 1.43, 1.445, 1.42, 1.24, 1.06, 1.05, 1.00];
  const KYs = [0.74, 0.80, 0.86, 0.90, 0.92, 0.93, 0.94, 0.95, 0.96, 0.98, 1.00, 1.00, 0.96];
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
    const ymid = Zb + (Yt - Zb) * 0.45;
    const Lt = front ? 0.07 : 0.09, Lb = front ? 0.12 : 0.13;
    if (y > ymid && d < Lt) { const k = sq(1 - (1 - d / Lt) ** 2); y = ymid + (y - ymid) * k; }
    if (y <= ymid && d < Lb) { const k = sq(1 - (1 - d / Lb) ** 2); y = ymid + (y - ymid) * k; }
    return [z, y];
  }
  function sampleX(x0, x1) {
    const xs = []; let x = x0;
    while (x < x1 - 1e-6) { xs.push(x); const d = Math.min(XF - x, x - XR); x += d < 0.13 ? 0.007 : 0.03; }
    xs.push(x1); return xs;
  }
  const ARCH = [1.30, -1.30], ARCH_R = 0.37, ARCH_Y = 0.31;
  // s ∈ [-1..2): 0 — центр крыши, ±1 — центр днища; s>0 — правая сторона, s<0 (или 1..2) — левая
  // s0/s1 могут быть функциями от x — для деталей с косыми краями (фары, решётка)
  function patch(x0, x1, s0, s1, opt = {}) {
    const xs = sampleX(x0, x1);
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
        let [z, y] = prof(x, t);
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
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < ns; j++) {
        const a = i * (ns + 1) + j, b = a + ns + 1, c = b + 1, d = a + 1;
        if (!(cut[a] && cut[b] && cut[d]) && area(a, b, d) > 1e-7) idx.push(a, b, d);
        if (!(cut[b] && cut[c] && cut[d]) && area(b, c, d) > 1e-7) idx.push(b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const patchMesh = (m, ...list) => mesh(list.length === 1 ? list[0] : mergeGeometries(list), m);
  const Yt = x => interp(KYt, x);
  // точка на поверхности кузова и внешняя нормаль — чтобы «приклеивать» ручки, молдинги, номера
  function surfPt(x, t, side) { const [z, y] = prof(x, t); return V(x, y, side * z); }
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

  /* ================= КУЗОВ ================= */
  // капот доходит до передней кромки, фары и решётка — под ним, на торце носа
  const XH = 2.17, XB = 2.234;
  hinged('hood', [patchMesh(M.paint, patch(0.93, XH, -0.24, 0.24, { ds: 0.004 }))], [0.93, Yt(0.93) + 0.02, 0], [0, 0, 1], 1.05, { body: true });
  // нижний край фары по крылу: острый «хвост» у x=1.90, у носа фара спускается ниже линии плеча
  const tl = x => 0.24 + 0.36 * Math.pow(Math.min(1, Math.max(0, (x - 1.90) / (XH - 1.90))), 0.8);
  const TLF = 0.60;
  part('cowl', patchMesh(M.trim, patch(0.80, 0.93, -0.24, 0.24)), mv([0.3, 1, 0], 0.3), { body: true });
  {
    // решётка Lancer IX 2003–05: две чёрные решётки с горизонтальными планками,
    // между ними — «клюв» в цвет кузова с эмблемой. Решётки лежат прямо на поверхности носа
    // клюв между решётками расширяется книзу — внутренний край решёток косой
    const GX0 = 2.182, GX1 = 2.229;
    const tIn = x => 0.014 + 0.032 * (x - GX0) / (GX1 - GX0), tOut = 0.106;
    const holes = [], slats = [];
    for (const sd of [1, -1]) {
      const a = sd > 0 ? tIn : x => -tOut, b = sd > 0 ? tOut : x => -tIn(x);
      holes.push(inwardGeo(patch(GX0, GX1, a, b, { ds: 0.004 }), -0.0015));
      for (const x0 of [2.194, 2.206, 2.217]) {
        const ai = sd > 0 ? x => tIn(x) + 0.005 : -tOut + 0.005, bi = sd > 0 ? tOut - 0.005 : x => -tIn(x) - 0.005;
        slats.push(inwardGeo(patch(x0, x0 + 0.0025, ai, bi, { ds: 0.004 }), -0.004));
      }
    }
    const badge = onBody(box(0.042, 0.042, 0.01, M.chrome, 0, 0, 0, 0.005), 2.196, 0, 1, 0.004); badge.rotateZ(PI / 4);
    part('grille', grp(
      patchMesh(M.paint, patch(XH, XB, -0.12, 0.12, { ds: 0.004 })),
      mesh(mergeGeometries(holes), M.hole), mesh(mergeGeometries(slats), M.slat), badge
    ), mv([1, 0.2, 0], 0.35), { body: true });
  }
  for (const s of [-1, 1]) {
    const L = s < 0;
    const sideId = L ? 'l' : 'r';
    const neg = v => (typeof v === 'function' ? x => -v(x) : -v);
    const rng = (a, b) => (L ? [neg(b), neg(a)] : [a, b]);
    // крыло с повторителем поворота
    const rep = onBody(box(0.05, 0.018, 0.006, M.amber, 0, 0, 0, 0.004), 0.98, 0.55, s, 0.003);
    part('fender-' + sideId, grp(
      patchMesh(M.paint, patch(0.80, 1.90, ...rng(0.24, 0.50)), patch(1.90, 2.04, ...rng(tl, 0.50)), patch(0.80, 1.86, ...rng(0.50, 0.86))),
      rep
    ), mv([0, 0.15, s], 0.45), { body: true });
    // фара: стекло на углу носа под кромкой капота, заходит на крыло клином;
    // за стеклом светлый корпус, две чаши отражателей и поворотник
    const lensG = mergeGeometries([patch(XH, XB, ...rng(0.12, TLF), { ds: 0.006 }), patch(1.90, XH, ...rng(0.24, tl), { ds: 0.006 })]);
    const bowl = (x, t, r) => onBody(grp(
      cyl(r, 0.012, M.refl, 'z', 0, 0, -0.004, 24),
      cyl(r * 1.18, 0.004, M.slat, 'z', 0, 0, -0.008, 24),
      sphere(r * 0.28, M.bulb, 0, 0, 0.002)
    ), x, t, s, -0.016);
    const hl = grp(
      mesh(lensG, M.lens),
      mesh(towardGeo(lensG, V(1.92, 0.60, s * 0.42), 0.03), M.housing),
      bowl(2.224, 0.17, 0.045), bowl(2.217, 0.30, 0.040),
      onBody(box(0.09, 0.03, 0.008, M.amber, 0, 0, 0, 0.004), 2.05, 0.40, s, -0.012)
    );
    part('headlight-' + sideId, hl, mv([1, 0.25, s * 0.3], 0.4), { body: true });
    part('bulb-' + sideId, grp(sphere(0.016, M.bulb, 2.10, 0.795, s * 0.46), cyl(0.014, 0.05, M.dark, 'x', 2.06, 0.795, s * 0.46, 12), cyl(0.035, 0.03, M.rubber, 'x', 1.99, 0.795, s * 0.46)), mv([-1, 0.4, 0], 0.25));
    part('fog-' + sideId, onBody(grp(cyl(0.040, 0.03, M.chrome, 'z', 0, 0, -0.008, 24), cyl(0.033, 0.012, M.lens, 'z', 0, 0, 0.004, 24), sphere(0.012, M.bulb, 0, 0, -0.004)), 2.212, 0.87, s, 0), mv([1, -0.3, 0], 0.3));
    // двери: панель, стекло, ручка, молдинг, уплотнитель по линии окна
    const handle = (x) => onBody(box(0.11, 0.025, 0.018, M.chrome, 0, 0, 0, 0.008), x, 0.535, s, 0.006);
    const molding = (x0, x1) => onBody(box(x1 - x0, 0.03, 0.008, M.trim, 0, 0, 0, 0.004), (x0 + x1) / 2, 0.68, s, 0.005);
    const fd = [
      patchMesh(M.paint, patch(-0.33, 0.78, ...rng(0.50, 0.86))),
      patchMesh(M.glass, patch(-0.31, 0.76, ...rng(0.29, 0.50))),
      patchMesh(M.trim, patch(-0.33, 0.78, ...rng(0.495, 0.512), { inset: -0.003 })),
      handle(0.02), molding(-0.30, 0.74),
    ];
    hinged('door-f' + sideId, fd, [0.78, 0.7, s * 0.84], [0, 1, 0], s * 1.05, { body: true });
    const rd = [
      patchMesh(M.paint, patch(-1.22, -0.36, ...rng(0.50, 0.86))),
      patchMesh(M.glass, patch(-1.10, -0.38, ...rng(0.29, 0.50))),
      patchMesh(M.trim, patch(-1.22, -0.36, ...rng(0.495, 0.512), { inset: -0.003 })),
      handle(-0.86), molding(-1.20, -0.40),
    ];
    hinged('door-r' + sideId, rd, [-0.36, 0.7, s * 0.84], [0, 1, 0], s * 1.05, { body: true });
    part('quarter-' + sideId, patchMesh(M.paint, patch(-1.98, -1.12, ...rng(0.29, 0.50)), patch(-1.98, -1.22, ...rng(0.50, 0.86))), mv([0, 0.1, s], 0.4), { body: true });
    part('taillight-' + sideId, grp(
      patchMesh(M.tail, patch(-2.26, -1.98, ...rng(0.24, 0.42)), patch(-2.26, -2.10, ...rng(0.10, 0.24))),
      box(0.12, 0.12, 0.28, M.black, -2.09, 0.86, s * 0.62, 0.02),
      box(0.03, 0.05, 0.09, M.plate, -2.17, 0.88, s * 0.50, 0.01),
      box(0.03, 0.04, 0.08, M.amber, -2.13, 0.90, s * 0.70, 0.01)
    ), mv([-1, 0.2, s * 0.3], 0.35), { body: true });
    {
      const mh = box(0.12, 0.10, 0.17, M.paint, 0.63, 1.035, s * 0.94, 0.035);
      const mg = box(0.01, 0.08, 0.14, M.refl, 0.568, 1.035, s * 0.94, 0.004);
      const mb = box(0.09, 0.04, 0.07, M.trim, 0.68, 0.985, s * 0.86, 0.012);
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
    // верх бампера идёт по нижнему краю фар
    patchMesh(M.paint,
      patch(2.04, 2.24, x => (x < XH ? tl(x) : TLF), x => 2 - (x < XH ? tl(x) : TLF)),
      patch(1.86, 2.04, 0.50, 1.0), patch(1.86, 2.04, 1.0, 1.50), patch(XB, 2.24, -TLF, TLF)),
    // нижний воздухозаборник под номером — по поверхности бампера, с поперечиной
    mesh(inwardGeo(patch(2.172, 2.214, 0.945, 1.055, { ds: 0.004 }), -0.0015), M.hole),
    mesh(inwardGeo(patch(2.192, 2.195, 0.95, 1.05, { ds: 0.004 }), -0.004), M.slat),
    box(0.008, 0.11, 0.52, M.plate, 2.244, 0.46, 0, 0.006),
    box(0.006, 0.12, 0.54, M.trim, 2.241, 0.46, 0, 0.006)
  ), mv([1, 0, 0], 0.5), { body: true });
  part('bumper-r', grp(
    patchMesh(M.paint, patch(-2.26, -1.98, 0.42, 1.58)),
    box(0.012, 0.02, 0.10, M.tail, -2.245, 0.47, 0.60, 0.004),
    box(0.012, 0.02, 0.10, M.tail, -2.245, 0.47, -0.60, 0.004),
    box(0.03, 0.04, 1.2, M.trim, -2.235, 0.385, 0, 0.01)
  ), mv([-1, 0, 0], 0.5), { body: true });
  part('windshield', patchMesh(M.glass, patch(0.0, 0.80, -0.24, 0.24)), mv([0.5, 1, 0], 0.45), { body: true });
  part('rear-window', patchMesh(M.glass, patch(-1.70, -1.15, -0.24, 0.24)), mv([-0.5, 1, 0], 0.45), { body: true });
  hinged('trunk-lid', [
    patchMesh(M.paint, patch(-2.10, -1.70, -0.24, 0.24), patch(-2.26, -2.10, -0.10, 0.10)),
    box(0.012, 0.016, 0.56, M.chrome, -2.255, 0.875, 0, 0.006),
    box(0.008, 0.11, 0.52, M.plate, -2.262, 0.785, 0, 0.006),
    box(0.006, 0.125, 0.545, M.trim, -2.259, 0.785, 0, 0.006),
  ], [-1.70, Yt(-1.70) + 0.01, 0], [0, 0, 1], -1.15, { body: true });
  // лючок бензобака — на заднем левом крыле (по чертежу)
  part('fuel-door', onBody(cyl(0.055, 0.006, M.paint, 'z', 0, 0, 0, 28), -1.52, 0.57, -1, 0.003), mv([0, 0, -1], 0.15), { body: true });
  part('hood-latch', grp(
    box(0.05, 0.06, 0.10, M.steel, 2.02, 0.79, 0, 0.008),
    tube([[2.02, 0.77, -0.03], [1.95, 0.75, -0.55], [1.30, 0.74, -0.72], [0.80, 0.70, -0.72], [0.55, 0.48, -0.70]], 0.004, M.hose, false, 40, 6)
  ), mv([1, 0.4, 0], 0.25));

  // силовой кузов: крыша, стойки, пороги, пол, щит
  {
    const sh = [
      patch(-1.15, 0.0, -0.24, 0.24),
      patch(-1.70, 0.80, 0.24, 0.29), patch(-1.70, 0.80, -0.29, -0.24),
      patch(-0.92, 0.92, 0.86, 0.92), patch(-0.92, 0.92, -0.92, -0.86),
      patch(0.76, 0.80, 0.29, 0.86), patch(0.76, 0.80, -0.86, -0.29),
    ];
    const s = patchMesh(M.paint, ...sh);
    const pillars = patchMesh(M.trim,
      patch(-0.36, -0.31, 0.29, 0.50), patch(-0.36, -0.31, -0.50, -0.29),
      patch(-1.12, -1.10, 0.29, 0.50), patch(-1.12, -1.10, -0.50, -0.29),
      patch(-1.70, 0.80, 0.285, 0.30, { inset: -0.002 }), patch(-1.70, 0.80, -0.30, -0.285, { inset: -0.002 }));
    const floor = [
      box(1.26, 0.012, 1.50, M.shell, 0.13, 0.24, 0, 0),       // пол передний
      box(1.18, 0.13, 0.28, M.shell, 0.15, 0.305, 0, 0.01),     // тоннель
      box(0.62, 0.012, 1.50, M.shell, -0.80, 0.445, 0, 0),      // пол под задним сиденьем
      box(0.012, 0.21, 1.50, M.shell, -0.49, 0.34, 0, 0),       // ступень
      box(0.95, 0.012, 1.40, M.shell, -1.58, 0.42, 0, 0),       // пол багажника
      box(0.012, 0.62, 1.44, M.shell, 0.76, 0.62, 0, 0),        // моторный щит
      box(0.40, 0.012, 1.40, M.shell, -1.48, 1.02, 0, 0),       // полка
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
      bay.push(box(1.05, 0.05, 0.09, M.paint, 1.50, 0.865, z * 0.715, 0.012));
      bay.push(box(0.80, 0.15, 0.012, M.paint, 1.62, 0.78, z * 0.675, 0.004));
      bay.push(box(0.05, 0.54, 0.06, M.paint, 2.05, 0.59, z * 0.62, 0.01));
    }
    bay.push(box(0.02, 0.40, 1.20, M.black, 0.775, 0.66, 0, 0.006));
    bay.push(box(0.14, 0.012, 1.40, M.paint, 0.84, 0.905, 0, 0.004));
    const floorP = floor.map(b => b);
    floorP[7].material = M.paint; floorP[8].material = M.paint;
    part('body-shell', grp(s, pillars, ...floorP, ...bay), null, { body: true });
  }

  /* ================= ДВИГАТЕЛЬ 4G18 ================= */
  const EX = 1.47, CRY = 0.48; // центр мотора по X и ось коленвала по Y
  const CYLZ = [0.005, 0.095, 0.185, 0.275];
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
  part('plug-seals', grp(...CYLZ.map(z => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 18), M.rubber); r.rotation.x = PI / 2; r.position.set(EX, 0.94, z); return r; })), mv([0, 1, 0], 0.25));
  part('pcv-hose', grp(
    cyl(0.01, 0.025, M.black, 'y', EX - 0.06, 0.96, 0.30, 10),
    tube([[EX - 0.06, 0.97, 0.30], [1.36, 0.985, 0.31], [1.26, 0.90, 0.28], [1.20, 0.835, 0.24]], 0.007, M.hose, false, 24, 6)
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
  part('valve-cover', grp(
    box(0.20, 0.07, 0.40, M.alu, EX, 0.915, 0.14, 0.03),
    box(0.16, 0.008, 0.30, M.steel, EX, 0.952, 0.14, 0.004),
    box(0.06, 0.006, 0.20, M.dark, EX + 0.06, 0.957, 0.10, 0.002),
    cyl(0.026, 0.022, M.black, 'y', EX + 0.05, 0.958, 0.25, 20)
  ), mv([0, 1, 0], 0.3));
  part('spark-plugs', grp(...CYLZ.map(z => grp(
    cyl(0.009, 0.06, M.steel, 'y', EX, 0.86, z, 12),
    cyl(0.011, 0.03, M.tank, 'y', EX, 0.90, z, 12)
  ))), mv([0, 1, 0], 0.32));
  part('ignition', grp(
    box(0.08, 0.06, 0.09, M.black, EX - 0.07, 0.93, -0.11, 0.01),
    ...CYLZ.map(z => cyl(0.012, 0.03, M.black, 'y', EX, 0.958, z, 12)),
    ...CYLZ.map(z => tube([[EX - 0.05, 0.955, -0.09], [EX - 0.04, 0.972, (z - 0.09) / 2], [EX, 0.968, z]], 0.006, M.hose, false, 24, 6))
  ), mv([0, 1, -0.2], 0.25));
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
  part('dipstick', grp(cyl(0.004, 0.42, M.steel, 'y', 1.60, 0.69, -0.03, 6), box(0.03, 0.02, 0.01, M.yellow, 1.60, 0.905, -0.03, 0.004)), mv([0, 1, 0], 0.35));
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
  part('alternator', grp(
    cyl(0.065, 0.13, M.alu, 'z', 1.67, 0.585, 0.30, 24),
    cyl(0.03, 0.025, M.steel, 'z', 1.67, 0.585, 0.43, 16),
    box(0.03, 0.02, 0.02, M.red, 1.67, 0.655, 0.27, 0.004)
  ), mv([1, 0, 0.5], 0.35));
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
  part('radiator', grp(
    box(0.03, 0.40, 1.04, M.dark, 1.99, 0.58, -0.02, 0.004),
    box(0.04, 0.42, 0.05, M.black, 1.99, 0.58, -0.565, 0.01),
    box(0.04, 0.42, 0.05, M.black, 1.99, 0.58, 0.525, 0.01)
  ), mv([0, 1, 0], 0.6));
  part('fans', grp(
    ...[-0.26, 0.24].map(z => grp(
      box(0.04, 0.34, 0.44, M.black, 1.945, 0.57, z, 0.01),
      cyl(0.15, 0.015, M.plastic, 'x', 1.93, 0.57, z, 24),
      cyl(0.04, 0.06, M.dark, 'x', 1.91, 0.57, z, 16)
    ))
  ), mv([0, 1, 0], 0.55));
  part('condenser', box(0.02, 0.38, 1.10, M.iron, 2.03, 0.58, -0.02, 0.003), mv([1, 0.3, 0], 0.4));
  part('coolant-tank', grp(
    box(0.05, 0.12, 0.08, M.tank, 1.925, 0.775, -0.615, 0.012),
    cyl(0.016, 0.015, M.black, 'y', 1.925, 0.842, -0.615, 12),
    tube([[1.925, 0.80, -0.575], [1.96, 0.82, -0.40], [1.985, 0.815, -0.23]], 0.005, M.hose, false, 16, 6)
  ), mv([0, 1, 0], 0.3));
  part('rad-hose-upper', tube([[1.985, 0.775, -0.18], [1.80, 0.80, -0.15], [1.66, 0.80, -0.12], [1.56, 0.79, -0.09]], 0.018, M.hose, false, 30, 8), mv([0, 1, 0], 0.25));
  part('rad-hose-lower', tube([[1.98, 0.40, -0.50], [1.82, 0.46, -0.40], [1.68, 0.62, -0.18], [1.60, 0.68, -0.11]], 0.018, M.hose, false, 30, 8), mv([0.5, -0.4, -0.5], 0.25));
  part('washer-tank', grp(box(0.12, 0.20, 0.12, M.washer, 1.95, 0.50, 0.68, 0.02), cyl(0.018, 0.20, M.washer, 'y', 1.90, 0.68, 0.70, 10)), mv([0.3, -0.5, 1], 0.35));
  part('ps-reservoir', grp(cyl(0.045, 0.09, M.tank, 'y', 1.62, 0.825, 0.60, 24), cyl(0.03, 0.02, M.black, 'y', 1.62, 0.88, 0.60, 16)), mv([0, 1, 0], 0.25));

  /* ================= ТОРМОЗА (гидравлика) ================= */
  part('brake-booster', cyl(0.12, 0.14, M.black, 'x', 0.85, 0.76, -0.42, 32), mv([0.3, 0.5, -0.4], 0.35));
  part('master-cyl', grp(cyl(0.03, 0.16, M.alu, 'x', 1.0, 0.78, -0.42, 16), box(0.07, 0.06, 0.09, M.tank, 1.0, 0.84, -0.42, 0.01), cyl(0.024, 0.02, M.black, 'y', 1.0, 0.88, -0.40, 16)), mv([0.6, 0.6, 0], 0.3));

  /* ================= ЭЛЕКТРИКА ================= */
  part('battery', grp(
    box(0.17, 0.19, 0.25, M.battery, 1.78, 0.74, -0.55, 0.01),
    box(0.15, 0.012, 0.23, M.dark, 1.78, 0.838, -0.55, 0.004),
    box(0.002, 0.08, 0.16, M.blue, 1.866, 0.75, -0.55, 0.001),
    cyl(0.012, 0.02, M.red, 'y', 1.74, 0.85, -0.46, 10),
    cyl(0.012, 0.02, M.black, 'y', 1.74, 0.85, -0.64, 10),
    box(0.03, 0.012, 0.27, M.steel, 1.80, 0.848, -0.55, 0.004),
    box(0.19, 0.012, 0.27, M.black, 1.78, 0.64, -0.55, 0.004)
  ), mv([0, 1, 0], 0.5));
  part('fusebox-engine', grp(box(0.20, 0.09, 0.15, M.black, 1.52, 0.835, -0.60, 0.012), box(0.19, 0.012, 0.14, M.plastic, 1.52, 0.885, -0.60, 0.006), box(0.03, 0.02, 0.03, M.steel, 1.43, 0.89, -0.60, 0.004)), mv([0, 1, 0], 0.3));
  // силовые провода: плюс — через блок вставок на клемме к стартеру и блоку, минус — на кузов и мотор
  part('battery-cables', grp(
    box(0.05, 0.03, 0.06, M.black, 1.74, 0.875, -0.43, 0.006),
    tube([[1.74, 0.87, -0.43], [1.66, 0.86, -0.40], [1.50, 0.70, -0.36], [1.36, 0.58, -0.25], [1.29, 0.53, -0.18]], 0.008, M.red, false, 40, 8),
    tube([[1.74, 0.87, -0.43], [1.70, 0.88, -0.52], [1.66, 0.87, -0.60]], 0.005, M.red, false, 16, 6),
    tube([[1.74, 0.865, -0.64], [1.80, 0.84, -0.70], [1.88, 0.70, -0.70], [1.92, 0.60, -0.66]], 0.007, M.hose, false, 24, 6),
    tube([[1.74, 0.865, -0.64], [1.62, 0.80, -0.50], [1.52, 0.66, -0.12], [1.50, 0.62, -0.08]], 0.005, M.hose, false, 24, 6)
  ), mv([0, 1, 0], 0.2));
  // жгут проводов двигателя: вдоль впускной стороны к форсункам, датчикам и через щит к ЭБУ
  part('engine-harness', grp(
    tube([[0.77, 0.78, 0.36], [0.95, 0.86, 0.30], [1.26, 0.90, 0.30], [1.30, 0.90, 0.10], [1.30, 0.90, -0.06], [1.40, 0.88, -0.12], [1.50, 0.80, -0.13]], 0.011, M.black, false, 60, 8),
    ...CYLZ.map(z => tube([[1.30, 0.90, z], [1.325, 0.875, z]], 0.004, M.black, false, 4, 5)),
    tube([[1.30, 0.90, -0.06], [1.24, 0.86, -0.12], [1.23, 0.80, -0.12]], 0.005, M.black, false, 10, 5),
    tube([[1.30, 0.90, 0.10], [1.22, 0.88, 0.07], [1.18, 0.865, 0.06]], 0.005, M.black, false, 10, 5),
    tube([[1.26, 0.90, 0.30], [1.30, 0.80, 0.38], [1.36, 0.60, 0.40], [1.40, 0.47, 0.38]], 0.005, M.black, false, 16, 5),
    tube([[1.50, 0.80, -0.13], [1.40, 0.66, -0.10], [1.33, 0.53, 0.14]], 0.005, M.black, false, 16, 5)
  ), mv([0, 1, 0], 0.25));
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
  part('heater-hoses', grp(
    tube([[0.76, 0.64, 0.06], [1.0, 0.62, 0.10], [1.20, 0.60, -0.02], [1.33, 0.62, -0.07]], 0.012, M.hose, false, 30, 8),
    tube([[0.76, 0.58, 0.10], [1.0, 0.56, 0.14], [1.22, 0.55, 0.0], [1.33, 0.56, -0.06]], 0.012, M.hose, false, 30, 8)
  ), mv([0, 1, 0], 0.2));
  part('radiator-cap', grp(cyl(0.024, 0.018, M.yellow, 'y', 1.99, 0.81, -0.21, 20), cyl(0.018, 0.03, M.alu, 'y', 1.99, 0.79, -0.21, 16)), mv([0, 1, 0], 0.2));
  part('ecu', box(0.03, 0.15, 0.18, M.alu, 0.565, 0.70, 0.40, 0.006), mv([-1, -0.3, 0], 0.32));
  part('fusebox-cabin', box(0.04, 0.13, 0.10, M.plastic, 0.47, 0.60, -0.66, 0.008), mv([-1, 0, 0], 0.25));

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
  part('shifter', grp(
    cylBetween([0.20, 0.44, 0], [0.18, 0.60, 0], 0.008, M.steel),
    sphere(0.028, M.black, 0.18, 0.62, 0),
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
    tube([[0.98, 0.76, -0.44], [0.85, 0.40, -0.44], [0.40, 0.21, -0.42], [-0.40, 0.21, 0.40], [-0.95, 0.21, 0.52], [-1.15, 0.30, 0.58], [-1.28, 0.38, 0.64]], 0.004, M.copper, false, 60, 6)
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
  part('steering-column', grp(
    tube([[1.12, 0.45, -0.30], [0.95, 0.53, -0.33], [0.78, 0.63, -0.355], [0.58, 0.77, -0.37]], 0.011, M.steel, false, 30, 8),
    cylBetween([0.58, 0.77, -0.37], [0.30, 0.90, -0.37], 0.035, M.plastic)
  ), mv([-1, 0.4, 0], 0.3));
  {
    const sw = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.017, 10, 48), M.black);
    ring.rotation.y = PI / 2; sw.add(ring);
    const hub = cyl(0.075, 0.06, M.black, 'x', 0.02, 0, 0, 24); sw.add(hub);
    [0, 2.1, -2.1].forEach(a => { const sp = box(0.02, 0.16, 0.03, M.dark, 0, -Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.005); sp.rotation.x = a; sw.add(sp); });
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
      cylBetween([-1.22, 0.48, z(0.40)], [-1.30, 0.46, z(0.60)], 0.013, M.iron, 10),
      box(0.06, 0.20, 0.05, M.iron, -1.30, 0.34, z(0.62), 0.01),
      cyl(0.105, 0.004, M.steel, 'z', -1.30, 0.31, z(0.632), 32)
    ), mv([0, -1, s * 0.3], 0.25));
    part('shock-r' + sd, grp(
      cylBetween([-1.36, 0.30, z(0.60)], [-1.40, 0.62, z(0.56)], 0.024, M.dark),
      cylBetween([-1.40, 0.62, z(0.56)], [-1.41, 0.82, z(0.55)], 0.008, M.steel),
      helix([-1.385, 0.48, z(0.575)], [-1.408, 0.78, z(0.552)], 0.06, 5.5, 0.008, M.red),
      cyl(0.055, 0.035, M.rubber, 'y', -1.41, 0.83, z(0.55))
    ), mv([0, 1, 0], 0.4));
    part('drum-r' + sd, cyl(0.10, 0.06, M.iron, 'z', -1.30, 0.31, z(0.665), 36), mv([0, 0, s], 0.3));
    const sh = new THREE.Group();
    [0.25, PI + 0.25].forEach(a0 => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.012, 6, 24, PI * 0.78), M.copper); t.rotation.z = a0; sh.add(t); });
    sh.position.set(-1.30, 0.31, z(0.665));
    part('shoes-r' + sd, sh, mv([0, 0.4, s], 0.3));
  }
  part('handbrake', grp(
    cylBetween([-0.12, 0.49, 0.0], [0.06, 0.53, 0.0], 0.012, M.black),
    tube([[-0.05, 0.25, 0], [-0.45, 0.20, 0.30], [-0.95, 0.21, 0.56], [-1.27, 0.30, 0.62]], 0.004, M.steel, false, 30, 6),
    tube([[-0.05, 0.25, 0], [-0.45, 0.20, -0.30], [-0.95, 0.21, -0.56], [-1.27, 0.30, -0.62]], 0.004, M.steel, false, 30, 6)
  ), mv([0, 1, 0], 0.22));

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
  part('dashboard', grp(
    box(0.34, 0.30, 1.44, M.dash, 0.57, 0.80, 0, 0.05),
    box(0.10, 0.30, 0.26, M.dash, 0.45, 0.56, 0, 0.02)
  ), mv([-1, 0.25, 0], 0.55));
  part('cluster', grp(
    box(0.06, 0.13, 0.30, M.black, 0.40, 0.88, -0.37, 0.01),
    box(0.12, 0.02, 0.34, M.dash, 0.43, 0.955, -0.37, 0.008),
    cyl(0.045, 0.005, M.gauge, 'x', 0.369, 0.88, -0.44, 24),
    cyl(0.045, 0.005, M.gauge, 'x', 0.369, 0.88, -0.30, 24)
  ), mv([-1, 0, 0], 0.25));
  part('radio', box(0.06, 0.10, 0.18, M.black, 0.405, 0.74, 0, 0.008), mv([-1, 0, 0], 0.25));
  part('glovebox', grp(box(0.03, 0.15, 0.36, M.dash, 0.385, 0.70, 0.38, 0.01), box(0.15, 0.13, 0.34, M.plastic, 0.47, 0.70, 0.38, 0.01)), mv([-1, -0.35, 0], 0.28));
  part('blower', grp(box(0.16, 0.20, 0.24, M.black, 0.66, 0.62, 0.40, 0.02), cyl(0.07, 0.08, M.dark, 'y', 0.64, 0.48, 0.40, 24)), mv([-0.6, -1, 0], 0.3));
  part('cabin-filter', box(0.15, 0.025, 0.22, M.filter, 0.65, 0.69, 0.40, 0.004), mv([-1, 0, 0], 0.4));
  part('heater', grp(
    box(0.20, 0.26, 0.38, M.black, 0.62, 0.62, 0.02, 0.02),
    box(0.04, 0.18, 0.22, M.copper, 0.62, 0.60, 0.02, 0.004)
  ), mv([-1, -0.2, 0], 0.4));
  part('pedals', grp(
    ...[-0.50, -0.38, -0.25].map((z, i) => grp(
      cylBetween([0.66, 0.70, z], [0.56, 0.40, z], 0.008, M.steel),
      box(0.02, 0.07, i === 2 ? 0.05 : 0.07, M.rubber, 0.55, 0.38, z, 0.006)
    )),
    box(0.10, 0.06, 0.30, M.dark, 0.67, 0.71, -0.38, 0.008)
  ), mv([-1, 0, 0], 0.25));
  part('console', box(0.62, 0.16, 0.24, M.dash, 0.08, 0.40, 0, 0.03), mv([0, 1, 0], 0.32));
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'l' : 'r';
    const back = box(0.10, 0.60, 0.48, M.fabric, -0.26, 0.78, s * 0.37, 0.04); back.rotation.z = 0.25;
    part('seat-f' + sd, grp(
      box(0.40, 0.08, 0.40, M.dark, 0.0, 0.29, s * 0.37, 0.01),
      box(0.50, 0.12, 0.50, M.fabric, 0.02, 0.40, s * 0.37, 0.04),
      back,
      box(0.08, 0.14, 0.26, M.fabric, -0.355, 1.15, s * 0.37, 0.03)
    ), mv([0, 0.25, s], 1.0));
    part('trim-f' + sd, grp(
      patchMesh(M.dash, patch(-0.30, 0.75, ...(s < 0 ? [-0.82, -0.50] : [0.50, 0.82]), { inset: 0.075, noArch: true })),
      box(0.30, 0.04, 0.06, M.fabric, 0.15, 0.65, s * 0.74, 0.01)
    ), mv([0, 0.15, -s], 0.25));
    part('winreg-f' + sd, grp(
      box(0.02, 0.40, 0.01, M.steel, 0.05, 0.74, s * 0.80, 0.003),
      box(0.02, 0.40, 0.01, M.steel, 0.42, 0.74, s * 0.80, 0.003),
      box(0.40, 0.025, 0.012, M.steel, 0.235, 0.88, s * 0.80, 0.003),
      cyl(0.04, 0.05, M.dark, 'z', 0.24, 0.60, s * 0.79, 16)
    ), mv([0, 0.2, -s], 0.3));
  }
  part('seat-r-cushion', box(0.48, 0.13, 1.20, M.fabric, -0.78, 0.53, 0, 0.04), mv([0, 1, 0], 0.4));
  {
    const rb = box(0.10, 0.58, 1.24, M.fabric, -1.10, 0.86, 0, 0.04); rb.rotation.z = 0.3;
    part('seat-r-back', rb, mv([0.3, 1, 0], 0.4));
  }
  part('wipers', grp(
    cylBetween([0.86, 0.975, -0.42], [0.58, 1.13, -0.66], 0.008, M.trim),
    cylBetween([0.86, 0.975, 0.02], [0.58, 1.13, -0.20], 0.008, M.trim),
    cylBetween([0.62, 1.11, -0.78], [0.54, 1.155, -0.54], 0.006, M.trim),
    cylBetween([0.62, 1.11, -0.32], [0.54, 1.155, -0.08], 0.006, M.trim),
    cylBetween([0.86, 0.94, -0.42], [0.86, 0.94, 0.02], 0.006, M.steel)
  ), mv([0.4, 1, 0], 0.3));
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

  return { root, parts, meta };
};
