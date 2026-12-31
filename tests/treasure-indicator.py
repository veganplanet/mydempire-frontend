"""Browser smoke test for the live Treasure Hunt launcher (mock API, no Hive)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

source=(Path(__file__).resolve().parents[1]/"js/empire-square.js").read_text()
room=dict(id=1,monday="2026-12-28",author="mydempire-admin",permlink="empire-square-2026-12-28",title="Weekly room",published="2026-12-28T00:00:00Z",local_only=True)
topic="imperial-treasure-1-open"
messages=[
    dict(author="mydempire-admin",permlink=topic,body="Clue: Find the factory maintenance guide.",created="2026-12-28T01:00:00Z",local=True),
    dict(author="bob",permlink="newer-message",body="Newer unrelated topic",created="2026-12-28T02:00:00Z",local=True)
]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
    for width in (320,360,1280):
        page=browser.new_page(viewport={"width":width,"height":700},reduced_motion="reduce")
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.add_init_script("""window.MDEAuth={getUsername:()=> 'alice'};
          const original=setInterval;window.setInterval=(fn,ms,...args)=>{
            if(ms===15000)window.pollTreasure=fn;
            if(ms===30000&&fn.name==="checkCounts")window.pollCounts=fn;
            return original(fn,ms,...args)
          };""")
        live=None
        gift=dict(enabled=False,day="2026-12-28",wins=0,winners=[],live=None,reward=2)
        quiz=dict(id=1,seconds=1000,prompt="Quiz",category="Factories",ap=1,emp=10,options=["A","B","C"],selected=None)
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
            if url.endswith("/thread/1"):
                return route.fulfill(json=dict(items=messages,images=True,muted=False,publisher=None,commentPercent=10))
            if url.endswith("/square"):
                return route.fulfill(json=dict(posts=[room],community="hive-194283",week=room["monday"],admin=False))
            return route.fulfill(json={})
        page.route("**/*",handler)
        page.goto("http://localhost:1234/game.html")
        page.add_script_tag(content=source)
        key=page.locator("mde-square #treasure-key")
        launcher=page.locator("mde-square #open")
        hat=page.locator("mde-square .academy-hat")
        launcher.wait_for();hat.wait_for()
        assert not key.is_visible()
        live=dict(id=1,seconds=1000,topic="mydempire-admin/"+topic,room=room)
        page.evaluate("window.pollTreasure()")
        key.wait_for()
        assert key.bounding_box()["x"]>hat.bounding_box()["x"]+hat.bounding_box()["width"]
        # Gift arriving while a hunt and quiz are live reserves its own slot.
        badge=page.locator("mde-square #open .gift")
        for golden in (False,True):
            gift.update(enabled=True,live=dict(slot=11 if golden else 1,seconds=1000,golden=golden))
            page.evaluate("window.pollCounts()")
            badge.wait_for()
            if golden:
                page.locator("mde-square #open .golden-gift").wait_for()
            a,k,g=[item.bounding_box() for item in (hat,key,badge)]
            assert a["x"]+a["width"]<k["x"], (width,a,k,g)
            assert k["x"]+k["width"]<g["x"], (width,a,k,g)
            assert 0<=a["x"] and g["x"]+g["width"]<=width
        key.click()
        page.locator("mde-square #feed").get_by_text("Clue: Find the factory maintenance guide.").wait_for()
        assert not page.locator("mde-square #feed").get_by_text("Newer unrelated topic").is_visible()
        page.locator("mde-square #close").click()
        key.wait_for()
        # Ending a gift returns the key to the right, without hiding the hunt.
        gift.update(live=None)
        page.evaluate("window.pollCounts()")
        badge.wait_for(state="hidden")
        assert key.is_visible()
        assert key.bounding_box()["x"]>hat.bounding_box()["x"]+hat.bounding_box()["width"]
        live=None
        page.evaluate("window.dispatchEvent(new Event('mde:treasure-claimed'))")
        key.wait_for(state="hidden")
        live=dict(id=1,seconds=1,topic="mydempire-admin/"+topic,room=room)
        page.evaluate("window.pollTreasure()")
        key.wait_for()
        live=None
        key.wait_for(state="hidden",timeout=3000)
        assert hat.is_visible()
        assert not errors,errors
        page.close()
    browser.close()

