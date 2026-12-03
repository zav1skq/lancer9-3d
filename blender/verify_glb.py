# Проверка GLB: импорт и подсчёт деталей/мешей/треугольников/цветов вершин.
#   blender -b -P verify_glb.py -- <файл.glb>
import bpy, sys
src = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in ms)
withc = sum(1 for o in ms if len(o.data.color_attributes))
parts = {o.name.split('__')[0] for o in ms}
print(f'VERIFY: meshes={len(ms)} parts={len(parts)} tris={tris} with_colors={withc}')
