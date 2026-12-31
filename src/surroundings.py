"""Extend the local street grid with OSM background buildings and paths."""
import sys, json, math, xml.etree.ElementTree as ET
from pathlib import Path
def coord(e):
    x=(float(e.get('lon'))+81.02241)*92384
    z=(33.994389-float(e.get('lat')))*110920
    return [round(x*.936-z*.352,2),round(x*.352+z*.936,2)]
def dist(x,z):
    return min(math.hypot(x+86,z-max(-425,min(0,z))),math.hypot(z+425,x-max(-965,min(-85,x))))
def tags(e):
    return {t.get('k'):t.get('v') for t in e.findall('tag')}
seen=set()
out={k:[] for k in ['facades','roads','trees','land','rail']}
original={tuple(p[0]) for _,_,_,p in json.load(open('src/geo.json'))['buildings']}
for file in sys.argv[1:]:
    r=ET.parse(file)
    nodes={e.get('id'):coord(e) for e in r.findall('node')}
    for e in r.findall('node'):
        if tags(e).get('natural')=='tree' and 25<dist(*coord(e))<350 and e.get('id') not in seen:
            out['trees'].append(coord(e))
            seen.add(e.get('id'))
    for w in r.findall('way'):
        if w.get('id') in seen:continue
        seen.add(w.get('id'))
        p=[nodes[e.get('ref')] for e in w.findall('nd')]
        if len(p)<2 or min(dist(*q) for q in p)>495:continue
        t=tags(w)
        if 'building' in t and t['building'] not in ['roof','carport'] and p[0]==p[-1] and tuple(p[0]) not in original:
            try:h=float(t.get('height',0)) or float(t.get('building:levels',0))*3.5
            except:h=0
            out['facades'].append([h or (13 if t['building'] in ('apartments','university') else 7),p[:-1]])
        if (t.get('highway') in ('service','footway','path','pedestrian','steps','cycleway','living_street') or min(dist(*q) for q in p)>110 and t.get('highway') in ('primary','secondary','tertiary','residential','unclassified','trunk')):
            out['roads'].append([{'service':4.7,'footway':1.95,'path':1.55,'pedestrian':4,'steps':2,'cycleway':2.45}.get(t['highway'],8),p])
        if t.get('railway')=='rail':out['rail'].append(p)
        if p[0]==p[-1] and len(p)>3:
            kind='parking' if t.get('amenity')=='parking' else 'trees' if t.get('natural')=='wood' or t.get('landuse')=='forest' else 'water' if t.get('natural')=='water' else 'court' if t.get('leisure') in ['pitch','track'] else None
            if kind:out['land'].append([kind,p[:-1]])
print({k:len(v) for k,v in out.items()})
Path('src/surroundings.json').write_text(json.dumps(out,separators=(',',':')))
