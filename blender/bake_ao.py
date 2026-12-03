# Запекание мягких теней (ambient occlusion) в цвета вершин и выгрузка GLB для сайта.
#   blender -b -P bake_ao.py -- <вход.glb> <выход.glb> [сэмплы] [дистанция_м]
# Тени считаются один раз здесь, в браузере они ничего не стоят.
import bpy, sys, os, time

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
here = os.path.dirname(os.path.abspath(__file__))
src = argv[0] if len(argv) > 0 else os.path.join(here, 'lancer9_parts.glb')
dst = argv[1] if len(argv) > 1 else os.path.join(here, '..', 'models', 'lancer9.glb')
samples = int(argv[2]) if len(argv) > 2 else 48
dist = float(argv[3]) if len(argv) > 3 else 0.12

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
meshes = [o for o in sc.objects if o.type == 'MESH']

# прозрачные (стёкла, рассеиватели фар) не должны затенять салон и не запекаются
def is_transparent(o):
    for slot in o.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf and bsdf.inputs['Alpha'].default_value < 0.95 and not bsdf.inputs['Alpha'].is_linked:
            return True
    return False

# панели кузова тонкие: тени от деталей под ними дают пятна снаружи — кузов не запекаем
BODY = {'hood', 'cowl', 'grille', 'fender-l', 'headlight-l', 'door-fl', 'door-rl', 'quarter-l', 'taillight-l', 'mirror-l',
        'fender-r', 'headlight-r', 'door-fr', 'door-rr', 'quarter-r', 'taillight-r', 'mirror-r', 'bumper-f', 'bumper-r',
        'windshield', 'rear-window', 'trunk-lid', 'fuel-door', 'body-shell'}
part_of = lambda o: o.name.split('__')[0]
transparent = [o for o in meshes if is_transparent(o)]
clear = transparent + [o for o in meshes if part_of(o) in BODY and o not in transparent]
bake = [o for o in meshes if o not in clear]
for o in transparent:
    o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_transmission = o.visible_volume_scatter = o.visible_shadow = False

# цветовой атрибут AO (на вершинах) у каждого запекаемого меша
for o in meshes:
    me = o.data
    for a in list(me.color_attributes):
        me.color_attributes.remove(a)
    attr = me.color_attributes.new(name='AO', type='BYTE_COLOR', domain='POINT')
    me.color_attributes.active_color = attr
    if o in clear:  # стёкла — без затемнения
        for v in attr.data:
            v.color = (1, 1, 1, 1)

# Cycles: пробуем видеокарту, иначе процессор
sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for dev_type in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = dev_type
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == dev_type]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == dev_type
                sc.cycles.device = 'GPU'
                print('BAKE DEVICE:', dev_type, [d.name for d in gpus])
                break
        except Exception:
            continue
except Exception as e:
    print('GPU setup skipped:', e)
sc.cycles.samples = samples
if sc.world is None:
    sc.world = bpy.data.worlds.new('w')
sc.world.light_settings.distance = dist
sc.render.bake.target = 'VERTEX_COLORS'

bpy.ops.object.select_all(action='DESELECT')
for o in bake:
    o.select_set(True)
bpy.context.view_layer.objects.active = bake[0]
print(f'BAKE: {len(bake)} meshes, {len(clear)} transparent skipped, samples={samples}, distance={dist} m')
bpy.ops.object.bake(type='AO')
print(f'BAKE DONE in {time.time() - t0:.0f} s')

# сглаживаем шум: 2 прохода усреднения по соседним вершинам, затем осветляем самые тёмные места,
# чтобы детали в разлёте не выглядели грязными
for o in bake:
    me = o.data
    attr = me.color_attributes['AO']
    vals = [d.color[0] for d in attr.data]
    nb = [[] for _ in vals]
    for e in me.edges:
        a, b = e.vertices
        nb[a].append(b); nb[b].append(a)
    for _ in range(2):
        vals = [(v + sum(vals[j] for j in n)) / (1 + len(n)) if n else v for v, n in zip(vals, nb)]
    for d, c in zip(attr.data, vals):
        c = 0.3 + 0.7 * c
        d.color = (c, c, c, 1)

os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=dst, export_format='GLB',
    export_materials='NONE', export_texcoords=False, export_normals=True,
    export_vertex_color='ACTIVE', export_all_vertex_colors=False,
    export_yup=True, export_apply=False, export_extras=False,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14, export_draco_normal_quantization=10,
    export_draco_color_quantization=8, export_draco_generic_quantization=12,
)
print('EXPORT:', os.path.abspath(dst), os.path.getsize(dst), 'bytes', f'total {time.time() - t0:.0f} s')
