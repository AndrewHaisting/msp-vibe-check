from pathlib import Path

import cv2 as cv
import numpy as np

from finishes import halo_patches, diffuser
from artwork import WORK, Illustrator, packed, swatch, write_map
from drawing import (
    CAP_RUNS, DIAMOND_RUNS, M_RUN, MEDALLION, DIAMOND, GLYPHS,
    CREAM, curve, lamps, BAND, SCALE,
)

SCALE_LIGHT = 2
PATCH = (.186,.95,.13,.034)
FRAME_PATCH = (.02,.975,.78,.016)
DIFFUSION = {
    'gold': (.198,.058),
    'red': (.155,.079),
    'logo': (.19,.068),
}

def srgb(a):
    v = np.clip(a,0,1)
    return packed(255*np.where(v<.0031308,v*12.92,1.055*v**(1/2.4)-.055)+.5)

def patch(image,box,value):
    h,w = image.shape[:2]
    x,y,dx,dy = box
    image[max(0,round((1-y-dy)*h)-4):round((1-y)*h)+4,max(0,round(x*w)-4):round((x+dx)*w)+4] = value

def cap_and_lamp_patch(image):
    diffuser(image,PATCH)
    halo_patches(image)

def light_mask(key,value):
    color = srgb(value)
    diffuser(color,PATCH,True)
    if key=='bulb':
        halo_patches(color,True)
    cv.imwrite(str(WORK/(key+' reflection.png')),color,[cv.IMWRITE_PNG_COMPRESSION,7])

def contour_spill(kind, paths):
    k=SCALE_LIGHT
    stencil = np.full((1280*k,1600*k),255,'uint8')
    for path in paths:
        q = curve(path,1.33) if isinstance(path,str) else path
        cv.polylines(stencil,[np.round(np.asarray(q)*k).astype('int32')],False,0,1)
    peak,radius = DIFFUSION[kind]
    distance = cv.distanceTransform(stencil,cv.DIST_L2,5)*(SCALE/k/radius)
    f = peak*(1+distance**2)**(-1.45)
    gain = np.clip(1-(distance-2.35)/1.1,0,1)
    light_mask(kind,f*gain)

def socket_spill():
    k=SCALE_LIGHT
    mask=Illustrator(k)
    for poly in CREAM.values():
        mask.fill('ffffff',poly)
    glow = np.zeros(mask.size,np.float32)
    for arr in lamps().values():
        for x,y,*dark in arr:
            if dark:
                continue
            a,b=round(x*k),round(y*k)
            p = 12*k
            v=np.arange(-p,p+1)
            dist=((v[None,:]+a-x*k)**2+(v[:,None]+b-y*k)**2)*(.0125/k)**2
            glow[b-p:b+p+1,a-p:a+p+1] += .331*(1+dist/.0019)**(-1.45)
    albedo=cv.GaussianBlur(mask.im[:,:,0],(0,0),k*.64)/255
    light_mask('bulb',glow*(.22+.78*albedo))

def surround():
    path=WORK/'Bottle green color.jpg'
    a=cv.imread(str(path))
    image=cv.cvtColor(a,cv.COLOR_BGR2RGB)
    diffuser(image,FRAME_PATCH)
    write_map('Bottle green color.jpg',image)
    v=(np.linspace(1,0,len(a))-.49)*BAND/.87
    energy = sum(.245*(1+((v-x)/.067)**2)**(-1.41) for x in (-.1016,.1016))
    texture = np.repeat(srgb(energy[:,None]),128,1)
    diffuser(texture,FRAME_PATCH,True)
    cv.imwrite(str(WORK/'green reflection.png'),texture)

def bake():
    contour_spill('gold',CAP_RUNS)
    contour_spill('red',DIAMOND_RUNS)
    contour_spill('logo',[M_RUN,list(MEDALLION.buffer(-.75).exterior.coords)])
    socket_spill()
    surround()
