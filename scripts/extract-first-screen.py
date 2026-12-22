"""Preserve supplied SVG artwork as individual accessible UI assets."""
from pathlib import Path
from copy import deepcopy
import xml.etree.ElementTree as ET
ET.register_namespace('', 'http://www.w3.org/2000/svg')
r=ET.parse('.design/reference/source.svg').getroot();c=list(r[1]);defs=r[-1]
# Asset viewBoxes retain source-space geometry, including the original outline text.
assets={
 'brand':([c[25],c[26]],(24,62,165,47)),
 'avatar':([c[27],c[28]],(342,67,34,34)),
 'statistics':(c[22:25],(27,121,181,23)),
 'branches-heading':([r[2],r[3]],(27,170,225,25)),
 'branches-next':([r[4],r[5]],(341,170,36,25)),
 'branch-cover':([c[13]],(27,211,170,170)),
 'branch-title':([c[14]],(27,391,170,23)),
 'branch-address':([c[15]],(27,411,170,18)),
 'services-heading':(c[2:7],(23,466,187,36)),
 'services-arrow':([c[7]],(361,471,16,25)),
 'services-cover':([c[1]],(27,517,349,298)),
 'services-label':(c[8:13],(53,543,187,36)),
 'nav-home':(list(r)[6:9],(77,814,42,46)),
 'nav-branches':([r[9]],(186,817.5,35,35)),
 'nav-profile':([r[10]],(288,817,36,36)),
}
assets={name:spec for name,spec in assets.items() if name in {'brand','nav-home','nav-branches','nav-profile'}}
for name,(nodes,(x,y,w,h)) in assets.items():
 out=ET.Element('{http://www.w3.org/2000/svg}svg',{'width':str(w),'height':str(h),'viewBox':f'{x} {y} {w} {h}','fill':'none'})
 for n in nodes:out.append(deepcopy(n))
 if name=='brand':out.append(deepcopy(defs))
 ET.ElementTree(out).write(f'public/assets/first-screen/{name}.svg',encoding='unicode')
print('Exported',len(assets),'original SVG assets')
