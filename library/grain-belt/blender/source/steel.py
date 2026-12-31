import math
from itertools import pairwise
import random

import numpy as np
from mathutils import Matrix, Vector

from drawing import CS, SN, WIDTH, HEIGHT, BAND, CORNER, frame_coords, X_SEAMS, Y_SEAMS, SILHOUETTE, world
from shop import (
    X, Y, Z, I, O, Shop, axisframe, axes, at, circle, orient, part, put, rectangle,
    angle_iron, channel, girder, twist, color_linear, path_samples,
)

GROUP = '02  Steel'
GRID = tuple(-8.84+i*3.048 for i in range(7))
LEVELS = tuple(-7.01-i*2.4384 for i in range(5))
ABOVE = tuple(-7.01+i*2.4892 for i in range(6))
COLS = (GRID[1],GRID[2],GRID[4],GRID[5])
PAIRS = ((GRID[1],GRID[2]),(GRID[4],GRID[5]))
FRONT = -.421
REAR = -3.399
BEAM = -.257
FLOOR = LEVELS[-1]
FRONT_FOOT = -21.10
REAR_FOOT = -18.72
RAIL_LOW = 2.91
RAIL_HIGH = 5.435
AX = (WIDTH-BAND)*.5-CORNER
AY = (HEIGHT-BAND)*.5-CORNER

def nut(shop, width=.031, z=0.0):
    u = width/.031
    shop.coat('nut',size=.15)
    shop.cylinder((0,0,z-.002*u),(0,0,z+.0035*u),.021*u,20,bevel=.00055*u)
    shop.coat('zinc',.83,size=.22)
    profile = [(r*u,z+h*u) for r,h in ((0,.0034),(.016,.0034),(.0179,.0049),(.0179,.0144),(.0156,.016),(0,.016))]
    shop.turn(profile,6,(1,2,3,4))

def rolled_band(shop, width=None):
    if width is not None:
        count = max(1,round(width/.31))
        span = [(Vector(((t-.5)*width,0,0)),Y) for t in np.linspace(0,1,count+1)]
    else:
        span = [(Vector((math.cos(t),math.sin(t),0))*CORNER,Vector((math.cos(t),math.sin(t),0))) for t in np.linspace(0,math.pi/2,73)]
    h = BAND/2
    profile = [
        (-h+.011,-.038),(-h+.003,-.038),(-h,-.035),(-h,-.004),(-h+.001,-.0014),(-h+.004,0),
        (h-.004,0), (h-.001,-.0014),(h,-.004),(h,-.035),(h-.003,-.038),(h-.011,-.038),
        (h-.011,-.035),(h-.003,-.034),(h-.003,-.005),(h-.005,-.003),(-h+.005,-.003),
        (-h+.003,-.005),(-h+.003,-.034),(-h+.011,-.035),(-h+.011,-.038)
    ]
    dist=0
    for i,((p,n),(q,m)) in enumerate(pairwise(span)):
        length = (q-p).length
        for j,((a,b),(c,d)) in enumerate(pairwise(profile)):
            shop.coat('green' if j==5 else 'frame' if 2<=j<=8 else 'back',size=1.0)
            nx,nz = (b-d,c-a)
            if width is None:
                u,v,dir1,dir2 = q,p,m,n
                s,t = dist+length,dist
            else:
                u,v,dir1,dir2 = p,q,n,m
                s,t = dist,dist+length
            normal1 = (dir1*nx+Z*nz).normalized()
            normal2 = (dir2*nx+Z*nz).normalized()
            def vertex(base,dir,normal,dist,cross,depth):
                if j==5:
                    return shop.v(base+dir*cross+Z*depth,normal,(dist/1.63,.49+cross*.87/BAND),detail=(dist/1.63,cross/.83))
                return shop.v(base+dir*cross+Z*depth,normal,(dist/1.63,(cross+depth)/1.3))
            shop.face(vertex(u,dir1,normal1,s,a,b),vertex(v,dir2,normal2,t,a,b),
                      vertex(v,dir2,normal2,t,c,d),vertex(u,dir1,normal1,s,c,d))
        dist+=length
    shop.set()

def band_join(shop):
    shop.coat('iron')
    shop.box((0,0,-.045),(.095,.268,.012),.004)
    shop.coat('lip')
    shop.box((0,0,.0002),(.005,.301,.0012))
    for x in (-.0275,.0275):
        for y in (-.085,.085):
            shop.set(at((x,y,0)))
            nut(shop,.018)
    shop.set()

def frame():
    group=GROUP+'/01  Green surround'
    corner = part('Rolled corner · 90°',rolled_band)
    splice = part('Band joint and carriage heads',band_join)
    for q,(x,y) in enumerate([(AX,AY),(-AX,AY),(-AX,-AY),(AX,-AY)]):
        mat = at((x,y,0))@twist(q*math.pi/2)
        put(corner,'Quarter arc',group,mat)
        for t in np.linspace(0,math.pi/2,5):
            put(splice,'Arc splice',group,mat@twist(t)@at((CORNER,0,0))@twist(math.pi/2))
    for i,(length,sections) in enumerate(((AX*2,6),(AY*2,5))):
        key = 'Formed band · '+('vertical' if i else 'horizontal')
        w = length/sections
        beam = part(key,lambda item: rolled_band(item,w-.003))
        for sign in (-1,1):
            mat = at(((AX+CORNER)*sign,0,0))@twist(math.pi/2) if i else at((0,sign*(AY+CORNER),0))
            for j in range(sections):
                put(beam,key,group,mat@at((-length/2+w*(j+.5),0,0)))
                if j:
                    put(splice,'Band splice',group,mat@at((-length/2+w*j,0,0)))
    work = Shop()
    path = frame_coords(samples=55)
    for offset,sz in ((-.078,.039),(.078,.038)):
        track = frame_coords(offset,55)
        for a,b in zip(track,track[1:]+track[:1]):
            work.coat('iron')
            work.beam((*a,-.072),(*b,-.072),rectangle(.067,sz),Z)
    work.install('Continuous frame stringers',group)

def upright_depth(y):
    return REAR + (y-ABOVE[0])*(2.018/(ABOVE[-1]-ABOVE[0]))

def lower_columns():
    group = GROUP+'/02  Lower towers'
    for z,foot,side in ((FRONT,FRONT_FOOT,'River'),(REAR,REAR_FOOT,'Road')):
        def column(shop):
            shop.coat('iron',size=1.71)
            shop.beam((0,foot+.03,0),(0,LEVELS[0]+.09,0),girder(.165,.175,.011,.015),edge=.002)
            shop.box((0,foot+.024,0),(.389,.05,.395),.007)
            for x in (-.137,.137):
                for v in (-.138,.138):
                    shop.set(at((x,foot+.049,v),Y))
                    nut(shop,.046)
                    shop.coat('zinc',.8)
                    shop.cylinder((0,0,0),(0,0,.049),.014,14,bevel=.001)
            shop.set().coat('ground')
            shop.cylinder((0,foot-1.18,0),(0,foot,0),.3,32,bevel=.012)
            shop.box((0,foot-.069,0),(.54,.118,.54),.022)
        mesh=part(side+' tower column with pier',column)
        for x in COLS:
            put(mesh,side+' column',group,at((x,0,z)))
        work=Shop()
        work.coat('iron',size=1.25)
        work.beam((GRID[3],FLOOR,z),(GRID[3],LEVELS[0],z),angle_iron(.079,.079,.009))
        for i in range(1,5):
            for sign in [-1,1]:
                x=GRID[i]+.01
                work.beam((x,FLOOR-.19,z),(x,FLOOR-.19,z-.103*sign),rectangle(.17,.21))
        work.install(side+' intermediate posts',group)
    for z in (FRONT,REAR):
        work=Shop()
        for i,y in enumerate(LEVELS):
            work.coat('iron',offset=(i*.13,.2*i),size=1.73)
            work.beam((GRID[2]-.04,y,z),(GRID[4]+.04,y,z),angle_iron(.064,.058,.006),
                      first=Y,edge=.0011)
            for x in (GRID[2],GRID[3],GRID[4]):
                work.box((x,y+.034,z+.054),(.112,.106,.018),.006)
        work.beam((GRID[1]-.185,FLOOR-.102,z),(GRID[5]+.185,FLOOR-.102,z),
                  girder(.159,.257,.012,.018),Z,.002)
        work.install('Central ties and sill',group)
    work=Shop()
    work.coat('iron',size=1.42)
    for x in COLS:
        work.beam((x,FLOOR-.051,REAR),(x,FLOOR-.051,FRONT),girder(.142,.221,.009,.014),X,.0013)
    work.install('Tower transfer beams',group)

def lower_braces():
    import connections
    connections.towers(PAIRS,COLS,FRONT,REAR,FLOOR)
    group = GROUP+'/03  Lower X bracing'
    shop = Shop()
    shop.coat('iron',size=1.69)
    for z,foot in ((FRONT,FRONT_FOOT),(REAR,REAR_FOOT)):
        shop.beam((COLS[0]-.09,foot+.27,z),(COLS[-1]+.09,foot+.27,z),girder(.11,.154,.008,.01),Z,.002)
        for x0,x1 in PAIRS:
            for a,b in ((x0,x1),(x1,x0)):
                shop.beam((a,foot+.28,z+.08),(b,FLOOR,z+.08),angle_iron(.072,.072,.006),Z,.001)
    for x in COLS:
        shop.beam((x,REAR_FOOT+.26,REAR),(x,FRONT_FOOT+.26,FRONT),girder(.11,.156,.008,.013),X,.002)
        shop.beam((x+.037,FRONT_FOOT+.26,FRONT),(x+.037,FLOOR,REAR),angle_iron(.074,.074,.007))
        shop.beam((x-.037,REAR_FOOT+.26,REAR),(x-.037,FLOOR,FRONT),angle_iron(.074,.074,.007))
    shop.install('Taper to riverbank',group)

def upper_truss():
    group=GROUP+'/04  Head truss'
    shop=Shop()
    d = upright_depth(RAIL_HIGH)
    high = RAIL_HIGH
    low = RAIL_LOW
    for i,x in enumerate(GRID):
        shop.coat('iron',offset=(.22*i,.19*i),size=1.3)
        shop.beam((x,low,BEAM),(x,8.255,BEAM),angle_iron(.07,.07,.007),edge=.0015)
        shop.beam((x,low,d),(x,high,d),angle_iron(.07,.07,.007),edge=.0015)
        shop.beam((x,high,d),(x,8.255,BEAM),angle_iron(.049,.049,.005))
        for y in (low,high):
            shop.beam((x,y,BEAM),(x,y,d),angle_iron(.065,.063,.007))
        for a,b in [(high,low),(low,high)]:
            shop.beam((x,a,BEAM),(x,b,d),angle_iron(.039,.039,.0045))
        shop.beam((x,8.22,.185),(x,8.22,BEAM-.037),angle_iron(.06,.055,.007))
        if abs(x) < AX:
            shop.beam((x,7.773,-.055),(x,7.773,BEAM-.035),rectangle(.064,.066))
            shop.box((x,7.773,-.046),(.095,.26,.018))
        shop.box((x,8.25,.156),(.108,.066,.08))
    for y in (low,high):
        for z in (BEAM,d):
            shop.coat('iron',offset=(y*.1,z*.27),size=1.68)
            shop.beam((GRID[0]-.06,y,z),(GRID[-1]+.06,y,z),angle_iron(.082,.09,.008),first=Z,edge=.002)
    for y,z in ((8.22,.175),(8.198,BEAM),(6.86,BEAM)):
        shop.beam((-9.88,y,z),(9.655,y,z),angle_iron(.057,.058,.006),first=Z,edge=.0012)
    for i,(x0,x1) in enumerate(pairwise(GRID)):
        mid=(x0+x1)/2
        for z in (BEAM-.036,d-.025):
            shop.beam((mid,low,z),(mid,high,z),angle_iron(.051,.052,.005))
            for a,b in [(x0,x1),(x1,x0)]:
                lap = .012 if b<a else -.038
                p=(a,low,z+lap)
                q=(b,high,z+lap)
                shop.beam(p,q,angle_iron(.043,.042,.005),first=Z,edge=.0007)
                for h in ((high,low) if z==BEAM-.036 else ()):
                    shop.beam((a,h,d),(b,h,BEAM),angle_iron(.037,.038,.004),first=Y)
    shop.install('Open head lattice and overrun rail',group)

def rakers():
    group=GROUP+'/05  Backstays'
    shop = Shop()
    for i,x in enumerate(COLS):
        shop.coat('iron',offset=(i*.275,i*.38),size=1.6)
        shop.beam((x,ABOVE[0],FRONT),(x,RAIL_HIGH,FRONT),girder(.117,.137,.008,.011),edge=.0022)
        shop.beam((x,ABOVE[0],REAR),(x,RAIL_HIGH,upright_depth(RAIL_HIGH)),girder(.139,.151,.008,.012),edge=.0022)
        for y in ABOVE:
            shop.beam((x,y,FRONT),(x,y,upright_depth(y)),angle_iron(.074,.074,.007),edge=.0012)
        for j,(a,b) in enumerate(pairwise(ABOVE)):
            shop.beam((x+.064,a,FRONT),(x+.064,b,upright_depth(b)),angle_iron(.054,.058,.006),edge=.001)
            shop.beam((x-.054,b,FRONT),(x-.054,a,upright_depth(a)),angle_iron(.047,.049,.005),edge=.001)
    shop.install('Battered legs and rake channels',group)
    for i,(a,b) in enumerate(pairwise(ABOVE)):
        work = Shop()
        za,zb = upright_depth(a),upright_depth(b)
        work.coat('iron',offset=(i*.43,.51),size=1.4)
        for x0,x1 in PAIRS:
            work.beam((x0,a,za-.066),(x1,b,zb-.066),angle_iron(.059,.057,.006),first=-Z,edge=.001)
            work.beam((x1,a,za-.119),(x0,b,zb-.119),angle_iron(.059,.057,.006),first=-Z,edge=.001)
        for y,z in ((b,zb),(b,FRONT)):
            work.beam((COLS[0]-.08,y,z),(COLS[-1]+.08,y,z),angle_iron(.064,.068,.006),first=Y)
        work.install(f'Rear rake bay {i+1}',group)
    shop = Shop()
    for x in (GRID[1],GRID[2],GRID[3],GRID[4],GRID[5]):
        shop.coat('iron',offset=(.855,x*.42),size=1.36)
        shop.beam((x,ABOVE[0],BEAM),(x,RAIL_LOW,BEAM),channel(.064,.087,.007),first=Z,edge=.001)
        for y in ABOVE:
            if y>RAIL_LOW:
                continue
            shop.beam((x,y,BEAM+.045),(x,y,FRONT-.043),rectangle(.068,.075),edge=.0014)
    shop.install('Field verticals',group)

def outriggers():
    from face import A, B, shapes
    from shapely import LineString
    group=GROUP+'/06  Panel supports'
    shop=Shop()
    for i,y in enumerate(Y_SEAMS):
        ends=[world(*point,-.114) for piece in shapes(SILHOUETTE.intersection(LineString([(-5,y),(1605,y)]))) for point in (piece.coords[0],piece.coords[-1])]
        if not ends:
            continue
        left,right = Vector(min(ends)),Vector(max(ends))
        shop.coat('iron',offset=(.12*i,.03*i),size=1.59)
        for start,side in ((left,-1),(right,1)):
            edge = side*(AX+CORNER)
            if i in (0,len(Y_SEAMS)-1):
                continue
            distance = (edge-start.x)/CS
            elevation = start.y + SN*distance
            if abs(elevation)>AY:
                f=1 if elevation>0 else -1
                dx = start.x - side*AX
                dy = start.y - f*AY
                b = dx*CS + dy*SN
                c = dx*dx+dy*dy-CORNER*CORNER
                if b*b < c:
                    continue
                distance = -b+side*math.sqrt(b*b-c)
                if distance*side < 0:
                    continue
            end = start+A*distance
            shop.beam(start-A*side*.083,end,angle_iron(.045,.042,.005),first=B,edge=.001)
            shop.box((end.x,end.y,-.102),(.112,.125,.037),.005)
        for x in GRID[1:-1]:
            if left.x-.2<x<right.x+.2:
                h=left.y+(x-left.x)*SN/CS
                shop.beam((x,h,-.115),(x,h,BEAM),angle_iron(.061,.062,.006),edge=.001)
                shop.box((x,h,-.105),(.103,.068,.012),.004)
    for side in [-1,1]:
        edge=side*(AX+CORNER)
        col=COLS[-1] if side==1 else COLS[0]
        for a,b in [((edge,-3.2,-.097),(col,-3.24,BEAM)),((edge,-3.2,-.097),(col,-1.26,BEAM)),((side*8.72,-6.83,-.09),(col,-4.69,BEAM)),((side*8.72,-6.83,-.09),(col,LEVELS[0],FRONT))]:
            shop.beam(a,b,angle_iron(.053,.052,.005),first=Z,edge=.0008)
        for y in [RAIL_LOW,RAIL_HIGH]:
            shop.beam((edge,y,-.095),(GRID[0] if side<0 else GRID[-1],y,BEAM),rectangle(.079,.056),first=Y,edge=.002)
        for x in [col,GRID[4] if side>0 else GRID[2]]:
            shop.beam((x,-7.775,-.067),(x,LEVELS[0],FRONT),angle_iron(.048,.046,.005))
    shop.install('Wing rails and stand-offs',group)

def build():
    frame()
    lower_columns()
    lower_braces()
    rakers()
    upper_truss()
    outriggers()
