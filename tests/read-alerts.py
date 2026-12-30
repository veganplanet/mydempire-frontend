"""Read alerts clear for the signed-in user, including after reloading."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
source=(Path(__file__).resolve().parents[1]/"js/empire-square.js").read_text()
room=dict(id=1,monday="2026-12-28",author="mydempire-admin",permlink="empire-square-2026-12-28",title="Weekly room",published="2026-12-28T00:00:00Z",local_only=True)
updates=[dict(id=2,author="mydempire",permlink="empire-update-one",title="First update",body="Read this",published="2026-12-28T01:00:00Z",popup=False),dict(id=3,author="mydempire",permlink="empire-update-two",title="Second update",body="Read this too",published="2026-12-28T01:01:00Z",popup=False)]
messages=[dict(author="bob",permlink="topic-"+str(i),body="Topic "+str(i),created="2026-12-28T02:"+str(i).zfill(2)+":00Z",local=True) for i in range(35)]
gift=dict(enabled=False,day="2026-12-28",wins=0,winners=[],live=None,reward=2)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
 for width in (360,1280):
  user="alice";seen={};read={};sent=[]
  page=browser.new_page(viewport={"width":width,"height":700})
  page.set_default_timeout(5000)
  errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
  def handler(route):
   url=route.request.url
   if url.endswith("game.html"):return route.fulfill(content_type="text/html",body="<html><body>Game</body></html>")
   s=seen.setdefault(user,set());r=read.setdefault(user,set())
   keys={m["author"]+"/"+m["permlink"] for m in messages}
   if url.endswith("/chat-read"):
    body=route.request.post_data_json;r.update(body["keys"]);sent.append(("chat",user,body));return route.fulfill(json={"ok":True})
   if url.endswith("/seen-many"):
    body=route.request.post_data_json;s.update(body["ids"]);sent.append(("news",user,body));return route.fulfill(json={"ok":True})
   if url.endswith("/seen"):
    s.add(route.request.post_data_json["id"]);return route.fulfill(json={"ok":True})
   if url.endswith("/academy"):return route.fulfill(json=dict(quiz=None,canAnswer=True))
   if url.endswith("/treasure/live"):return route.fulfill(json=dict(hunt=None))
   if url.endswith("/voice"):return route.fulfill(json=dict(polls=[],more=False))
   if url.endswith("/gifts"):return route.fulfill(json=gift)
   if url.endswith("/unread"):return route.fulfill(json=dict(count=len(keys-r),replies=0,mentions=0,room=1,latest=3,updates=2-len(s),gift=gift))
   if url.endswith("/thread/1"):return route.fulfill(json=dict(items=[dict(m,unread=m["author"]+"/"+m["permlink"] not in r) for m in messages],images=True,muted=False,publisher=None,commentPercent=10))
   if url.endswith("/square"):return route.fulfill(json=dict(posts=[room]+[dict(p,seen=p["id"] in s) for p in updates],community="hive-194283",week=room["monday"],admin=False))
   return route.fulfill(json={})
  page.route("**/*",handler)
  def enter():
   page.goto("http://localhost:1234/game.html")
   page.evaluate("window.MDEAuth={getUsername:()=>"+repr(user)+"}")
   page.add_script_tag(content=source)
   page.locator("mde-square #open").wait_for()
  enter()
  page.locator("mde-square #open .unread").wait_for()
  page.locator("mde-square #open").click()
  page.locator("mde-square #feed").get_by_text("Topic 34",exact=True).wait_for()
  if width==360:page.locator("mde-square #back").click()
  page.locator("mde-square #mark-chat-read").click()
  page.locator("mde-square #chat .unread").wait_for(state="hidden")
  assert len(read["alice"])==35
  page.locator("mde-square #updates").click()
  page.locator("mde-square #updates .official").wait_for(state="hidden")
  assert seen["alice"]=={2,3}
  page.locator("mde-square #close").click()
  assert not page.locator("mde-square #open .unread").is_visible()
  assert not page.locator("mde-square #open .official").is_visible()
  enter()
  assert not page.locator("mde-square #open .official").is_visible()
  user="carol";enter()
  page.locator("mde-square #open .unread").wait_for()
  assert page.locator("mde-square #open .official").is_visible()
  assert seen["carol"]==set() and read["carol"]==set()
  assert not errors,errors
  page.close()
 browser.close()
