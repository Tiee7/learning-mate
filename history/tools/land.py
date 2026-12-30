"""Convert Natural Earth land polygons into a local coordinate dataset. Python 3, no dependencies."""
from pathlib import Path
from struct import unpack_from
from zipfile import ZipFile
import io, json, urllib.request

url = 'https://naturalearth.s3.amazonaws.com/110m_physical/ne_110m_land.zip'
def convert(content):
    source = ZipFile(io.BytesIO(content))
    assert source.read('ne_110m_land.VERSION.txt').strip() == b'4.1.0'
    b = source.read('ne_110m_land.shp')
    result = []
    i = 100
    while i < len(b):
        size = unpack_from('>I',b,i+4)[0]*2
        i += 8
        assert unpack_from('<I',b,i)[0] == 5
        parts, count = unpack_from('<II',b,i+36)
        index = [*unpack_from(f'<{parts}I',b,i+44),count]
        points = i+44+parts*4
        for start,end in zip(index,index[1:]):
            result.append([[round(v,3) for v in unpack_from('<dd',b,points+j*16)] for j in range(start,end)])
        i += size
    target = Path(__file__).resolve().parents[1]/'land.js'
    target.write_text('// Natural Earth 1:110m land 4.1.0, public domain. See tools/land.py\nconst land='+json.dumps(result,separators=(',',':'))+';\n')
if __name__ == '__main__':
    convert(urllib.request.urlopen(url).read())
