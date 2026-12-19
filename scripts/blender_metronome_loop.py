"""Build a short Blender loop: a wooden metronome with a swinging pendulum."""

import math
import os

import bpy

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "motion")
FRAMES_DIR = os.path.join(OUT_DIR, "metro-frames")
os.makedirs(FRAMES_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 48
scene.render.fps = 24
scene.render.resolution_x = 720
scene.render.resolution_y = 720
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")

engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
for candidate in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES"):
    if candidate in engines:
        scene.render.engine = candidate
        break

world = bpy.data.worlds.new("MetroWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.04, 0.032, 0.026, 1.0)
bg.inputs[1].default_value = 0.7


def make_mat(name, color, roughness=0.4, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


wood = make_mat("Wood", (0.28, 0.16, 0.08), 0.42)
wood_dark = make_mat("WoodDark", (0.12, 0.07, 0.04), 0.35)
brass = make_mat("Brass", (0.62, 0.45, 0.18), 0.25, 0.9)
ivory = make_mat("Ivory", (0.82, 0.78, 0.68), 0.3)


def add_cube(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


# Body
body = add_cube("Body", (0, 0, 0.7), (0.38, 0.28, 0.7), wood)
# Taper illusion with a second block
add_cube("Cap", (0, 0, 1.42), (0.22, 0.18, 0.08), wood_dark)
add_cube("Base", (0, 0, 0.04), (0.5, 0.38, 0.04), wood_dark)
add_cube("Scale", (0, -0.285, 0.95), (0.08, 0.01, 0.42), ivory)

# Pendulum pivot
bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, -0.32, 0.28))
pivot = bpy.context.active_object
pivot.name = "Pivot"

rod = add_cube("Rod", (0, -0.32, 0.95), (0.015, 0.015, 0.7), brass)
weight = add_cube("Weight", (0, -0.32, 1.15), (0.07, 0.04, 0.06), brass)
rod.parent = pivot
weight.parent = pivot
rod.matrix_parent_inverse = pivot.matrix_world.inverted()
weight.matrix_parent_inverse = pivot.matrix_world.inverted()

# Swing
for frame, angle in ((1, -22), (13, 22), (25, -22), (37, 22), (48, -22)):
    pivot.rotation_euler[1] = math.radians(angle)
    pivot.keyframe_insert(data_path="rotation_euler", frame=frame)

cam_data = bpy.data.cameras.new("Camera")
cam = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (1.7, -2.4, 1.35)
cam.rotation_euler = (math.radians(72), 0, math.radians(34))
cam_data.lens = 50

def add_light(name, loc, energy, color):
    light_data = bpy.data.lights.new(name, type="AREA")
    light_data.energy = energy
    light_data.color = color
    light_data.size = 1.6
    light = bpy.data.objects.new(name, light_data)
    scene.collection.objects.link(light)
    light.location = loc
    return light

add_light("Key", (1.6, -1.4, 2.4), 380, (1.0, 0.88, 0.72))
add_light("Fill", (-1.8, -1.0, 1.6), 140, (0.75, 0.8, 0.9))

bpy.ops.render.render(animation=True)
print("Rendered metronome frames to", FRAMES_DIR)
