# Проверка импорта модели в Blender (запуск без интерфейса):
#   blender -b -P check_import.py -- <модель.glb> <превью.png>
# Импортирует GLB, сохраняет .blend рядом, рендерит превью в 3/4 спереди.
import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
src = argv[0] if argv else os.path.join(os.path.dirname(__file__), 'lancer9_parts.glb')
out = argv[1] if len(argv) > 1 else os.path.join(os.path.dirname(__file__), 'preview.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)

meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
roots = [o for o in bpy.context.scene.objects if o.parent and o.parent.name == 'Lancer9']
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
print(f'IMPORT: objects={len(bpy.context.scene.objects)} meshes={len(meshes)} parts={len(roots)} tris={tris}')

# glTF: Y вверх -> в Blender Z вверх; машина смотрит вдоль +X исходной модели
cam_data = bpy.data.cameras.new('cam'); cam_data.lens = 40
cam = bpy.data.objects.new('cam', cam_data); bpy.context.scene.collection.objects.link(cam)
cam.location = Vector((5.6, 5.0, 2.4))
target = Vector((0.2, 0.0, 0.55))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
bpy.context.scene.camera = cam

sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.0
sun_o = bpy.data.objects.new('sun', sun); sun_o.rotation_euler = (math.radians(50), 0, math.radians(30))
bpy.context.scene.collection.objects.link(sun_o)
world = bpy.data.worlds.new('w'); world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.06, 0.08, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 1.2
bpy.context.scene.world = world

sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(src)[0] + '.blend')
print('RENDER:', out)
