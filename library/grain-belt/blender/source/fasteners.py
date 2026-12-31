import math
from functools import lru_cache

from mathutils import Matrix
from shapely import Point, Polygon, unary_union

from drawing import world, SCALE
from patina import FIXINGS
from shop import Shop, X, Z, at, put, part, twist, color_linear, tint

def bore(x,y,r,k):
    return k==2 and 740<x<1040 and 748<y<768

@lru_cache(None)
def holes():
    return unary_union([Point(x,y).buffer(.96,quad_segs=10) for x,y,r,k in FIXINGS if bore(x,y,r,k)])

def pierced_edge(work,ring,surface):
    work.coat('lip')
    for (x,y),(u,v) in zip(ring.coords,ring.coords[1:]):
        a,b=surface(x,y),surface(u,v)
        n=(b-a).cross(Z).normalized()
        work.face(work.v(b,n,(0,0)),work.v(a,n,(.01,0)),work.v(a-Z*.00235,n,(.01,.00235)),work.v(b-Z*.00235,n,(0,.00235)))

def tie(jig,kind):
    bright = kind == 'galvanized'
    rusty = kind == 'stained'
    jig.coat('zinc' if bright else 'iron',size=.173)
    dye = color_linear('faf5ed' if bright else 'b17350' if rusty else '95816f')
    ring = [(.0065,-.00065),(.0121,-.00065),(.0128,-.00004),(.0128,.00124),
            (.01221,.00196),(.0072,.00196),(.00628,.0015),(.0065,-.00065)]
    jig.turn(ring,18,(1,2,3,4,5,6),color=lambda i:tint(dye,.71 if i in [0,1,6] else 1.0))
    jig.turn([(0,.0015),(.0088,.0015),(.00947,.00197),(.00944,.0039),
              (.00879,.0053),(.00615,.00643),(0,.0068)],16,(1,2),
             color=lambda i:tint(dye,.83 if i<4 else 1.0))
    jig.turn([(.0068,-.00225),(.0109,-.0023),(.0114,-.00284),(.0114,-.00422),(.0093,-.00474),(.0054,-.00474)],14,(1,2,3,4))
    jig.turn([(.0088,-.0045),(.0093,-.00515),(.0093,-.0113),(.00826,-.01191),(.005,-.01191)],
             6,(1,2,3),color=lambda i:tint(dye,.89))
    jig.cylinder((0,0,-.01635),(0,0,-.0045),.0051,12,bevel=.00069)

def open_ring(work):
    work.coat('iron','916047',size=.145)
    work.turn([(.01215,-.0032),(.0137,-.0032),(.0148,-.00242),(.0148,.0007),
               (.0139,.0014),(.0121,.0012),(.0117,.00056),(.0117,-.0022),(.01215,-.0032)],
              32,(2,3,5,6,7))

def build(surface,group):
    for i,(x,y,r,k) in enumerate(FIXINGS):
        if bore(x,y,r,k):
            mesh=part('Open ferrule',open_ring)
            transform=at(surface(x,y))
        else:
            kind = 'galvanized' if k==2 else 'stained' if i%3 else 'black'
            mesh=part('Carriage fixing · '+kind,lambda s:tie(s,kind))
            transform=at(surface(x,y))@twist(17.33*i)
            transform=transform@Matrix.Scale(min(1.14,max(.78,r*.94)),4)
        put(mesh,'Porcelain tie',group+'/03  Fixings',transform)
