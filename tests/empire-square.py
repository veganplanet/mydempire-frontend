"""Run with Playwright and Chromium. No real network, wallet, or Hive account."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil
import os
import base64

base = Path(__file__).resolve().parents[1]
room = dict(parent_author='', parent_permlink='hive-194283',id=1, author='mydempire', permlink='empire-square-2026-12-14', monday='2026-12-14',
            title='Weekly room', published='2026-12-14T00:00:00Z')
post = dict(id=2, author='mydempire', permlink='empire-update-abc123', title='**Renovation**',
            body='**<img src=x onerror=alert(1)>** **January 1–7, 2027** **[Join Discord](https://discord.com/invite/u7gJnR2uCd)** https://mydempire.com. [Unsafe](javascript:alert(1))', published='2026-12-19T00:00:00Z', popup=True, seen=False)
old_room = dict(room,id=3,permlink='empire-square-2026-12-07',monday='2026-12-07',title='Empire Square • Week of 2026-12-07',published='2026-12-07T00:00:00Z')
old_messages = [
    dict(author='alice',permlink='old-topic',body='Old welcome',created='2026-12-08T10:00:00Z',local=True),
    dict(author='carol',permlink='old-reply',parent_key='alice/old-topic',body='Old reply',created='2026-12-09T10:00:00Z',local=True),
    dict(author='dave',permlink='old-nested',parent_key='carol/old-reply',body='Nested old reply',created='2026-12-10T10:00:00Z',local=True),
    dict(author='bob',permlink='other-old',body='Another old topic',created='2026-12-09T11:00:00Z',local=True),
]
reply = dict(author='alice',permlink='hello',body='Welcome',created='2026-12-18T10:00:00Z')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),args=["--no-sandbox"])
    for admin in [False, True]:
        user = 'mydempire' if admin else 'bob'
        page = browser.new_page(viewport=dict(width=1280 if admin else 360,height=680))
        errors=[]
        page.on("pageerror",lambda err: errors.append(str(err)))
        page.set_default_timeout(3000)
        page.add_init_script("""window.MDEAuth={getUsername:()=>'%s'};
          window.votes=[];
          window.hive_keychain={requestVote:(u,permlink,author,weight,done)=>{
            window.votes.push({u,permlink,author,weight});done({success:!window.rejectVote});
          },requestBroadcast:(u,ops,key,done)=>{
            window.signed={u,ops,key};done({success:true});
          }}""" % user)
        page.add_init_script("""const originalInterval=window.setInterval.bind(window);
            const timeout=window.setTimeout.bind(window);
            window.setTimeout=(fn,ms,...args)=>{
              if(fn?.name==="checkGiftMinute"){window.minuteCheck=fn;window.delay=ms;return 0;}
              return timeout(fn,ms,...args);
            };
            window.setInterval=(fn,ms)=>{if(ms===6000)window.refreshChat=fn;if(ms===30000)window.pollSquare=fn;return originalInterval(fn,ms)}""")
        posts = [post,dict(room,local_only=True)]
        messages=[dict(reply,local=True),dict(reply,local=True,author="carol",permlink="second",body="Second message",created="2026-12-18T09:59:59Z")]
        post['seen']=admin
        if not admin:
            posts.append(dict(post,id=4,popup=False,seen=False,title='Other news'))
            messages[0]=dict(reply,local=True,unread=True,parent_key='bob/my-post',reply='bob')
            messages[1]['unread']=True
        publisher=None
        receipts=[]
        photos={}
        setting={}
        gift=dict(enabled=True,day="2026-12-23",dailyDrops=10,windowMinutes=15,wins=0,reward=2,mystery=True,winners=[],live=None)
        quiz=None
        claims=[]
        submitted_updates=[]
        def handler(route):
            url=route.request.url
            if url.endswith('.html'):
                return route.fulfill(content_type='text/html',body='<meta charset="utf-8"><link rel="stylesheet" href="styles.css"><style>body{min-height:200vh}</style><div id="mde-navbar"></div><div class="subnav"><button id="overview-tab" onclick="setActiveTab(&quot;overview&quot;)">Overview</button><button id="empireSquareLink" hidden style="display:none">Empire Square</button></div><section class="tab-panel tab-panel-active" data-tab-panel="overview">Overview</section><section class="tab-panel" data-tab-panel="square"><div id="square-embedded"></div></section><script>function setActiveTab(name){if(name!=="square")window.MDELeaveSquare?.();document.querySelectorAll(".tab-panel").forEach(p=>{p.classList.toggle("tab-panel-active",p.dataset.tabPanel===name);p.style.display=p.dataset.tabPanel===name?"block":"none"})}setActiveTab("overview")</script><script src="js/navbar.js"></script>')
            if url.endswith('/styles.css'):
                return route.fulfill(content_type='text/css',body=(base/'styles.css').read_text())
            if '/js/' in url:
                path=base/'js'/url.split('/')[-1].split('?')[0]
                if path.exists():
                    return route.fulfill(content_type='application/javascript',body=path.read_text())
                return route.abort()
            if '/square' not in url:
                return route.abort()
            result=dict(community='hive-194283',admin=admin,updatePublisher="mydempire-admin" if admin else None,week=room['monday'],posts=posts,draft=room)
            if '/archive/' in url:
                before=int(url.split('/archive/')[-1])
                result=dict(posts=sorted([p for p in posts+[old_room] if p['id']<before],key=lambda p:p['id'],reverse=True)[:30])
            if url.endswith('/thread/3'):
                assert route.request.method=='GET'
                return route.fulfill(json=dict(items=old_messages,closed=True,commentPercent=10,images=True,muted=False,publisher=None))
            if url.endswith('/academy'):
                result=dict(quiz=quiz,canAnswer=not admin)
            if '/mentions' in url:
                prefix=url.split('/mentions',1)[1].lstrip('/').lower()
                result=dict(users=[name for name in ['alice','carol','mydempire','myplayer'] if name.startswith(prefix) and name!=user])
            if url.endswith('/gifts'):
                result=gift
            if url.endswith('/gifts/control'):
                assert admin
                gift.update(route.request.post_data_json)
                result=gift
            if url.endswith('/gifts/claim'):
                claims.append(route.request.post_data_json)
                golden=gift.get('live',{}).get('golden',False)
                prize=dict(type='PACK',amount=1,label='1 Genesis Pack') if golden else dict(type='EMP',amount=25,label='25 EMP')
                gift['winners'].append(dict(slot=claims[-1]['slot'],winner=user,claimed='07:10',reward=prize,golden=golden))
                gift.update(live=None,wins=gift["wins"]+int(not golden))
                result=dict(paid=prize['amount'],reward=prize,gift=gift)
            if url.endswith('/unread'):
                pending=[m for m in messages if m.get('unread')]
                result=dict(gift=gift,count=len(pending),replies=sum(m.get('reply')==user for m in pending),
                            mentions=sum(('@'+user) in m.get('body','') or m.get('broadcast_mention',False) for m in pending),
                            room=1,latest=max(p['id'] for p in posts if not p.get('monday')),updates=sum(not p.get('seen') and p['author']!=user for p in posts if not p.get('monday')))
            if url.endswith('/chat-read'):
                receipts.append(route.request.post_data_json)
                for m in messages:
                    if m['author']+'/'+m['permlink'] in receipts[-1]['keys']:
                        m['unread']=False
                result=dict(ok=True)
            if url.endswith('/seen') or url.endswith('/seen-many'):
                body=route.request.post_data_json
                ids=body.get('ids',[body.get('id')])
                for p in posts:
                    if p['id'] in ids: p['seen']=True
                result=dict(ok=True)
            if url.endswith('/vote-settings'):
                setting.update(route.request.post_data_json)
                result=setting
            if '/heart/' in url:
                data=route.request.post_data_json
                m=next(m for m in messages if m["author"]+"/"+m["permlink"]==data["target"])
                m.update(likes=int(data["liked"]),liked=data["liked"])
                result=dict(likes=m["likes"],liked=m["liked"])
            if '/square/images/' in url:
                return route.fulfill(content_type='image/jpeg',body=photos[url.split('/')[-1]])
            if '/edit/' in url:
                data=route.request.post_data_json
                m=next(m for m in messages if m['permlink']==data['permlink'] and m['author']==user)
                m.update(body=data['body'],edited_at='2026-12-21T10:00:00Z',edit_pending=False)
                result=dict(ok=True,body=m['body'],edited_at=m['edited_at'],edit_pending=False)
            if '/thread/' in url:
                if route.request.method=="POST":
                    data=route.request.post_data_json
                    messages.append(dict(author=user,permlink='reply'+str(len(messages)),body=data['body'],
                        parent_key=data['parent'],reply="alice" if data["parent"] else "",local=True,publisher=data['relay'],sent=True,created='2026-12-18T10:01:00'))
                    if data.get('image'):
                        messages[-1]['image']=True
                        photos[messages[-1]['permlink']+'.jpg']=base64.b64decode(data['image'])
                    result=dict(ok=True,permlink=messages[-1]['permlink'])
                else:
                    for m in messages:
                        m['can_edit']=bool(m.get('local') and m['author']==user and not m.get('edit_pending') and (not m.get('publisher') or m.get('sent')))
                        m.setdefault('likes',0)
                        m.setdefault('liked',False)
                        if m.get('publisher') and m.get('sent'):
                            m.setdefault('vote',dict(count=0,voted=False))
                    result=dict(items=messages,commentPercent=setting.get("percent"),images=True,muted=False,publisher=publisher,weeklyVote=dict(count=2,voted=False))
            if url.endswith('/update'):
                data=route.request.post_data_json
                submitted_updates.append(data)
                posts.insert(0,dict(post,id=10+len(submitted_updates),author=user if data['mode']=='local' else 'mydempire-admin',title=data['title'],body=data['body'],local_only=True,publish_requested=data['mode']=='hive',permlink='square-update-'+data['token'],popup=data['popup']))
                result=dict(ok=True,id=posts[0]['id'])
            if url.endswith('/register'):
                data=route.request.post_data_json
                if data['permlink']==room['permlink']:
                    posts[-1]=room
                else:
                    posts.insert(0,dict(post,id=3,title="New update",permlink=data['permlink']))
            return route.fulfill(json=result)
        page.route('**/*', handler)
        page.goto("https://mydempire.com/player-dashboard.html")
        find=page.locator
        if not admin:
            find('dialog[open]').wait_for()
            assert not find('dialog[open] img').count()
            assert find('dialog[open] h3').inner_text()=='Renovation'
            assert find('dialog[open] strong').get_by_text('January 1–7, 2027',exact=True).count()==1 or find('dialog[open] strong').filter(has_text='January 1–7, 2027').count()==1
            assert '**' not in find('dialog[open] p').inner_text()
            links=find('dialog[open] a.message-link')
            assert links.count()==2
            assert links.first.inner_text()=='Join Discord'
            assert links.first.get_attribute('href')=='https://discord.com/invite/u7gJnR2uCd'
            assert links.first.get_attribute('target')=='_blank'
            assert links.first.get_attribute('rel')=='noopener noreferrer'
            assert links.last.get_attribute('href')=='https://mydempire.com/'
            assert '[Unsafe](javascript:alert(1))' in find('dialog[open] p').inner_text()
            find('#got').click()
            find('dialog[aria-label="Official update"]').wait_for(state='hidden')
            page.reload()
        find('#open').wait_for()
        page.wait_for_function("typeof minuteCheck === 'function'")
        assert 0 < page.evaluate('window.delay') <= 60150
        assert not find('#open .gift').count()
        if admin:
            gift['activeSlot']=2
        else:
            gift['live']=dict(slot=2,seconds=570)
        page.evaluate('window.minuteCheck()')
        find('#open .gift').wait_for()
        assert find('#open .gift').bounding_box()['width']>=36
        assert not claims
        if admin:
            find('#open .gift').click()
            find('#gift').wait_for()
            assert find('#claim-gift').is_hidden()
            find('#close').click()
            gift['activeSlot']=None
            page.evaluate('window.refreshChat()')
            find('#open .gift').wait_for(state='detached')
        if not admin:
            find('#open .gift').wait_for()
            find('#open .direct').wait_for()
            assert find('#open .unread').inner_text()==''
            assert find('#open .direct').inner_text()=='↩'
            assert find('#open .official').inner_text()=='📢'
            assert not receipts
        find('#open').click()
        assert not find('dialog[open]:not(#panel)').count()
        assert find('#panel').evaluate('p=>p.matches(":modal")')
        if admin:
            page.on('dialog',lambda dialog:dialog.accept())
            find('#fold').click()
            assert find('aside').bounding_box()['width']<80
            assert find('.topic-copy').first.is_hidden() and find('.topic .avatar').first.is_visible()
            find('.topic[title*="@alice"]').click()
            find('#feed').get_by_text('Welcome',exact=True).wait_for()
            messages.append(dict(reply,author="dave",permlink="desktop-child",parent_key="carol/second",
                                body="Desktop reply",created="2026-12-24T14:00:00Z",unread=True))
            page.evaluate("window.refreshChat()")
            find('#topics .topic.has-unread').wait_for(timeout=10000)
            assert find('#topics .topic').first.get_attribute('title').startswith('Unread activity · @carol')
            find('#topics .topic').first.click()
            find('#feed').get_by_text('Desktop reply',exact=True).wait_for()
            find('#topics .has-unread').wait_for(state='detached')
            messages.pop()
            page.evaluate("window.refreshChat()")
            find('#feed').get_by_text('Desktop reply',exact=True).wait_for(state='detached',timeout=10000)
            find('.topic').last.click()
            find('#message').fill('@pla')
            find('#mention-list').get_by_text('@players · Notify all players',exact=True).wait_for()
            find('#message').press('Tab')
            assert find('#message').input_value()=='@players '
            find('#message').fill('Hi @al')
            find('#mention-list').get_by_text('@alice',exact=True).wait_for()
            find('#message').press('Tab')
            assert find('#message').input_value()=='Hi @alice '
            find('#message').fill('')
            page.reload()
            find('#open').click()
            find('.topic').first.wait_for()
            assert find('.topic-copy').first.is_hidden()
            find('#fold').click()
            assert find('.topic-copy').first.is_visible()
            find('#manage').click()
            assert '/10 claimed' in find('#gift-admin').inner_text()
            assert '15 minutes per regular gift' in find('#gift-admin').inner_text()
            find('#gift-admin').get_by_text('Pause gifts').click()
            find('#gift-admin').get_by_text('Resume gifts').click()
            find('#gift-admin').get_by_text('Pause gifts').wait_for()
            page.get_by_text('Publish via @mydempire').click()
            find('#feed').get_by_text('Welcome',exact=True).wait_for()
            assert page.evaluate('signed.ops[0][1].parent_permlink')=='hive-194283'
            find('#manage').click()
            page.evaluate("window.signed=undefined")
            page.get_by_placeholder('Headline').fill('New update')
            page.get_by_placeholder('Update for players').fill('Hello')
            assert find('#update-mode').input_value()=='local'
            page.get_by_text('Publish in MydEmpire',exact=True).click()
            find('#pin').get_by_text('New update').wait_for()
            find('#feed').get_by_text('MydEmpire only',exact=False).wait_for()
            assert submitted_updates[-1]['mode']=='local'
            assert page.evaluate("typeof signed")=='undefined'
            find('#manage').click()
            page.get_by_placeholder('Headline').fill('Hive announcement')
            page.get_by_placeholder('Update for players').fill('Public news')
            find('#update-mode').select_option('hive')
            page.get_by_text('Publish via @mydempire-admin',exact=True).click()
            find('#pin').get_by_text('Hive announcement').wait_for()
            find('#feed').get_by_text('Hive publication pending',exact=False).wait_for()
            assert submitted_updates[-1]['mode']=='hive'
            assert page.evaluate("typeof signed")=='undefined'
            find('#chat').click()
            find('#vote-bar .hive-vote').click()
            find('#presets').get_by_text('75%',exact=True).click()
            find('#vote-submit').click()
            assert page.evaluate('votes')==[dict(u=user,permlink=room['permlink'],author=room['author'],weight=7500)]
            assert not setting
            assert find('#vote-bar .hive-vote').is_disabled()
            assert find('#vote-bar .hive-vote').get_attribute('aria-pressed')=='true'
            assert find('#vote-bar .hive-vote').inner_text()=='3'
        else:
            assert find('#manage').is_hidden()
            find('#claim-gift').get_by_text('Open gift',exact=False).wait_for()
            assert '0/2 regular wins' in find('#gift-detail').inner_text()
            assert 'AP, EMP, SMP or a Fragment' in find('#gift-detail').inner_text()
            assert '25 EMP' not in find('#gift-detail').inner_text()
            find('#back').click()
            find('#topics .has-unread').get_by_text('Second message',exact=True).wait_for()
            find('#topics').get_by_text('Second message',exact=True).click()
            find('#chat .unread').wait_for(state='detached')
            assert set(receipts[0]['keys'])=={'alice/hello'}
            assert any(set(r['keys'])=={'carol/second'} for r in receipts)
            find('#back').click()
            find('#topics').get_by_text('Welcome',exact=True).click()
            # The chat action must be available only on the official active drop.
            slug='imperial-gift-'+gift['day']+'-'
            announcements=[
                dict(reply,author=room['author'],permlink='academy-17-open',body='Factory question',local=True),
                dict(reply,author=room['author'],permlink='academy-16-result',body='Yesterday answer',local=True),
                dict(reply,author='mydempire-admin',permlink=slug+'1',body='🌟 Golden Mystery Gift #1',local=True),
                dict(reply,author='mydempire-admin',permlink=slug+'2',body='Official mystery gift',local=True,publisher='mydempire-admin',sent=True),
                dict(reply,author='mydempire-admin',permlink=slug+'11',body='🌟 Golden Gift #11',local=True,publisher='mydempire-admin',sent=True),
                dict(reply,author='mydempire-admin',permlink=slug+'11-result',parent_key='mydempire-admin/'+slug+'11',body='⌛ Drop #11 expired at 08:38 UTC without a claim.',local=True,publisher='mydempire-admin',sent=True),
                dict(reply,author='visitor',permlink=slug+'2',body='Copied gift announcement')
            ]
            messages.extend(announcements)
            page.evaluate('window.refreshChat()')
            find('#back').click()
            find('#topics [data-event="quiz"]').first.wait_for()
            assert find('#topics [data-event="quiz"]').count()==2
            assert find('#topics [data-event="gold"]').count()==2
            find('#topics').get_by_text('Factory question',exact=True).click()
            quiz_color=find('#feed article[data-event="quiz"]').evaluate("el=>getComputedStyle(el).backgroundColor")
            find('#back').click()
            find('#topics').get_by_text('Copied gift announcement',exact=True).click()
            assert not find('#feed article[data-event]').count()
            assert find('#topics .topic[aria-pressed=true]').evaluate("el=>getComputedStyle(el).backgroundColor")=='rgb(255, 255, 255)'
            assert find('#panel main').evaluate("el=>getComputedStyle(el).backgroundColor")=='rgb(255, 255, 255)'
            assert find('#feed .chat-gift-claim').count()==0
            find('#back').click()
            find('#topics').get_by_text('🌟 Golden Gift #11',exact=True).click()
            assert find('#feed .chat-gift-claim').is_hidden()
            assert find('#feed article[data-event="gold"]').count()==2
            assert find('#feed article[data-event="gold"]').nth(0).evaluate("el=>getComputedStyle(el).backgroundColor")==find('#feed article[data-event="gold"]').nth(1).evaluate("el=>getComputedStyle(el).backgroundColor")
            find('#feed').get_by_text('Golden gift result',exact=True).wait_for()
            find('#back').click()
            find('#topics .gift-topic-marker:visible').wait_for()
            find('#topics').get_by_text('Official mystery gift',exact=True).click()
            inline=find('#feed .chat-gift-claim')
            inline.wait_for()
            assert find('#feed article[data-event="gift"]').evaluate("el=>getComputedStyle(el).backgroundColor")!=quiz_color
            assert find('#topics .topic[aria-pressed=true][data-event="gift"]').evaluate("el=>getComputedStyle(el).backgroundColor")!='rgb(255, 255, 255)'
            assert 'Claim gift' in inline.inner_text()
            assert inline.evaluate("el=>getComputedStyle(el).animationName")=='claim-pulse'
            inline.click()
            find('#gift-title').get_by_text('You won 25 EMP',exact=False).wait_for()
            inline.wait_for(state='hidden')
            find('#feed .chat-gift-result').get_by_text('You won 25 EMP',exact=False).wait_for()
            assert claims==[dict(day=gift['day'],slot=2)]
            assert not find('#open .gift').count()
            gift['wins']=2  # Simulate another regular win in a second tab.
            gift['live']=dict(slot=11,seconds=500,golden=True)
            page.evaluate('window.minuteCheck()')
            find('#gift-detail').get_by_text('2/2 regular wins',exact=False).wait_for()
            assert find('#feed .chat-gift-claim').is_hidden()
            find('#back').click()
            find('#topics').get_by_text('🌟 Golden Gift #11',exact=True).click()
            find('#feed .chat-gift-claim.golden-gift').wait_for()
            assert 'Genesis Pack' in find('#gift-detail').inner_text()
            find('#feed .chat-gift-claim').click()
            find('#feed .chat-gift-result').get_by_text('You won 1 Genesis Pack',exact=False).wait_for()
            find('#gift-title').get_by_text('regular win count is unchanged',exact=False).wait_for()
            gift['live']=dict(slot=4,seconds=500)
            page.evaluate('window.minuteCheck()')
            assert find('#claim-gift').is_hidden() and not find('#open .gift').count()
            assert claims[-1]==dict(day=gift["day"],slot=11)
            assert len(claims)==2
            assert find('#feed .chat-gift-claim').is_hidden()
            for announcement in announcements: messages.remove(announcement)
            page.evaluate('window.refreshChat()')
            find('#back').click()
            find('#topics').get_by_text('Welcome',exact=True).click()
            find('#gift-dismiss').click()
            assert find('#gift').is_hidden()
            find('.for-you').wait_for()
            find('#chat .unread').wait_for(state='detached')
            find('#close').click()
            assert not find('#open .direct').count()
            assert find('#open .official').inner_text()=='📢'
            messages.append(dict(reply,author="dave",permlink="another",body="Just arrived",unread=True))
            page.evaluate("window.pollSquare()")
            assert find('#open .unread').inner_text()==''
            assert not find('#open .direct').count()
            page.reload()
            find('#open .unread').wait_for()
            assert find('#open .unread').inner_text()==''
            messages[-1]['body']='Just arrived @bob'
            page.evaluate('window.pollSquare()')
            find('#open .mention-alert').wait_for()
            assert find('#open .mention-alert').inner_text()=='@'
            assert not find('#open .unread').count()
            find('#open').click()
            find('#back').click()
            find('#topics').get_by_text('Welcome',exact=True).click()
            find('#message').fill('@')
            find('#mention-list').wait_for()
            assert find('#mention-list [role="option"]').count()>=1
            find('#message').fill('Hello @my')
            find('#mention-list').get_by_text('@mydempire',exact=True).wait_for()
            find('#mention-list').get_by_text('@mydempire',exact=True).click()
            assert find('#message').input_value()=='Hello @mydempire '
            assert find('#mention-list').is_hidden()
            find('#message').fill('@my')
            find('#mention-list').get_by_text('@myplayer',exact=True).wait_for()
            find('#message').press('ArrowDown')
            find('#message').press('Enter')
            assert find('#message').input_value()=='@myplayer '
            find('#message').fill('email@example')
            assert find('#mention-list').is_hidden()
            find('#message').fill('@al')
            find('#mention-list').get_by_text('@alice',exact=True).wait_for()
            find('#message').press('Escape')
            assert find('#mention-list').is_hidden() and find('#panel').is_visible()
            find('#message').fill('Draft')
            find('#feed .heart').first.click()
            find('#feed .heart[aria-pressed=true]').wait_for()
            assert find('#topics .topic[aria-pressed=true] .heart').text_content()=='1'
            assert find('#message').input_value()=='Draft'
            find('#feed .heart').first.click()
            find('#feed .heart[aria-pressed=false]').wait_for()
            assert find('#feed .heart').first.inner_text()=='0' 
            find('#back').click()
            find('#topics').get_by_text('Second message',exact=True).click()
            assert not find('#message').input_value()
            find('#back').click()
            find('#topics').get_by_text('Welcome',exact=True).click()
            assert find('#message').input_value()=='Draft'
            # An old topic rises on a new nested reply, without stealing the active draft.
            messages[1]['created']='2026-12-17T12:00:00Z'
            messages.append(dict(reply,author="dave",permlink="new-child",parent_key="carol/second",
                                body="New reply to old topic",created="2026-12-24T14:00:00Z",unread=True))
            page.evaluate("window.refreshChat()")
            first=find('#topics .topic').first
            first.get_by_text('Second message',exact=True).wait_for(state='attached',timeout=10000)
            find('#topics .topic.has-unread').filter(has_text='Second message').wait_for(state='attached',timeout=10000)
            assert 'has-unread' in first.get_attribute('class')
            assert 'rgb(192, 76, 45)' in first.evaluate('el=>getComputedStyle(el).boxShadow')
            assert first.locator('time').get_attribute('datetime')=='2026-12-24T14:00:00Z'
            assert 'Welcome' in find('.topic[aria-pressed=true]').text_content()
            assert find('#message').input_value()=='Draft'
            assert messages[-1]['unread']
            find('#back').click()
            assert 'has-unread' in first.get_attribute('class')
            first.click()
            find('#feed').get_by_text('New reply to old topic',exact=True).wait_for()
            find('#topics .has-unread').filter(has_text='Second message').wait_for(state='detached')
            assert not messages[-1]['unread']
            find('#back').click()
            find('#topics').get_by_text('Welcome',exact=True).click()
            assert find('#message').input_value()=='Draft'
            messages.pop()
            find('#message').fill('Hello')
            find('#send').click()
            find('#feed').get_by_text('Hello',exact=True).wait_for()
            assert messages[-1]['parent_key']=='alice/hello'
            find('#feed article').last.get_by_text('Reply',exact=True).click()
            find('#message').fill('Nested')
            find('#send').click()
            find('#feed').get_by_text('Nested',exact=True).wait_for()
            assert messages[-1]['parent_key']=='bob/reply3'
            assert 'Hello' in find('#feed .quote').last.inner_text()
            find('#feed .heart').last.click()
            find('#feed .heart[aria-pressed=true]').wait_for()
            assert messages[-1]['liked']
            find('#back').click()
            find('#new-topic').click()
            find('#message').fill('New topic')
            find('#send').click()
            find('#feed').get_by_text('New topic',exact=True).wait_for()
            assert messages[-1]['parent_key'] is None
            assert page.evaluate("typeof window.signed")=="undefined"
            png=page.evaluate("document.createElement('canvas').toDataURL().split(',')[1]")
            payload=dict(name="test.png",mimeType="image/png",buffer=base64.b64decode(png))
            find('#photo-file').set_input_files(payload)
            find('#remove-photo').click()
            assert find('#attachment').is_hidden()
            find('#photo-file').set_input_files(payload)
            find('#thumb').wait_for()
            find('#send').click()
            find('.photo img').last.click()
            find('#lightbox[open]').wait_for()
            assert messages[-1]['body']=='' and messages[-1]['image']
            find('#lightbox button').click()
            find('#message').evaluate("""el=>{
              const d=new DataTransfer();
              document.createElement('canvas').toBlob(blob=>{
                d.items.add(new File([blob],'shot.png',{type:'image/png'}));
                el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d}));
              });
            }""")
            find('#thumb').wait_for()
            find('#message').fill('Caption https://discord.com/invite/u7gJnR2uCd. @alice')
            find('#send').click()
            find('#feed').get_by_role('link',name='https://discord.com/invite/u7gJnR2uCd',exact=True).wait_for()
            assert find('#feed a.message-link').last.get_attribute('href')=='https://discord.com/invite/u7gJnR2uCd'
            find('#feed p .mention').filter(has_text='@alice').wait_for()
            assert messages[-1]['image'] and len(photos)==2
            find('#updates').click()
            find('#feed').get_by_role('link',name='Join Discord',exact=True).first.wait_for()
            assert find('#feed h3').filter(has_text='Renovation').first.inner_text()=='Renovation' 
            assert find('#feed strong').filter(has_text='January 1–7, 2027').count()>=1
            assert not find('#feed img[src="x"]').count()
            assert find('#feed a.message-link').first.get_attribute('href')=='https://discord.com/invite/u7gJnR2uCd'
            find('#archive').click()
            find('#week-mode').click()
            page.get_by_text('Open discussion').first.click()
            find('#feed article').first.wait_for()
            # Public chat consent survives a fresh tab session. Cancellation
            # must keep the draft and must not submit or record acceptance.
            prompts=[]
            def answer(dialog):
                prompts.append(dialog.message)
                if len(prompts)==1:
                    dialog.dismiss()
                else:
                    dialog.accept()
            page.on("dialog",answer)
            def send_public(body):
                find('#back').click()
                find('#new-topic').click()
                find('#message').fill(body)
                find('#send').click()
                find('#feed').get_by_text(body,exact=True).wait_for()
            publisher="mydempire-admin"
            find('#chat').click()
            find('#back').click()
            find('#new-topic').click()
            page.get_by_text('Public & permanent on Hive via @mydempire-admin',exact=False).wait_for()
            count=len(messages)
            find('#message').fill('First public message')
            find('#send').click()
            assert len(messages)==count and len(prompts)==1
            assert find('#message').input_value()=='First public message'
            send_public('First public message')
            send_public('Another message')
            assert len(prompts)==2
            assert not find('#vote-bar .hive-vote').count()
            assert page.evaluate("votes")==[]
            vote=find('#feed .hive-vote').first
            assert '@mydempire-admin' in vote.get_attribute('title')
            assert vote.inner_text()=='0'
            vote.click()
            find('#presets').get_by_text('25%',exact=True).click()
            assert find('#vote-submit').inner_text()=='Save default'
            find('#vote-submit').click()
            find('#status').get_by_text('Default vote saved for future votes only.',exact=False).wait_for()
            assert setting['percent']==25 and page.evaluate('votes.length')==0
            assert vote.inner_text()=='0' and vote.is_enabled()
            page.evaluate('window.refreshChat()')
            assert page.evaluate('votes.length')==0
            vote.click()
            page.wait_for_function("votes.length===1")
            assert page.evaluate('votes[0]')==dict(u=user,permlink=messages[-1]['permlink'],author=publisher,weight=2500)
            assert setting['percent']==25
            assert vote.get_attribute('aria-pressed')=='true'
            assert vote.inner_text()=='1'
            assert vote.is_disabled()
            find('#back').click()
            find('#topics').get_by_text('First public message',exact=True).click()
            assert vote.inner_text()=='0' and vote.is_enabled()
            assert page.evaluate('votes.length')==1
            page.evaluate("sessionStorage.clear()")
            page.reload()
            find('#open').click()
            find('#back').click()
            find('#topics').get_by_text('Another message',exact=True).click()
            assert vote.get_attribute('aria-pressed')=='true'
            assert vote.inner_text()=='1' and vote.is_disabled()
            assert page.evaluate('votes.length')==0
            send_public('After reopening')
            edit_link=find('#feed a.hive-link').first
            assert edit_link.get_attribute('aria-label')=='View on Hive' and edit_link.inner_text()==''
            assert edit_link.locator('svg').count()==1
            old_permlink=messages[-1]['permlink']
            find('#feed').get_by_role('button',name='Edit',exact=True).click()
            find('#edit-body').fill('Corrected after reopening')
            find('#edit-save').click()
            find('#feed').get_by_text('Corrected after reopening',exact=True).wait_for()
            assert messages[-1]['permlink']==old_permlink and messages[-1]['body']=='Corrected after reopening'
            find('#feed').get_by_text('Edited',exact=True).wait_for()
            assert vote.inner_text()=='0' and '%' not in vote.inner_text()
            page.evaluate('window.rejectVote=true')
            vote.click()
            find('#status').get_by_text('Vote not confirmed',exact=False).wait_for()
            assert vote.is_enabled()
            page.evaluate('window.rejectVote=false')
            vote.click()
            assert page.evaluate("votes.at(-1).weight")==2500
            assert vote.is_disabled()
            find('#vote-settings').click()
            find('#presets').get_by_text('5%',exact=True).click()
            find('#vote-submit').click()
            find('#status').get_by_text('Default vote saved for future votes only.',exact=False).wait_for()
            assert setting['percent']==5
            assert vote.get_attribute('aria-pressed')=='true'
            assert vote.inner_text()=='1' and vote.is_disabled()
            assert page.evaluate('votes.length')==2
            find('#back').click()
            find('#topics').get_by_text('Another message',exact=True).click()
            assert vote.get_attribute('aria-pressed')=='true'
            assert vote.inner_text()=='1' and vote.is_disabled()
            assert page.evaluate('votes.length')==2
            assert len(prompts)==2
            assert 'permanent' in find('#scope').inner_text()
            publisher="other-publisher"
            find('#chat').click()
            find('#back').click()
            find('#new-topic').click()
            page.get_by_text('Public & permanent on Hive via @other-publisher',exact=False).wait_for()
            send_public('New publisher')
            assert len(prompts)==3 and '@other-publisher' in prompts[-1]
            messages.append(dict(reply,permlink='native',body='From Hive',vote=dict(count=3,voted=False)))
            messages.append(dict(reply,permlink='unknown-vote',body='Vote status unknown'))
            messages.append(dict(reply,local=True,publisher=publisher,sent=False,permlink='pending',body='Sending'))
            page.evaluate('window.refreshChat()')
            find('#back').click()
            find('#topics').get_by_text('Sending',exact=True).click()
            assert not find('#feed .hive-vote').count()
            find('#back').click()
            find('#topics').get_by_text('Vote status unknown',exact=True).click()
            assert vote.is_disabled() and vote.inner_text()=='—'
            find('#back').click()
            find('#topics').get_by_text('From Hive',exact=True).click()
            assert vote.inner_text()=='3'
            vote.click()
            assert page.evaluate('votes.at(-1)')==dict(u=user,permlink='native',author='alice',weight=500)
            assert vote.get_attribute('aria-pressed')=='true' and vote.inner_text()=='4'
        assert find('#panel').evaluate('(p)=>p.scrollWidth<=p.clientWidth')
        find("#chat").click()
        find("#threadbar").wait_for()
        # Previous-week conversations retain the same topic/reply layout.
        assert 'Week of 2026-12-14' in find('#week-label').inner_text()
        find('#week-previous').click()
        find('#feed').get_by_text(old_room['title'],exact=True).wait_for()
        assert not find('#feed').get_by_text('Weekly room',exact=True).count()
        assert not find('#feed').get_by_text('Renovation',exact=True).count()
        find('#feed').get_by_text('View topics & replies',exact=True).click()
        find('#topics .topic').first.wait_for()
        assert '2026-12-07' in find('#week-label').inner_text()
        assert 'Read-only' in find('#week-label').inner_text()
        assert find('#new-topic').is_hidden() and find('footer').is_hidden()
        assert find('#topic-count').inner_text()=='2 topics'
        find('#topics').get_by_text('Old welcome',exact=True).click()
        find('#feed').get_by_text('Nested old reply',exact=True).wait_for()
        assert find('#feed').get_by_text('Old reply',exact=True).is_visible()
        assert not find('#feed').get_by_text('Another old topic',exact=True).count()
        assert not find('#feed .actions').get_by_text('Reply',exact=True).count()
        if not admin:
            find('#back').click()
        find('#topics').get_by_text('Another old topic',exact=True).click()
        find('#feed').get_by_text('Another old topic',exact=True).wait_for()
        assert not find('#feed').get_by_text('Nested old reply',exact=True).count()
        find('#week-current').click()
        find('#threadbar').wait_for()
        assert not find('footer').is_hidden()
        assert '2026-12-14' in find('#week-label').inner_text()
        # Test a fixed navbar above the old panel stacking level. Chromium
        # desktop zoom changes the CSS viewport by the inverse zoom factor.
        for width,height,zoom in [(1366,768,1),(1366,768,1.25),(1366,768,1.5),(360,640,1),(740,360,1)]:
            page.set_viewport_size(dict(width=round(width/zoom),height=round(height/zoom)))
            for height_override in [None,88]:
                find('.appbar').evaluate('''(el,h)=> {
                    if(h) el.style.setProperty("height",h+"px","important")
                    else el.style.removeProperty("height")
                }''',height_override)
                page.evaluate('window.scrollTo(0,150)')
                page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
                panel_box=find('#panel').bounding_box()
                assert panel_box['x']==0 and panel_box['y']==0, panel_box
                assert abs(panel_box['width']-round(width/zoom))<=1, panel_box
                assert abs(panel_box['height']-round(height/zoom))<=1, panel_box
                find('#panel').evaluate('el=>el.scrollTop=el.scrollHeight')
                box=find('#close').bounding_box()
                assert box['y']>=0,(width,height,zoom,box)
                assert box['y']+box['height']<=round(height/zoom)
                assert find('#close').evaluate('(el)=>{const r=el.getBoundingClientRect();return el.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el}')
            if width/zoom>740:
                assert find('#topics').is_visible() and find('#feed').is_visible()
            assert find('#send').is_visible()
            find('#close').click()
            assert find('#panel').is_hidden()
            find('#open').click()
        page.keyboard.press("Escape")
        assert find('#panel').is_hidden()
        assert page.evaluate('document.documentElement.style.overflow') != 'hidden'
        # The Dashboard entry renders a regular section; floating button
        # expands the same component, and closing returns to that section.
        page.set_viewport_size(dict(width=1280 if admin else 360,height=680))
        assert not find('#mobileNavMenu #empireSquareLink').count()
        quiz=dict(id=42,prompt='Which factory level has the highest maintenance cost?',category='Factories',seconds=43200,ap=2,emp=5,options=['Level 1','Level 2','Level 3','Level 4'],submitters=['alice','carol'])
        find('#empireSquareLink').click()
        find('#square-embedded mde-square').wait_for()
        assert find('#panel').evaluate('p=>p.open&&!p.matches(":modal")&&p.hasAttribute("data-inline")')
        assert find('#panel').bounding_box()['height'] >= (880 if admin else 780)
        find('#academy-live').wait_for()
        assert find('#academy-full-question').inner_text()==quiz['prompt']
        assert find('#academy-content').is_visible()
        assert find('#board').bounding_box()['height'] >= (400 if admin else 320)
        assert find('#panel header').evaluate('el=>el.getBoundingClientRect().height') <= (54 if admin else 80)
        find('.topic').first.wait_for(state='attached')
        assert find('.topic').first.evaluate('el=>parseFloat(getComputedStyle(el).paddingTop)')<=8
        assert find('#empireSquareLink').get_attribute('aria-expanded')=='true'
        assert find('#open').is_visible()
        assert page.evaluate('document.documentElement.style.overflow')!='hidden'
        assert find('[data-tab-panel="overview"]').is_hidden()
        # A long-lived question no longer consumes the modal conversation area.
        find('#open').click()
        assert find('#panel').evaluate('p=>p.matches(":modal")')
        assert find('#academy-content').is_hidden()
        assert find('#academy-question').is_visible()
        assert find('#academy-toggle').get_attribute('aria-expanded')=='false'
        collapsed=find('#board').bounding_box()['height']
        assert collapsed>=440, collapsed
        find('#academy-toggle').click()
        assert find('#academy-content').is_visible()
        assert find('#academy-options button').count()==4
        assert find('#academy-submitters').inner_text().endswith('@alice, @carol')
        expanded=find('#board').bounding_box()['height']
        assert collapsed>expanded+50, (collapsed,expanded)
        find('#academy-toggle').click()
        assert find('#academy-content').is_hidden()
        assert find('#board').bounding_box()['height']>=collapsed-1
        # Polling the active 12h quiz cannot reopen the collapsed card.
        page.evaluate('window.pollSquare()')
        assert find('#academy-content').is_hidden()
        assert find('#close').is_visible()
        find('#close').click()
        assert find('#academy-content').is_visible()
        assert find('#panel').evaluate('p=>p.open&&!p.matches(":modal")')
        find('#updates').click()
        find('#open').click()
        assert find('#panel').evaluate('p=>p.matches(":modal")')
        assert find('#updates').get_attribute('aria-current')=='true'
        assert find('#open').is_hidden()
        assert page.evaluate('document.documentElement.style.overflow')=='hidden'
        find('#close').click()
        assert find('#panel').evaluate('p=>p.open&&!p.matches(":modal")')
        assert find('#updates').get_attribute('aria-current')=='true'
        assert find('#open').is_visible()
        assert page.evaluate('document.documentElement.style.overflow')!='hidden'
        find('#overview-tab').click()
        assert find('#panel').is_hidden()
        assert find('#open').is_visible()
        assert find('#empireSquareLink').get_attribute('aria-expanded')=='false'
        assert find('mde-square').count()==1
        find('#open').click()
        assert find('#panel').evaluate('p=>p.matches(":modal")')
        find('#close').click()
        assert find('#panel').is_hidden()
        assert not errors, errors
        print(user,'passed')
        page.close()
    browser.close()
