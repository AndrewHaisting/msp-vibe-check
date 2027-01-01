import math
from itertools import pairwise

import numpy as np
import shapely
import fasteners
from mathutils import Vector
from shapely import Polygon, LineString, box

from drawing import DIAMOND, SILHOUETTE, X_SEAMS, Y_SEAMS, SCALE, CS, SN, world
from shop import Shop, X, Y, Z, O, I, at, part, put, rectangle, angle_iron, color_linear

GROUP = '01  Enamel'
GAP = .005
GAUGE = .00235
DEPTH = .034
BEND = .0032
A = Vector((CS,SN,0))
B = Vector((-SN,CS,0))

def height(x, y):
    return .00125 * math.cos(x*.071) * math.sin(y*.08) + .0008 * math.sin((x-y)*.042)

TRIANGLES = {}

def remember(a,b,c):
    x0,y0 = a
    x1,y1 = b
    x2,y2 = c
    cross = (y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
    if abs(cross)<1e-10:
        return
    data = (x2,y2,(y1-y2)/cross,(x2-x1)/cross,(y2-y0)/cross,(x0-x2)/cross,
            height(*a),height(*b),height(*c))
    for i in range(int(min(x0,x1,x2)//32),int(max(x0,x1,x2)//32)+1):
        for j in range(int(min(y0,y1,y2)//32),int(max(y0,y1,y2)//32)+1):
            TRIANGLES.setdefault((i,j),[]).append(data)

def contact(x,y):
    for u,v,ax,ay,bx,by,z0,z1,z2 in TRIANGLES.get((int(x//32),int(y//32)),()):
        a=(x-u)*ax+(y-v)*ay
        b=(x-u)*bx+(y-v)*by
        if a>=-1e-5 and b>=-1e-5 and a+b<1.00001:
            return z0*a+z1*b+z2*(1-a-b)
    return height(x,y)

def surface(x, y, z=0):
    return Vector(world(x,y,z+contact(x,y)))


def paper_uv(x, y):
    return (x/1600,1-y/1280)

def detail_uv(x, y):
    return (x*SCALE/.7,-y*SCALE/.7)

def shapes(obj):
    if obj.is_empty:
        return
    if obj.geom_type in ('Polygon','LineString'):
        yield obj
    elif hasattr(obj,'geoms'):
        for p in obj.geoms:
            yield from shapes(p)

def flattened(poly):
    triangles = shapely.constrained_delaunay_triangles(poly)
    out=[]
    for t in triangles.geoms:
        a,b,c = t.exterior.coords[:3]
        area = (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1])
        if abs(area) > .000012:
            out.append((a,b,c) if area<0 else (a,c,b))
    return out

RED_ZONE = DIAMOND.buffer(9,join_style='mitre').difference(DIAMOND.buffer(-28,join_style='mitre'))
LOGO_ZONE = box(721,166,879,328)
LAMP_ZONE = box(186,346,1454,750)
REGIONS = [('red',RED_ZONE),('logo',LOGO_ZONE),('bulb',LAMP_ZONE)]
for _,zone in REGIONS:
    shapely.prepare(zone)

def region_tris(p):
    for kind,zone in REGIONS:
        if p.is_empty:
            return
        if not zone.intersects(p):
            continue
        inside=zone.intersection(p)
        for a in shapes(inside):
            if a.area>.00005:
                for tri in flattened(a):
                    yield kind,tri
        p=p.difference(zone)
    for a in shapes(p):
        if a.area>.00005:
            for tri in flattened(a):
                yield 'gold',tri

def skin(shop, outline):
    xmin,ymin,xmax,ymax = outline.bounds
    across = np.linspace(xmin-.05, xmax+.05, max(2,1+round((xmax-xmin)/29)))
    vertical = np.linspace(ymin-.05,ymax+.05,max(2,1+round((ymax-ymin)/31)))
    tris = []
    for x,x2 in pairwise(across):
        for y,y2 in pairwise(vertical):
            for p in shapes(outline.intersection(box(x,y,x2,y2))):
                if p.area > .00005:
                    tris.extend(region_tris(p))
    for front in (True,False):
        shop.coat('porcelain' if front else 'back')
        idx={}
        def vert(p):
            if p in idx:
                return idx[p]
            x,y = p
            dx = (height(x+.1,y)-height(x-.1,y)) / (.2*SCALE)
            dy = (height(x,y-.1)-height(x,y+.1)) / (.2*SCALE)
            n = (Z-A*dx-B*dy).normalized()
            xyz = world(x,y,height(x,y)+(0 if front else -GAUGE))
            i = shop.v(xyz,n if front else -n,paper_uv(x,y) if front else (x*.009,-y*.009),
                       detail=detail_uv(x,y) if front else None)
            idx[p] = i
            return i
        for kind,(a,b,c) in tris:
            if front:
                remember(a,b,c)
                shop.coat(kind)
                shop.face(vert(a),vert(b),vert(c))
            else:
                shop.face(vert(c),vert(b),vert(a))

def hem(shop, ring):
    points = [surface(x,y) for x,y in ring.coords[:-1]]
    seq = []
    for a,b,c in zip(points[-1:]+points[:-1],points,points[1:]+points[:1]):
        prev = (b-a).cross(Z).normalized()
        following = (c-b).cross(Z).normalized()
        normal = (prev+following).normalized()
        miter = normal/max(.48,normal.dot(following))
        seq.append((b,normal,miter))
    bends = []
    for angle in np.linspace(0,math.pi/2,5):
        bends.append((BEND*math.sin(angle),-BEND*(1-math.cos(angle)),math.sin(angle),math.cos(angle)))
    bends.extend([(BEND,-DEPTH,1,0),(BEND,-DEPTH,0,-1),(BEND-GAUGE,-DEPTH,0,-1),(BEND-GAUGE,-DEPTH,-1,0)])
    for angle in np.linspace(math.pi/2,0,4):
        bends.append(((BEND-GAUGE)*math.sin(angle),-BEND+(BEND-GAUGE)*math.cos(angle),-math.sin(angle),-math.cos(angle)))
    shop.coat('lip')
    u=0
    for (a,na,ma),(b,nb,mb) in zip(seq,seq[1:]+seq[:1]):
        v = u+(a-b).length
        tangent_normal = (b-a).cross(Z).normalized()
        p = tangent_normal if tangent_normal.dot(na)<.96 else na
        q = tangent_normal if tangent_normal.dot(nb)<.96 else nb
        prev = None
        for i,(d,z,n,w) in enumerate(bends):
            a0 = shop.v(a+ma*d+Z*z,p*n+Z*w,(u,z))
            a1 = shop.v(b+mb*d+Z*z,q*n+Z*w,(v,z))
            if prev is not None and i not in (6,8):
                v0,v1=prev
                shop.face(v1,v0,a0,a1)
            prev=(a0,a1)
        u=v

def panels():
    count = 0
    xs = [-1]+X_SEAMS+[1601]
    ys = [-1]+Y_SEAMS+[1281]
    for row,(y0,y1) in enumerate(pairwise(ys)):
        for column,(x0,x1) in enumerate(pairwise(xs)):
            margin = (.5*GAP+BEND)/SCALE
            shape = SILHOUETTE.intersection(box(x0,y0,x1,y1)).buffer(-margin,join_style='mitre')
            shape = shapely.orient_polygons(shape.simplify(.045).difference(fasteners.holes()),exterior_cw=True)
            for idx,p in enumerate(shapes(shape)):
                if p.area < 2:
                    continue
                work = Shop()
                skin(work,p)
                for rim in [p.exterior,*p.interiors]:
                    if Polygon(rim).area < 4:
                        fasteners.pierced_edge(work,rim,surface)
                    else:
                        hem(work,rim)
                name = f'Enamel {chr(65+row)}{column+1:02d}' + (f' · {idx+1}' if idx else '')
                work.install(name, GROUP+'/01  Sheets and returns')
                count+=1
    print(f'{count} formed sheets',flush=True)

def backing():
    work = Shop()
    for j,y in enumerate(Y_SEAMS):
        run = LineString([(-2,y),(1602,y)]).intersection(SILHOUETTE)
        for ln in shapes(run):
            if ln.length < 5:
                continue
            a,b = ln.coords[0],ln.coords[-1]
            start = Vector(world(*a,-.067))
            end = Vector(world(*b,-.067))
            work.coat('iron',offset=(j*.17,j*.36))
            work.beam(start,end,rectangle(.058,.061),first=B,edge=.002)
    for i,x in enumerate(X_SEAMS):
        rail = LineString([(x,-2),(x,1282)]).intersection(SILHOUETTE)
        for ln in shapes(rail):
            if ln.length<3:
                continue
            start = Vector(world(*ln.coords[0],-.131))
            end = Vector(world(*ln.coords[-1],-.131))
            work.coat('iron',offset=(i*.354,i*.524))
            work.beam(start,end,rectangle(.061,.071),first=A,edge=.003)
    work.install('Enamel joint rails',GROUP+'/02  Stiffeners')

def build():
    panels()
    backing()
    fasteners.build(surface,GROUP)
