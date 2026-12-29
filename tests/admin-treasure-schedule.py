"""Test UTC manual scheduling and cancellation through the real admin form, without a live backend."""
import json
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]
html=(base/"admin-dashboard.html").read_text()
section=re.search(r'<section class="section" id="imperial-treasure-admin">[\s\S]*?</section>',html).group()
script=(base/"js/admin-treasure.js").read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
    page=browser.new_page(timezone_id="Asia/Muscat")
    page.set_default_timeout(5000)
    actions=[]
    hunts=[]
    future=datetime.now(timezone.utc)+timedelta(days=1)
    date=future.strftime("%Y-%m-%d")
    time="18:30"
    start=date+"T"+time+"Z"
    def handler(route):
        if route.request.url.endswith("admin-dashboard.html"):
            return route.fulfill(content_type="text/html",body="<html><body>"+section+"</body></html>")
        if route.request.method=="POST":
            body=route.request.post_data_json
            actions.append(body)
            if body["action"]=="schedule":
                hunts.append(dict(id=1,opens=body["startsAt"],closes=date+"T21:30Z",label="Codex",page="codex.html",anchor="loop",reward=25,winner=None,automatic=False))
            elif body["action"]=="cancel":
                hunts.clear()
            elif body["action"]=="start":
                now=datetime.now(timezone.utc)
                hunts.append(dict(id=2,opens=(now-timedelta(minutes=1)).isoformat(),closes=(now+timedelta(hours=3)).isoformat(),label="Codex",page="codex.html",anchor="loop",reward=25,winner=None,automatic=False))
        return route.fulfill(json=dict(settings=dict(enabled=False,frequency=2,duration=180,reward=25),locations=[dict(key="codex.html#loop",label="Codex")],hunts=hunts),headers={"Access-Control-Allow-Origin":"*"})
    page.route("**/*",handler)
    page.goto("http://localhost:1234/admin-dashboard.html")
    page.add_script_tag(content=script)
    page.get_by_text("Automatic hunts paused",exact=False).wait_for()
    page.locator("#treasure-location").select_option("codex.html#loop")
    page.locator("#treasure-date").fill(date)
    page.locator("#treasure-time").fill(time)
    page.locator("#treasure-plan").click()
    page.get_by_text("Hunt scheduled",exact=False).wait_for()
    assert actions==[dict(action="schedule",location="codex.html#loop",startsAt=start)]
    assert page.get_by_text(date+" 18:30 UTC").is_visible()
    assert page.locator("#treasure-date").input_value()==""
    assert page.get_by_role("link",name="Open location").get_attribute("href")=="codex.html#loop"
    page.once("dialog",lambda d:d.accept())
    page.get_by_role("button",name="Cancel",exact=True).click()
    page.get_by_text("Hunt cancelled",exact=False).wait_for()
    assert actions[-1]==dict(action="cancel",id=1)
    assert page.locator("#treasure-schedule tr").count()==0
    page.locator("#treasure-start").click()
    page.get_by_text("Hunt started",exact=False).wait_for()
    assert actions[-1]==dict(action="start",location="codex.html#loop")
    assert page.get_by_role("link",name="Preview chest").get_attribute("href")=="codex.html#loop"
    browser.close()
