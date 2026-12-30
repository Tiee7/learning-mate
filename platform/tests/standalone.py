"""Serve just the export and assert the page makes no requests for data or code."""
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
from playwright.sync_api import sync_playwright, expect

path=Path(__file__).resolve().parents[1]
page_bytes=subprocess.check_output([sys.executable,str(path/'tools/standalone.py')])
if os.getenv('EXPORT'):
    assert Path(os.environ['EXPORT']).read_bytes()==page_bytes
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'))
    for width in (320,1366):
        errors=[]
        requests=[]
        page=browser.new_page(viewport={'width':width,'height':880})
        page.set_default_timeout(7000)
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        def serve(route):
            requests.append(route.request.url)
            route.fulfill(status=200,content_type='text/html; charset=UTF-8',body=page_bytes)
        page.route('**/*',serve)
        page.goto('http://127.0.0.1/standalone.html')
        expect(page.locator('#results summary').first).to_be_visible()
        page.locator('#search').fill('EPM200')
        expect(page.locator('#results .tag')).to_have_text('目录待核')
        page.locator('nav [href="#batches"]').click()
        with page.expect_download() as dl:
            page.locator('#example-download').click()
        assert json.loads(dl.value.path().read_text())['mode']=='example'
        page.locator('#demo').click()
        expect(page.locator('#review details')).to_have_count(5)
        page.locator('nav [href="#lab"]').click()
        expect(page.locator('#conclusion')).to_contain_text('红组参与率更高')
        page.locator('#players').click()
        expect(page.locator('#conclusion')).to_contain_text('蓝组打卡人数更多')
        page.locator('nav [href="#quality"]').click()
        expect(page.locator('article').first).to_be_visible()
        assert len(requests)==1,requests
        assert not errors,errors
        print('Standalone OK',width,'one document, no subrequests')
        page.close()
    browser.close()
