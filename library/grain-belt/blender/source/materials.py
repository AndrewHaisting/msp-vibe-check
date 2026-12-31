from pathlib import Path

import bpy

from artwork import WORK
from shop import CATALOG, color_linear

EMITTERS = {
    'green': ('01 | Frame · emerald', 'e2dec1', (.001, 1, .29), 2.13),
    'red': ('02 | Diamond · scarlet', 'd7c1a6', (1, .0035, .0011), 3.67),
    'bulb': ('03 | Letters · warm white', 'e7deca', (1, .48, .084), 3.45),
    'gold': ('04 | Cap · pale straw', 'e4d9b9', (1, .79, .225), 2.06),
    'logo': ('05 | M emblem · mint', 'dbd4b5', (.017, 1, .24), 2.05),
}

def material(key, name, color, metal, rough, pattern=None, finish=None, light=None, second=False, normal_strength=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    mat.diffuse_color = (*color_linear(color),1)
    tree = mat.node_tree
    nodes, link = tree.nodes, tree.links.new
    bs = nodes.get('Principled BSDF')
    bs.location = (180,260)
    nodes.get('Material Output').location = (600,260)
    def set_input(label, value):
        bs.inputs[label].default_value = value
    set_input('Base Color',(*color_linear(color),1))
    set_input('Roughness',rough)
    set_input('Metallic',metal)
    if second:
        set_input('Specular IOR Level',.22)
    if light:
        c,f = light
        set_input('Emission Color',(*c,1.0))
        set_input('Emission Strength',f)
    def tex(path, data, x, y, other=False):
        im = bpy.data.images.load(str(WORK / path),check_existing=True)
        im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
        t = nodes.new('ShaderNodeTexImage')
        t.location = (x,y)
        t.image = im
        t.label = im.name
        if other:
            uv = nodes.new('ShaderNodeUVMap')
            uv.uv_map = 'Finish'
            uv.location = (x-245,y)
            link(uv.outputs[0],t.inputs[0])
        return t.outputs[0]
    if light:
        multiply = nodes.new('ShaderNodeMix')
        multiply.data_type = 'RGBA'
        multiply.blend_type = 'MULTIPLY'
        multiply.location = (-148,-594)
        multiply.inputs[0].default_value = 1
        multiply.inputs[7].default_value = (*light[0],1.0)
        link(tex(key+' reflection.png',False,-555,-621),multiply.inputs[6])
        link(multiply.outputs[2],bs.inputs['Emission Color'])
    if pattern:
        link(tex(pattern,False,-255,460),bs.inputs['Base Color'])
    if finish:
        props = tex(finish+' properties.png',True,-525,70,second)
        separate = nodes.new('ShaderNodeSeparateColor')
        separate.location = (-165,26)
        link(props,separate.inputs[0])
        link(separate.outputs[1],bs.inputs['Roughness'])
        if metal>0:
            link(separate.outputs[2],bs.inputs['Metallic'])
        normal = nodes.new('ShaderNodeNormalMap')
        normal.location = (-160,-282)
        normal.inputs[0].default_value = normal_strength
        if second:
            normal.uv_map='Finish'
        link(tex(finish+' normal.png',True,-525,-260,second),normal.inputs[1])
        link(normal.outputs[0],bs.inputs['Normal'])
    CATALOG[key] = mat
    return mat

def create():
    material('porcelain','Porcelain enamel · artwork','b32531',0,.41,'Fired porcelain.jpg','Glaze',second=True)
    material('lip','Fired return · charcoal','332830',.27,.48)
    material('back','Panel backs · rolled steel','3e3d3d',.3,.69,'Backing color.jpg','Backing')
    material('frame','Green porcelain · band','427350',0,.42,'Bottle green color.jpg','Bottle green')
    material('iron','Ironwork · weathered black','434246',.42,.62,'Mill scale color.jpg','Mill scale')
    material('zinc','Clips and screws · zinc','a3a29c',.64,.46,'Zinc color.jpg','Zinc')
    material('wire','Cable · tar black','282628',.07,.65)
    material('nut','Lock hardware · aged steel','706258',.56,.51)
    material('brass','Lamp contact · brass','b18b4f',.7,.38)
    material('plate steel','Tower · scaled steel','403d39',.34,.59,'Gusset color.jpg','Gusset')
    material('components','Marquee hardware · mixed finishes','888074',.4,.52,'Shop color.jpg','Shop')
    material('socket','Lamp socket · phenolic','463830',.07,.58)
    material('ferrule','Globe collar · oxidized pewter','928678',.49,.45)
    material('idle','Lamp · cold','c6bba4',0,.36)
    material('mount','Tube clip · chalked polymer','a9a295',.04,.39)
    material('liner','End seal · rubber','251e1d',0,.71)
    material('cabinet','Electrical cabinet · galvanized','7f8384',.34,.47)
    material('ground','Concrete · weathered','908779',0,.84)
    material('plate','Service plaque · oxblood','8f1420',.13,.44)
    material('plaque','Signcrafters · maker’s mark','76101d',0,.55,'Outdoor.jpg')
    material('lettering','Service plaque · bone','e2d6bb',.1,.45)
    for key,(name,base,rgb,energy) in EMITTERS.items():
        if key == 'green':
            material(key,name,base,0,.48,'Bottle green color.jpg','Bottle green',light=(rgb,energy),second=True)
        else:
            material(key,name,base,0,.55,'Fired porcelain.jpg','Glaze',light=(rgb,energy),second=True)
