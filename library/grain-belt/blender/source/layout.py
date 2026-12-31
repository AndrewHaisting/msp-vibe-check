import math

import numpy as np
from mathutils import Matrix, Vector
from shapely import Point, LineString, Polygon, box, unary_union
from shapely.prepared import prep

from drawing import drawing, world, SCALE, SILHOUETTE, X_SEAMS, Y_SEAMS, lamps
from face import surface
from patina import FIXINGS
from shop import X,Y,Z,at

PUNCHES = []
MEMBRANE = prep(SILHOUETTE.buffer(-.18))
HEADS = np.array([world(x,y)[:2] for x,y,r,k in FIXINGS],dtype=float)
BULBS = np.array([world(x,y)[:2] for seq in lamps().values() for x,y,*_ in seq],dtype=float)
MOUNTS = []
SEATS = []
TERMINALS = []

def d_min(coords,p):
    if len(coords)==0:
        return 99
    return np.sqrt(((coords[:,0]-p.x)**2+(coords[:,1]-p.y)**2).min())

def safe_at(p,gap):
    x,y=drawing(p.x,p.y)
    if min([abs(x-t) for t in X_SEAMS]+[abs(y-t) for t in Y_SEAMS])<gap/SCALE:
        return False
    return MEMBRANE.contains(Point(x,y))

def pad(kind,point,tangent):
    if any((point-v).length<.086 for v in MOUNTS):
        return None
    if any((point-v).length<.088 for v in TERMINALS):
        return None
    if kind=='green':
        base = Vector((point.x,point.y,0))
    else:
        side=Z.cross(tangent).normalized()
        outline = [point+tangent*u+side*v for u,v in [(-.034,-.016),(.034,-.016),(.034,.016),(-.034,.016)]]
        xy=[drawing(p.x,p.y) for p in outline]
        if not MEMBRANE.contains(Polygon(xy)):
            return None
        if any(min(v[0] for v in xy)-.45<x<max(v[0] for v in xy)+.45 for x in X_SEAMS):
            return None
        if any(min(v[1] for v in xy)-.45<y<max(v[1] for v in xy)+.45 for y in Y_SEAMS):
            return None
        if d_min(BULBS,point)<.062 or d_min(HEADS,point)<.051:
            return None
        base=surface(*drawing(point.x,point.y))
    return at(base,Z,tangent)@Matrix.Diagonal((1,1,(point.z-base.z)/point.z,1))

def holders(kind,points,pitch,closed):
    p=points+([points[0]] if closed else [])
    lengths=[(b-a).length for a,b in zip(p,p[1:])]
    distances=np.cumsum([0]+lengths)
    end=distances[-1]
    def along(x):
        x=max(.00001,min(end-.00001,x))
        i=max(0,min(len(p)-2,np.searchsorted(distances,x)-1))
        return p[i].lerp(p[i+1],(x-distances[i])/lengths[i])
    margins = pitch*.45 if closed else min(.125,end*.26)
    n=max(1,round((end-2*margins)/pitch))
    for nominal in np.linspace(margins,end-margins,n+1):
        for j in range(43):
            t=nominal+((j+1)//2)*(-1)**j*.012
            if t<.054 or t>end-.054:
                continue
            center=along(t)
            tangent=(along(t+.008)-along(t-.008)).normalized()
            if (along(t+.009)+along(t-.009)-center*2).length>.00067:
                continue
            transform=pad(kind,center,tangent)
            if transform is not None:
                MOUNTS.append(center)
                if kind!='green':
                    SEATS.append([*drawing(center.x,center.y),*drawing(center.x+tangent.x*.025,center.y+tangent.y*.025)])
                yield transform
                break

def tail(kind,point,inward,closed=False):
    normal=inward.normalized()
    side=Z.cross(normal)
    for r in [.055,.041,.078,.104,.152]:
        for angle in [0,40,-40,85,-85,120,-120,160,180]:
            rad=math.radians(angle)
            a,b=-r*math.cos(rad),r*math.sin(rad)
            center=point+normal*a+side*b
            if kind=='green':
                if abs(center.z)>.09:
                    continue
                base=Vector((center.x,center.y,0))
            else:
                if not safe_at(center,.017) or d_min(BULBS,center)<.038 or d_min(HEADS,center)<.032:
                    continue
                x,y=drawing(center.x,center.y)
                if not MEMBRANE.contains(Point(x,y).buffer(1.25)):
                    continue
                base=surface(x,y)
            if any((point-t).length<.038 for t in TERMINALS):
                return None
            if any((base-t[1]).length<.037 for t in PUNCHES):
                continue
            if any((base-t).length<.037 for t in MOUNTS):
                continue
            TERMINALS.append(point)
            PUNCHES.append((kind,base))
            return at((point.x,point.y,0),Z,normal),(round(a,6),round(b,6))
    return None
