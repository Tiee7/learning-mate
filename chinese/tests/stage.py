"""Rehearse silent Remotion cards via the local player. Does not render any video."""
import os
from pathlib import Path
import shutil

import browser

browser.ROOT = Path(os.getenv("STAGE_BUILD", str(browser.ROOT / "stage" / "build")))
assert (browser.ROOT / "player.js").is_file(), "Build the separate stage first."
with browser.site() as url, browser.sync_playwright() as p:
    client = p.chromium.launch(headless=True, executable_path=shutil.which("chromium"))
    for width in (1280, 390):
        errors = []
        page = client.new_page(viewport={"width":width, "height":850}, is_mobile=width < 500)
        page.set_default_timeout(4000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("requestfailed", lambda request: errors.append(request.url))
        page.goto(url)
        page.evaluate("document.fonts.ready")
        for i in range(5):
            page.locator("nav").first.locator("button").nth(i).click()
            page.wait_for_selector(f'text=EPC00{i+1}')
            for j in range(3):
                page.locator("nav").last.locator("button").nth(j).click()
                page.wait_for_function("""j=>{
                  const e=document.querySelector('[data-card="'+j+'"] [data-evidence]');
                  return e && e.style.backgroundSize.startsWith("100%");
                }""",arg=j)
                check = page.evaluate("""() => {
                  const c=document.querySelector("[data-card]"),e=c.querySelector("[data-content]");
                  return [document.documentElement.scrollWidth<=innerWidth,
                    e.offsetTop+e.scrollHeight < (innerWidth<690?1170:1020), e.scrollWidth <= e.clientWidth+1,
                    !document.querySelector("video,audio,svg image")];
                }""")
                assert all(check), (width, i, j, check)
                if i == 3 and j == 0:
                    browser.capture(page, f"chinese-stage-{width}")
        page.locator("summary").click()
        assert page.locator("li").count() == 3
        assert not errors, errors
        print(f"Remotion silent rehearsal {width}px · 15 scenes, captions and bounds OK")
        page.close()
    client.close()
