import math
from functools import lru_cache

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

X = Vector((1, 0, 0))
Y = Vector((0, 1, 0))
Z = Vector((0, 0, 1))
O = Vector((0, 0, 0))
I = Matrix.Identity(4)
BASIS = Matrix.Rotation(math.pi / 2, 4, 'X')
INVERSE_BASIS = BASIS.inverted()
COLLECTIONS = {}
CATALOG = {}
STOCK = {}
COUNT = {}

def axes(u, v, w):
    return Matrix((u, v, w)).transposed().to_4x4()

def orient(direction=Z, first=X):
    w = Vector(direction).normalized()
    u = Vector(first)
    if abs(u.normalized().dot(w)) > .9995:
        u = Y if abs(w.y) < .98 else Z
    v = w.cross(u).normalized()
    return axes(v.cross(w), v, w)

def at(position=O, direction=Z, first=X):
    return Matrix.Translation(Vector(position)) @ orient(direction, first)

def axisframe(a, b, first=X):
    return at(a, Vector(b) - Vector(a), first)

def twist(angle):
    return Matrix.Rotation(angle, 4, 'Z')

def collection(name):
    if name not in COLLECTIONS:
        group = bpy.data.collections.new(name.split('/')[-1])
        parent = collection(name.rsplit('/', 1)[0]) if '/' in name else bpy.context.scene.collection
        parent.children.link(group)
        COLLECTIONS[name] = group
    return COLLECTIONS[name]

def put(mesh, name, group, transform=I):
    node = bpy.data.objects.new(name, mesh)
    node.matrix_world = BASIS @ transform @ INVERSE_BASIS
    collection(group).objects.link(node)
    COUNT[mesh.name] = COUNT.get(mesh.name, 0) + 1
    return node

def part(key, fn):
    if key not in STOCK:
        item = Shop()
        fn(item)
        STOCK[key] = item.finish(key)
    return STOCK[key]

def color_linear(value):
    if isinstance(value, str):
        v = bytes.fromhex(value.lstrip('#'))
        return tuple((i / 255 / 12.92 if i < 11 else ((i / 255 + .055) / 1.055)**2.4) for i in v)
    if isinstance(value, (int, float)):
        return (value,) * 3
    return tuple(value)

def tint(rgb, factor):
    return tuple(c * factor for c in color_linear(rgb))

def polygon_area(poly):
    return sum(p[0]*q[1] - p[1]*q[0] for p,q in zip(poly, poly[1:] + poly[:1])) / 2

def rounded(poly, radius, steps=3):
    p = [Vector(k) for k in poly]
    if radius <= 0:
        return [tuple(v) for v in p]
    out = []
    for a,b,c in zip(p[-1:]+p[:-1], p, p[1:]+p[:1]):
        back = (a-b).normalized()
        fwd = (c-b).normalized()
        theta = back.angle(fwd, math.pi)
        if abs(math.pi - theta) < 1e-5 or theta < 1e-5:
            out.append(tuple(b))
            continue
        d = min((a-b).length * .475, (c-b).length * .475, radius/math.tan(theta/2))
        mid = b + (back+fwd).normalized() * (d/math.cos(theta/2))
        u = b + back*d - mid
        v = b + fwd*d - mid
        for t in np.linspace(0,1,steps+1):
            out.append(tuple(mid + (u*(1-t) + v*t).normalized()*u.length))
    return out

def rectangle(width, depth):
    a,b = width/2,depth/2
    return [(-a,-b),(a,-b),(a,b),(-a,b)]

def angle_iron(w, h, t):
    return [(0,0),(w,0),(w,t),(t,t),(t,h),(0,h)]

def channel(w, h, t):
    return [(0,0),(w,0),(w,t),(t,t),(t,h-t),(w,h-t),(w,h),(0,h)]

def girder(w, h, web, flange):
    a,b,c = w/2,h/2,web/2
    return [(-a,-b),(a,-b),(a,-b+flange),(c,-b+flange),(c,b-flange),(a,b-flange),
            (a,b),(-a,b),(-a,b-flange),(-c,b-flange),(-c,-b+flange),(-a,-b+flange)]

def point_list(points):
    result = []
    for p in points:
        v = Vector(p)
        if not result or (v-result[-1]).length > .000002:
            result.append(v)
    return result

def path_samples(points, spacing, start=None, end=None):
    p = point_list(points)
    dist = np.cumsum([0]+[(b-a).length for a,b in zip(p,p[1:])])
    d = dist[-1]
    a = min(d/3, spacing*.32 if start is None else start)
    b = min(d/3, spacing*.32 if end is None else end)
    n = max(1, round((d-a-b)/spacing))
    for t in np.linspace(a,d-b,n+1):
        k = min(len(p)-2, max(0, np.searchsorted(dist,t)-1))
        yield p[k].lerp(p[k+1], (t-dist[k])/(dist[k+1]-dist[k])), (p[k+1]-p[k]).normalized()

def fillet(points, radius, samples=5):
    p = point_list(points)
    result = [p[0]]
    for a,b,c in zip(p,p[1:],p[2:]):
        v = a-b
        w = c-b
        theta = v.angle(w, math.pi)
        if theta < .02 or abs(math.pi-theta) < .025:
            result.append(b)
            continue
        d = min(v.length*.48, w.length*.48, radius / math.tan(theta/2))
        u = b + v.normalized()*d
        z = b + w.normalized()*d
        for t in np.linspace(0,1,samples + 1):
            result.append(u*(1-t)**2 + b*(2*t*(1-t)) + z*t**2)
    result.append(p[-1])
    return result

@lru_cache(None)
def circle(sides):
    return [(math.cos(2*math.pi*i/sides),math.sin(2*math.pi*i/sides)) for i in range(sides+1)]

@lru_cache(None)
def cap_indices(poly):
    return tessellate_polygon([[Vector((x,y,0)) for x,y in poly]])

class Shop:
    def __init__(self):
        self.xyz = []
        self.uv = []
        self.detail_uv = []
        self.normals = []
        self.paint = []
        self.polys = []
        self.mats = []
        self.slots = {}
        self.matrix = I.copy()
        self.rot = self.matrix.to_3x3()
        self.coat('iron')

    def set(self, transform=I):
        self.matrix = transform
        self.rot = transform.to_3x3()
        return self

    def coat(self, name, tint=1.0, offset=(0.0, 0.0), size=1.0):
        if name not in self.slots:
            self.slots[name] = len(self.slots)
        self.slot = self.slots[name]
        self.patch = None
        self.rgb = color_linear(tint)
        self.size = size
        self.offset = offset
        return self

    def atlas(self, box, width, length):
        self.patch=(box,width,length)
        return self

    def v(self, p, n, uv=(0,0), rgb=None, detail=None):
        i = len(self.xyz)
        x,y,z = self.matrix @ Vector(p)
        nx,ny,nz = self.rot @ Vector(n)
        self.xyz.append((x,-z,y))
        self.normals.append((nx,-nz,ny))
        tex = (uv[0]/self.size + self.offset[0], uv[1]/self.size + self.offset[1])
        if self.patch:
            (u,v,w,h),a,b=self.patch
            self.uv.append((u+tex[0]/a*w,v+tex[1]/b*h))
            self.detail_uv.append((tex[0]/.184,tex[1]/.184))
        else:
            self.uv.append(tex)
            self.detail_uv.append(tex if detail is None else detail)
        self.paint.append((self.rgb if rgb is None else rgb)+(1.0,))
        return i

    def face(self, *indices):
        self.polys.append(indices)
        self.mats.append(self.slot)

    def bridge(self, a, b, n, reverse=False):
        for j in range(n):
            if reverse:
                self.face(a+j+1, a+j, b+j, b+j+1)
            else:
                self.face(a+j, a+j+1, b+j+1, b+j)

    def extend(self, vertices, normals, uv, faces, color=None, detail=None):
        start = len(self.xyz)
        m = np.array(self.matrix)
        xyz = np.asarray(vertices) @ m[:3,:3].T + m[:3,3]
        xyz[:,2] *= -1
        self.xyz.extend(xyz[:,[0,2,1]].tolist())
        ns = np.asarray(normals) @ m[:3,:3].T
        ns[:,2] *= -1
        self.normals.extend(ns[:,[0,2,1]].tolist())
        tex = np.asarray(uv)/self.size + np.asarray(self.offset)
        self.uv.extend(tex.tolist())
        self.detail_uv.extend(tex.tolist() if detail is None else np.asarray(detail).tolist())
        self.paint.extend([self.rgb+(1.0,)]*len(xyz) if color is None else color)
        self.polys.extend((np.asarray(faces, dtype=np.int32)+start).tolist())
        self.mats.extend([self.slot] * len(faces))

    def finish(self, title):
        if not self.polys:
            raise ValueError(title + ' is empty')
        mesh = bpy.data.meshes.new(title)
        mesh.from_pydata(self.xyz, [], self.polys, shade_flat=False)
        mat_indices = [name for name in self.slots if self.slots[name] in set(self.mats)]
        lookup = np.zeros(len(self.slots),dtype=np.int32)
        for idx,key in enumerate(mat_indices):
            lookup[self.slots[key]] = idx
            mesh.materials.append(CATALOG[key])
        mesh.polygons.foreach_set('material_index', lookup[np.array(self.mats)])
        mesh.polygons.foreach_set('use_smooth', np.ones(len(self.polys),dtype=bool))
        loops = np.empty(len(mesh.loops),dtype=np.int32)
        mesh.loops.foreach_get('vertex_index',loops)
        def uvmap(label, coords):
            tex = mesh.uv_layers.new(name=label)
            tex.uv.foreach_set('vector', np.asarray(coords, dtype=np.float32)[loops].ravel())
        uvmap('Pattern', self.uv)
        if any(a != b for a,b in zip(self.uv,self.detail_uv)):
            uvmap('Finish', self.detail_uv)
        colors = np.asarray(self.paint,dtype=np.float32)
        if np.min(colors)<.99999 or np.max(colors)>1.00001:
            layer = mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
            layer.data.foreach_set('color', colors.ravel())
            mesh.color_attributes.active_color = layer
        mesh.update()
        mesh.normals_split_custom_set_from_vertices(self.normals)
        return mesh

    def install(self, title, group, transform=I):
        return put(self.finish(title),title,group, transform)

    def disc(self, center, radius, normal=Z, sides=24, first=X, rgb=None):
        mat = at(center, normal, first)
        n = Vector(normal).normalized()
        c = self.v(center,n,(0,0),rgb)
        for i,(u,v) in enumerate(circle(sides)):
            p = (u*radius,v*radius)
            a = self.v(mat @ Vector((*p,0)),n,p,rgb)
            if i:
                self.face(c,a-1,a)

    def turn(self, profile, sides=24, flat=(), color=None, map_uv=None):
        arc = [0.0] + list(np.cumsum([math.dist(p,q) for p,q in zip(profile,profile[1:])]))
        ends = [Vector((q[1]-p[1],p[0]-q[0])).normalized() for p,q in zip(profile,profile[1:])]
        radii = max(r for r,z in profile)
        def level(k,n,planar=False):
            r,z = profile[k]
            start = len(self.xyz)
            dye = color(k) if color else self.rgb
            if r < 1e-7:
                tex = map_uv(k,.5) if map_uv else (0,0) if planar else (0,arc[k])
                self.v((0,0,z),(0,0,1 if n.y>=0 else -1),tex,dye)
                return start, True
            for i,(u,v) in enumerate(circle(sides)):
                t = i/sides
                uv = map_uv(k,t) if map_uv else (u*r,v*r) if planar else (2*math.pi*radii*t,arc[k])
                self.v((r*u,r*v,z),(n.x*u,n.x*v,n.y),uv,dye)
            return start,False
        a,ca = level(0, ends[0],1 in flat)
        for k,n in enumerate(ends):
            if k in flat:
                a,ca = level(k,n,k==len(ends)-1 and profile[-1][0]==0)
            avg = n if k+1 in flat or k+1 == len(ends) else (n+ends[k+1]).normalized()
            planar = (k==0 and ca and 1 in flat) or (k==len(ends)-1 and k in flat and profile[-1][0]==0)
            b,cb = level(k+1,avg,planar)
            if ca:
                for j in range(sides):
                    self.face(a,b+j+1,b+j)
            elif cb:
                for j in range(sides):
                    self.face(a+j,a+j+1,b)
            else:
                self.bridge(a,b,sides)
            a,ca = b,cb

    def cylinder(self, a, b, radius, sides=12, cap=True, bevel=0.0):
        old = self.matrix
        length = (Vector(b)-Vector(a)).length
        if length <= 1e-6:
            return
        self.set(old @ axisframe(a,b))
        r,h = radius,length
        e = min(bevel, r*.45, length*.45)
        if e>1e-6:
            self.turn([(0,0),(r-e,0),(r-e*.28,e*.28),(r,e),(r,h-e),(r-e*.28,h-e*.28),(r-e,h),(0,h)], sides, (1,6))
        elif cap:
            self.turn([(0,0),(r,0),(r,h),(0,h)], sides, (1,2))
        else:
            self.turn([(r,0),(r,h)],sides)
        self.set(old)

    def extrude(self, poly, z0, z1, edge=0.0, steps=2, cap=True, uvfactor=1.0):
        if polygon_area(poly)<0:
            poly = list(reversed(poly))
        points = rounded(poly,edge,steps)
        n = len(points)
        edges = []
        perimeter = [0]
        for a,b in zip(points, points[1:]+points[:1]):
            edgevec = Vector(b)-Vector(a)
            edges.append(Vector((edgevec.y,-edgevec.x,0)).normalized())
            perimeter.append(perimeter[-1]+edgevec.length)
        for i,(p,q) in enumerate(zip(points,points[1:]+points[:1])):
            normal = edges[i]
            ns = (normal+edges[i-1]).normalized() if edges[i-1].dot(normal)>.59 else normal
            ne = (normal+edges[(i+1)%n]).normalized() if edges[(i+1)%n].dot(normal)>.59 else normal
            u0,u1 = perimeter[i]*uvfactor,perimeter[i+1]*uvfactor
            self.face(self.v((*p,z0),ns,(u0,z0)),self.v((*q,z0),ne,(u1,z0)),self.v((*q,z1),ne,(u1,z1)),self.v((*p,z1),ns,(u0,z1)))
        if cap:
            tris = cap_indices(tuple(points))
            for z,side in ((z0,-1),(z1,1)):
                start = len(self.xyz)
                for p in points:
                    self.v((*p,z),(0,0,side),p)
                for tri in tris:
                    a,b,c = tri
                    if abs(polygon_area([points[k] for k in tri])) < 1e-11:
                        continue
                    if polygon_area([points[k] for k in tri])*side < 0:
                        a,c = c,a
                    self.face(start+a,start+b,start+c)

    def box(self, center, size, bevel=0.0):
        old = self.matrix
        self.set(old @ Matrix.Translation(Vector(center)))
        self.extrude(rectangle(*size[:2]),-size[2]/2,size[2]/2,bevel)
        self.set(old)

    def beam(self, a, b, profile, first=X, edge=0.0, cap=True):
        old = self.matrix
        self.set(old @ axisframe(a,b,first))
        self.extrude(profile,0,(Vector(b)-Vector(a)).length,edge,cap=cap)
        self.set(old)

    def tube(self, points, radius, sides=12, cap=True, closed=False, guide=Z, color=None):
        p = point_list(points)
        if len(p)<2:
            return
        if closed and (p[0]-p[-1]).length < 1e-5:
            p.pop()
        if closed:
            p = [p[-1]] + p + p[:2]
        delta = [(b-a).normalized() for a,b in zip(p,p[1:])]
        tangents = [(a+b).normalized() for a,b in zip(delta,delta[1:])]
        if closed:
            p = p[1:-1]
        else:
            tangents = delta[:1] + tangents + delta[-1:]
        axis = Vector(guide)
        dist = 0.0
        for k,(c,t) in enumerate(zip(p,tangents)):
            if k:
                dist += (c-p[k-1]).length
                axis = tangents[k-1].rotation_difference(t) @ axis
            elif abs(axis.dot(t))>.999:
                axis = Y if abs(t.y)<.999 else X
            across = t.cross(axis).normalized()
            axis = across.cross(t).normalized()
            start = len(self.xyz)
            dye = color(k) if color else self.rgb
            for i,(u,v) in enumerate(circle(sides)):
                n = axis*u + across*v
                self.v(c+radius*n,n,(2*math.pi*radius*i/sides,dist),dye)
            if k:
                self.bridge(prev,start,sides)
            prev = start
        if cap and not closed:
            self.disc(p[0],radius,-tangents[0],sides,guide)
            self.disc(p[-1],radius,tangents[-1],sides,axis)
