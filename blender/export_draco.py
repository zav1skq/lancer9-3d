# Пережатие GLB с запечёнными тенями в Draco (меньше трафик, та же картинка).
#   blender -b -P export_draco.py -- <вход.glb> <выход.glb>
import bpy, sys, os
argv = sys.argv[sys.argv.index('--') + 1:]
src, dst = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
bpy.ops.export_scene.gltf(
    filepath=dst, export_format='GLB',
    export_materials='NONE', export_texcoords=False, export_normals=True,
    export_vertex_color='ACTIVE', export_all_vertex_colors=False,
    export_yup=True, export_apply=False, export_extras=False,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14, export_draco_normal_quantization=10,
    export_draco_color_quantization=8, export_draco_generic_quantization=12,
)
print('EXPORT:', dst, os.path.getsize(dst), 'bytes')
