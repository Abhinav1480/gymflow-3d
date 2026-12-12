"""Create the original equipment still used on the dashboard with Blender 5."""
import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def mat(name,color,metal=0,rough=.4):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Metallic"].default_value=metal;p.inputs["Roughness"].default_value=rough
    return m
rubber=mat("graphite",(.033,.042,.032),.28,.29)
chrome=mat("brushed alloy",(.43,.47,.43),.91,.27)
lime=mat("inlay",(.58,.92,.085),.28,.33)
floor=mat("studio",(.047,.065,.034),.1,.67)
def cylinder(x,r,length,material,n=72,bevel=.035):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=length,location=(x,0,.83),rotation=(0,math.pi/2,0))
    o=bpy.context.object;o.data.materials.append(material)
    b=o.modifiers.new("machined rim","BEVEL");b.width=bevel;b.segments=4
    o.modifiers.new("weighted normals","WEIGHTED_NORMAL")
cylinder(0,.175,1.8,chrome)
for i in range(-13,14):cylinder(i*.045,.182,.015,rubber,48,.004)
for side in [-1,1]:
    for x,r,length,m in [(.80,.41,.15,chrome),(1.05,.85,.45,rubber),(1.30,.84,.065,lime),(1.40,.82,.18,rubber),(1.50,.54,.025,rubber),(1.525,.27,.018,lime),(1.54,.20,.02,rubber)]:
        cylinder(side*x,r,length,m,12,.038)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012));bpy.context.object.data.materials.append(floor)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,color in [((1,-3,6),580,5,(.91,1,.79)),((-2,3,4),850,3,(.65,1,.39)),((5,3,5),750,4,(1,1,.95))]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;aim(o,(0,0,0))
bpy.ops.object.camera_add(location=(4,-5,3.6));cam=bpy.context.object;aim(cam,(-.6,-.75,.7));cam.data.type='ORTHO';cam.data.ortho_scale=5.6
s=bpy.context.scene;s.camera=cam;s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=True
s.render.resolution_x=960;s.render.resolution_y=580;s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=87;s.render.filepath=os.path.abspath('mobile/assets/equipment.jpg')
bpy.ops.render.render(write_still=True)
