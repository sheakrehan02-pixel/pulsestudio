"""Detailed close-up piano keys for Music Lab."""

import math
import os

import bpy

ROOT = os.path.dirname(os.path.dirname(__file__))
OUT_DIR = os.path.join(ROOT, "public", "motion")
FRAMES_DIR = os.path.join(OUT_DIR, "piano-frames")
STILL_PATH = os.path.join(OUT_DIR, "piano-keys-still.png")
os.makedirs(FRAMES_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 72
scene.render.fps = 24
scene.render.resolution_x = 1400
scene.render.resolution_y = 800
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")
scene.render.engine = "BLENDER_EEVEE"
scene.render.film_transparent = False

world = bpy.data.worlds.new("StudioWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.18, 0.12, 0.07, 1.0)
bg.inputs[1].default_value = 0.55


def make_mat(name, color, roughness=0.35, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


ivory = make_mat("Ivory", (0.86, 0.8, 0.68), 0.28)
ivory_side = make_mat("IvorySide", (0.72, 0.64, 0.5), 0.4)
ebony = make_mat("Ebony", (0.015, 0.012, 0.01), 0.22)
wood = make_mat("Wood", (0.16, 0.08, 0.04), 0.32)
felt = make_mat("Felt", (0.28, 0.06, 0.05), 0.75)
brass = make_mat("Brass", (0.55, 0.4, 0.16), 0.28, 0.85)


def add_cube(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    bpy.ops.object.modifier_add(type="BEVEL")
    obj.modifiers["Bevel"].width = 0.012
    obj.modifiers["Bevel"].segments = 3
    return obj


# Case and fallboard
add_cube("Bed", (0, 0.15, -0.08), (1.05, 0.72, 0.06), wood)
add_cube("Fallboard", (0, 0.62, 0.16), (1.05, 0.08, 0.18), wood)
add_cube("CheekL", (-1.02, 0.05, 0.08), (0.06, 0.62, 0.16), wood)
add_cube("CheekR", (1.02, 0.05, 0.08), (0.06, 0.62, 0.16), wood)
add_cube("Felt", (0, 0.48, 0.05), (0.94, 0.04, 0.02), felt)

white_keys = []
white_count = 8
white_w = 0.22
start_x = -((white_count - 1) * white_w) / 2
for i in range(white_count):
    x = start_x + i * white_w
    key = add_cube(f"White{i}", (x, -0.02, 0.04), (0.102, 0.52, 0.035), ivory)
    white_keys.append(key)

# One octave, C to C: black keys after C, D, F, G, A
black_after = [0, 1, 3, 4, 5]
for i, w_index in enumerate(black_after):
    if w_index >= white_count - 1:
        continue
    x = start_x + w_index * white_w + white_w * 0.5
    add_cube(f"Black{i}", (x, 0.16, 0.09), (0.052, 0.32, 0.045), ebony)

# Press a short phrase
phrase = [0, 2, 4, 7, 4, 2, 0, 4, 5, 7, 5, 4]
for step, key_index in enumerate(phrase):
    key = white_keys[key_index]
    frame_down = 4 + step * 5
    rest_z = 0.04
    key.location.z = rest_z
    key.keyframe_insert(data_path="location", frame=max(1, frame_down - 1))
    key.rotation_euler[0] = 0
    key.keyframe_insert(data_path="rotation_euler", frame=max(1, frame_down - 1))
    key.location.z = rest_z - 0.018
    key.rotation_euler[0] = math.radians(3.2)
    key.keyframe_insert(data_path="location", frame=frame_down)
    key.keyframe_insert(data_path="rotation_euler", frame=frame_down)
    key.location.z = rest_z
    key.rotation_euler[0] = 0
    key.keyframe_insert(data_path="location", frame=frame_down + 3)
    key.keyframe_insert(data_path="rotation_euler", frame=frame_down + 3)

cam_data = bpy.data.cameras.new("Camera")
cam = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (0.0, -2.15, 1.35)
cam.rotation_euler = (math.radians(62), 0, 0)
cam_data.lens = 40

def add_light(name, loc, energy, color, size=1.6):
    light_data = bpy.data.lights.new(name, type="AREA")
    light_data.energy = energy
    light_data.color = color
    light_data.size = size
    light = bpy.data.objects.new(name, light_data)
    scene.collection.objects.link(light)
    light.location = loc
    return light

key = add_light("KeyLight", (1.4, -1.2, 2.2), 650, (1.0, 0.9, 0.75), 2.0)
fill = add_light("FillLight", (-1.8, -0.8, 1.6), 180, (0.85, 0.8, 0.72), 2.2)
rim = add_light("RimLight", (0.0, 1.6, 1.8), 220, (1.0, 0.78, 0.5), 1.6)
key.rotation_euler = (math.radians(50), 0, math.radians(25))
fill.rotation_euler = (math.radians(58), 0, math.radians(-30))
rim.rotation_euler = (math.radians(40), 0, math.radians(180))

# Still frame for the clickable keyboard
scene.frame_set(1)
scene.render.filepath = STILL_PATH
bpy.ops.render.render(write_still=True)

# Animation
scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")
bpy.ops.render.render(animation=True)
print("Rendered detailed piano keys")
