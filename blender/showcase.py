# Витринные рендеры модели Lancer IX в Cycles: студийный свет, реалистичные материалы.
#   blender -b -P showcase.py -- <модель.glb> <папка_вывода> [сэмплы] [ширина] [кадры через запятую]
import bpy, sys, os, math, time
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
here = os.path.dirname(os.path.abspath(__file__))
SRC = argv[0] if len(argv) > 0 else os.path.join(here, 'lancer9_parts.glb')
OUT = argv[1] if len(argv) > 1 else os.path.join(here, 'renders')
SAMPLES = int(argv[2]) if len(argv) > 2 else 160
WIDTH = int(argv[3]) if len(argv) > 3 else 1600
ONLY = set(argv[4].split(',')) if len(argv) > 4 and argv[4] else None
os.makedirs(OUT, exist_ok=True)
HDRI = os.path.join(os.path.dirname(bpy.app.binary_path), '5.3', 'datafiles', 'studiolights', 'world', 'studio.exr')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene

# --- детали: пустышка-родитель с именем id, внутри меши id__N
# (деталь из одного меша выгружена как сам меш с именем id__0 — тоже считаем деталью)
root = next((o for o in sc.objects if o.name == 'Lancer9'), None)
PARTS = {o.name.split('__')[0]: o for o in sc.objects if o.parent == root and o is not root}
BASE = {n: o.matrix_world.copy() for n, o in PARTS.items()}
BODY = {'hood', 'cowl', 'grille', 'fender-l', 'headlight-l', 'door-fl', 'door-rl', 'quarter-l', 'taillight-l', 'mirror-l',
        'fender-r', 'headlight-r', 'door-fr', 'door-rr', 'quarter-r', 'taillight-r', 'mirror-r', 'bumper-f', 'bumper-r',
        'windshield', 'rear-window', 'trunk-lid', 'fuel-door', 'body-shell'}
print('PARTS', len(PARTS))

def part_center(name):
    pts = []
    for c in PARTS[name].children_recursive:
        if c.type == 'MESH':
            pts += [c.matrix_world @ Vector(b) for b in c.bound_box]
    if not pts:
        return PARTS[name].matrix_world.translation.copy()
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (mn + mx) / 2
CENTER = {n: part_center(n) for n in PARTS}

# --- материалы: лак, стекло, хром, резина
def bsdf_of(m):
    if not m or not m.use_nodes:
        return None
    return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
def setin(b, name, val):
    if name in b.inputs:
        b.inputs[name].default_value = val
PAINT = (0.36, 0.39, 0.43, 1)
for m in bpy.data.materials:
    b = bsdf_of(m)
    if not b:
        continue
    base = b.inputs['Base Color'].default_value
    metal = b.inputs['Metallic'].default_value
    rough = b.inputs['Roughness'].default_value
    alpha = b.inputs['Alpha'].default_value
    coat = b.inputs['Coat Weight'].default_value if 'Coat Weight' in b.inputs else 0
    if coat > 0.5:  # кузовная краска: металлик + прозрачный лак
        setin(b, 'Base Color', PAINT); setin(b, 'Metallic', 0.85); setin(b, 'Roughness', 0.28)
        setin(b, 'Coat Weight', 1.0); setin(b, 'Coat Roughness', 0.02); setin(b, 'Coat IOR', 1.5)
        m['kind'] = 'paint'
    elif alpha < 0.95 and rough >= 0.3:  # бачки (антифриз, омыватель, тормозуха) — молочный пластик, не стекло
        setin(b, 'Alpha', 1.0); setin(b, 'Roughness', 0.45); setin(b, 'Transmission Weight', 0.0)
        setin(b, 'Subsurface Weight', 0.25)
        m['kind'] = 'plastic'
    elif alpha < 0.5 and base[0] > 0.4 and base[1] > 0.3:  # прозрачные рассеиватели фар: тонкое стекло без преломления, свет проходит к корпусу
        setin(b, 'Base Color', (0.9, 0.93, 0.95, 1)); setin(b, 'Metallic', 0.0); setin(b, 'Roughness', 0.02)
        setin(b, 'Transmission Weight', 0.0); setin(b, 'Alpha', 0.16)
        m.surface_render_method = 'DITHERED' if hasattr(m, 'surface_render_method') else None
        m['kind'] = 'lens'
    elif alpha < 0.95:  # стекло, рассеиватели фар и фонарей
        setin(b, 'Alpha', 1.0); setin(b, 'Transmission Weight', 1.0); setin(b, 'Roughness', 0.02); setin(b, 'IOR', 1.5)
        red = base[0] > 0.3 and base[1] < 0.1
        setin(b, 'Base Color', (0.7, 0.04, 0.05, 1) if red else (0.85, 0.9, 0.92, 1) if base[0] > 0.4 else (0.55, 0.62, 0.65, 1))
        m.surface_render_method = 'DITHERED' if hasattr(m, 'surface_render_method') else None
        m['kind'] = 'glass'
    elif metal > 0.9 and rough < 0.2:
        setin(b, 'Roughness', 0.06); m['kind'] = 'chrome'
    elif metal < 0.1 and rough > 0.85 and max(base[:3]) < 0.03:
        setin(b, 'Roughness', 0.75); setin(b, 'Specular IOR Level', 0.3); m['kind'] = 'rubber'
    elif metal > 0.5:
        setin(b, 'Roughness', min(0.5, rough + 0.05)); m['kind'] = 'metal'
    else:
        m['kind'] = 'plastic'

# --- доработка самой машины (флаг up): фаски, сглаживание, металлик, новые колёса
UP = len(argv) > 5 and argv[5] == 'up'
if UP:
    sys.path.insert(0, here)
    import upgrade_car
    upgrade_car.apply(PARTS, BODY, CENTER)

# --- студия: тёмный фон для камеры, HDRI для отражений, софтбоксы, глянцевый пол
world = bpy.data.worlds.new('studio'); sc.world = world; world.use_nodes = True
nt = world.node_tree; nt.nodes.clear()
env = nt.nodes.new('ShaderNodeTexEnvironment')
if os.path.exists(HDRI):
    env.image = bpy.data.images.load(HDRI)
bg_env = nt.nodes.new('ShaderNodeBackground'); bg_env.inputs[1].default_value = 0.45
bg_cam = nt.nodes.new('ShaderNodeBackground'); bg_cam.inputs[0].default_value = (0.012, 0.016, 0.024, 1); bg_cam.inputs[1].default_value = 1
lp = nt.nodes.new('ShaderNodeLightPath'); mix = nt.nodes.new('ShaderNodeMixShader'); outw = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(env.outputs[0], bg_env.inputs[0])
nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
nt.links.new(bg_env.outputs[0], mix.inputs[1]); nt.links.new(bg_cam.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], outw.inputs[0])

def area(name, loc, rot, size, energy, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = energy; l.color = color
    o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = rot; sc.collection.objects.link(o)
    return o
area('key', (1.0, 0.0, 5.0), (0, 0, 0), (6.0, 2.5), 650)
area('rimL', (-1.0, 5.5, 2.2), (math.radians(-70), 0, 0), (6.0, 1.0), 380, (0.75, 0.88, 1.0))
area('rimR', (-1.0, -5.5, 2.2), (math.radians(70), 0, 0), (6.0, 1.0), 380, (0.75, 0.88, 1.0))
area('front', (6.0, 0.0, 1.6), (0, math.radians(75), 0), (2.0, 3.0), 140)

bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
floor = bpy.context.active_object; floor.name = 'floor'
fm = bpy.data.materials.new('floor'); fm.use_nodes = True
fb = bsdf_of(fm); setin(fb, 'Base Color', (0.012, 0.014, 0.018, 1)); setin(fb, 'Roughness', 0.18); setin(fb, 'Specular IOR Level', 0.6)
floor.data.materials.append(fm)

cam_data = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_data); sc.collection.objects.link(cam); sc.camera = cam

sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e:
    print('GPU off:', e)
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPTIX'
except Exception: pass
sc.cycles.max_bounces = 8; sc.cycles.transmission_bounces = 8; sc.cycles.glossy_bounces = 4
sc.render.resolution_x = WIDTH; sc.render.resolution_y = int(WIDTH * 9 / 16)
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
sc.view_settings.look = 'None'

# --- помощники для кадров
def reset():
    for n, o in PARTS.items():
        o.matrix_world = BASE[n]
        for c in [o] + list(o.children_recursive):
            c.hide_render = bool(c.get('retired'))
    floor.hide_render = False
def hide(names, keep=None):
    for n, o in PARTS.items():
        if (names == 'all' and (keep is None or n not in keep)) or (names != 'all' and n in names):
            for c in [o] + list(o.children_recursive):
                c.hide_render = True
def move(name, vec):
    o = PARTS[name]; o.matrix_world = Matrix.Translation(vec) @ o.matrix_world
def rot_hinge(name, axis, angle):
    o = PARTS[name]; piv = BASE[name].translation
    o.matrix_world = Matrix.Translation(piv) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(-piv) @ BASE[name]
def open_hinge(name, k=1.0):
    # ось и угол петли записаны сайтом в extras детали ('hinge' = [ax, ay, az, угол] в осях three.js, Y вверх)
    o = PARTS.get(name)
    h = o.get('hinge') if o else None
    if not h:
        return
    ax, ay, az, ang = [float(v) for v in h]
    rot_hinge(name, Vector((ax, -az, ay)), ang * k)
def look(loc, target, lens=50, dof=None):
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam_data.lens = lens
    cam_data.dof.use_dof = dof is not None
    if dof:
        cam_data.dof.focus_distance = (Vector(target) - Vector(loc)).length; cam_data.dof.aperture_fstop = dof
def look_up(loc, target, up, lens=50):
    # камера с явным «верхом» кадра — для вида снизу, где to_track_quat вырождается
    f = (Vector(target) - Vector(loc)).normalized(); z = -f
    x = Vector(up).cross(z).normalized(); y = z.cross(x)
    cam.location = loc
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    cam_data.lens = lens; cam_data.dof.use_dof = False
# голограмма для кузова: прозрачно по центру, светящиеся края (как «Рентген» на сайте)
holo = bpy.data.materials.new('holo'); holo.use_nodes = True
hn = holo.node_tree; hn.nodes.clear()
lw = hn.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.25
tr = hn.nodes.new('ShaderNodeBsdfTransparent')
em = hn.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.25, 0.7, 1.0, 1); em.inputs['Strength'].default_value = 2.2
mx = hn.nodes.new('ShaderNodeMixShader'); ho = hn.nodes.new('ShaderNodeOutputMaterial')
hn.links.new(lw.outputs['Facing'], mx.inputs[0]); hn.links.new(tr.outputs[0], mx.inputs[1]); hn.links.new(em.outputs[0], mx.inputs[2])
hn.links.new(mx.outputs[0], ho.inputs['Surface'])
SAVED = {}
def set_paint_mode(mode):
    for n in BODY:
        if n not in PARTS:
            continue
        for c in [PARTS[n]] + list(PARTS[n].children_recursive):
            if c.type != 'MESH':
                continue
            for i, slot in enumerate(c.material_slots):
                if mode == 'xray':
                    SAVED[(c.name, i)] = slot.material
                    slot.material = holo
                elif (c.name, i) in SAVED:
                    slot.material = SAVED[(c.name, i)]
def shot(name):
    if ONLY and name not in ONLY:
        return False
    sc.render.filepath = os.path.join(OUT, name + '.png')
    t = time.time(); bpy.ops.render.render(write_still=True)
    print(f'SHOT {name}: {time.time() - t:.0f} s -> {sc.render.filepath}')
    return True

# режим «сохранить сцену»: машина, материалы, студия и камера в .blend — открыть в Blender с окном и покрутить самому
SAVE = os.environ.get('L9_SAVE_BLEND')
if SAVE:
    reset(); look((5.0, 3.9, 1.05), (0.25, 0.0, 0.55), 50)
    sc.render.resolution_x = 1600; sc.render.resolution_y = 900
    bpy.ops.wm.save_as_mainfile(filepath=SAVE)
    print('SAVED', SAVE)
    sys.exit(0)

# 1. Машина целиком, 3/4 спереди (левый борт)
reset(); look((5.0, 3.9, 1.05), (0.25, 0.0, 0.55), 50, 5.6); shot('01_front34')
# 2. 3/4 сзади (правый борт)
reset(); look((-5.1, -3.7, 1.25), (-0.3, 0.0, 0.6), 50, 5.6); shot('02_rear34')
# крупно: левая фара и крыло (для проверки морды; в общий набор не входит — только по имени)
if ONLY and '09_hl_close' in ONLY:
    reset(); look((3.6, 1.9, 1.0), (2.0, 0.45, 0.72), 50); shot('09_hl_close')
# 3. Моторный отсек с открытым капотом
reset(); open_hinge('hood'); open_hinge('hood-prop')
look((3.05, -0.35, 2.15), (1.45, -0.05, 0.72), 32); shot('03_engine_bay')
# 3a. Моторный отсек крупно: жгуты, блок предохранителей с открытой крышкой, АКБ, вентиляторы
reset(); open_hinge('hood'); open_hinge('hood-prop'); open_hinge('fusebox-engine-lid')
look((2.75, 0.55, 2.25), (1.45, 0.05, 0.72), 26); shot('13_bay_close')
# крупно: клапанная крышка и зажигание — ракурсы как на фото владельца (в общий набор не входят — только по имени)
if ONLY and ('18_ign_front' in ONLY or '19_ign_side' in ONLY):
    reset(); open_hinge('hood'); open_hinge('hood-prop')
    look((2.05, -0.12, 1.55), (1.44, -0.12, 0.93), 45); shot('18_ign_front')
    look((1.78, -0.42, 1.22), (1.40, -0.12, 0.94), 40); shot('19_ign_side')
# 3b. Салон: вид с заднего сиденья на панель приборов; 3c. через открытую водительскую дверь
cabin = bpy.data.lights.new('cabin', 'AREA'); cabin.size = 0.9; cabin.energy = 45
cab = bpy.data.objects.new('cabin', cabin); cab.location = (-0.25, 0.0, 1.36); sc.collection.objects.link(cab)
reset(); look((-0.42, -0.02, 1.22), (0.40, 0.12, 0.84), 18); shot('11_interior')
reset(); open_hinge('door-fl'); open_hinge('trim-fl'); open_hinge('winreg-fl'); open_hinge('glovebox')
look((-0.12, 1.40, 1.30), (0.36, 0.10, 0.62), 24); shot('12_cabin_door')
bpy.data.objects.remove(cab)
# 4. Вся машина в разлёте
reset()
for n in PARTS:
    o = CENTER[n] - Vector((0, 0, 0.6))
    d = Vector((o.x * 0.8, o.y * 1.6, o.z * 1.5 + 0.22))
    if d.length < 1e-4: d = Vector((0, 0, 1))
    move(n, d.normalized() * (0.3 + o.length * 0.55 + (0.75 if n in BODY else 0)))
look((6.2, 6.0, 4.2), (0.0, 0.0, 0.7), 30); shot('04_exploded')
# 5. Внутренности мотора: коленвал, поршни, шатуны, ГРМ, клапаны
reset()
ENGINE = {'crankshaft', 'pistons', 'conrods', 'camshaft', 'rockers', 'valves', 'head-gasket', 'head-bolts', 'timing-belt',
          'crank-pulley', 'crank-plate', 'oil-pump', 'oil-pickup', 'flywheel', 'clutch', 'water-pump', 'pump-pulley',
          'spark-plugs', 'plug-seals', 'drive-belts', 'alternator', 'ps-pump', 'ac-compressor', 'thermostat', 'crank-sensor', 'cam-sensor'}
hide('all', keep=ENGINE); floor.hide_render = True
c = CENTER['crankshaft']
look((c.x + 1.05, c.y + 0.75, c.z + 0.55), (c.x, c.y, c.z + 0.15), 45, 4.0); shot('05_engine_internals')
# 6. «Рентген»: прозрачный кузов, видно всё внутри
reset(); set_paint_mode('xray')
look((4.6, 4.1, 1.9), (0.2, 0.0, 0.55), 40); shot('06_xray')
set_paint_mode('paint')
# 7. Колесо и тормоз крупно
reset(); w = CENTER['wheel-fl']
look((w.x + 0.85, w.y + 1.15, w.z + 0.25), (w.x, w.y, w.z), 60, 2.8); shot('07_wheel')

def swap_mats(names, mat):
    for n in names:
        if n not in PARTS:
            continue
        for c in [PARTS[n]] + list(PARTS[n].children_recursive):
            if c.type == 'MESH':
                for i, slot in enumerate(c.material_slots):
                    SAVED.setdefault((c.name, i), slot.material)
                    slot.material = mat
def restore_mats():
    for o in sc.objects:
        if o.type == 'MESH':
            for i, slot in enumerate(o.material_slots):
                if (o.name, i) in SAVED:
                    slot.material = SAVED[(o.name, i)]
    SAVED.clear()

# 8. Разрез: снят левый борт, крыша и капот — видно все механизмы внутри
reset()
hide({'fender-l', 'door-fl', 'door-rl', 'quarter-l', 'mirror-l', 'headlight-l', 'taillight-l', 'hood', 'body-shell',
      'windshield', 'rear-window', 'cowl', 'liner-fl', 'liner-rl', 'trim-fl', 'winreg-fl', 'speaker-fl',
      'headliner', 'sun-visors', 'hood-prop'})
look((3.4, 5.4, 2.6), (0.0, 0.0, 0.5), 32, 6.0); shot('08_cutaway')

# 9. Вид снизу: выпуск, подрамники, бак, подвеска, тормозные трубки
reset(); floor.hide_render = True
ul = bpy.data.lights.new('under', 'AREA'); ul.size = 6; ul.energy = 900
uo = bpy.data.objects.new('under', ul); uo.location = (0, 0, -2.5); uo.rotation_euler = (math.pi, 0, 0); sc.collection.objects.link(uo)
look_up((0.5, -1.5, -3.5), (-0.1, 0.0, 0.25), (0, 1, 0), 24); shot('09_underside')
bpy.data.objects.remove(uo)

# 10. Слой электрики: проводка, АКБ, генератор, стартер, датчики, блоки — светятся, остальное голограммой
reset()
ELEC = {'battery', 'battery-cables', 'engine-harness', 'fusebox-engine', 'fusebox-cabin', 'ecu', 'alternator', 'starter',
        'ignition', 'spark-plugs', 'horn', 'bulb-l', 'bulb-r','wiper-motor', 'washer-pump', 'ign-lock',
        'ect-sensor', 'temp-gauge', 'map-sensor', 'tps', 'iac', 'cam-sensor', 'crank-sensor', 'knock-sensor', 'oil-pressure',
        'o2-sensor', 'o2-rear', 'crank-plate', 'cluster', 'radio', 'speaker-fl', 'speaker-fr', 'blower', 'winreg-fl', 'winreg-fr'}
elec = bpy.data.materials.new('elec'); elec.use_nodes = True
eb = bsdf_of(elec); setin(eb, 'Base Color', (1.0, 0.42, 0.08, 1)); setin(eb, 'Emission Color', (1.0, 0.45, 0.1, 1)); setin(eb, 'Emission Strength', 6.0)
em.inputs['Strength'].default_value = 0.7; lw.inputs['Blend'].default_value = 0.12
swap_mats([n for n in PARTS if n not in ELEC], holo)
swap_mats([n for n in PARTS if n in ELEC], elec)
look((4.4, 4.0, 2.4), (0.4, 0.0, 0.6), 36); shot('10_electrics')
em.inputs['Strength'].default_value = 2.2; lw.inputs['Blend'].default_value = 0.25
restore_mats()
print('ALL DONE')
