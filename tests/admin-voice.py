"""Admin creates a scheduled poll in UTC, edits, previews and cancels it."""
import os,re
from pathlib import Path
from datetime import datetime,timezone,timedelta
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
section=re.search(r'<section class="section" id="imperial-voice-admin">[\s\S]*?</section>\s*<p id="voice-status"[\s\S]*?</section>',(base/"admin-dashboard.html").read_text()).group()
source=(base/"js/admin-voice.js").read_text()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
 page=browser.new_page(timezone_id="Asia/Muscat");page.set_default_timeout(5000)
 calls=[];polls=[];settings={"enabled":True}
 def handler(route):
  if route.request.url.endswith("admin-dashboard.html"):return route.fulfill(content_type="text/html",body="<html><body>"+section+"</body></html>")
  if route.request.method=="POST":
   b=route.request.post_data_json;calls.append(b)
   if b["action"] in ("create","edit"):
    opens=datetime.fromisoformat(b["startsAt"].replace("Z","+00:00"))
    polls[:]=[dict(id=1,question=b["question"],options=b["options"],opens=opens.isoformat(),closes=(opens+timedelta(hours=b["hours"])).isoformat(),privacy=b["privacy"],visibility=b["visibility"],changeVote=b["changeVote"],notify=b["notify"],scheduled=True,closed=False,total=0,counts=[0,0],votes=[])]
   elif b["action"]=="cancel":polls.clear()
  return route.fulfill(json=dict(settings=settings,polls=polls))
 page.route("**/*",handler);page.goto("http://localhost:1234/admin-dashboard.html");page.add_script_tag(content=source)
 page.get_by_text("Enabled",exact=True).wait_for()
 assert page.locator("#voice-bank-question option").count()==51
 assert page.locator("#voice-bank-use").is_disabled()
 page.locator("#voice-bank-category").select_option("Events & activities")
 assert page.locator("#voice-bank-question option").count()==10
 page.locator("#voice-bank-search").fill("How difficult should Treasure Hunt clues be?")
 assert page.locator("#voice-bank-question option").count()==2
 page.locator("#voice-bank-question").select_option(index=1)
 assert "Moderate" in page.locator("#voice-bank-preview").inner_text()
 page.locator("#voice-bank-use").click()
 assert page.locator("#voice-question").input_value()=="How difficult should Treasure Hunt clues be?"
 assert page.locator("#voice-options input").nth(1).input_value()=="Moderate"
 assert calls==[]
 page.locator("#voice-reset").click()
 page.locator("#voice-question").fill("Which activity?")
 page.locator("#voice-options input").nth(0).fill("Academy")
 page.locator("#voice-options input").nth(1).fill("Treasure")
 page.locator("#voice-mode").select_option("scheduled")
 date=(datetime.now(timezone.utc)+timedelta(days=1)).strftime("%Y-%m-%d")
 page.locator("#voice-date").fill(date);page.locator("#voice-time").fill("18:30")
 page.locator("#voice-privacy").select_option("anonymous")
 page.locator("#voice-visibility").select_option("closed")
 page.locator("#voice-preview").click()
 assert page.locator("#voice-preview-box").is_visible()
 page.locator("#voice-create").click()
 page.locator("#voice-history").get_by_text("#1 · Which activity?",exact=True).wait_for()
 assert calls[-1]["startsAt"]==date+"T18:30Z" and calls[-1]["privacy"]=="anonymous" and calls[-1]["visibility"]=="closed"
 page.locator("#voice-history").get_by_role("button",name="Edit").click()
 page.locator("#voice-question").fill("New question")
 page.locator("#voice-create").click()
 page.locator("#voice-history").get_by_text("#1 · New question",exact=True).wait_for()
 assert calls[-1]["action"]=="edit"
 page.once("dialog",lambda d:d.accept())
 page.locator("#voice-history").get_by_role("button",name="Cancel").click()
 page.get_by_text("No polls created yet.").wait_for()
 assert calls[-1]==dict(action="cancel",id=1)
 browser.close()
