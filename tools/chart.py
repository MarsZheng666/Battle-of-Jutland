"""Clip a public domain Natural Earth land shapefile to the North Sea.
python -m pip install pyshp
python tools/chart.py
"""
from gather import base, fetch
from pathlib import Path
import json,shapefile
from math import cos,pi
fetch(('ne_land.zip','https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip'))
def trim(points,axis,h,sign):
    result=[]
    if points:
        a=points[-1]
        for b in points:
            old=(a[axis]-h)*sign>=0
            new=(b[axis]-h)*sign>=0
            if old!=new:
                w=(h-a[axis])/(b[axis]-a[axis])
                result.append([x+(y-x)*w for x,y in zip(a,b)])
            if new:result.append(b)
            a=b
    return result
def proj(lon,lat):
    return [round((lon-6)*111120*cos((lat+57)*pi/360)),round((57-lat)*111120)]
out=[]
for sh in shapefile.Reader(str(base/'ne_land.zip')).iterShapes():
    parts=[*sh.parts,len(sh.points)]
    for a,b in zip(parts,parts[1:]):
        points=sh.points[a:b]
        for axis,value,sign in [(0,-13,1),(1,46,1),(0,24,-1),(1,68,-1)]:
            points=trim(points,axis,value,sign)
        if len(points)<3: continue
        result=[]
        for ll in points:
            x,z=proj(*ll)
            if not result or (result[-2]-x)**2+(result[-1]-z)**2>18**2:
                result.extend((x,z))
        if len(result)>5:out.append(result)
dest=Path(__file__).resolve().parents[1]/'public/data/coast.json'
dest.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
print('Land',dest.stat().st_size,'bytes',len(out),'rings')