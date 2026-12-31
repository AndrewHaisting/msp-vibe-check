import math
from itertools import pairwise

import numpy as np
from mathutils import Vector
from shapely import Point

from drawing import drawing, world, Y_SEAMS, X_SEAMS, SCALE, SILHOUETTE, lamps, frame_coords, CORNER
from face import surface, A, B
from layout import PUNCHES
from shop import Shop, X, Y, Z, I, O, at, part, put, rectangle, fillet, angle_iron
from steel import GRID,FRONT,REAR,FLOOR,LEVELS,ABOVE,upright_depth,AX,AY

GROUP='04  Operations/04  Wiring'
SPINE=806.

def junction(w):
    w.coat('iron',size=.51)
    w.box((0,0,.029),(.211,.109,.061),.014)
    w.coat('cabinet')
    w.box((0,0,.062),(.218,.114,.0095),.016)
    w.coat('iron',size=.53)
    w.box((0,0,.069),(.207,.105,.006),.012)
    for x in (-.089,.089):
        for y in (-.04,.04):
            w.coat('zinc',.72,size=.11)
            w.cylinder((x,y,.069),(x,y,.078),.0052,8,bevel=.0006)
    for x in (-.052,0,.052):
        w.coat('nut')
        w.cylinder((x,-.048,.034),(x,-.067,.034),.0132,6,bevel=.0012)
        w.coat('liner')
        w.cylinder((x,-.063,.034),(x,-.079,.034),.0092,12,bevel=.0017)
    w.coat('zinc',.64,size=.25)
    for x in (-.121,.121):
        w.box((x,0,.008),(.043,.056,.017),.004)
        w.cylinder((x,0,.014),(x,0,.025),.007,6,bevel=.00084)

def band(w):
    w.coat('iron')
    w.box((0,0,-.045),(.018,.024,.092),.001)
    w.coat('zinc',.53,size=.23)
    w.cylinder((-.014,0,0),(.014,0,0),.0171,12,bevel=.001)

def cable_coil(w,points,r=.0038):
    w.coat('wire')
    w.tube(fillet(points,max(.014,r*5),5),r,9,cap=False)

def letter_routes(seq):
    rows=[]
    for x,y,*_ in sorted(seq,key=lambda p:(p[1],p[0])):
        if not rows or y-rows[-1][0][1]>4.9:
            rows.append([])
        rows[-1].append((x,y))
    chain=[]
    for i,row in enumerate(rows):
        sign=(-1)**i
        chain += [(x,y,sign) for x,y in sorted(row,reverse=sign<0)]
    k=math.ceil(len(chain)/55)
    return [chain[round(j*len(chain)/k):round((j+1)*len(chain)/k)] for j in range(k)]

def wire_links(w,points):
    for (x,y,sign),(u,v,second) in pairwise(points):
        a=surface(x,y,-.035)
        b=surface(u,v,-.035)
        ax=A*sign
        bx=-A*second
        r=(a-b).length
        z=.046 + min(.043,r*.109)
        if any(min(y,v)-2.5<joint<max(y,v)+2.5 for joint in Y_SEAMS):
            z=.113
        if any(min(x,u)-3.1<joint<max(x,u)+3.1 for joint in X_SEAMS):
            z=.184
        c,d=a+ax*.027,b+bx*.027
        lead=c+ax*min(.022,r*.106)
        trail=d+bx*min(.022,r*.106)
        lead.z=trail.z=-z
        mid=(lead+trail)*.5
        mid.y-=min(.044,r*.093)
        mid.z-=min(.016,r*.053)
        cable_coil(w,[a+ax*.014,c,lead,mid,trail,d,b+bx*.014],.00341)

def conduit(x,y,z=-.188):
    return Vector(world(x,y,z))

def feeder_line(drops):
    w=Shop()
    nodes={}
    for i,(x,y,base,axis) in enumerate(drops):
        dist=sorted(Y_SEAMS,key=lambda sy:abs(y-sy))
        target=None
        for sy in dist:
            for step in [0,4,8,14,22,36,57,74]:
                sx=x+math.copysign(step,SPINE-x)
                if min(abs(sx-p) for p in X_SEAMS)<4:
                    sx+=7.2
                if SILHOUETTE.contains(Point(sx,sy).buffer(2.8)):
                    target=(sx,sy)
                    break
            if target:
                break
        if not target:
            continue
        sx,sy=target
        nodes.setdefault(sy,[]).append(sx)
        end=conduit(sx,sy)
        u=base+axis*.024
        v=u-Z*.048+axis*.026
        t=v.lerp(end,.56)
        t.z=-.203
        t.y-=.021+min(.052,(end-base).length*.074)
        cable_coil(w,[base,u,v,t,end],.00464)
        w.set(at(end,-Z,A)).coat('nut')
        w.cylinder((-.023,0,0),(.023,0,0),.0174,10,bevel=.0016)
        w.set()
    main=part('Rail channel saddle',band)
    for y,taps in sorted(nodes.items()):
        a,b=min(min(taps),SPINE),max(max(taps),SPINE)
        w.coat('wire')
        w.cylinder(conduit(a-.5,y),conduit(b+.5,y),.012,12)
        for x in np.linspace(a,b,max(2,round((b-a)/82)+1)):
            put(main,'Rail conduit clip',GROUP,at(conduit(x,y),-Z,A))
        w.coat('zinc',.55,size=.27)
        w.set(at(conduit(SPINE,y),-Z,A))
        w.box((0,0,0),(.074,.079,.038),.009)
        w.set()
    top,bottom=min(nodes),max(nodes)
    w.coat('wire')
    w.cylinder(conduit(SPINE,top),conduit(SPINE,bottom),.0175,16)
    for y in np.arange(top+7,bottom,76):
        w.set(at(conduit(SPINE,y),-Z,A))
        w.coat('nut')
        w.box((-.035,0,-.016),(.092,.029,.028),.004)
        w.cylinder((0,-.016,0),(0,.016,0),.021,14)
        w.set()
    q=conduit(SPINE,bottom)
    cable_coil(w,[q,q-Z*.133-Y*.12,(.155,-6.64,-.54),(.155,-7.484,-.53)],.016)
    w.install('Riser, lateral feeds and returns',GROUP)

def behind_letters(drops):
    for label,values in lamps().items():
        w=Shop()
        rows=letter_routes(values)
        for i,seq in enumerate(rows):
            wire_links(w,seq)
            x,y,sign=seq[0]
            ex,ey,es=seq[-1]
            sy=min(Y_SEAMS,key=lambda v:abs(v-y))
            x0=x-.21/SCALE*sign
            if min(abs(x0-u) for u in X_SEAMS)<13.5:
                x0+=math.copysign(18,SPINE-x0)
            base=conduit(x0,sy,-.096)
            put(part('Splice box',junction),'Letter feed · '+label,GROUP,at(base,-Z,-A))
            terminal=base-B*.072-Z*.034
            start=surface(x,y,-.035)
            cable_coil(w,[start-A*sign*.013,start-A*sign*.033,
                          start-A*sign*.049-Z*.114,terminal+A*.052-B*.086,terminal+A*.052])
            end=surface(ex,ey,-.035)
            w.coat('liner')
            w.cylinder(end+A*es*.015,end+A*es*.027,.0063,10,bevel=.00093)
            drops.append((x0,sy+5.8,terminal,-B))
        w.install('Two-conductor festoon · '+label,GROUP)

def green_feeds():
    w=Shop()
    w.coat('wire')
    track=[(x,y,-.119) for x,y in frame_coords(0,61)]
    w.tube(track,.0093,12,closed=True)
    for kind,base in PUNCHES:
        if kind!='green':
            continue
        q=base.copy()
        q.z=-.119
        if abs(q.x)>AX:
            q.x=math.copysign(AX+CORNER,q.x)
        else:
            q.y=math.copysign(AY+CORNER,q.y)
        cable_coil(w,[base-Z*.002,base-Z*.118,q],.0043)
        w.set(at(q))
        w.coat('nut')
        w.box((0,0,.008),(.034,.034,.034),.003)
        w.set()
    from shop import path_samples
    for p,t in path_samples(track,.715):
        w.set(at(p,Z,t))
        w.coat('iron')
        w.box((0,0,.014),(.017,.196,.019),.002)
        w.coat('zinc',.67,size=.123)
        w.cylinder((-.012,0,0),(.012,0,0),.0123,10,bevel=.001)
    w.set()
    cable_coil(w,[(.155,-7.68,-.53),(.155,-7.771,-.46),(.155,-7.771,-.119)],.01)
    w.install('Perimeter feed and clamps',GROUP)

def install():
    drops=[]
    green_feeds()
    for kind,base in PUNCHES:
        if kind!='green':
            x,y=drawing(base.x,base.y)
            drops.append((x,y,base-Z*.002,-Z))
    behind_letters(drops)
    feeder_line(drops)
