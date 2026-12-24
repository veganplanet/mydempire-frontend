"""Local mocked browser test: independent gift and Academy badges and paginated archive."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,shutil
base=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),args=["--no-sandbox"])
 for width,admin in [(360,False),(1280,False),(360,True),(1280,True)]:
  page=browser.new_page(viewport={"width":width,"height":750})
  page.add_init_script("window.MDEAuth={getUsername:()=> '%s'};" % ("mydempire" if admin else "alice"))
  page.on("dialog",lambda d:d.accept())
  quiz=dict(id=1,category="Factory production",prompt="What is base EP?",options=["10","20","30","40"],submitters=["bob","carol"],selected=None,seconds=600,ap=1,emp=10)
  gift=dict(enabled=True,day="2026-12-23",wins=0,reward=2,mystery=True,winners=[],live=dict(slot=1,seconds=600,golden=False))
  room=dict(id=1,monday="2026-12-21",author="mydempire",permlink="empire-square-2026-12-21",title="Room",local_only=True)
  calls=[]
  def handler(route):
   url=route.request.url
   if url.endswith("/test"):
    return route.fulfill(content_type="text/html",body='<meta charset="utf-8"><div id="academy-archive"></div><script src="/js/empire-square.js"></script><script src="/js/empire-academy.js"></script>')
   if "/js/" in url:
    return route.fulfill(content_type="application/javascript",body=(base/"js"/url.split("/")[-1]).read_text())
   if "/square/academy/archive/" in url:
    p=int(url.split("/")[-2]);calls.append(p)
    results=[dict(quiz,id=i,prompt=f"Archived question {i}",closes="2026-12-22T12:00:00Z",correct=0,explanation="Educational explanation.",submitters=["alice","bob","carol"],winner="alice",participants=3,correct_count=2) for i in range((p-1)*10+1,min(16,p*10+1))]
    data=dict(rows=results,total=15,categories=["Factory production"])
   elif url.endswith("/academy/answer"):
    quiz["submitters"].insert(0,"alice")
    quiz["selected"]=route.request.post_data_json["choice"]
    data=dict(quiz=quiz,canAnswer=not admin)
   elif url.endswith("/academy"):data=dict(quiz=quiz,canAnswer=not admin)
   elif url.endswith("/gifts"):data=gift
   elif url.endswith("/unread"):data=dict(gift=gift,count=0,replies=0,room=1,latest=0,updates=0)
   elif url.endswith("/square"):data=dict(admin=False,week=room["monday"],posts=[room],community="hive-194283")
   else:data=dict(items=[],messages=[],topics=[],posts=[],ok=True,votes={})
   route.fulfill(content_type="application/json",body=json.dumps(data))
  page.route("**/*",handler)
  page.goto("https://mydempire.test/test")
  hat=page.locator("mde-square #open .academy-hat")
  drop=page.locator("mde-square #open .gift")
  hat.wait_for();drop.wait_for()
  h,g=hat.bounding_box(),drop.bounding_box()
  assert h["x"]+h["width"]<g["x"],(h,g)
  hat.click()
  page.locator("mde-square #academy-options button").first.wait_for()
  names=page.locator("mde-square #academy-submitters")
  assert names.inner_text()=="Answered (2) · @bob, @carol"
  if admin:
   assert page.locator("mde-square #academy-options button").first.is_disabled()
   assert "Admin preview" in page.locator("mde-square #academy-feedback").inner_text()
   page.close()
   continue
  page.locator("mde-square #academy-options button").first.click()
  page.wait_for_function("document.querySelector('mde-square').shadowRoot.querySelector('#academy-feedback').textContent.includes('Answer recorded')")
  assert page.locator("mde-square #academy-options button").first.is_disabled()
  assert names.inner_text()=="Answered (3) · @alice, @bob, @carol"
  assert hat.count()==0
  page.locator("mde-square #close").click()
  drop.wait_for()
  page.evaluate("window.MDEAcademyArchive()")
  page.locator("#academy-list article").last.wait_for()
  assert page.locator("#academy-list article").count()==10
  assert "Answered by @alice, @bob, @carol" in page.locator("#academy-list article").first.inner_text()
  page.locator("#academy-next").click()
  page.wait_for_function("document.querySelector('#academy-page').textContent==='Page 2 of 2'")
  assert page.locator("#academy-list article").count()==5
  assert calls==[1,2],calls
  page.close()
 browser.close()
print("Academy mobile/desktop badge and archive tests passed")
