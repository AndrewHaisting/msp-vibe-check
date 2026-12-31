import math
from functools import lru_cache

import numpy as np
from mathutils import Matrix, Vector

from shop import Shop, X, Y, Z, O, I, axes, at, put, part, twist, rectangle, angle_iron, circle, color_linear, tint
from finishes import plated

THICKNESS = .012
LEAF = .0065
SPACE = .003
X_STEP = 3.048
Y_STEP = 2.4384
GROUP = '02  Steel/03  Lower X bracing'

def threaded(shop, base, length):
    lead=.00255
    count=22
    root=.00825
    corners=[(0,0),(.00027,.00014),(.00102,.00154),(.00127,.00154),(.0022,.00008)]
    turns=math.floor(length/lead)
    for n in range(count*turns+1):
        angle=2*math.pi*n/count
        q=math.cos(angle)
        s=math.sin(angle)
        start=len(shop.xyz)
        for j,(t,r) in enumerate(corners):
            z=base+lead*n/count+t
            rn=root+r
            slope=[1,.85,-.36,-1.2,-.21][j]
            normal=Vector((q,s,-slope)).normalized()
            shop.v((rn*q,rn*s,z),normal,(lead*n*.18/count,z))
        if n:
            shop.bridge(prev,start,len(corners)-1,True)
        prev=start

def washer(shop,z,r=.0205):
    plated(shop,'retainer',.91,1)
    shop.turn([(.0098,z-.00025),(r-.0014,z-.00023),(r-.00021,z+.000085),
               (r,z+.00052),(r,z+.00236),(r-.00041,z+.00285),(r-.001,z+.00301),
               (.0103,z+.00307),(.0098,z+.00245),(.0098,z-.00025)],32,(1,3,4,6,7,8),
              color=lambda i:tint('ffffff',.65 if i in (0,1,7,8) else .91))

def six_sides(shop,z,h,opened):
    plated(shop,'cadmium' if opened else 'retainer',.83,3.8 if opened else -4.2)
    ring=.01006 if opened else 0
    profile=[(ring,z),(.0159,z),(.01725,z+.00078),(.01765,z+.00169),(.01765,z+h-.00138),
             (.0163,z+h-.00046),(.01537,z+h)]
    for i,((r0,h0),(r1,h1)) in enumerate(zip(profile,profile[1:])):
        if i==0:
            continue
        for j,((ax,ay),(bx,by)) in enumerate(zip(circle(6),circle(6)[1:])):
            a,b,c,d=[Vector(p) for p in [(r0*ax,r0*ay,h0),(r0*bx,r0*by,h0),(r1*bx,r1*by,h1),(r1*ax,r1*ay,h1)]]
            n=(b-a).cross(d-a).normalized()
            u=j*.0176
            color=tint('ffffff',.76 if i==1 else .96)
            shop.face(shop.v(a,n,(u,h0),color),shop.v(b,n,(u+.0176,h0),color),
                      shop.v(c,n,(u+.0176,h1),color),shop.v(d,n,(u,h1),color))
    for h1,r0,sign in [(z,.0159,-1),(z+h,.01537,1)]:
        for i in range(6):
            a,b=circle(6)[i:i+2]
            edge = [Vector((a[0]*r0,a[1]*r0,h1)),Vector((b[0]*r0,b[1]*r0,h1))]
            normal=Z*sign
            for j in range(4):
                p0,p1=[edge[0].lerp(edge[1],k/4) for k in (j,j+1)]
                if opened:
                    dot=[]
                    for k in (j+1,j):
                        cx,cy=circle(24)[i*4+k]
                        dot.append(Vector((cx*ring,cy*ring,h1)))
                    pts=[p0,p1]+dot
                else:
                    pts=[p0,p1,Vector((0,0,h1))]
                if sign<0:
                    pts.reverse()
                shop.face(*(shop.v(p,normal,(p.x,p.y)) for p in pts))
    if opened:
        shop.turn([(.01006,z+h),(.00935,z+h-.00084),(.00935,z+.00072),(.01006,z)],24,(1,2))
    else:
        old=shop.matrix.copy()
        for i in range(3):
            shop.set(old@twist(2*math.pi*i/3))
            shop.box((.0098,0,z+h+.00018),(.005,.00116,.00043),.00042)
        shop.set(old)

def fastener(shop,grip):
    washer(shop,0)
    six_sides(shop,.00291,.0153,True)
    plated(shop,'galvanized',.72,2.34)
    shop.cylinder((0,0,-grip-.003),(0,0,.0126),.00983,18)
    shop.turn([(.00831,.0102),(.00831,.0306),(.00807,.0312),(.00745,.03153),(0,.03154)],22,(1,2,3))
    threaded(shop,.01652,.0128)
    plated(shop,'retainer',.62,4)
    shop.disc((0,0,.03156),.00232,sides=14)
    shop.set(at((0,0,-grip),-Z)@twist(.276))
    washer(shop,0)
    six_sides(shop,.00286,.0129,False)
    shop.set()

def bolt(frame,z=0.,grip=.019,spin=0,group=GROUP):
    key='Through bolt · '+str(int(round(grip*10000)))
    mesh=part(key,lambda shop:fastener(shop,grip))
    return put(mesh,'Bolted lap',group,frame@at((0,0,z))@twist(spin))

def plate(shop,side,level):
    a,b=(-.089,.218)
    low=-.204 if level!=0 else -.084
    high=.204 if level!=4 else .084
    points=[(a,low+.019),(a+.019,low),(b-.041,low),(b,low+.041),
            (b,high-.041),(b-.041,high),(a+.019,high),(a,high-.019)]
    pts=[(side*x,y) for x,y in points]
    shop.coat('plate steel',.95,offset=(.5,.5),size=.481)
    shop.extrude(pts,0,THICKNESS,.005,steps=3)
    shop.coat('iron',.77,size=.42)
    shop.extrude([(side*x,y) for x,y in [(a+.001,low+.02),(a+.02,low+.001),(b-.042,low+.001),
        (b-.001,low+.042),(b-.001,high-.042),(b-.042,high-.001),(a+.02,high-.001),(a+.001,high-.02)]],-.0007,.0003,.004)
    if side==1 and level==0 or side==-1 and level==4:
        return
    direction = Vector((side,-side*.8,0)).normalized()
    start=direction*.108
    end=direction*.232
    shop.coat('plate steel',.81,offset=(.31,.42),size=.385)
    shop.beam(start+Z*.01665,end+Z*.01665,rectangle(.055,.0096),Z.cross(direction),edge=.001)

def panel_angle(shop,span):
    shop.coat('iron',offset=(.173,.16),size=1.372)
    shop.beam((.003,0,THICKNESS+LEAF/2),(span-.003,0,THICKNESS+LEAF/2),rectangle(.068,LEAF),Y,.001)
    shop.beam((.213,.03075,.0405),(span-.213,.03075,.0405),rectangle(LEAF,.054),Y,.00086)

def flat_diagonal(shop,span,direction):
    h=Y_STEP
    d=Vector((span,direction*h,0)).normalized()
    first=Z.cross(d).normalized()
    z=THICKNESS if direction==1 else THICKNESS+SPACE+LEAF
    a=Vector((0,(1-direction)*h*.5,z+LEAF*.5))
    b=Vector((span,(1+direction)*h*.5,z+LEAF*.5))
    shop.coat('iron',offset=(.385*direction,.73),size=1.37)
    shop.beam(a+.105*d,b-.105*d,rectangle(.057,LEAF),first,.00091)
    edge=first*.02525-Z*(direction*.0241)
    shop.beam(a+.303*d+edge,b-.303*d+edge,rectangle(LEAF,.051),
              first,.00081)
    if direction==1:
        center=(a+b)/2
        plated(shop,'retainer',.71,1)
        shop.cylinder(center+Z*.00308,center+Z*.00644,.0221,18,bevel=.00039)

def truss_side(shop,span):
    for sign in (-1,1):
        flat_diagonal(shop,span,sign)

def station(frame,span):
    assembly=part(f'L-section diagonal bay · {span:.3f}',lambda s:truss_side(s,span))
    horizontal=part(f'Coped cross angle · {span:.3f}',lambda s:panel_angle(s,span))
    for i in range(5):
        mat=frame@at((0,i*Y_STEP,0))
        if i<4:
            put(assembly,'Crossed angles',GROUP,mat)
            bolt(mat@at((span/2,Y_STEP/2,0)),.028,.016,.34)
        put(horizontal,'Coped angle',GROUP,mat)
        for side,x0 in ((1,0),(-1,span)):
            kind='bottom' if i==0 else 'top' if i==4 else 'pass'
            joint=part('Gusset · '+kind+(' left' if side>0 else ' right'),lambda s:plate(s,side,i))
            put(joint,'Tower gusset',GROUP,mat@at((x0,0,0)))
            for dx in (.037,.149):
                bolt(mat@at((x0+side*dx,0,0)),THICKNESS+LEAF,.0335 if dx<.08 else .0185,x0+dx*37)
            for sign in (-1,1):
                if (i==0 and sign<0) or (i==4 and sign>0):
                    continue
                bolt(mat@at((x0-.032*side,sign*.126,0)),THICKNESS,.027,.2*i+sign*x0)
                vec=Vector((side*span,sign*Y_STEP,0)).normalized()
                f=.0185 if side==sign else .028
                for distance in (.142,.222):
                    center=Vector((x0,0,0))+vec*distance
                    bolt(mat@at(center),f,f,.11*i+sign+distance*26)

def towers(pairs,cols,front,rear,level):
    for x0,x1 in pairs:
        station(at((x0,level,front+.0875)),x1-x0)
        station(at((x1,level,rear-.0875),-Z,-X),x1-x0)
        for x,sign in ((x0,-1),(x1,1)):
            station(at((x+sign*.0825,level,rear if sign<0 else front),X*sign,-Z*sign),front-rear)
    shop=Shop()
    shop.coat('iron',size=1.22)
    for x in cols:
        for z in (front,rear):
            for k in range(5):
                for side in (-1,1):
                    shop.box((x+side*.075,level+Y_STEP*k,z),(.015,.395,.146),.002)
    shop.install('Internal column splice saddles',GROUP)
