import xml.etree.ElementTree as E,math,json,sys
r=E.parse(sys.argv[1])
# local x = east along Greene Street, z = south
def coord(e):
 x=(float(e.get('lon'))+81.02241)*92384
 z=(33.994389-float(e.get('lat')))*110920
 return [round(x*.936-z*.352,2),round(x*.352+z*.936,2)]
def tags(e):return {i.get("k"):i.get('v') for i in e.findall('tag')}
n={e.get('id'):coord(e) for e in r.findall('node')}
ws=[(tags(w),[n[e.get('ref')] for e in w.findall('nd')],w.get("id")) for w in r.findall('way')]
def near(x,z):
 return -250<x<100 and -620<z<170 or -1230<x<50 and -640<z<-220
b=[];roads=[];trees=[]
for t,p,i in ws:
 if not any(near(*q) for q in p):continue
 if 'building' in t and t['building'] not in ['roof','carport'] and p[0]==p[-1]:
  b.append([t.get("name",""),t['building'],float(t.get("height","0").split()[0]) or float(t.get("building:levels","0"))*3.6,p[:-1]])
 if t.get('highway') in ['primary','secondary','tertiary','residential','unclassified','trunk'] and t.get('name') not in ['Pickens Street','Greene Street','Blossom Street','Sumter Street','Main Street','Assembly Street','Park Street']:
  roads.append([t.get('name',''),p])
for e in r.findall("node"):
 if tags(e).get("natural")=='tree' and near(*coord(e)):trees.append(coord(e))
json.dump(dict(buildings=b,roads=roads,trees=trees),open('src/geo.json','w'),separators=(',',':'))
print(len(b),len(roads),len(trees))
