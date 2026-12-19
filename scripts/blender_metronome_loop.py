"""A more readable wooden metronome loop."""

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
scene.render.engine = "BLENDER_EEVEE"

world = bpy.data.worlds.new("MetroWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.22, 0.15, 0.09, 1.0)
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


wood = make_mat("Wood", (0.32, 0.18, 0.08), 0.38)
wood_dark = make_mat("WoodDark", (0.14, 0.08, 0.04), 0.32)
brass = make_mat("Brass", (0.62, 0.45, 0.18), 0.22, 0.9)
ivory = make_mat("Ivory", (0.82, 0.76, 0.62), 0.3)


def add_cube(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    bpy.ops.object.modifier_add(type="BEVEL")
    obj.modifiers["Bevel"].width = 0.015
    obj.modifiers["Bevel"].segments = 2
    return obj


add_cube("Body", (0, 0, 0.72), (0.34, 0.24, 0.7), wood)
add_cube("Cap", (0, 0, 1.44), (0.18, 0.14, 0.06), wood_dark)
add_cube("Base", (0, 0, 0.04), (0.48, 0.34, 0.04), wood_dark)
add_cube("Scale", (0, -0.25, 0.95), (0.07, 0.01, 0.4), ivory)
add_cube("Window", (0, -0.245, 0.55), (0.12, 0.01, 0.08), wood_dark)

bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, -0.28, 0.32))
pivot = bpy.context.active_object
pivot.name = "Pivot"

rod = add_cube("Rod", (0, -0.28, 0.98), (0.012, 0.012, 0.68), brass)
weight = add_cube("Weight", (0, -0.28, 1.18), (0.065, 0.035, 0.055), brass)
rod.parent = pivot
weight.parent = pivot
rod.matrix_parent_inverse = pivot.matrix_world.inverted()
weight.matrix_parent_inverse = pivot.matrix_world.inverted()

for frame, angle in ((1, -24), (13, 24), (25, -24), (37, 24), (48, -24)):
    pivot.rotation_euler[1] = math.radians(angle)
    pivot.keyframe_insert(data_path="rotation_euler", frame=frame)

cam_data = bpy.data.cameras.new("Camera")
cam = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (1.55, -2.25, 1.28)
cam.rotation_euler = (math.radians(72), 0, math.radians(34))
cam_data.lens = 55

def add_light(name, loc, energy, color):
    light_data = bpy.data.lights.new(name, type="AREA")
    light_data.energy = energy
    light_data.color = color
    light_data.size = 1.6
    light = bpy.data.objects.new(name, light_data)
    scene.collection.objects.link(light)
    light.location = loc

add_light("Key", (1.5, -1.3, 2.3), 420, (1.0, 0.88, 0.72))
add_light("Fill", (-1.7, -0.9, 1.5), 150, (0.8, 0.76, 0.68))

bpy.ops.render.render(animation=True)
print("Rendered metronome frames")
