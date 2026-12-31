import json
import math
import random
from pathlib import Path

import cv2 as cv
import numpy as np

from artwork import Illustrator, noise, packed, swatch
from drawing import X_SEAMS, Y_SEAMS, CS, SN, lamps, curve

FIXINGS = json.loads((Path(__file__).parent / 'fixings.json').read_text())

def patinate_coating(p):
    rng = np.random.default_rng(1946)
    k = p.k
    h,w = p.size
    variation = 1 + .048*noise(rng,p.size,39*k,62*k)
    variation += .024*noise(rng,p.size,9*k,32*k)
    variation += .033*noise(rng,p.size,1.25*k,18*k)
    variation += .021*noise(rng,p.size,.29*k,1.7*k)
    variation += .029*noise(rng,p.size,1)
    variation += .019*noise(rng,p.size,2.4*k)
    veil = noise(rng,p.size,24*k,14*k)
    radius = np.arange(-17*k,17*k,dtype='float32')/k
    for seam in Y_SEAMS:
        y = round(seam*k)
        rngband = slice(y-17*k,y+17*k)
        scale = rng.uniform(.39,.62)
        dt = (.8+.23*veil[rngband])*(radius[:,None])
        weather = .215*np.exp(-np.abs(dt)/1.52) + scale*.19*np.exp(-np.abs(dt-1.2)/6.32)
        variation[rngband] *= 1-weather
    for seam in X_SEAMS:
        x = round(seam*k)
        sl = slice(x-17*k,x+17*k)
        dt = (.82+veil[:,sl]*.24)*radius
        variation[:,sl] *= 1-.25*np.exp(-np.abs(dt)/1.5) - .067*np.exp(-np.abs(dt)/6.1)
    for a,b in zip([0]+X_SEAMS,X_SEAMS+[1600]):
        for y,z in zip([0]+Y_SEAMS,Y_SEAMS+[1280]):
            variation[round(y*k):round(z*k),round(a*k):round(b*k)] *= rng.normal(1,.0204)
    staining = [
        (494,559,132,24,.29),(915,354,204,28,.17),(741,562,290,51,.12),
        (978,755,216,31,.19),(665,267,111,70,.17),(1174,363,189,30,.22),
        (904,192,68,42,.21),(826,811,33,52,.16),(777,326,29,44,.20),
        (644,944,117,40,.12),(574,474,99,118,.075),(974,625,46,19,.11),
        (626,701,46,22,.10),(1255,187,39,49,.1),(459,248,66,53,.09),
        (430,308,22,26,.19),(1256,630,55,98,.24),(1151,763,44,101,.12),
        (371,622,133,13,.105),(859,566,74,38,.105),(639,864,39,74,.084),
    ]
    for x,y,dx,dy,strength in staining:
        xa,xb=max(0,round((x-2*dx)*k)),min(w,round((x+2*dx)*k))
        ya,yb=max(0,round((y-2*dy)*k)),min(h,round((y+2*dy)*k))
        u=(np.arange(xa,xb,dtype='float32')/k-x)/dx
        v=(np.arange(ya,yb,dtype='float32')/k-y)/dy
        field = np.exp(-(u[None,:]**2+v[:,None]**2)*1.4)
        variation[ya:yb,xa:xb] *= 1-strength*field*(1+.42*veil[ya:yb,xa:xb])
    for b in range(0,h,384):
        sl = slice(b,b+384)
        m = np.maximum(.36,variation[sl])[:,:,None]
        whiting = np.clip(veil[sl]-.67,0,1)**2*.069
        light = p.im[sl]*m
        p.im[sl] = packed(light + (np.array([185,153,138],np.float32)-light) * whiting[:,:,None])

class Decay:
    def __init__(self, illustrator):
        self.im = illustrator.im
        self.k = illustrator.k
        self.rng = np.random.default_rng(1950)
        self.r = random.Random(1941)

    def neighborhood(self,x,y,width,up,down):
        k=self.k
        xa,xb=round((x-width-down*.125)*k),round((x+width)*k)
        ya,yb=round((y-up)*k),round((y+down)*k)
        block = self.im[ya:yb,xa:xb]
        xx = np.arange(xa,xb,dtype='float32')[None,:]/k-x
        yy = np.arange(ya,yb,dtype='float32')[:,None]/k-y
        return block,xx*CS+yy*SN,yy*CS-xx*SN

    def runoff(self,x,y,radius,length,amount,salt=False):
        n=max(5,radius*6)
        block,u,v = self.neighborhood(x,y,n,n,length*1.24+n)
        rng=self.rng
        height,width=block.shape[:2]
        jit = noise(rng,(height,width),self.k*.83,self.k*6.4)
        texture = rng.standard_normal((height,width),dtype='float32')
        track = v/length
        width1 = radius*(.8+np.clip(track,0,1)*1.6)
        wander = jit*width1*.091 + np.sin(v/9)*.155 + v*self.r.uniform(-.024,.024)
        runoff = np.clip(1-track,0,1)**1.55*np.clip(1+v*1.3,0,1)
        line = (u-wander)/width1
        rust = np.exp(-line*line*.38)*runoff
        thin = (np.exp(-line**2*2.8) + .35*np.exp(-(line-1)**2*7))*runoff
        dot = np.sqrt(u*u+v*v)/radius
        oxidation = np.exp(-dot**1.46*.53)
        erosion = np.maximum(0,1.2 - dot*.76 + .071*texture + .054*jit)
        shadow = amount*(.35*rust+.27*thin+.42*oxidation)
        gain = np.clip(shadow*(1 + jit*.18 + texture*.095),0,.81)
        old = block.astype('float32')
        if salt:
            pigment = np.array([176,170,159],np.float32)
            raw = old*(1-gain[:,:,None]*.5)+pigment*gain[:,:,None]*.51
        else:
            pigment = np.array([104,48,27],np.float32)
            raw = old*(1-gain[:,:,None]*.89)
            raw += pigment*gain[:,:,None]*.16
        mix = np.clip(erosion*amount,0,1)
        raw += ((pigment*(.74+.34*texture[:,:,None]))-raw)*mix[:,:,None]
        block[:]=packed(raw)

    def mounting(self,x,y,rad,wear):
        block,u,v = self.neighborhood(x,y,rad*3.7,rad*3.7,rad*3.7)
        dist = np.sqrt(u*u+v*v)/rad
        gr = self.rng.standard_normal(dist.shape,dtype='float32')
        edge = dist+.052*gr+.054*np.sin(np.arctan2(v,u)*4+y)
        shadow = .4*np.exp(-dist**2*.65)+ .42*np.exp(-dist**2*.31) * wear
        hole = np.clip((1.14-edge)*3.3,0,1)
        bloom = np.clip((1.68-edge)*2.1+gr*.4,0,1)*wear
        raw=block*(1-shadow[:,:,None])
        oxide = np.array([82,40,25],np.float32)*(.84+.37*gr[:,:,None])
        raw += (oxide-raw)*bloom[:,:,None]
        raw += (np.array([26,18,20],np.float32)-raw)*hole[:,:,None]
        block[:]=packed(raw)

    def chip(self,x,y,ax,ay,exposed='804430',salt=False):
        block,u,v=self.neighborhood(x,y,2*ax+.55,2*ay,2*ay)
        rng=self.rng
        dims=block.shape[:2]
        grain=rng.standard_normal(dims,dtype='float32')
        jagged=noise(rng,dims,self.k*.56,self.k*.84)
        dull=noise(rng,dims,self.k*1.05,self.k*2.01)
        field=np.sqrt((u/ax)**2+(v/ay)**2)+.169*jagged+.12*grain+.089*dull
        edge=np.clip((1.3-field)*2.5,0,1)
        chip=np.clip((.94-field)*4,0,1)
        rim=np.array(swatch('c4c0af' if salt else '643929'),np.float32)*(.9+.19*grain[:,:,None])
        old=np.array(swatch(exposed),np.float32)*(.74+.16*grain+.28*dull)[:,:,None]
        a=block*(1-edge[:,:,None]) + rim*edge[:,:,None]
        block[:]=packed(a+(old-a)*chip[:,:,None])

    def apply(self):
        r=self.r
        for x,y,size,kind in FIXINGS:
            radius = min(1.83,max(.8,size))
            depth = r.triangular(.33,1.31,.98)
            scale = .42 if kind==2 else 1
            self.runoff(x,y,radius*r.uniform(.75,1.42),r.triangular(9,65,25),depth*scale)
            self.mounting(x,y,radius*1.14,depth*.55)
        for seq in lamps().values():
            for x,y,*dark in seq:
                shade=r.random()**3
                if shade>.78 or dark:
                    self.runoff(x,y,r.uniform(.67,1.34),r.uniform(8,28),r.uniform(.14,.52))
                self.mounting(x,y,1.65,.11+.35*shade)
        for x,y in [(1033,376),(1040,449),(1034,500),(1031,653),(1108,511),(1119,518),(1128,526),(1251,519),(1255,530),(217,443),(232,442),(284,394),(281,449),(548,392),(585,721),(967,707),(1376,409),(1383,433)]:
            self.runoff(x,y,r.uniform(.58,1.36),r.uniform(8,28),r.uniform(.28,.62))
        for x,y in [(1230,828),(1228,829),(1231,828),(1234,830)]:
            self.runoff(x,y,2.2,r.uniform(64,110),.91,True)
            self.chip(x,y,r.uniform(1.2,4.6),r.uniform(3,6),'873c22',True)
        for x,y in [(917,974),(919,985),(850,1020),(178,654),(487,232),(698,1138),(935,939),(334,286),(693,1042),(556,120),(798,82),(870,144),(1327,786),(920,1105),(1085,839)]:
            self.chip(x,y,r.uniform(1.0,2.9),r.uniform(.8,2.4),'707367',True)
        for seam in X_SEAMS[1:-1]:
            for i in range(45):
                y=r.uniform(105,1180)
                scale=r.uniform(.03,.38)
                self.chip(seam+r.choice([-1,1])*(.45+scale),y,.17+scale,.42+1.96*scale)
        for seam in Y_SEAMS[1:]:
            for i in range(33):
                x=r.uniform(136,1460)
                scale=r.uniform(.07,.34)
                self.chip(x,seam+r.choice([-1,1])*(.39+scale),.37+1.89*scale,.14+scale)

def upper_mark(p):
    letters = [
        ('0 17 1 0 Q13 -2 6 5 L2 7 Q7 7 9 16',0),
        ('0 0 6 0 M4 0 2 16 M0 16 6 16',9),
        ('0 17 1 0 C12 -2 11 10 2 8',17),
        ('0 16 1 0 5 10 10 .6 11 16',31),
        ('0 17 4 0 8 16 M1 10 7 10',44),
        ('0 20 1 0 C13 -1 7 9 1 8 C16 6 11 17 0 20',56),
        ('8 1 1 0 1 16 9 17 M2 7 6 8',67),
        ('0 17 5 0 9 18 M2 11 8 11',76),
        ('0 17 2 0 C14 -3 12 6 2 8 L12 21',85),
        ('1 0 0 11 M0 16 0 17',99),
        ('2 0 0 12 M0 16 0 17',105),
    ]
    layer = p.im.copy()
    r=random.Random(1989)
    for text,a in letters:
        def locate(x,y):
            u=(x+a)*.94
            return 1072+u*.87-.503*y,134+u*.495+.843*y+u*u*.00038
        for run in text.split(' M'):
            p.stroke('b693ac',run,r.uniform(.53,1.4),fn=locate)
    p.im=cv.addWeighted(p.im,.67,layer,.33,0)

def age(p):
    upper_mark(p)
    patinate_coating(p)
    Decay(p).apply()
