"""Verify a generated single page over a temporary HTTP origin with no companion files."""
from pathlib import Path
import functools
import http.server
import os
import shutil
import subprocess
import tempfile
import threading
from playwright.sync_api import sync_playwright

BASE = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as path, sync_playwright() as pw:
    html=Path(path)/"book.html"
    subprocess.run(["node",str(BASE/"standalone.mjs"),str(html)],check=True)
    handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=path)
    with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"))
        page=browser.new_page(viewport={"width":390,"height":844})
        errors=[]
        requests=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda r:requests.append(r.url))
        page.goto(f"http://127.0.0.1:{server.server_port}/book.html#EPM122")
        page.wait_for_selector("h1",timeout=5000)
        page.locator("#modes button").last.click()
        page.locator("input[type=range]").press("End")
        assert "面积 0" in page.inner_text("#numbers")
        page.fill("#search","EPM200")
        page.click("#results button")
        assert "连续五次" in page.inner_text("h1")
        page.click("[data-tab=train]")
        page.fill("form input","1")
        page.click("form button")
        assert page.locator(".feedback.good").count()==1
        page.click("[data-tab=lesson]")
        page.locator("#question .choice",has_text="否").click()
        assert page.locator(".feedback.good").count()==1
        page.fill("#search","EPM167")
        page.click("#results button")
        assert "55°" in page.inner_text("#numbers")
        page.locator("#controls input").first.press("Home")
        assert "无定义" in page.inner_text("#numbers")
        page.click("#blind")
        assert page.locator("#sheet input").count()==5
        assert not errors,errors
        assert len(requests)==1,requests
        print("PASS standalone, one local document request, motion, search, challenge, lesson, circle and blind test")
        browser.close()
        server.shutdown()
