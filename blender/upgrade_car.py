# Доработка самой машины в Blender (без изменения окружения):
#   кузов — сварка швов, сглаживание, металлик с «блёстками» под лаком;
#   железо — сварка вершин, фаски на острых кромках, литая фактура алюминия и чугуна;
#   колёса — новые шины 195/60 R15 с канавками и ламелями протектора, литой 5-спицевый диск, 4 гайки (4x100);
#   салон — ткань сидений.
# Вызывается из showcase.py: upgrade_car.apply(PARTS, BODY, CENTER)
import bpy, bmesh, math
from mathutils import Vector, Matrix

def _bsdf(m):
    if not m or not m.use_nodes:
        return None
    return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)

def _set(b, name, val):
    if name in b.inputs:
        b.inputs[name].default_value = val

def _meshes(obj):
    return [c for c in [obj] + list(obj.children_recursive) if c.type == 'MESH']

def _weld(o, smooth_angle, quads=False):
    me = o.data
    if me.users > 1:
        o.data = me = me.copy()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    if quads:   # сетка кузова — снова четырёхугольники, чтобы сглаживание шло ровно
        bmesh.ops.join_triangles(bm, faces=bm.faces, angle_face_threshold=math.radians(40), angle_shape_threshold=math.radians(60))
    bm.to_mesh(me); bm.free()
    try:
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:
        pass
    me.shade_smooth()
    if hasattr(me, 'set_sharp_from_angle'):
        me.set_sharp_from_angle(angle=math.radians(smooth_angle))

# ---------- материалы ----------
def _flakes(m):
    # металлик: каждая «чешуйка» чуть по-своему наклоняет нормаль базового слоя, лак сверху гладкий
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 2600
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sub = nt.nodes.new('ShaderNodeVectorMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = (0.5, 0.5, 0.5)
    scl = nt.nodes.new('ShaderNodeVectorMath'); scl.operation = 'SCALE'; scl.inputs['Scale'].default_value = 0.12
    add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'
    nrm = nt.nodes.new('ShaderNodeVectorMath'); nrm.operation = 'NORMALIZE'
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    nt.links.new(vor.outputs['Color'], sub.inputs[0]); nt.links.new(sub.outputs[0], scl.inputs[0])
    nt.links.new(scl.outputs[0], add.inputs[0]); nt.links.new(geo.outputs['Normal'], add.inputs[1])
    nt.links.new(add.outputs[0], nrm.inputs[0]); nt.links.new(nrm.outputs[0], b.inputs['Normal'])
    _set(b, 'Metallic', 0.88); _set(b, 'Roughness', 0.3)
    _set(b, 'Coat Weight', 1.0); _set(b, 'Coat Roughness', 0.015); _set(b, 'Coat IOR', 1.5)

def _cast(m, scale, strength, rough=None):
    # литьё/шероховатость: мелкий шум в нормаль и чуть разная шероховатость
    nt = m.node_tree; b = _bsdf(m)
    if any(n.type == 'BUMP' for n in nt.nodes):
        return
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 6
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = strength; bump.inputs['Distance'].default_value = 0.002
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    if rough is not None:
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rough[0]; mr.inputs['To Max'].default_value = rough[1]
        nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])

def _fabric(m):
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    w1 = nt.nodes.new('ShaderNodeTexWave'); w1.inputs['Scale'].default_value = 260; w1.wave_type = 'BANDS'; w1.bands_direction = 'X'
    w2 = nt.nodes.new('ShaderNodeTexWave'); w2.inputs['Scale'].default_value = 260; w2.wave_type = 'BANDS'; w2.bands_direction = 'Z'
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY'
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35; bump.inputs['Distance'].default_value = 0.001
    for w in (w1, w2):
        nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    nt.links.new(w1.outputs['Fac'], mx.inputs[0]); nt.links.new(w2.outputs['Fac'], mx.inputs[1])
    nt.links.new(mx.outputs[0], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    _set(b, 'Roughness', 0.92); _set(b, 'Sheen Weight', 0.6); _set(b, 'Sheen Roughness', 0.4)

def _mat(name, color, metal, rough, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = _bsdf(m)
    _set(b, 'Base Color', (*color, 1)); _set(b, 'Metallic', metal); _set(b, 'Roughness', rough)
    if coat:
        _set(b, 'Coat Weight', coat); _set(b, 'Coat Roughness', 0.03)
    return m

def _tire_mat():
    # резина: протектор с ламелями (узор по углу вокруг оси) + матовые боковины
    m = _mat('tire_up', (0.018, 0.018, 0.02), 0.0, 0.82)
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    ang = nt.nodes.new('ShaderNodeMath'); ang.operation = 'ARCTAN2'
    nt.links.new(sep.outputs['Z'], ang.inputs[0]); nt.links.new(sep.outputs['X'], ang.inputs[1])
    ay = nt.nodes.new('ShaderNodeMath'); ay.operation = 'ABSOLUTE'; nt.links.new(sep.outputs['Y'], ay.inputs[0])
    # фаза «ёлочкой»: угол * 70 + |y| * 55
    a70 = nt.nodes.new('ShaderNodeMath'); a70.operation = 'MULTIPLY'; a70.inputs[1].default_value = 70
    y55 = nt.nodes.new('ShaderNodeMath'); y55.operation = 'MULTIPLY'; y55.inputs[1].default_value = 55
    ph = nt.nodes.new('ShaderNodeMath'); ph.operation = 'ADD'
    sn = nt.nodes.new('ShaderNodeMath'); sn.operation = 'SINE'
    nt.links.new(ang.outputs[0], a70.inputs[0]); nt.links.new(ay.outputs[0], y55.inputs[0])
    nt.links.new(a70.outputs[0], ph.inputs[0]); nt.links.new(y55.outputs[0], ph.inputs[1]); nt.links.new(ph.outputs[0], sn.inputs[0])
    sip = nt.nodes.new('ShaderNodeMapRange'); sip.inputs['From Min'].default_value = 0.82; sip.inputs['From Max'].default_value = 0.95
    nt.links.new(sn.outputs[0], sip.inputs['Value'])
    # маска: только беговая дорожка (радиус > 0.300)
    xx = nt.nodes.new('ShaderNodeMath'); xx.operation = 'MULTIPLY'; zz = nt.nodes.new('ShaderNodeMath'); zz.operation = 'MULTIPLY'
    nt.links.new(sep.outputs['X'], xx.inputs[0]); nt.links.new(sep.outputs['X'], xx.inputs[1])
    nt.links.new(sep.outputs['Z'], zz.inputs[0]); nt.links.new(sep.outputs['Z'], zz.inputs[1])
    r2 = nt.nodes.new('ShaderNodeMath'); r2.operation = 'ADD'; nt.links.new(xx.outputs[0], r2.inputs[0]); nt.links.new(zz.outputs[0], r2.inputs[1])
    rr = nt.nodes.new('ShaderNodeMath'); rr.operation = 'SQRT'; nt.links.new(r2.outputs[0], rr.inputs[0])
    mk = nt.nodes.new('ShaderNodeMapRange'); mk.inputs['From Min'].default_value = 0.300; mk.inputs['From Max'].default_value = 0.303
    nt.links.new(rr.outputs[0], mk.inputs['Value'])
    hm = nt.nodes.new('ShaderNodeMath'); hm.operation = 'MULTIPLY'
    nt.links.new(sip.outputs['Result'], hm.inputs[0]); nt.links.new(mk.outputs['Result'], hm.inputs[1])
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    nt.links.new(hm.outputs[0], inv.inputs[1])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 1.0; bump.inputs['Distance'].default_value = 0.004
    nt.links.new(inv.outputs[0], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    # боковина матовая, у борта — тонкие кольцевые рёбра (как на настоящей шине)
    ring = nt.nodes.new('ShaderNodeMath'); ring.operation = 'MULTIPLY'; ring.inputs[1].default_value = 1400
    nt.links.new(rr.outputs[0], ring.inputs[0])
    rs = nt.nodes.new('ShaderNodeMath'); rs.operation = 'SINE'; nt.links.new(ring.outputs[0], rs.inputs[0])
    near = nt.nodes.new('ShaderNodeMapRange'); near.inputs['From Min'].default_value = 0.222; near.inputs['From Max'].default_value = 0.212
    nt.links.new(rr.outputs[0], near.inputs['Value'])
    rm = nt.nodes.new('ShaderNodeMath'); rm.operation = 'MULTIPLY'
    nt.links.new(rs.outputs[0], rm.inputs[0]); nt.links.new(near.outputs['Result'], rm.inputs[1])
    bump2 = nt.nodes.new('ShaderNodeBump'); bump2.inputs['Strength'].default_value = 0.5; bump2.inputs['Distance'].default_value = 0.0006
    nt.links.new(rm.outputs[0], bump2.inputs['Height']); nt.links.new(bump.outputs['Normal'], bump2.inputs['Normal'])
    nt.links.new(bump2.outputs['Normal'], b.inputs['Normal'])
    rmix = nt.nodes.new('ShaderNodeMapRange'); rmix.inputs['To Min'].default_value = 0.9; rmix.inputs['To Max'].default_value = 0.78
    nt.links.new(mk.outputs['Result'], rmix.inputs['Value']); nt.links.new(rmix.outputs['Result'], b.inputs['Roughness'])
    _set(b, 'Specular IOR Level', 0.18)
    return m

# ---------- геометрия колеса ----------
def _revolve(name, prof, segs, mat):
    # prof: [(r, w)] — радиус от оси и смещение вдоль оси; ось колеса = локальная Y
    bm = bmesh.new(); rings = []
    for i in range(segs):
        a = 2 * math.pi * i / segs; ca, sa = math.cos(a), math.sin(a)
        rings.append([bm.verts.new((r * ca, w, r * sa)) for r, w in prof])
    for i in range(segs):
        A, B = rings[i], rings[(i + 1) % segs]
        for j in range(len(prof) - 1):
            bm.faces.new((A[j], A[j + 1], B[j + 1], B[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    # нормали наружу — от оси колеса
    for f in bm.faces:
        c = f.calc_center_median(); out = Vector((c.x, 0, c.z))
        if out.length < 1e-4:
            out = Vector((0, c.y, 0))
        if f.normal.dot(out) < 0:
            f.normal_flip()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.shade_smooth()
    if hasattr(me, 'set_sharp_from_angle'):
        me.set_sharp_from_angle(angle=math.radians(40))
    o = bpy.data.objects.new(name, me); o.data.materials.append(mat)
    return o

def _spoke_mesh(name, s, mat):
    # 5 спиц: сужаются от ступицы к ободу, лицевая сторона с прогибом внутрь («тарелка»)
    bm = bmesh.new()
    for k in range(5):
        a0 = 2 * math.pi * k / 5 + math.pi / 2
        st = []
        for t in [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]:
            r = 0.055 + (0.181 - 0.055) * t
            hw = (0.030 * (1 - t) + 0.017 * t) * (1.15 if t > 0.9 else 1.0)
            face_w = s * (0.064 + 0.012 * (1 - t) ** 1.5)   # лицо спицы: у ступицы выпуклее
            back_w = face_w - s * (0.026 - 0.008 * t)
            ca, sa = math.cos(a0), math.sin(a0)
            tx, tz = -sa, ca   # поперёк спицы
            cx, cz = r * ca, r * sa
            st.append([bm.verts.new((cx + tx * d, w, cz + tz * d)) for d, w in [(-hw, face_w), (hw, face_w), (hw, back_w), (-hw, back_w)]])
        for i in range(len(st) - 1):
            A, B = st[i], st[i + 1]
            for j in range(4):
                bm.faces.new((A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j]))
        bm.faces.new(st[0][::-1]); bm.faces.new(st[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.data.materials.append(mat)
    bev = o.modifiers.new('bev', 'BEVEL'); bev.width = 0.004; bev.segments = 3; bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(40)
    o.modifiers.new('sub', 'SUBSURF').levels = 1
    me.shade_smooth()
    return o

def _wheel(part_obj, center, mats):
    s = 1.0 if center.y > 0 else -1.0   # наружу по оси Y
    made = []
    def place(o):
        o.matrix_world = Matrix.Translation(center)
        bpy.context.scene.collection.objects.link(o)
        o.parent = part_obj; o.matrix_parent_inverse = part_obj.matrix_world.inverted()
        made.append(o)
    # шина 195/60 R15: бортик, выпуклая боковина, плечо, 4 продольные канавки
    side = [(0.191, 0.079), (0.196, 0.088), (0.212, 0.095), (0.236, 0.0985), (0.262, 0.0985), (0.284, 0.095), (0.297, 0.089), (0.3040, 0.080), (0.3072, 0.070)]
    tread = []
    for w0, w1 in [(0.064, 0.052), (0.028, 0.016)]:
        tread += [(0.3075, w0), (0.2985, w0 - 0.0015), (0.2985, w1 + 0.0015), (0.3075, w1)]
    half = side + tread
    prof = [(r, -w) for r, w in half] + [(0.3075, 0.0)] + [(r, w) for r, w in reversed(half)]
    place(_revolve('tire', prof, 180, mats['tire']))
    # обод: полка, закраина, «барабан» внутри
    rim_prof = [(0.183, -0.080), (0.194, -0.083), (0.198, -0.077), (0.188, -0.070), (0.186, 0.060), (0.188, 0.070), (0.199, 0.077), (0.196, 0.084), (0.184, 0.083), (0.176, 0.074)]
    place(_revolve('rim', [(r, w * s) for r, w in rim_prof], 96, mats['rim']))
    place(_spoke_mesh('spokes', s, mats['rim']))
    # ступица, колпачок, гайки
    hub = [(0.0, 0.058), (0.040, 0.060), (0.062, 0.062), (0.066, 0.068), (0.062, 0.078), (0.040, 0.080), (0.030, 0.081)]
    place(_revolve('hub', [(r, w * s) for r, w in hub], 64, mats['rim']))
    cap = [(0.0, 0.090), (0.016, 0.089), (0.026, 0.086), (0.030, 0.080)]
    place(_revolve('cap', [(r, w * s) for r, w in cap], 48, mats['chrome']))
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        nut = [(0.0, 0.094), (0.006, 0.094), (0.0095, 0.091), (0.0095, 0.078)]
        o = _revolve('nut', [(r, w * s) for r, w in nut], 6, mats['chrome'])
        bm_shift = Matrix.Translation((0.05 * math.cos(a), 0, 0.05 * math.sin(a)))
        o.data.transform(bm_shift)
        place(o)
    return made

# ---------- главное ----------
def apply(PARTS, BODY, CENTER):
    flakes = cast = fab = bev = 0
    WHEELS = [n for n in PARTS if n in ('wheel-fl', 'wheel-fr', 'wheel-rl', 'wheel-rr')]
    SEATS = [n for n in PARTS if 'seat' in n]
    for n, part in PARTS.items():
        is_body = n in BODY
        for o in _meshes(part):
            if n in WHEELS:
                continue
            _weld(o, 60 if is_body else 35, quads=is_body)
            for slot in o.material_slots:
                m = slot.material; b = _bsdf(m)
                if not b:
                    continue
                if m.get('kind') == 'paint' and not m.get('flaked'):
                    _flakes(m); m['flaked'] = 1; flakes += 1
                elif n in SEATS and m.get('kind') == 'plastic' and b.inputs['Base Color'].default_value[0] < 0.1:
                    _fabric(m); fab += 1
                elif m.get('kind') == 'metal' and not is_body:
                    c = b.inputs['Base Color'].default_value
                    _cast(m, 260 if c[0] > 0.3 else 160, 0.045 if c[0] > 0.3 else 0.08, (0.3, 0.45)); cast += 1
            if not is_body and len(o.data.polygons) > 8:
                d = o.dimensions
                if min(d) > 0.012:
                    mod = o.modifiers.new('bev', 'BEVEL'); mod.width = 0.0025; mod.segments = 2
                    mod.limit_method = 'ANGLE'; mod.angle_limit = math.radians(70); mod.use_clamp_overlap = True
                    bev += 1
            elif is_body and len(o.data.polygons) > 200:
                sub = o.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
                sub.boundary_smooth = 'PRESERVE_CORNERS'
    # колёса: старые меши (кроме тормоза) прячем, ставим новые
    mats = {'tire': _tire_mat(), 'rim': _mat('rim_alloy', (0.55, 0.57, 0.6), 0.95, 0.22, coat=0.6),
            'chrome': _mat('chrome_up', (0.9, 0.92, 0.94), 1.0, 0.05)}
    nw = 0
    for n in WHEELS:
        for o in _meshes(PARTS[n]):
            o.hide_render = True; o.hide_viewport = True; o['retired'] = 1
        nw += len(_wheel(PARTS[n], CENTER[n], mats))
    print(f'UPGRADE flakes={flakes} cast={cast} fabric={fab} bevel={bev} wheel_meshes={nw}')
