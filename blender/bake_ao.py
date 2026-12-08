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

# Запекать тысячи объектов по одному долго: Cycles заново собирает сцену под каждый (время растёт ~N²).
# Поэтому копии всех запекаемых мешей сливаем в один объект с метками «чей вершина и какой номер»,
# запекаем его за один проход (все ядра), раскладываем цвета обратно и копию удаляем.
import numpy as np
print(f'BAKE: {len(bake)} meshes, {len(clear)} transparent skipped, samples={samples}, distance={dist} m', flush=True)
dups = []
for i, o in enumerate(bake):
    d = o.copy(); d.data = o.data.copy()
    sc.collection.objects.link(d)
    n = len(d.data.vertices)
    d.data.attributes.new('src_id', 'INT', 'POINT').data.foreach_set('value', np.full(n, i, dtype=np.int32))
    d.data.attributes.new('src_ix', 'INT', 'POINT').data.foreach_set('value', np.arange(n, dtype=np.int32))
    dups.append(d)
    o.hide_render = True
bpy.ops.object.select_all(action='DESELECT')
for d in dups:
    d.select_set(True)
bpy.context.view_layer.objects.active = dups[0]
bpy.ops.object.join()
big = bpy.context.view_layer.objects.active
big.data.color_attributes.active_color = big.data.color_attributes['AO']
nv = len(big.data.vertices)
print(f'JOINED: {nv} vertices, {time.time() - t0:.0f} s', flush=True)
bpy.ops.object.select_all(action='DESELECT')
big.select_set(True)
bpy.ops.object.bake(type='AO')
print(f'BAKE DONE in {time.time() - t0:.0f} s', flush=True)
col = np.empty(nv * 4, dtype=np.float32); big.data.color_attributes['AO'].data.foreach_get('color', col)
sid = np.empty(nv, dtype=np.int32); big.data.attributes['src_id'].data.foreach_get('value', sid)
six = np.empty(nv, dtype=np.int32); big.data.attributes['src_ix'].data.foreach_get('value', six)
col = col.reshape(-1, 4)
order = np.argsort(sid, kind='stable')
bounds = np.searchsorted(sid[order], np.arange(len(bake) + 1))
for i, o in enumerate(bake):
    sel = order[bounds[i]:bounds[i + 1]]
    c = np.ones((len(o.data.vertices), 4), dtype=np.float32)
    c[six[sel]] = col[sel]
    o.data.color_attributes['AO'].data.foreach_set('color', c.ravel())
    o.hide_render = False
bpy.data.objects.remove(big, do_unlink=True)

# сглаживаем шум: 2 прохода усреднения по соседним вершинам, затем осветляем самые тёмные места,
# чтобы детали в разлёте не выглядели грязными
for o in bake:
    me = o.data
    attr = me.color_attributes['AO']
    n = len(me.vertices)
    c = np.empty(n * 4, dtype=np.float32); attr.data.foreach_get('color', c)
    v = c[0::4].astype(np.float64)
    e = np.empty(len(me.edges) * 2, dtype=np.int32); me.edges.foreach_get('vertices', e)
    a, b = e[0::2], e[1::2]
    deg = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    for _ in range(2):
        v = (v + np.bincount(a, weights=v[b], minlength=n) + np.bincount(b, weights=v[a], minlength=n)) / (1 + deg)
    v = 0.3 + 0.7 * v
    out = np.ones((n, 4), dtype=np.float32); out[:, 0] = out[:, 1] = out[:, 2] = v
    attr.data.foreach_set('color', out.ravel())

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
