"""Academy launcher focuses the live quiz instead of newer chat messages."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

source=(Path(__file__).resolve().parents[1]/"js/empire-square.js").read_text()
room=dict(id=1,monday="2026-12-28",author="mydempire-admin",permlink="empire-square-2026-12-28",title="Weekly room",published="2026-12-28T00:00:00Z",local_only=True)
old=dict(room,id=2,monday="2026-12-21",permlink="empire-square-2026-12-21")
topic="mydempire-admin/academy-42-open"
opening=dict(author="mydempire-admin",permlink="academy-42-open",body="Academy question: What keeps factories running?",created="2026-12-28T01:00:00Z",local=True)
newer=[dict(author="bob",permlink="new-"+str(i),body="Newer topic "+str(i),created="2026-12-28T02:"+str(i).zfill(2)+":00Z",local=True) for i in range(35)]
gift=dict(enabled=False,day="2026-12-28",wins=0,winners=[],live=None,reward=2)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
    for width in (360,1280):
        page=browser.new_page(viewport={"width":width,"height":700})
        page.set_default_timeout(5000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.add_init_script("""window.MDEAuth={getUsername:()=> 'alice'};
          const original=setInterval;window.setInterval=(fn,ms,...args)=>{
            if(ms===15000)window.pollTreasure=fn;
            if(ms===60000)window.pollAcademy=fn;
            return original(fn,ms,...args)
          };""")
        live=None
        quiz=dict(id=42,seconds=1000,prompt="What keeps factories running?",category="Factories",ap=1,emp=10,options=["A","B","C","D"],selected=None,topic=topic,room=room)
        def handler(route):
            url=route.request.url
            if url.endswith("game.html"):
                return route.fulfill(content_type="text/html",body="<html><body>Game</body></html>")
            if url.endswith("/treasure/live"):
                return route.fulfill(json=dict(hunt=live))
            if url.endswith("/academy"):
                return route.fulfill(json=dict(quiz=quiz,canAnswer=True))
            if url.endswith("/gifts"):
                return route.fulfill(json=gift)
            if url.endswith("/unread"):
                return route.fulfill(json=dict(count=0,replies=0,mentions=0,room=1,latest=0,updates=0,gift=gift))
            if "/thread/" in url:
                archived=url.endswith("/thread/2")
                return route.fulfill(json=dict(items=[opening]+newer,closed=archived,images=True,muted=False,publisher=None,commentPercent=10))
            if url.endswith("/square"):
                return route.fulfill(json=dict(posts=[room],community="hive-194283",week=room["monday"],admin=False))
            return route.fulfill(json={})
        page.route("**/*",handler)
        page.goto("http://localhost:1234/game.html")
        page.add_script_tag(content=source)
        launcher=page.locator("mde-square #open")
        hat=page.locator("mde-square .academy-hat")
        feed=page.locator("mde-square #feed")
        clue=feed.get_by_text(opening["body"],exact=True)
        hat.wait_for()
        launcher.click()
        clue.wait_for()
        assert not feed.get_by_text("Newer topic 34",exact=True).is_visible()
        page.locator("mde-square #close").click()
        # Explicit hat still targets the quiz when Treasure Hunt runs too.
        live=dict(id=9,seconds=1000,topic="mydempire-admin/imperial-treasure-9-open",room=room)
        page.evaluate("window.pollTreasure()")
        page.locator("mde-square #treasure-key").wait_for()
        hat.click()
        clue.wait_for()
        page.locator("mde-square #close").click()
        # A still-active quiz can span the Monday boundary.
        quiz=dict(quiz,room=old)
        page.evaluate("window.pollAcademy()")
        page.wait_for_timeout(150)
        hat.click()
        clue.wait_for()
        assert page.locator("mde-square #week-label").inner_text().startswith("Week of 2026-12-21")
        assert page.locator("mde-square #academy-live").is_visible()
        assert not errors,errors
        page.close()
    browser.close()
