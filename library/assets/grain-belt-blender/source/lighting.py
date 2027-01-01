import math
import random

import numpy as np
from mathutils import Vector, Matrix
from shapely import Point, LineString
from shapely.ops import nearest_points

from drawing import (
    SCALE, world, drawing, SILHOUETTE, CAP_RUNS, M_RUN, DIAMOND_RUNS, lamps, curve,
    frame_coords, MEDALLION,
)
from face import surface, A, B
from reflection import PATCH, FRAME_PATCH
import layout
from finishes import plated, LENS
from shop import (
    Shop, at, part, put, twist, rectangle, path_samples, fillet, X, Y, Z, I, O,
    color_linear, tint, axes,
)

GROUP = '03  Lighting'
GLOBE = .022605
CENTRE = .0296
TUBES = {'red': (.0102,.081),'green': (.0118,.057),'gold': (.0105,.059),'logo': (.0105,.058)}
STUDIES = {}

def illuminant(shop, active):
    r = GLOBE
    angles = list(np.linspace(-math.acos(.013/r),math.pi/2,23))
    angles += [-.024,-.008,0,.008,.024]
    angles = sorted({a for a in angles if abs(a)>.03} | {-.024,-.008,0,.008,.024})
    profile = [(r*math.cos(a)+(.000092 if abs(a)<=.0081 else 0),CENTRE+r*math.sin(a)) for a in angles]
    profile[0] = (.013,profile[0][1])
    profile[-1] = (0,CENTRE+r)
    shop.coat('bulb' if active else 'idle')
    if active:
        shop.atlas(LENS,r*math.pi*2,(angles[-1]-angles[0])*r)
    shop.turn(profile,40,color=lambda k:tint('ffffff',.83+.17*min(1,k/5)))
    plated(shop,'bronze',.83,4)
    shop.turn([(.01312,.0087),(.01315,.00967),(.01255,.0101),(.01246,.01073),
               (.01316,.01116),(.01328,.01144),(.01319,.01161),(.01284,.01169)],32,(1,2,3,4,6))
    plated(shop,'cadmium',.82,74)
    shop.turn([(.0151,.00032),(.01965,.00032),(.02023,.00089),(.02026,.00184),
               (.01984,.00231),(.01778,.00241),(.01755,.00293),(.01612,.00319),
               (.0152,.00312)],32,(2,4,5,6))
    for angle in np.linspace(0,2*math.pi,6,endpoint=False):
        shop.set(twist(angle))
        plated(shop,'retainer',.92,angle)
        shop.box((.01863,0,.002385),(.00131,.00232,.000205),.00019)
        plated(shop,'neoprene',.73)
        shop.box((.01863,0,.00249),(.00102,.00181,.00008),.00011)
    shop.set()
    plated(shop,'neoprene',.89)
    shop.turn([(.0151,-.00083),(.02027,-.00083),(.02122,-.00017),
               (.0212,.00023),(.02094,.00051),(.01974,.0007),(.0174,.0007)],28,(1,3,5))
    plated(shop,'bakelite',.91)
    profile = [
        (0,-.036),(.011,-.036),(.0143,-.0332),(.0154,-.0314),(.0154,-.021),
        (.016,-.0208),(.0161,-.0185),(.0169,-.0181),(.017,-.0149),(.0164,-.0147),
        (.0165,-.0103),(.0196,-.0095),(.0198,-.0087),(.0198,-.0033),(.0192,-.0025),
        (.0174,-.0021),(.0169,.0028),(.0168,.0037),(.0156,.0042),(.0158,.0074),
    ]
    shop.turn(profile,26,(1,4,5,6,7,8,9,10,11,14,15,18))
    for side in [-1,1]:
        shop.set(at((side*.0166,0,0)))
        shop.box((0,0,-.00635),(.0085,.009,.0063),.0012)
        shop.cylinder((0,0,-.011),(0,0,-.008),.003,8,bevel=.00023)
    shop.set()
    plated(shop,'neoprene',.88)
    shop.turn([(.0156,.00693),(.01619,.00718),(.01663,.00767),(.01664,.00845),
               (.01628,.00913),(.01571,.00948),(.01432,.00945),(.01328,.00922),(.0129,.0087)],32,(2,4,6))
    plated(shop,'bakelite',.82)
    for t in np.linspace(0,math.pi*2,12,endpoint=False):
        shop.set(twist(t))
        shop.box((.0158,0,.00571),(.0011,.00193,.00232),.00043)
    shop.set()
    shop.box((0,0,-.035),(.031,.014,.012),.003)
    shop.cylinder((-.0208,0,-.035),(.0208,0,-.035),.0053,12,bevel=.0004)

def install_lamps():
    group=GROUP+'/01  Marquee'
    live=part('IMS globe with inline socket',lambda s:illuminant(s,True))
    quiet=part('Seated globe · dark',lambda s:illuminant(s,False))
    for letter,points in lamps().items():
        for j,(x,y,*dark) in enumerate(points):
            pos = surface(x,y)
            title=f'{letter} · {j+1:03d}'
            put(quiet if dark else live, title, group+'/'+letter, at(pos,Z,A))
            if letter=='I' and j==18:
                STUDIES['lamp'] = pos

def screw(shop,position,angle):
    base=shop.matrix.copy()
    shop.set(base @ at(position) @ twist(angle))
    plated(shop,'retainer',1,angle)
    shop.turn([(.0021,0),(.0057,0),(.00611,.00025),(.00611,.00121),
               (.00569,.00151),(.00223,.00151)],20,(1,2,3,4))
    plated(shop,'galvanized',.82,1.41*angle)
    shop.turn([(.0036,.00147),(.00478,.00176),(.00488,.00282),(.00469,.00334),
               (.00394,.00385),(0,.00385)],20,(1,4))
    for s in (-1,1):
        poly = [(math.cos(t)*.00406,math.sin(t)*.00406*s) for t in np.linspace(.148,math.pi-.148,13)]
        shop.extrude(poly,.00322,.00442,.000125)
    plated(shop,'neoprene',.53,angle)
    shop.box((0,0,.00385),(.00737,.00117,.000071),.00016)
    plated(shop,'retainer',.82,angle)
    shop.cylinder((0,0,-.0072),(0,0,.0017),.00215,10)
    shop.set(base)

def bracket(shop, kind):
    r,h=TUBES[kind]
    plated(shop,'neoprene',.76,1.5)
    shop.box((0,0,.00003),(.0654,.0297,.00143),.0065)
    plated(shop,'galvanized',.85,1.5)
    shop.extrude(rectangle(.0649,.0292),.00055,.00318,.00647,steps=4)
    shop.extrude(rectangle(.0639,.0283),.00294,.00353,.00625,steps=4)
    screw(shop,(-.02296,0,.0034),.77)
    screw(shop,(.02296,0,.0034),-.31)
    top = h-r
    plated(shop,'retainer',.92,2)
    shop.turn([(.0061,.00341),(.01135,.00341),(.01173,.00395),(.01128,.00546),
               (.01037,.00592),(.00912,.00601),(.00872,.0062)],24,(1,2,3,5))
    plated(shop,'vitreous',1,4.4)
    profile=[(.00925,.00513),(.01034,.00562),(.01075,.00649),(.01071,.00923),(.0103,.00974),(.00882,.01046),
             (.00874,.0111),(.00949,.01184),(.00942,.01265),(.00864,.01314),(.00732,.01491),
             (.00671,.01621),(.00635,top-.0136),(.00671,top-.0116),(.0073,top-.01052),(.0097,top-.00922),
             (.01018,top-.00777),(.01017,top-.00692),(.00945,top-.00608),(.00896,top-.00588),(.00905,top-.00173)]
    shade=[.5,.8,.9,.93,.92,.78,.61,.92,.96,.82,.87,.95,1,.94,.91,.78,.86,.87,.75,.59,.56]
    shop.turn(profile,28,(5,7,8,18),color=lambda k:tint('ffffff',shade[k]))
    plated(shop,'cadmium',.88,1.15)
    shop.turn([(.00745,top-.00597),(.00957,top-.00587),(.00994,top-.00548),(.00996,top-.00204),(.00952,top-.00142),(0,top-.00142)],24,(1,2,3,4))
    shop.set(at(O,X,Y))
    inner = r-.00029
    outer = r+.0022
    def saddle(a,b,radius,n=33):
        return [(radius*math.sin(t),h-radius*math.cos(t)) for t in np.linspace(a,b,n)]
    k=math.radians(109)
    liner=saddle(-k,k,r+.00078)+saddle(k,-k,inner)
    plated(shop,'neoprene',1,3.8)
    shop.extrude(liner,-.00749,.00749,.00019)
    plated(shop,'galvanized',.93,.9)
    clamp=saddle(-k,k,outer)+saddle(k,-k,r+.00054)
    shop.extrude(clamp,-.00668,.00668,.00018)
    for side in (-1,1):
        shop.cylinder((outer*side,h+.0042,-.00678),(outer*side,h+.0042,.00678),.00146,12,bevel=.00022)
    shop.set()
    plated(shop,'retainer',.9,5.22)
    for side in (-1,1):
        path=[(.00363*side,(r+.00065)*math.sin(t),h-(r+.00065)*math.cos(t)) for t in np.linspace(2.06,math.pi*2-2.06,23)]
        path=[(.00363*side,outer-.0007,h+.0015),(.00363*side,outer+.00076,h+.00498),(.00363*side,outer-.00044,h+.00565)]+path+[(.00363*side,-outer+.00044,h+.00565),(.00363*side,-outer-.00076,h+.00498),(.00363*side,-outer+.0007,h+.00146)]
        shop.tube(fillet(path,.00072,3),.00066,9)
    shop.set()

def endcap(shop,kind):
    r,h=TUBES[kind]
    plated(shop,'neoprene',.94,3)
    shop.cylinder((-.016,0,h),(.011,0,h),r+.00156,22,bevel=.00112)
    plated(shop,'retainer',.83,3)
    shop.cylinder((.0045,0,h),(.009,0,h),r+.00202,24,bevel=.00055)
    plated(shop,'bakelite')
    shop.cylinder((-.006,0,h-.004),(-.006,0,h-r-.0045),.00538,16,bevel=.00063)

def feed_eye(shop):
    plated(shop,'neoprene',.78)
    shop.cylinder((0,0,-.004),(0,0,.00438),.00942,18,bevel=.00095)
    plated(shop,'retainer',.83)
    shop.cylinder((0,0,.00412),(0,0,.00739),.00743,6,bevel=.00053)
    plated(shop,'bakelite')
    shop.cylinder((0,0,.0071),(0,0,.011),.00513,14,bevel=.00037)

def contours():
    groups={'green':'02  Green frame','red':'03  Diamond','logo':'04  M','gold':'05  Crown'}
    items={kind:Shop() for kind in TUBES}
    leads=Shop()
    def place(kind,path,closed=False,pitch=.71):
        r,h=TUBES[kind]
        points=[Vector((x,y,h)) for x,y,*_ in path]
        if closed and (points[0]-points[-1]).length < .0001:
            points.pop()
        group=GROUP+'/'+groups[kind]
        work=items[kind]
        work.coat(kind).atlas(FRAME_PATCH if kind=='green' else PATCH,math.pi*2*r,68)
        work.tube(points,r,22,closed=closed)
        if not closed:
            ends=[(points[0],points[1]),(points[-1],points[-2])]
        elif kind=='logo':
            ends=[(points[27],points[28])]
        else:
            ends=[]
            for a,b in zip(points,points[1:]+points[:1]):
                length=(a-b).length
                if length>3:
                    for t in np.linspace(.14,.86,2 if length>10 else 1):
                        ends.append((a.lerp(b,t),b))
        for p,q in ends:
            outlet=layout.tail(kind,p,q-p,closed)
            if outlet is None:
                continue
            mat,(a,b)=outlet
            cover=part('Feed boot · '+kind,lambda s:endcap(s,kind))
            put(cover,'Heat shrink · '+kind,group,mat)
            base=layout.PUNCHES[-1][1]
            put(part('Flanged feed gland',feed_eye),'Cable gland',group,at(base))
            leads.set(mat).coat('wire')
            leads.tube(fillet([(-.006,0,h-r),(-.006,0,h-r-.012),(a,b,.024),(a,b,.006)],.011,5),.00398,12,cap=False)
        for transform in layout.holders(kind,points,pitch,closed):
            clip=part('Spring clip · '+kind,lambda s:bracket(s,kind))
            put(clip,'Neon saddle · '+kind,group,transform)
            if kind=='red' and 'bracket' not in STUDIES and -4.9<transform.translation.x<-2:
                STUDIES['bracket']=transform
    for offset in [-.1016,.1016]:
        place('green',frame_coords(offset,62),True,.806)
    for path in DIAMOND_RUNS:
        place('red',[world(x,y) for x,y in curve(path,1.45)],True,.792)
    place('logo',[world(x,y) for x,y in list(MEDALLION.buffer(-.75).exterior.coords)],True,.56)
    place('logo',[world(x,y) for x,y in curve(M_RUN,1.2)],pitch=.52)
    for i,path in enumerate(CAP_RUNS):
        place('gold',[world(x,y) for x,y in curve(path,2 if i<5 else 1.28)],pitch=.63 if i<5 else .49)
    leads.install('Flexible tube drops',GROUP+'/06  Terminal leads')
    print(f'{len(layout.MOUNTS)} checked mounts and {len(layout.PUNCHES)} feeds',flush=True)
    for k,w in items.items():
        w.install('Luminous runs · '+k,GROUP+'/'+groups[k])

def build():
    install_lamps()
    contours()
