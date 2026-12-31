import math

import cv2 as cv
import numpy as np

from artwork import noise, packed, relief, swatch, write_map

LENS = (.012,.909,.146,.077)
GRAIN_SIZE = .255
FINISH = {
    'cadmium': ('979081','573528',.44,.74,.53),
    'galvanized': ('a49f98','693824',.39,.76,.34),
    'bronze': ('a17a4c','33453f',.39,.73,.48),
    'bakelite': ('423630','352920',.41,.01,.50),
    'neoprene': ('282122','634c3b',.7,.0,.2),
    'vitreous': ('aea290','8c765d',.36,.02,.19),
    'retainer': ('685b4d','915534',.48,.58,.65),
    'lacing': ('343537','624738',.78,.07,.21),
}

def plated(shop,key,tint=1,seed=0):
    i=list(FINISH).index(key)
    u,v = i%4, i//4
    shop.coat('components',tint,offset=(.039*math.sin(seed),.045*math.cos(seed)))
    shop.patch=((.25*u+.064,.5*v+.148,.122,.237),GRAIN_SIZE*.55,GRAIN_SIZE*.55)
    return shop

def halo_patches(image,glo=False):
    h,w=image.shape[:2]
    x,y,a,b=LENS
    l,r=round(w*x)-7,round(w*(x+a))+7
    t,d=round(h*(1-y-b))-7,round(h*(1-y))+7
    size=(d-t,r-l)
    rng=np.random.default_rng(2018)
    v=np.clip(((1-y)*h-np.arange(t,d))/(h*b),0,1).astype(np.float32)[:,None]
    u=np.arange(l,r,dtype='float32')[None,:]
    gran=noise(rng,size,1)
    cloud=noise(rng,size,24)
    blot=noise(rng,size,3)
    cold=(.57+.43*np.clip(v*4.3,0,1))**1.8
    base=1+.015*blot+.013*gran+.018*cloud
    freckles=np.clip((blot*.35+cloud*.16+gran*.32-1.05)*3,0,1)
    dry=np.clip(1-v*4+cloud*.12,0,1)
    ring=np.exp(-((v-.374)/.004)**2)
    if glo:
        gain=(.96+.022*cloud+.014*blot-.02*freckles)*cold - .079*ring
        image[t:d,l:r]=packed(255*gain)
    else:
        cream = np.array([208,204,189],np.float32)
        weather = np.array([140,113,85],np.float32)
        loss=.57*dry+.2*freckles+.14*ring
        albedo=cream*(base*(1-loss))[:,:,None]+weather*loss[:,:,None]
        image[t:d,l:r]=packed(albedo)

def diffuser(image,box,glo=False):
    h,w=image.shape[:2]
    x,y,a,b=box
    l,r=max(0,round(w*x)-3),min(w,round(w*(x+a))+3)
    t,d=max(0,round(h*(1-y-b))-3),min(h,round(h*(1-y))+3)
    phase = (np.arange(l,r,dtype='float32')-w*x)/(w*a)
    back = np.clip((.086-np.cos(phase*2*math.pi))*13,0,1)
    joint = np.exp(-((np.abs(phase-.5)-.252)/.011)**2)
    if glo:
        image[t:d,l:r]=packed(255*(1-.69*back-.17*joint))
    else:
        cream=np.array([193,182,156],np.float32)
        rim=np.array([124,103,82],np.float32)
        image[t:d,l:r]=packed((cream+(rim-cream)*back[:,None])*(1-.35*joint[:,None]))

def steel_plate():
    dims=(1024,1024)
    rng=np.random.default_rng(1940)
    def f(x,y=None):
        return noise(rng,dims,x,y,True)
    wav=f(185)*.76 + f(41)*.49
    pits=f(5)*.8 + f(2)*.51+f(1)*.32
    scale=f(14,49)*.72 + f(5,36)*.32
    acid=f(57)*.57+f(28)*.56+pits*.34+wav*.52
    grain=f(2)*.34+f(1)*.45
    rust=np.clip((acid+scale*.33-1.36)*2.6,0,1)
    brush=np.clip((scale+pits*.06-1.67)*2.1,0,.69)*(1-rust)
    bare=np.clip((acid+pits*.61-1.66)*2.5,0,1)
    color=np.array([62,64,68],np.float32)*(1+.105*wav+.138*pits+.101*scale+.084*grain)[:,:,None]
    color+=(np.array([90,58,44],np.float32)*(1+.38*pits+.23*grain)[:,:,None]-color)*rust[:,:,None]
    color+=(np.array([118,74,51],np.float32)*(1+.27*pits+.14*grain)[:,:,None]-color)*bare[:,:,None]
    color+=np.array([33,36,42],np.float32)*brush[:,:,None]
    rough=np.clip(.55+.043*wav+.11*pits+.07*grain+.23*rust+.04*brush,.21,.97)
    props=np.stack((np.ones_like(rough),rough,.155+.21*bare),axis=-1)
    z=.23*pits+.17*grain-.58*rust-.23*bare+1.8*wav+.175*scale
    write_map('Gusset color.jpg',packed(color))
    write_map('Gusset properties.png',packed(props*255))
    write_map('Gusset normal.png',relief(z,.306))

def hardware():
    steel_plate()
    n=768
    maps=[np.zeros((2*n,4*n,3),np.uint8) for _ in range(3)]
    rng=np.random.default_rng(1950)
    for j,(key,(main,rust,smooth,metal,exposed)) in enumerate(FINISH.items()):
        dims=(n,n)
        def f(s,t=None):
            return noise(rng,dims,s,t)
        grit=f(1)
        waviness=f(37)*.24+f(128)*.5
        pits=f(3)*.67 +f(7)*.43+grit*.26
        scuff=f(6,31)*.64+f(12,70)*.63
        brush=f(2,46)*.9 + f(3,16)*.56
        tarnish = f(96)*.44 + f(21)*.52 + pits*.58+.15*brush
        oxide = np.clip((tarnish-1.93+exposed)*3.26,0,1)
        dust = np.clip((waviness*.28+grit*.48+pits*.53-1.2)*1.55,0,1)
        factor=1+.083*waviness+.042*grit+.034*scuff+.044*pits
        if metal>.25:
            factor+=.067*brush
        else:
            oxide*=.43
            factor+=.032*scuff
        color=np.array(swatch(main),np.float32)*factor[:,:,None]
        color+=(np.array(swatch(rust),np.float32)*(.91+.28*pits[:,:,None])-color)*oxide[:,:,None]
        color+=(np.array([158,134,102],np.float32)-color)*dust[:,:,None]*.36
        rough=smooth+waviness*.07+.09*pits+.087*grit+.07*scuff+.08*brush
        rough+=oxide*.26+dust*.11
        orm=packed(255*np.stack((np.ones_like(rough),np.clip(rough,.19,.94),metal*(1-oxide*.9)),axis=-1))
        height=(.042*grit+.16*pits+.63*waviness+.074*brush+.22*dust-.59*oxide)
        marker=np.zeros(dims,np.uint8)
        for k in range(213 if metal>.1 else 57):
            x,y=rng.integers(0,n,size=2)
            dx,dy=rng.normal(0,36,size=2)
            cv.line(marker,(int(x),int(y)),(int(x+dx),int(y+dy)),int(rng.integers(20,188)),1,cv.LINE_AA)
        height-=marker/720
        color+=(marker/9)[:,:,None]
        for target,data in zip(maps,(packed(color),orm,relief(height,.32))):
            i=1-j//4
            target[n*i:n*i+n,n*(j%4):n*(j%4+1)]=data
    for file,arr in zip(('Shop color.jpg','Shop properties.png','Shop normal.png'),maps):
        write_map(file,arr)
