import cv2 as cv
import numpy as np

from artwork import Illustrator, packed, noise, write_map, swatch
from shop import Shop, X, Y, Z, O, I, at, rectangle, rounded, angle_iron
from steel import GRID, FRONT

WIDTH = 1.79
HEIGHT = .443

def proof():
    k=5
    p=Illustrator(1)
    p.k=k
    p.im=np.zeros((150*k,600*k,3),np.uint8)
    p.im[:]=swatch('741322')
    cream='cdbeb2'
    def align(x,y):
        return ((x-87)*1.011,(y-40+(x-87)*.016)*1.027)
    def pen(width,*paths):
        for path in paths:
            p.stroke(cream,path,width,fn=align)
    def ink(*paths):
        for q in paths:
            p.fill(cream,q,fn=align)
    ink('203 54 203 88 199 84 Q201 60 188 64 C166 80 217 92 216 117 C216 146 178 159 165 134 C155 108 181 87 194 104 Q200 113 193 121 L185 121 C192 104 178 101 171 115 C163 147 205 148 208 121 C209 99 165 87 183 64 Q188 59 198 60 Z')
    ink('216 93 231 84 231 137 237 141 217 141 222 137 222 94 Z')
    p.spot(cream,align(227,69),5.5)
    pen(5,'M269 102 C269 123 244 120 244 101 C244 83 269 82 269 102',
        'M252 116 C242 135 253 126 264 132 C281 135 282 174 256 176 C231 177 228 132 253 131 L261 131',
        'M263 88 Q272 98 273 80')
    ink('249 118 256 115 Q249 123 259 126 Q282 129 279 151 L274 151 Q274 131 254 134 Q240 135 249 118')
    ink('278 92 291 84 291 137 296 141 276 141 282 137 282 92',
        '287 94 C300 77 312 82 312 96 L312 136 316 140 298 140 303 136 303 98 Q304 81 289 99')
    ink('356 80 357 111 354 112 C349 74 325 87 326 112 Q327 144 357 126 L359 130 C349 149 316 144 318 113 Q322 78 352 84')
    def r(move):
        p.fill(cream,'360 88 374 80 374 135 379 139 359 139 364 135 364 90',lambda x,y:align(x+move,y-move*.02))
        p.fill(cream,'369 91 Q376 80 384 83 L389 80 389 107 386 104 C387 79 374 86 371 98',lambda x,y:align(x+move,y-move*.02))
    r(0)
    ink('395 79 397 85 C410 74 424 81 424 97 L424 133 429 137 414 137 414 98 C414 81 399 81 396 105 L394 106')
    pen(5,'M417 117 C416 133 409 140 400 137 C389 133 392 103 405 103 Q419 102 417 117')
    ink('403 103 Q398 118 404 136 L399 135 Q390 108 403 103','429 136 434 132 434 70 C434 30 455 47 458 45 L461 40 461 65 Q451 40 445 54 Q442 61 443 79 L449 79 449 84 443 84 443 133 450 136','458 82 471 58 471 79 479 79 479 84 471 84 471 121 Q471 140 485 125 L487 129 C480 142 462 142 462 122 L462 84 457 84')
    ink('537 96 498 96 C495 118 510 149 535 114 L537 118 C517 156 472 131 496 89 Q515 65 536 91 L536 95 526 93 Q511 72 500 92 L537 92')
    r(180)
    ink('599 73 600 96 597 95 C593 68 573 85 589 94 C622 105 603 146 576 131 Q566 123 573 110 Q576 105 583 109 L581 116 C570 121 592 139 598 119 C600 103 564 107 578 83 Q584 76 596 78 Z')
    for x,y in [(304,163),(412,161),(441,160)]:
        pen(4.8,f'M{x-7} {y} C{x-7} {y-13} {x+7} {y-13} {x+7} {y} C{x+7} {y+12} {x-7} {y+12} {x-7} {y}')
    pen(4.6,'324 153 L324 166 C324 174 339 172 339 166 L339 152',
        '352 152 367 152','359 152 359 171',
        '380 151 L380 169 C399 173 399 148 380 151',
        '465 168 L465 150 C482 148 481 160 469 160 L476 168',
        '175 165 L227 164','495 157 L601 155')
    size=p.im.shape[:2]
    rng=np.random.default_rng(2017)
    rough=.058*noise(rng,size,54)+.025*noise(rng,size,4)+.043*noise(rng,size,1)
    yy,xx=np.mgrid[:150*k,:600*k]
    falloff=np.exp(-np.minimum(yy,150*k-yy)/(6*k))
    gain=(1+rough-.22*falloff)[:,:,None]
    write_map('Outdoor.jpg',packed(p.im*gain))

def assemble(group):
    shop=Shop()
    shop.coat('iron')
    for y in (-8.48,-8.77):
        shop.beam((GRID[2],y,FRONT-.06),(GRID[4],y,FRONT-.06),angle_iron(.035,.036,.004),first=Y,edge=.001)
    shop.set(at((.29,-8.625,FRONT+.038)))
    for side in (-1,1):
        shop.coat('iron')
        shop.box((side*.496,0,-.092),(.063,.356,.063),.004)
        for y in (-.15,.145):
            shop.coat('zinc',.77)
            shop.cylinder((side*.496,y,-.165),(side*.496,y,-.112),.013,6,bevel=.0012)
    shop.coat('plate')
    shop.extrude(rectangle(WIDTH,HEIGHT),-.074,0,.178,steps=15)
    shop.coat('plaque')
    ring=rounded(rectangle(WIDTH-.003,HEIGHT-.003),.175,steps=15)
    center=shop.v((0,0,.0009),Z,(.5,.5))
    for i,(x,y) in enumerate(ring+[ring[0]]):
        j=shop.v((x,y,.0009),Z,(x/WIDTH+.5,y/HEIGHT+.5))
        if i:
            shop.face(center,j-1,j)
    shop.install('Signcrafters · enamel tablet',group)
