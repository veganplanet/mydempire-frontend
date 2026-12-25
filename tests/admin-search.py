"""Offline Chromium test using only mock admin requests."""
from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright, expect

html = (Path(__file__).resolve().parents[1] / 'admin-dashboard.html').read_text()
with sync_playwright() as browser:
    chromium = browser.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'])
    for width in [1366, 360]:
        page = chromium.new_page(viewport=dict(width=width,height=750))
        page.set_default_timeout(3000)
        gift=dict(enabled=True,day='2026-12-20',reward=2,winners=[dict(winner='alice',slot=1,claimed='01:10')])
        gift['schedule']=[dict(slot=i+1,starts=f'{i*5:02}:05',ends=f'{i*5:02}:15',state=status) for i,status in enumerate(['Claimed','Expired','Open','Upcoming','Upcoming'])]
        def mock(route):
            req=route.request
            if req.url.endswith('admin-dashboard.html'):
                return route.fulfill(content_type='text/html',body=html)
            if req.url.endswith('/admin/imperial-gifts'):
                assert req.headers.get('x-admin-key')=='mock'
                if req.method=='POST':
                    payload=req.post_data_json
                    if 'golden' in payload:
                        g=payload['golden']
                        target=gift if gift['day']==g['day'] else gift['tomorrow']
                        target['schedule']=[d for d in target['schedule'] if d['slot']!=11]
                        if not g.get('cancel'):
                            target['schedule'].append(dict(slot=11,golden=True,starts=g['time'],ends='13:00',windowMinutes=30,state='Upcoming',reward=dict(type=g['type'],amount=g['amount'],label=f"{g['amount']} {g['type']}")))
                        target['dailyDrops']=len(target['schedule'])
                    else:
                        gift.update(payload)
                return route.fulfill(json=gift)
            if '/admin/' in req.url:
                return route.fulfill(json=dict(success=True))
            return route.abort()
        page.route('**/*',mock)
        page.goto('https://mydempire.com/admin-dashboard.html')
        page.fill('#admin-key-input','mock')
        page.click('#unlock-admin-btn')
        search=page.locator('#admin-find')
        search.wait_for()
        for query in ['g','gift','square','drop','empire square','ap gift']:
            search.fill(query)
            assert page.locator('#admin-results button').filter(has_text='Imperial Gift Drop').count()==1
        search.fill('nonexistent_xyz')
        expect(page.locator('#admin-results')).to_contain_text('No matching')
        search.press('Escape')
        assert not search.input_value()
        search.fill('gift')
        search.press('ArrowDown')
        page.keyboard.press('Enter')
        expect(page.locator('#gift-winners')).to_contain_text('@alice')
        expect(page.locator('#gift-totals')).to_contain_text('2 AP awarded')
        expect(page.locator('#gift-winners li')).to_have_count(5)
        expect(page.locator('#gift-winners')).to_contain_text('20:05 – 20:15')
        gift['yesterday']=dict(day=gift['day'],dailyDrops=2,winners=gift['winners'],schedule=gift['schedule'][:2])
        gift.update(day='2026-12-21',dailyDrops=5,winners=[])
        def utc(minutes): return f'{minutes//60:02}:{minutes%60:02}'
        preview=[dict(slot=i+1,starts=utc(i*144+5),ends=utc(i*144+15),state='Upcoming') for i in range(10)]
        preview[0]['reward']=dict(type='EMP',amount=50,label='50 EMP')
        gift['tomorrow']=dict(day='2026-12-22',dailyDrops=10,schedule=preview)
        page.evaluate('refreshVisibleGifts()')
        expect(page.locator('#gift-totals')).to_contain_text('2026-12-21 UTC · 0/5')
        expect(page.locator('#gift-tomorrow-date')).to_contain_text('2026-12-22 UTC · 10 scheduled drops')
        expect(page.locator('#gift-tomorrow li')).to_have_count(10)
        expect(page.locator('#gift-tomorrow')).to_contain_text('Drop 10')
        expect(page.locator('#gift-tomorrow')).to_contain_text('50 EMP')
        expect(page.locator('#gift-winners')).not_to_contain_text('@alice')
        expect(page.locator('#gift-yesterday-date')).to_contain_text('2026-12-20 UTC · 1/2 claimed')
        expect(page.locator('#gift-yesterday')).to_contain_text('@alice · 01:10 UTC')
        expect(page.locator('#gift-yesterday')).to_contain_text('Expired')
        expect(page.locator('#gold-day option')).to_have_count(2)
        long_preview=[dict(d,ends=utc(i*144+20)) for i,d in enumerate(preview)]
        long_preview[0]['golden']=False
        gift.update(day='2026-12-22',dailyDrops=10,windowMinutes=10,schedule=preview,tomorrow=dict(day='2026-12-23',dailyDrops=10,windowMinutes=15,schedule=long_preview))
        page.evaluate('refreshVisibleGifts()')
        expect(page.locator('#gift-totals')).to_contain_text('2026-12-22 UTC · 0/10')
        expect(page.locator('#gift-winners li')).to_have_count(10)
        expect(page.locator('#gift-winners')).to_contain_text('Drop 10')
        expect(page.locator('#gift-tomorrow-date')).to_contain_text('2026-12-23 UTC')
        expect(page.locator('#gift-totals')).to_contain_text('10 min window')
        expect(page.locator('#gift-tomorrow-date')).to_contain_text('15 min window')
        expect(page.locator('#gift-tomorrow')).to_contain_text('00:05 – 00:20')
        page.select_option('#gold-day','2026-12-23')
        page.fill('#gold-time','12:30')
        page.select_option('#gold-type','EMP')
        page.fill('#gold-amount','125')
        page.click('#gold-save')
        expect(page.locator('#gift-tomorrow .golden-schedule-row')).to_have_count(1)
        expect(page.locator('#gold-status')).to_contain_text('30 min')
        expect(page.locator('#gift-tomorrow .golden-schedule-row')).to_contain_text('Gold #1')
        expect(page.locator('#gift-tomorrow .golden-schedule-row')).to_contain_text('12:30 – 13:00')
        expect(page.locator('#gift-tomorrow')).to_contain_text('125 EMP')
        expect(page.locator('#gift-tomorrow-date')).to_contain_text('11 scheduled drops')
        page.click('#gold-cancel')
        expect(page.locator('#gift-tomorrow .golden-schedule-row')).to_have_count(0)
        assert page.locator('.gift-schedules').evaluate('el=>el.scrollWidth<=el.clientWidth')
        page.click('#gift-switch')
        expect(page.locator('#gift-state')).to_have_text('Paused')
        page.click('#gift-switch')
        expect(page.locator('#gift-state')).to_contain_text('Active')
        search.fill('christmas')
        page.locator('#admin-results button').filter(has_text='Christmas Bonanza').first.click()
        assert page.locator('#christmas-2026').is_visible()
        search.fill('gift')
        page.locator('#admin-results button').filter(has_text='Imperial Gift Drop').click()
        assert page.locator('#gift-state').is_visible()
        assert search.bounding_box()['y']>=0
        assert page.locator('.admin-context').evaluate('el=>el.scrollWidth<=el.clientWidth')
        print(width,'passed')
        page.close()
    chromium.close()
