"""Exercise category filters against mocked Square data on desktop and mobile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
source=(Path(__file__).resolve().parents[1]/"js/empire-square.js").read_text()
room=dict(id=1,monday="2026-12-28",author="mydempire-admin",permlink="weekly",title="Weekly room",published="2026-12-28T00:00:00Z",local_only=True)
old=dict(room,id=2,monday="2026-12-21",title="Previous week")
def msg(slug,body,minute,author="mydempire-admin",parent=None):
 return dict(author=author,permlink=slug,body=body,created=f"2026-12-28T00:{minute:02d}:00Z",local=True,parent_key=parent)
messages=[
 msg("imperial-gift-2026-12-28-1","Regular gift",1),
 msg("imperial-gift-2026-12-28-11","Golden gift",2),
 msg("academy-1-open","Quiz topic",3),
 msg("imperial-voice-1-open","Poll topic",4),
 msg("imperial-treasure-1-open","Treasure topic",5),
 msg("ordinary","Player topic",6,"alice"),
 msg("imperial-gift-2026-12-28-1-result","Gift result",7,parent="mydempire-admin/imperial-gift-2026-12-28-1"),
 msg("reply","A player's reply",8,"alice","mydempire-admin/imperial-gift-2026-12-28-1"),
 msg("imperial-voice-999-open","Unofficial poll",9,"alice"),
]+[msg("player-"+str(i),"Other topic "+str(i),10+i,"alice") for i in range(32)]
gift=dict(enabled=False,day="2026-12-28",wins=0,winners=[],live=None,reward=2)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or "/usr/bin/chromium",args=["--no-sandbox"])
 for width in (1280,360):
  page=browser.new_page(viewport=dict(width=width,height=700))
  page.set_default_timeout(6000)
  errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  def handler(route):
   url=route.request.url
   if url.endswith(".html"):return route.fulfill(content_type="text/html",body="<html><body>Game</body></html>")
   if url.endswith("/square"):return route.fulfill(json=dict(posts=[room],week=room["monday"],admin=False))
   if "/archive/" in url:return route.fulfill(json=dict(posts=[old]))
   if url.endswith("/thread/2"):return route.fulfill(json=dict(items=[messages[0]],closed=True,images=True))
   if url.endswith("/thread/1"):return route.fulfill(json=dict(items=messages,images=True,muted=False))
   if url.endswith("/academy"):return route.fulfill(json=dict(quiz=None))
   if url.endswith("/voice"):return route.fulfill(json=dict(polls=[],more=False))
   if url.endswith("/treasure/live"):return route.fulfill(json=dict(hunt=None))
   if url.endswith("/gifts"):return route.fulfill(json=gift)
   if url.endswith("/unread"):return route.fulfill(json=dict(count=0,replies=0,mentions=0,room=1,latest=0,updates=0,gift=gift))
   return route.fulfill(json={"ok":True})
  page.route("**/*",handler)
  page.goto("http://localhost:1234/game.html")
  page.evaluate("window.MDEAuth={getUsername:()=> 'bob'}")
  page.add_script_tag(content=source)
  q=lambda s: page.locator("mde-square "+s)
  q("#open").click()
  q("#feed article").first.wait_for()
  if width==360:q("#back").click()
  assert q("#topic-count").inner_text()=="39 topics"
  for cat,expected in [("gift",1),("gold",1),("quiz",1),("voice",1),("treasure",1),("players",34),("all",39)]:
   q(f'#topic-filters [data-filter="{cat}"]').click()
   assert q("#topic-count").inner_text()==f"{expected} topic"+("s" if expected!=1 else "")
   assert q(f'[data-filter="{cat}"]').get_attribute("aria-pressed")=="true"
   if cat not in ("players","all"):
    assert q("#topics .topic").count()==1
    q("#topics .topic").click()
    assert q("#feed article").first.get_attribute("data-event")==cat
    if cat=="gift":
     assert q("#feed article").count()==3
     assert q("#feed").get_by_text("A player's reply",exact=True).is_visible()
    if width==360:q("#back").click()
   if cat=="players":
    assert q("#topics .topic[data-event]").count()==0
    q("#earlier").click()
    assert q("#topics .topic").count()==34
  q('[data-filter="gift"]').click()
  if width==1280:
   q("#message").fill("Draft preserved")
   q('[data-filter="gold"]').click();q('[data-filter="gift"]').click()
   assert q("#message").input_value()=="Draft preserved"
   q("#fold").click();assert not q("#topic-filters").is_visible()
   q("#fold").click();assert q('[data-filter="gift"]').get_attribute("aria-pressed")=="true"
  q("#week-previous").click()
  q("#feed").get_by_role("button",name="View topics & replies").click()
  q("#topic-filters").wait_for()
  q('[data-filter="gold"]').click()
  assert q("#topic-count").inner_text()=="0 topics"
  assert q("#topics").get_by_text("No golden gift topics in this week.").is_visible()
  q('[data-filter="gift"]').click()
  assert q("#topic-count").inner_text()=="1 topic"
  q("#week-current").click()
  q("#feed article").first.wait_for()
  assert q('[data-filter="all"]').get_attribute("aria-pressed")=="true"
  assert not errs,errs
  page.close()
 browser.close()
