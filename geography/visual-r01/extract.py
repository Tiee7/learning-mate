"""Extract physical features and precipitation normals from the sources listed in SOURCES.md.
Use one local directory containing the four zip files and two station pages. No network calls.
"""
import io, json, hashlib, re, sys, zipfile, pathlib
import shapefile
from shapely.geometry import shape, box, Polygon, Point, LineString
from shapely.geometry.polygon import orient
from shapely.ops import unary_union, polylabel
root=pathlib.Path(sys.argv[1])
hashes={'small':'0b8e670cf80dce9cbebe2a193bc44ba5602758c22e1fa603980553646d7ff162',
        'land':'e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc',
        'marine':'a2d3395904c41e718e02c3ec5bc988712164c524c236fad32d95d282ca303b2a',
        'rivers':'ded71b01870855ccfe19b51f2ec14c9bb48fae23c0e9f3c11974d426433b5c38'}
def reader(k):
    data=(root/(k+'.zip')).read_bytes()
    assert hashlib.sha256(data).hexdigest()==hashes[k],k
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        r=shapefile.Reader(**{s:io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('.'+s)))) for s in ('shp','shx','dbf')})
    return r
def polygons(s):
    if isinstance(s,Polygon): yield s
    elif hasattr(s,'geoms'):
        for p in s.geoms: yield from polygons(p)
def line(pts,d=4):
    return [[round(x,d),round(y,d)] for x,y in pts]
def rings(p):
    # D3 sphere uses clockwise exteriors for polygons smaller than a hemisphere.
    p=orient(p,sign=-1)
    return [line(r.coords) for r in [p.exterior,*p.interiors]]
def globe():
    return [rings(p.simplify(.16)) for g in reader('small').iterShapes() for p in polygons(shape(g.__geo_interface__)) if p.area>=.08]
def region():
    clip=box(92,-10,113,12)
    # join variable tiles before clipping, so there are no artificial inner coastlines
    parts=[p.intersection(clip) for g in reader('land').iterShapes(bbox=clip.bounds)
           for p in polygons(shape(g.__geo_interface__)) if p.intersects(clip)]
    return unary_union(parts)
def rivers():
    rec={int(r.record['ne_id']):r.shape for r in reader('rivers').iterShapeRecords()
        if r.record['name'] in ('Yenisey','Jinsha','Chang Jiang','Yangtze','Indus','Tarim')}
    def segment(i,n,reverse=False):
        s=rec[i]
        indices=list(s.parts)+[len(s.points)]
        points=s.points[indices[n]:indices[n+1]]
        if reverse: points=points[::-1]
        return line(LineString(points).simplify(.035).coords)
    return [[segment(1159111765,0)],
      [segment(1159112733,0),segment(1159112733,1),segment(1159113509,0),segment(1159113509,1,True),segment(1159113707,1,True),segment(1159113707,2)],
      [segment(1159122839,5),segment(1159122813,0,True),segment(1159122839,6)],
      [segment(1159117631,0,True)]]
def straits(land):
    regions={r.record['name']:shape(r.shape.__geo_interface__) for r in reader('marine').iterShapeRecords()
             if r.record['name'] in ('Strait of Malacca','Strait of Singapore')}
    pts=[polylabel(max(polygons(regions[name].difference(land)),key=lambda p:p.area),tolerance=.001) for name in ('Strait of Malacca','Strait of Singapore')]
    # Marine Regions, MRGID 4337, point only
    pts.append(Point(105.85972222222222,-5.91861111111111))
    assert all(land.distance(p)>.001 for p in pts),[(p,land.distance(p)) for p in pts]
    return line([(p.x,p.y) for p in pts],5)
def station(code,name):
    page=(root/f'{code}.html').read_text()
    assert name in page and 'download_nrm.php?n='+str(code) in page
    cells=re.findall(r'<td class="list">([^<>]*)</td>',page)
    assert len(cells)==24 and all(v.strip() for v in cells),code
    return [float(v) for v in cells[1::2]]
land=region()
out={'land':globe(),'straits':straits(land),'coasts':[rings(p.simplify(.008)) for p in polygons(land) if p.area>.0008],
     'rivers':rivers(),'rain':[station(43057,'BOMBAY / COLABA'),station(43279,'CHENNAI/MINAMBAKKAM')]}
payload=json.dumps(out,separators=(',',':'))+'\n'
target=pathlib.Path(__file__).parent/'geo.json'
if '--check' in sys.argv: assert target.read_text()==payload
else:target.write_text(payload)
print(len(payload),out['straits'],out['rain'])
