"""Offline extractor. Supply the ten JMA pages and Natural Earth land.zip, see SOURCES.md."""
import hashlib, io, json, math, re, sys, zipfile
from pathlib import Path
import shapefile
from shapely.geometry import Point, Polygon, box, shape
from shapely.ops import unary_union
from shapely import affinity

meta={
 '24507':('TURA -RUSSIAN','Tura（西伯利亚）'),
 '30710':('IRKUTSK -RUSSIAN','伊尔库茨克'),
 '40417':('KING FAHAD','法赫德国王国际机场'),
 '03962':('SHANNON AIRPORT','香农机场'),
 '07650':('MARIGNANE -FRANCE','马赛附近的 Marignane'),
 '63740':('JOMO KENYATTA','内罗毕肯雅塔机场'),
 '65578':('ABIDJAN -COTE','阿比让'),
 '94926':('CANBERRA AIRPORT','堪培拉机场'),
 '94767':('SYDNEY AIRPORT','悉尼机场'),
 '94866':('MELBOURNE AIRPORT','墨尔本机场')}
# West, east, south, north. No administrative data used.
cases=[
 (['24507','30710'],[53,151,44,79],10),
 (['40417'],[39,62,18,33],5),
 (['03962','07650'],[-19,17,36,60],5),
 (['63740','65578'],[-19,54,-18,24],10),
 (['94926','94767','94866'],[141,154,-40,-32],2)]
root=Path(sys.argv[1])
data=Path(sys.argv[2]).read_bytes()
assert hashlib.sha256(data).hexdigest()=='e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc'
with zipfile.ZipFile(io.BytesIO(data)) as z:
 reader=shapefile.Reader(**{s:io.BytesIO(z.read('ne_10m_land.'+s)) for s in ('shp','shx','dbf')})
def polygons(g):
 if isinstance(g,Polygon):yield g
 elif hasattr(g,'geoms'):
  for p in g.geoms:yield from polygons(p)
def geo(coords):
 return [[round(x,4),round(y,4)] for x,y in coords]
def station(code,land):
 pat,name=meta[code]
 page=(root/(code+'.html')).read_text()
 assert pat in page and 'download_nrm.php?n='+str(int(code))+'"' in page,code
 lat,ns,lon,ew,h=re.search(r'Lat.: ([\d.]+) &deg;([NS]) / Lon.: ([\d.]+)&deg;([WE]).*?Height: (\d+)',page).groups()
 lat=float(lat)*(-1 if ns=='S' else 1)
 lon=float(lon)*(-1 if ew=='W' else 1)
 fields=re.findall(r'<td class="list">([^<>]*)</td>',page)
 assert len(fields)==24 and all(x.strip() for x in fields)
 t=[float(x) for x in fields[::2]]
 p=[float(x) for x in fields[1::2]]
 point=Point(lon,lat)
 assert land.contains(point),code
 # Approximate distance only to sanity check inland vs near shore. Exclude clip edges by requiring margin.
 print(code,name,lat,lon,h,t[0],t[6],round(sum(p),1),round(sum(p[5:8]),1),min(t),max(p))
 if code in ('94926','94767','94866'):
  scale=math.cos(math.radians(lat))
  distance=affinity.scale(land,xfact=scale,origin=point).boundary.distance(point)
  assert distance<min(154-lon,lon-141,-32-lat,lat+40)*scale
  print('  approx. nearest land contour, km',round(distance*111.2,1))
  assert (distance*111.2>70)==(code=='94926')
 return dict(code=code,name=name,lat=lat,lon=lon,h=int(h),t=t,p=p)
def case(codes,bounds,step):
 w,e,s,n=bounds
 rect=box(w,s,e,n)
 land=unary_union([p.intersection(rect) for g in reader.iterShapes(bbox=rect.bounds)
                for p in polygons(shape(g.__geo_interface__)) if p.intersects(rect)])
 sites=[station(code,land) for code in codes]
 tol=(e-w)/2500
 rings=[]
 for orig in polygons(land):
  if orig.area<tol*tol*3:continue
  p=orig.simplify(tol)
  rings.append([geo(r.coords) for r in [p.exterior,*p.interiors]])
 generalized=[Polygon(rr[0],rr[1:]) for rr in rings]
 for q in sites:assert any(g.contains(Point(q['lon'],q['lat'])) for g in generalized),q
 return dict(bounds=bounds,step=step,sites=sites,rings=rings)
payload=json.dumps([case(*args) for args in cases],ensure_ascii=False,separators=(',',':'))+'\n'
target=Path(__file__).with_name('geo.json')
if '--check' in sys.argv:assert target.read_text()==payload
else:target.write_text(payload)
