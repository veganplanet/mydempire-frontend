"""Run with Playwright and Chromium. No real network, wallet, or Hive account."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil
import os

base = Path(__file__).resolve().parents[1]
room = dict(parent_author='', parent_permlink='hive-194283',id=1, author='mydempire', permlink='empire-square-2026-12-14', monday='2026-12-14',
            title='Weekly room', published='2026-12-14T00:00:00Z')
post = dict(id=2, author='mydempire', permlink='empire-update-abc123', title='Renovation',
            body='<img src=x onerror=alert(1)>', published='2026-12-19T00:00:00Z', popup=True, seen=False)
reply = dict(author='alice',permlink='hello',body='Welcome',created='2026-12-18T10:00:00')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),args=["--no-sandbox"])
    for admin in [False, True]:
        user = 'mydempire' if admin else 'bob'
        page = browser.new_page(viewport=dict(width=1280 if admin else 360,height=680))
        errors=[]
        page.on("pageerror",lambda err: errors.append(str(err)))
        page.set_default_timeout(3000)
        page.add_init_script("""window.MDEAuth={getUsername:()=>'%s'};
          window.hive_keychain={requestBroadcast:(u,ops,key,done)=>{
            window.signed={u,ops,key};done({success:true});
          }}""" % user)
        posts = [post] if admin else [post,room]
        post['seen']=admin
        def handler(route):
            url=route.request.url
            if url.endswith('.html'):
                return route.fulfill(content_type='text/html',body='<div id="mde-navbar"></div><script src="js/navbar.js"></script>')
            if '/js/' in url:
                path=base/'js'/url.split('/')[-1].split('?')[0]
                if path.exists():
                    return route.fulfill(content_type='application/javascript',body=path.read_text())
                return route.abort()
            if '/square' not in url:
                return route.abort()
            result=dict(community='hive-194283',admin=admin,week=room['monday'],posts=posts,draft=room)
            if url.endswith('/seen'):
                post['seen']=True
            if '/thread/' in url:
                result=dict(items=[reply],muted=False)
            if url.endswith('/register'):
                data=route.request.post_data_json
                if data['permlink']==room['permlink']:
                    posts.append(room)
                else:
                    posts.insert(0,dict(post,id=3,title="New update",permlink=data['permlink']))
            return route.fulfill(json=result)
        page.route('**/*', handler)
        page.goto("https://mydempire.com/player-dashboard.html")
        find=page.locator
        if not admin:
            find('dialog[open]').wait_for()
            assert not find('dialog img').count()
            find('#got').click()
            find('dialog').wait_for(state='hidden')
            page.reload()
        find('#open').click()
        assert not find('dialog[open]').count()
        if admin:
            page.on('dialog',lambda dialog:dialog.accept())
            find('#manage').click()
            page.get_by_text('Open via @mydempire').click()
            page.get_by_text('Welcome', exact=True).wait_for()
            assert page.evaluate('signed.ops[0][1].parent_permlink')=='hive-194283'
            find('#manage').click()
            page.get_by_placeholder('Headline').fill('New update')
            page.get_by_placeholder('Update for players').fill('Hello')
            page.get_by_text('Preview & publish via Keychain').click()
            find('#pin').get_by_text('New update').wait_for()
            assert page.evaluate('signed.ops[0][1].parent_author')==''
            assert page.evaluate('signed.ops[0][1].parent_permlink')=='hive-194283'
            assert page.evaluate('signed.u')=='mydempire'
        else:
            assert find('#manage').is_hidden()
            page.get_by_text('Reply',exact=True).click()
            find('#message').fill('Hello')
            find('#send').click()
            assert page.evaluate('signed.key')=='Posting'
            assert page.evaluate('signed.ops[0][1].parent_author')=='alice'
            assert page.evaluate('signed.ops[0][1].parent_permlink')=='hello'
            find('#archive').click()
            page.get_by_text('Open discussion').first.click()
            find('#feed article').first.wait_for()
        assert find('#panel').evaluate('(p)=>p.scrollWidth<=p.clientWidth')
        assert not errors, errors
        print(user,'passed')
        page.close()
    browser.close()
