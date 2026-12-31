import math
from collections import defaultdict
from itertools import pairwise

import numpy as np
from mathutils import Vector

import electrical
import badge
from drawing import lamps, world, X_SEAMS, Y_SEAMS
from face import surface, A
from shop import Shop, X, Y, Z, I, O, part, put, at, twist, rectangle, angle_iron, girder, rounded, fillet
from steel import GRID,COLS,LEVELS,FLOOR,FRONT,REAR,ABOVE,upright_depth,nut

GROUP = '04  Operations'

def deck(shop, length, width):
    shop.coat('iron',size=1.855)
    for sign in (-1,1):
        shop.box((0,-.033,sign*(width/2-.016)),(length,.063,.032))
    for x in np.linspace(-length/2+.03,length/2-.03,7):
        shop.box((x,-.044,0),(.035,.041,width))
    for z in np.arange(-width/2+.02,width/2-.011,.035):
        shop.box((0,-.012,z),(length-.03,.023,.005))
    for x in np.arange(-length/2+.023,length/2-.01,.13):
        shop.box((x,.002,0),(.006,.005,width))

def bearers(shop,level,z):
    near,far=FRONT,REAR if level<=LEVELS[0] else upright_depth(level)
    for x in GRID[1:-1]:
        shop.coat('iron',size=1.26)
        shop.beam((x,level+.016,near),(x,level+.016,far),angle_iron(.074,.052,.006),X,.001)
        for v in (near,far):
            shop.box((x,level-.003,v),(.123,.134,.089),.005)
            shop.set(at((x,level+.039,v+.046)))
            nut(shop,.022)
            shop.set().coat('iron',size=1.12)
        for edge in [-1,1]:
            shop.coat('zinc',.52,size=.19)
            shop.box((x,level+.107,z+edge*.304),(.081,.056,.009),.002)
            shop.cylinder((x,level+.102,z+edge*.302),(x,level+.123,z+edge*.302),.0085,6,bevel=.0006)
    for d in (-.262,.262):
        shop.coat('iron',size=1.74)
        shop.beam((GRID[1],level+.026,z+d),(GRID[5],level+.026,z+d),angle_iron(.062,.059,.007),Z,.001)

def cabinet_base(shop,x,y,z):
    shop.coat('iron')
    for sign in (-1,1):
        shop.coat('iron',size=1.27)
        for rise in (-.044,.044):
            shop.box((x+sign*.462,y-.047+rise,z),(.084,.009,.78),.0012)
        shop.box((x+sign*.462,y-.047,z),(.007,.079,.78),.0009)
        for k in (-1,1):
            p=(x+sign*.46,y+.012,z+k*.325)
            shop.set(at(p,Y))
            nut(shop,.033)
            shop.set()
    shop.set(at((x,y,z)))
    for side in (-1,1):
        for h in (.306,.901,1.449):
            shop.coat('nut')
            shop.box((side*.55,h,-.365),(.057,.097,.027),.004)
            shop.coat('zinc',.84,size=.15)
            shop.cylinder((side*.551,h-.061,-.387),(side*.551,h+.061,-.387),.0091,12,bevel=.001)
        shop.coat('nut')
        shop.box((side*.083,.91,-.402),(.061,.221,.015),.007)
        for h in (.83,.994):
            shop.coat('zinc')
            shop.cylinder((side*.083,h,-.406),(side*.083,h,-.423),.012,8,bevel=.0009)
    for i in range(3):
        u=.248*i
        shop.coat('wire')
        shop.cylinder((u,1.663,0),(u,1.751,0),.033,16,bevel=.0023)
        shop.coat('zinc',.65,size=.34)
        shop.cylinder((u,1.677,0),(u,1.718,0),.042,6,bevel=.0021)
    shop.set()

def platforms():
    group=GROUP+'/01  Access'
    bear=Shop()
    grating=part('Grated walk · ten feet',lambda p:deck(p,3.044,.654))
    for level,z in [(LEVELS[0],-.864),(LEVELS[1],-1.132),(ABOVE[2],-.895),(ABOVE[4],-.862),(FLOOR,-1.91)]:
        bearers(bear,level,z)
        for a,b in pairwise(GRID[1:-1]):
            put(grating,'Maintenance tread',group,at(((a+b)/2,level+.112,z)))
    shop=Shop()
    bear.install('Grating seats and ledger angles',group)
    x=.896
    z=-1.615
    for side in [-1,1]:
        a=x+side*.208
        shop.coat('iron')
        shop.box((a,(FLOOR+ABOVE[3])/2,z),(.021,ABOVE[3]-FLOOR,.047),.0014)
        for y in LEVELS+ABOVE[1:4]:
            shop.beam((a,y,z),(a,y,FRONT),angle_iron(.042,.046,.005),edge=.001)
    for y in np.arange(FLOOR+.236,ABOVE[3],.305):
        shop.cylinder((x-.21,y,z),(x+.21,y,z),.0094,10)
    shop.install('Interior ladder and fixings',group)

def controls():
    group=GROUP+'/02  Electrical'
    shop=Shop()
    x = -.86
    y = FLOOR+.19
    z = -1.84
    cabinet_base(shop,x,y,z)
    shop.set(at((x,y,z)))
    shop.coat('iron')
    shop.box((0,.077,0),(1.23,.154,.742),.023)
    shop.coat('cabinet')
    shop.box((0,.886,.004),(1.15,1.48,.69),.017)
    shop.box((0,1.65,0),(1.242,.054,.79),.022)
    shop.coat('iron')
    shop.box((0,.879,-.356),(1.116,1.443,.022),.014)
    for sign in (-1,1):
        shop.coat('cabinet')
        shop.box((.275*sign,.884,-.379),(.534,1.396,.029),.008)
        shop.coat('zinc')
        shop.box((.083*sign,.91,-.409),(.021,.15,.031),.005)
        for h in range(11):
            shop.coat('iron')
            shop.box((sign*.282,.306+h*.033,-.396),(.322,.014,.016),.003)
    shop.set()
    for i in range(3):
        x1=.06+.094*i
        shop.coat('iron')
        shop.cylinder((x1,FLOOR,-.53),(x1,4.96,-.53),.034,12)
        shop.coat('wire')
        shop.tube(fillet([(x+.248*i,y+1.669,z),(x+.248*i,y+2.216,z),(x1,y+2.34,-.53),(x1,y+3.456,-.53)],.17),.026,10)
    for level in LEVELS+ABOVE[1:]:
        shop.coat('zinc',.5)
        shop.box((.156,level,-.571),(.356,.029,.023),.002)
    shop.install('Control cabinet and feeds',group)

def build():
    platforms()
    controls()
    badge.assemble(GROUP+'/03  Builder mark')
    electrical.install()
