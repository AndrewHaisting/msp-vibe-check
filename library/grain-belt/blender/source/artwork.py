import math
import random
from pathlib import Path

import cv2 as cv
import numpy as np
from shapely import Polygon, MultiPolygon, Point

from drawing import (
    SCALE, CS, SN, CREAM, GLYPHS, MEDALLION, MONOGRAM, DIAMOND, GOLD, RED,
    SILHOUETTE, X_SEAMS, Y_SEAMS, curve, shape, lamps,
)

WORK = Path(__file__).resolve().parents[1] / '.work'

def swatch(h):
    return tuple(bytes.fromhex(h.strip('#')))

def packed(pixels):
    return np.clip(pixels, 0, 255).astype('uint8')

def write_map(name, a):
    quality = [cv.IMWRITE_JPEG_QUALITY,97,cv.IMWRITE_JPEG_SAMPLING_FACTOR,cv.IMWRITE_JPEG_SAMPLING_FACTOR_444] if name.endswith('jpg') else [cv.IMWRITE_PNG_COMPRESSION,4]
    if not cv.imwrite(str(WORK/name),cv.cvtColor(a,cv.COLOR_RGB2BGR),quality):
        raise OSError(name)

def noise(rng, dims, period, period_y=None, tile=False):
    height,width = dims
    n,m = max(2, round(height/(period_y or period))), max(2,round(width/period))
    field = rng.standard_normal((n,m),dtype='float32')
    if not tile:
        return cv.resize(field,(width,height),interpolation=cv.INTER_CUBIC)
    x = np.arange(width,dtype='float32')*(m/width)
    y = np.arange(height,dtype='float32')*(n/height)
    return cv.remap(field, *np.meshgrid(x,y), cv.INTER_CUBIC,borderMode=cv.BORDER_WRAP)

def relief(depth, scale=1.0):
    a = (np.roll(depth,1,axis=1)-np.roll(depth,-1,axis=1))*scale
    b = (np.roll(depth,-1,axis=0)-np.roll(depth,1,axis=0))*scale
    k = 127/np.sqrt(a*a+b*b+1)
    return packed(np.stack((128+a*k,128+b*k,128+k),axis=-1))

class Illustrator:
    def __init__(self, scale):
        self.k = scale
        self.size = (1280*scale,1600*scale)
        self.im = np.zeros((*self.size,3),np.uint8)

    def points(self, path, fn=None):
        p = curve(path,2) if isinstance(path,str) else list(path)
        if fn:
            p = [fn(x,y) for x,y in p]
        return np.round(np.asarray(p)*self.k).astype(np.int32)

    def fill(self, code, path, fn=None):
        if hasattr(path,'exterior'):
            paths = [self.points(r.coords,fn) for r in [path.exterior,*path.interiors]]
        elif hasattr(path,'geoms'):
            for g in path.geoms:
                if g.area>0:
                    self.fill(code,g,fn)
            return
        else:
            paths = [self.points(path,fn)]
        cv.fillPoly(self.im,paths,swatch(code),cv.LINE_AA)

    def stroke(self, code, path, width, closed=False, fn=None):
        cv.polylines(self.im,[self.points(path,fn)],closed,swatch(code),max(1,round(width*self.k)),cv.LINE_AA)

    def spot(self, code, xy, radius):
        cv.circle(self.im,tuple(round(a*self.k) for a in xy),round(radius*self.k),swatch(code),-1,cv.LINE_AA)

def outer_fold(p, mirror):
    def paint(code, coords):
        p.fill(code,coords,mirror)
    paint('828284','M98 495 L412 557 L513 748 L357 1077 L349 1121 L152 985 Z')
    paint('565b64','M282 675 C334 776 468 837 558 898 L539 1176 L328 1150 C363 963 308 921 282 675 Z')
    paint('968e82','M184 580 Q172 641 164 704 L184 692 Q179 662 199 595 Z')
    paint('47494d','M216 612 C189 635 182 673 183 688 Q204 689 209 703 L213 715 C223 669 232 635 216 612')
    paint('1e2936','M216 616 Q192 645 191 684 C193 681 203 669 214 670 C222 661 218 642 216 616')
    paint('8d8983','M222 607 Q204 658 213 666 C222 675 224 630 222 607')
    paint('89817d','M196 684 Q203 675 208 676 Q217 675 211 696 Z')
    paint('aca79f','M221 716 Q224 648 213 624 C225 635 232 656 221 716')
    paint('b6aa91','M179 798 Q204 725 216 678 Q201 746 184 814 Z')
    paint('5a5e67','M259 688 C219 706 183 798 196 835 L244 898 Q296 837 259 688')
    paint('252e3a','M258 689 C221 705 205 793 209 826 Q232 805 252 817 L259 799 Q263 723 258 689')
    paint('706d68','M254 697 Q240 725 245 770 C259 792 265 713 254 697')
    paint('898581','M253 692 Q248 719 250 758 C261 769 258 723 253 692')
    paint('777677','M194 810 Q201 767 220 740 C203 777 217 813 226 790 Q244 768 252 771 Q259 770 259 757 L262 756 L258 795 Q219 778 218 836 Z')
    paint('aa9d89','M208 850 Q218 785 255 803 L253 865 Z')
    paint('b5afa1','M243 891 C248 810 270 748 254 688 C282 737 270 859 251 925 Z')
    paint('4a505b','M271 679 Q343 793 437 861 C390 833 338 791 269 738 Z')
    paint('60626a','M324 781 C279 804 267 919 262 971 L347 1020 C371 957 354 844 324 781')
    paint('222d3b','M322 788 C282 822 276 937 274 971 C288 945 298 921 326 928 L349 941 Q350 837 322 788')
    paint('41444d','M350 936 C325 899 324 822 325 788 Q267 896 350 936')
    paint('8b8889','M344 912 Q327 894 326 796 C317 831 305 892 344 912')
    paint('a9a498','M344 904 Q326 882 327 811 Q360 858 344 904')
    paint('56555a','M284 968 C311 903 342 947 351 957 L351 1042 Z')
    paint('878079','M294 970 C312 925 352 957 344 1007 Z')
    paint('b8a791','M302 969 Q314 936 340 985 L341 1022 Z')
    paint('87837d','M253 957 C268 919 271 824 317 794 Q286 828 275 960 Z')
    paint('b7ae9a','M335 807 Q364 836 360 941 C349 919 362 879 335 807')
    paint('8c8782','M341 1020 Q349 956 341 933 Q369 958 350 1031 Z')
    paint('888789','M321 769 Q400 818 447 881 Q480 910 494 970 Q459 931 352 946 Z')
    paint('515363','M459 913 Q504 943 603 956 Q512 950 488 1055 Q505 1010 459 913')
    paint('98948c','M346 1031 Q371 976 336 820 C411 899 438 870 448 908 Q413 910 401 1085 L348 1074 Z')
    paint('63636a','M339 1064 Q383 961 339 823 C414 926 444 881 451 912 Q414 914 392 1088 L341 1087 Z')
    paint('3e414b','M381 1095 C381 1026 402 946 438 893 C489 921 501 987 493 1148 Z')
    paint('242e3c','M393 1088 C388 1029 403 955 439 898 C492 936 501 996 489 1132 Z')
    paint('737073','M444 902 C426 919 439 1012 450 1017 C469 1026 496 997 483 960 Q469 917 444 902')
    paint('aba599','M441 911 C433 960 447 1001 458 1008 C484 1008 476 948 441 911')
    paint('77777d','M431 911 C409 970 421 1041 468 1028 Q409 1035 390 1097 L411 1111 C430 1091 457 1078 490 1113 L478 1096 Q475 1067 473 1064 Q429 1035 487 1024 C488 1003 488 973 477 933 C505 975 489 1001 481 1024 C453 1022 408 1027 431 911')
    paint('776e67','M400 1096 C422 1050 444 1027 476 1041 C489 1060 492 1091 486 1149 Z')
    paint('a89e90','M407 1093 C431 1045 483 1030 473 1142 Z')
    paint('c1af96','M477 925 Q528 985 495 1151 L486 1148 C498 1066 495 964 477 925')
    paint('464c5b','M494 1159 Q537 1036 577 983 Q541 1038 532 1166 Z')
    paint('232c37','M535 1166 Q534 1005 607 964 C656 966 680 1034 671 1216 L531 1189 Z')
    paint('404859','M558 1020 Q563 986 591 968 Q636 956 653 1009 C651 1134 551 1097 558 1020')
    paint('686b73','M569 1001 C595 927 649 981 644 1030 C636 1118 546 1072 569 1001')
    paint('777777','M552 1170 C560 1088 624 1081 639 1118 Q662 1156 654 1226 Z')
    paint('656874','M552 1171 Q564 1093 607 1103 C635 1110 640 1152 639 1203 Z')
    paint('82838a','M545 1185 Q543 1123 584 1113 C607 1108 621 1160 621 1192 Z')
    paint('898583','M524 1171 Q521 1034 577 989 Q537 1038 538 1178 Z')
    paint('b9af9f','M641 985 C691 1030 681 1143 657 1207 L642 1200 Q674 1071 641 985')
    paint('64676f','M657 1207 C681 1150 680 1048 641 985 Q704 1016 673 1215 Z')

def crown(p):
    from drawing import RIM_INNER, RIM_LIP, RIM_BELOW, SKIRT
    p.im[:] = swatch('3b404c')
    p.fill('303644','M504 900 Q799 970 1077 913 L1149 1275 L448 1242 Z')
    p.fill('252d3a','M720 1226 C705 1132 733 987 804 986 C878 986 902 1140 878 1240 Z')
    p.fill('414652','M745 1050 Q754 982 803 986 C867 990 873 1099 818 1101 L776 1100 Q742 1101 745 1050')
    p.fill('64656e','M757 1051 Q761 986 803 986 C864 990 848 1090 821 1089 C751 1106 754 1070 757 1051')
    p.fill('3c3a41','M724 1209 Q746 1089 806 1100 C858 1096 868 1154 876 1217 Z')
    p.fill('545559','M727 1203 Q753 1108 806 1106 C857 1107 856 1160 870 1209 Z')
    p.fill('686b75','M724 1213 Q744 1122 805 1128 C845 1128 846 1156 858 1213 Z')
    p.fill('545763','M707 1220 C706 1117 724 1027 760 1004 C726 1059 719 1188 724 1222 Z')
    p.fill('797774','M716 1222 C712 1117 729 1045 753 1013 Q718 1085 724 1222 Z')
    p.fill('b9af9b','M841 1001 C884 1069 861 1110 878 1217 L886 1219 C897 1153 875 1037 841 1001')
    p.fill('4f5662','M848 1006 C890 1040 885 1124 886 1221 L898 1228 Q907 1080 848 1006')
    outer_fold(p,lambda x,y:(x,y))
    outer_fold(p,lambda x,y:(1602-x, y-3+max(x-360,0)*.008))
    p.fill('616772','M274 681 C368 811 562 965 801 963 C1040 957 1195 877 1329 692 L1388 501 L186 468 Z')
    p.fill('454b55','M388 772 C460 861 654 947 802 959 C968 946 1082 879 1134 848 C962 998 695 1054 388 772')
    lip=curve(RIM_LIP,1)
    below=curve(RIM_BELOW,1)
    inner=curve(RIM_INNER,1)
    p.fill('182532',[(200,430),(1405,421)]+[(x+(.015*(x-800)),y+12) for x,y in reversed(lip)])
    p.fill('9b938a',[(197,420),(1429,427)]+lip[::-1])
    p.fill('6f7076',[(196,441),(467,610),(745,941)]+[(x,y) for x,y in reversed(lip) if x<=745])
    p.fill('a7a298',[(196,441),(347,604),(442,745),(428,772)]+[(x,y) for x,y in reversed(lip) if x<=411])
    p.fill('7b7773',[(1600,448),(1239,572),(1143,766)]+[(x,y) for x,y in lip if x>=1143])
    p.fill('4e525c',[(192,450),(334,570)]+[(x,y) for x,y in below if x<534]+[(x,y) for x,y in reversed(lip) if 390<x<548])
    p.fill('a39383',[(483,698),(801,819),(802,947)]+[(x,y-3) for x,y in reversed(lip) if 622<x<802])
    top=curve('M107 147 C560 -97 1031 -123 1433 167 L1462 458 L127 458 Z')
    p.fill('6b6869',top)
    p.fill('11273c',inner+[(1423,490)]+below[::-1]+[(165,486)])
    p.fill('132633','M354 678 Q583 907 799 922 C617 910 465 850 354 678')
    p.stroke('333036',RIM_LIP,1.6)
    p.stroke('564f4b',RIM_BELOW,1.6)
    p.stroke('282729',RIM_INNER,1.3)
    p.stroke('3b302b',SKIRT,8)
    p.stroke('271f24',SKIRT,3.3)

def brand(p):
    p.fill('191d27',DIAMOND)
    p.fill('c38707',GOLD)
    p.fill('860b17',RED)
    p.fill('221f24',MEDALLION)
    p.fill('ebe0c7',MEDALLION.buffer(-1.5))
    p.fill('192739',Point(800,247).buffer(47,quad_segs=56))
    p.fill('c6b59b',MONOGRAM)
    for name, outline in GLYPHS.items():
        p.fill('20212a',outline)
        p.fill('c3af93',CREAM[name])

def face_map():
    p = Illustrator(4)
    crown(p)
    brand(p)
    from patina import age
    age(p)
    from reflection import cap_and_lamp_patch
    cap_and_lamp_patch(p.im)
    write_map('Fired porcelain.jpg',p.im)

def surface_map(code, base, oxidized, smoothness, grain, size=1024):
    dims = (size,size)
    rng = np.random.default_rng(sum(map(ord,code)))
    def f(t,w=None):
        return noise(rng,dims,t,w,tile=True)
    big = f(178) + .49*f(62)
    middle = f(24,39)*.7 + f(12)*.5
    dust = f(3)*.85 + f(1)*.4
    weight = np.clip((big*.6+middle*.5+dust*.35-1.33)*2,0,1)
    strength = (big*.055 + middle*.058 + dust*.053)*grain
    color = np.array(swatch(base),np.float32)*(1+strength[:,:,None])
    rust = np.array(swatch(oxidized),np.float32)*(1+dust[:,:,None]*.22)
    baked = color+(rust-color)*weight[:,:,None]
    roughness = np.clip(smoothness + .04*middle + .07*dust + weight*.17,.09,1)
    orm = np.stack((np.ones(dims),roughness,.045+(.095 if code!='Zinc' else .68)*(1-weight)),axis=-1)
    bump = grain*(big*1.6 + middle*.82 + dust*.13 - weight*.28)
    write_map(code+' color.jpg',packed(baked))
    write_map(code+' properties.png',packed(orm*255))
    write_map(code+' normal.png',relief(bump,.42))

def porcelain_detail():
    dims = (1024,1024)
    rng=np.random.default_rng(1941)
    grain = noise(rng,dims,9,tile=True) + noise(rng,dims,3,tile=True)*.4
    dust = noise(rng,dims,1,tile=True)
    rough = .604 + .018*grain + .025*dust + .019*noise(rng,dims,110,tile=True)
    rough = packed(np.stack((np.ones(dims),rough,np.zeros(dims)),axis=-1)*255)
    write_map('Glaze properties.png',rough)
    write_map('Glaze normal.png',relief(grain*.18+dust*.021,.20))

def bake():
    cv.setNumThreads(3)
    face_map()
    porcelain_detail()
    surface_map('Mill scale','3f3e42','814433',.67,1.07)
    surface_map('Bottle green','28503c','773a25',.57,.61)
    surface_map('Zinc','a29a8f','7b4b31',.47,1.05,512)
    surface_map('Backing','666467','84553b',.68,.85,1024)
