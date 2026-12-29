"""Local browser smoke test: python tests/treasure.py (Playwright Chromium installed)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
source=(Path(__file__).resolve().parents[1]/"js/empire-treasure.js").read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"])
    page=browser.new_page()
    won=False
    calls=[]
    def handle(route):
        global won
        if route.request.url.endswith("/claim"):
            calls.append(route.request.post_data_json)
            won=True
            route.fulfill(json={"won":True,"reward":25},headers={"Access-Control-Allow-Origin":"*"})
        else:
            route.fulfill(json={"hunt":None if won else {"id":1,"anchor":"maintenance","seconds":100,"token":"abc"}},headers={"Access-Control-Allow-Origin":"*"})
    page.route("http://localhost:10000/square/treasure/**",handle)
    page.route("http://localhost:1234/codex.html",lambda r:r.fulfill(body="<html><head></head><body><section id='maintenance'><h2>Maintenance</h2><p>Keep factories running.</p></section></body></html>",content_type="text/html"))
    page.goto("http://localhost:1234/codex.html")
    page.evaluate("window.MDEAuth={getUsername:()=> 'alice'}")
    page.add_script_tag(content=source)
    chest=page.get_by_role("button",name="Claim hidden Imperial Treasure")
    chest.wait_for()
    assert page.locator("#maintenance .mde-treasure-chest").count()==1
    chest.click()
    page.get_by_text("Treasure found! You earned 25 EMP.",exact=False).wait_for()
    assert calls==[{"id":1,"token":"abc"}]
    assert chest.count()==0
    browser.close()
