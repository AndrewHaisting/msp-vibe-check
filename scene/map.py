"""Generate the local plan from an OSM XML extract. See README for bounds and licence."""
import json
import sys
import xml.etree.ElementTree as ET

def project(node):
    # Local tangent plane at the Grain Belt sign, rotated into the bridge axes.
    east = (float(node.get('lon')) + 93.2634441) * 78865
    north = (float(node.get('lat')) - 44.9861386) * 111130
    return [round(.5197*east - .8543*north, 1), round(-.8543*east - .5197*north, 1)]

osm = ET.parse(sys.argv[1])
nodes = {n.get('id'): project(n) for n in osm.findall('node')}
plan = {'buildings': []}
for way in osm.findall('way'):
    tags = {tag.get('k'): tag.get('v') for tag in way.findall('tag')}
    points = [nodes[n.get('ref')] for n in way.findall('nd')]
    wid = int(way.get('id'))
    if wid == 95776526:
        plan['island'] = points[:-1]
    if wid == 1548838976:
        plan['west'] = [p for p in points if -400 < p[0] < 300 and 80 < p[1] < 210]
    if wid == 424129526:
        plan['bridge'] = points[:-1]
    if 'building' in tags and any(abs(x)<440 and -920<z<310 for x,z in points):
        plan['buildings'].append(dict(id=wid, levels=tags.get('building:levels'), outline=points[:-1]))
print(json.dumps(plan, separators=(',', ':')))
