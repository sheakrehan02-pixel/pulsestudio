"""A more readable grand-piano loop for the Music Lab landing page."""

import math
import os

import bpy

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "motion")
FRAMES_DIR = os.path.join(OUT_DIR, "piano-frames")
os.makedirs(FRAMES_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 72
scene.render.fps = 24
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")
scene.render.engine = "BLENDER_EEVEE"

world = bpy.data.worlds.new("StudioWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.02, 0.016, 0.012, 1.0)
bg.inputs[1].default_value = 0.35


def make_mat(name, color, roughness=0.4, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


lacquer = make_mat("Lacquer", (0.035, 0.028, 0.024), roughness=0.12)
wood = make_mat("Wood", (0.16, 0.08, 0.04), roughness=0.34)
ivory = make_mat("Ivory", (0.9, 0.86, 0.76), roughness=0.22)
ebony = make_mat("Ebony", (0.02, 0.018, 0.016), roughness=0.18)
brass = make_mat("Brass", (0.55, 0.4, 0.16), roughness=0.25, metallic=0.9)
floor_mat = make_mat("Floor", (0.06, 0.04, 0.03), roughness=0.48)
felt = make_mat("Felt", (0.18, 0.05, 0.04), roughness=0.7)


def add_cube(name, loc, scale, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, loc, radius, depth, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, rotation=rot, radius=radius, depth=depth)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


add_cube("Floor", (0, 0, -0.03), (7, 5, 0.03), floor_mat)

# Keyboard case and cheeks
add_cube("KeyCase", (-0.15, -0.85, 0.62), (1.22, 0.28, 0.08), lacquer)
add_cube("CheekL", (-1.32, -0.55, 0.7), (0.08, 0.55, 0.16), lacquer)
add_cube("CheekR", (1.02, -0.55, 0.7), (0.08, 0.55, 0.16), lacquer)

# Main body and wing
add_cube("Body", (0.05, 0.15, 0.7), (1.28, 0.85, 0.16), lacquer)
add_cube("Wing", (0.55, 0.85, 0.7), (0.78, 0.7, 0.16), lacquer, rot=(0, 0, math.radians(18)))
add_cyl("Tail", (0.95, 1.35, 0.7), 0.62, 0.32, lacquer)

# Soundboard hint
add_cube("Soundboard", (0.2, 0.35, 0.87), (1.05, 0.7, 0.01), wood)

# Open lid, hinged near the spine
lid = add_cube("Lid", (0.35, 0.95, 1.28), (1.15, 0.03, 0.78), lacquer)
lid.rotation_euler[0] = math.radians(-62)

# Prop stick
stick = add_cube("Stick", (1.05, 0.55, 1.12), (0.015, 0.015, 0.38), wood)
stick.rotation_euler[0] = math.radians(18)

# Legs
for i, (x, y) in enumerate(((-1.15, -0.7), (0.95, -0.7), (0.85, 1.35))):
    add_cyl(f"Leg{i}", (x, y, 0.32), 0.045, 0.64, lacquer)
    add_cyl(f"Caster{i}", (x, y, 0.03), 0.05, 0.04, brass)

# Pedal lyre
add_cube("Lyre", (-0.15, -0.55, 0.28), (0.16, 0.04, 0.28), lacquer)
for i, x in enumerate((-0.24, -0.15, -0.06)):
    add_cube(f"Pedal{i}", (x, -0.62, 0.08), (0.03, 0.09, 0.012), brass)

# Fallboard
add_cube("Fallboard", (-0.15, -0.58, 0.78), (1.18, 0.04, 0.08), lacquer)

white_keys = []
start_x = -1.18
white_w = 0.148
for i in range(15):
    x = start_x + i * white_w
    key = add_cube(f"White{i}", (x, -0.92, 0.7), (0.068, 0.22, 0.022), ivory)
    white_keys.append(key)

black_pattern = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]
for i, w_index in enumerate(black_pattern):
    x = start_x + w_index * white_w + white_w * 0.5
    add_cube(f"Black{i}", (x, -0.84, 0.735), (0.038, 0.13, 0.028), ebony)

# Bench
add_cube("BenchSeat", (-0.15, -1.7, 0.42), (0.55, 0.22, 0.04), wood)
add_cube("BenchLegL", (-0.55, -1.7, 0.2), (0.04, 0.18, 0.2), lacquer)
add_cube("BenchLegR", (0.25, -1.7, 0.2), (0.04, 0.18, 0.2), lacquer)

phrase = [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 5, 7]
for step, key_index in enumerate(phrase):
    key = white_keys[key_index]
    frame_down = 4 + step * 5
    rest_z = 0.7
    key.location.z = rest_z
    key.keyframe_insert(data_path="location", frame=max(1, frame_down - 1))
    key.location.z = rest_z - 0.02
    key.keyframe_insert(data_path="location", frame=frame_down)
    key.location.z = rest_z
    key.keyframe_insert(data_path="location", frame=frame_down + 3)

cam_data = bpy.data.cameras.new("Camera")
cam = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (3.15, -3.55, 2.05)
cam.rotation_euler = (math.radians(68), 0, math.radians(40))
cam_data.lens = 42
cam.keyframe_insert(data_path="location", frame=1)
cam.location = (2.85, -3.25, 1.92)
cam.keyframe_insert(data_path="location", frame=72)


def add_light(name, loc, energy, color, size=1.8):
    light_data = bpy.data.lights.new(name, type="AREA")
    light_data.energy = energy
    light_data.color = color
    light_data.size = size
    light = bpy.data.objects.new(name, light_data)
    scene.collection.objects.link(light)
    light.location = loc
    return light


key = add_light("KeyLight", (2.4, -2.0, 3.4), 700, (1.0, 0.88, 0.72), 2.4)
fill = add_light("FillLight", (-2.6, -1.4, 2.3), 180, (0.72, 0.78, 0.9), 2.8)
rim = add_light("RimLight", (0.1, 2.8, 2.8), 280, (1.0, 0.74, 0.48), 2.0)
key.rotation_euler = (math.radians(52), 0, math.radians(32))
fill.rotation_euler = (math.radians(62), 0, math.radians(-38))
rim.rotation_euler = (math.radians(42), 0, math.radians(180))

bpy.ops.render.render(animation=True)
print("Rendered piano frames to", FRAMES_DIR)
