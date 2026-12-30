"""Export only public, allowlisted resources. The result needs no server for its own data."""
import base64
import hashlib
import json
from pathlib import Path
import re

HERE=Path(__file__).resolve().parents[1]
FILES=['inventory.json','issues.json','examples/demo.json']
DOCS='https://github.com/Tiee7/learning-mate/blob/edu/20261231-integration/platform/'


def digest(text):
    return "'sha256-"+base64.b64encode(hashlib.sha256(text.encode()).digest()).decode()+"'"


def build():
    def read(name):
        return (HERE/name).read_text(encoding='utf8')

    html=read('index.html').replace('href="../study/"', 'href="https://github.com/Tiee7/learning-mate/tree/edu/20261231-integration/study"')
    lab=read('lab.html').split('<main class="wrap">',1)[1].split('<footer>',1)[0]
    html=html.replace('    <footer>', '<section id="lab" hidden>'+lab+'</section><footer>')
    html=html.replace('href="lab.html"', 'href="#lab"').replace('href="./"', 'href="#catalog"')
    html=re.sub(r'href="([A-Z]+\.md)"',r'href="'+DOCS+r'\1"',html)
    html=html.replace('href="examples/demo.json" download','href="#batches" id="example-download"')
    html=html.replace('仅展示已核对的仓库快照。未收录的册次仍待接入。','单文件快照。原件链接和原站学习地图需联网。')
    css=read('style.css')
    data={name:json.loads(read(name)) for name in FILES}
    for row in data['inventory.json']['legacy']:
        if row['kind']=='interactive':
            row['path']=row['path'].replace('../index.html','https://tiee7.github.io/learning-mate/')
    payload=json.dumps(data,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
    core=(read('snapshot.mjs')+read('gate.mjs').split('\n',1)[1]).replace('export ','')
    app=read('app.mjs').split('\n',1)[1]
    app=app[:app.index('async function load(')]+"""
async function load(file) {return embedded[file]}
$('example-download').onclick=e=>{
  e.preventDefault()
  download('demo.json',JSON.stringify(embedded['examples/demo.json'],null,2))
}
"""+app[app.index('const notes='):]
    lab_js=read('lab.mjs').replace("await (await fetch('examples/demo.json')).json()","embedded['examples/demo.json']")
    js='const embedded='+payload+';\n'+core+'\n'+app+'\n;(()=>{\n'+lab_js+'\n})()'
    if '</script' in js.lower() or '</style' in css.lower() or 'fetch(' in js:
        raise ValueError('unsafe embedding or unexpected dependency')
    policy="default-src 'none'; base-uri 'none'; form-action 'none'; style-src "+digest(css)+"; script-src "+digest(js)
    html=re.sub(r'content="default-src [^"]+"','content="'+policy+'"',html)
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
    return html.replace('<script type="module" src="app.mjs"></script>','<script type="module">'+js+'</script>')


if __name__=='__main__':
    print(build())
