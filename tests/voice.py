"""Imperial Voice player tab, privacy display, notification and voting."""
import os
from pathlib import Path
from datetime import datetime,timezone,timedelta
from playwright.sync_api import sync_playwright
source=(Path(__file__).resolve().parents[1]/"js/empire-square.js").read_text()
room=dict(id=1,monday="2026-12-28",author="mydempire-admin",permlink="empire-square-2026-12-28",title="Weekly room",published="2026-12-28T00:00:00Z",local_only=True)
gift=dict(enabled=False,day="2026-12-28",wins=0,winners=[],live=None,reward=2)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
 for width in (360,1280):
  page=browser.new_page(viewport={"width":width,"height":700})
  page.set_default_timeout(5000)
  errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
  page.add_init_script("window.MDEAuth={getUsername:()=> 'alice'};")
  now=datetime.now(timezone.utc)
  poll=dict(id=42,question="Which activity?",options=["Academy","Treasure"],opens=now.isoformat(),closes=(now+timedelta(hours=48)).isoformat(),privacy="participants",visibility="after",changeVote=False,notify=True,closed=False,total=0,selected=None,canVote=True,resultsVisible=False,participants=[])
  submissions=[]
  def handler(route):
   url=route.request.url
   if url.endswith("game.html"):return route.fulfill(content_type="text/html",body="<html><body>Game</body></html>")
   if url.endswith("/voice/vote"):
    submissions.append(route.request.post_data_json)
    poll.update(total=1,selected=1,canVote=False,resultsVisible=True,participants=["alice"],counts=[0,1])
    return route.fulfill(json={"ok":True})
   if url.endswith("/voice"):return route.fulfill(json=dict(polls=[poll],more=False))
   if url.endswith("/academy"):return route.fulfill(json=dict(quiz=None,canAnswer=True))
   if url.endswith("/treasure/live"):return route.fulfill(json=dict(hunt=None))
   if url.endswith("/gifts"):return route.fulfill(json=gift)
   if url.endswith("/unread"):return route.fulfill(json=dict(count=0,replies=0,mentions=0,room=1,latest=0,updates=0,gift=gift))
   if url.endswith("/thread/1"):return route.fulfill(json=dict(items=[],images=True,muted=False,publisher=None,commentPercent=10))
   if url.endswith("/square"):return route.fulfill(json=dict(posts=[room],community="hive-194283",week=room["monday"],admin=False))
   return route.fulfill(json={})
  page.route("**/*",handler)
  page.goto("http://localhost:1234/game.html")
  page.add_script_tag(content=source)
  page.locator("mde-square .voice-alert").wait_for()
  page.locator("mde-square #open").click()
  feed=page.locator("mde-square #feed")
  feed.get_by_text("Which activity?",exact=True).wait_for()
  assert page.locator("mde-square #voice .voice-dot").is_visible()
  assert feed.get_by_text("Results visible after you vote.").is_visible()
  feed.get_by_text("Treasure",exact=True).click()
  feed.get_by_role("button",name="Submit vote").click()
  feed.get_by_text("Your vote is recorded.").wait_for()
  assert submissions==[{"id":42,"choice":1}]
  assert feed.get_by_text("1 vote · 100%").is_visible()
  assert not page.locator("mde-square #voice .voice-dot").is_visible()
  page.locator("mde-square #close").click()
  assert not page.locator("mde-square .voice-alert").is_visible()
  assert not errors,errors
  page.close()
 browser.close()
