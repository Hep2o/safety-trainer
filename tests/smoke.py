#!/usr/bin/env python3
"""Browser test for the whole app. Needs Python Playwright and Chrome.

    python3 tests/smoke.py            # serves the repo on port 8767, tests, prints ERRORS: [] 0 when clean

Visits every term, theory and case, clicks every case tab, runs a case quiz with the keyboard,
checks the Back to Quiz bar, the 30 second nudges (shortened), the formula drill link, flashcards,
phone width in light and dark, reduced motion, and the quiz dock. Screenshots go to /tmp/shots.
"""
import os,subprocess,sys,time,atexit
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv=subprocess.Popen([sys.executable,"-m","http.server","8767"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(srv.kill);time.sleep(1)
CHROME=os.environ.get("CHROME","/usr/bin/google-chrome")
import sys,json
from playwright.sync_api import sync_playwright
BASE="http://localhost:8767/"
out="/tmp/shots"
import os;os.makedirs(out,exist_ok=True)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    def page(w,h,scheme="light",motion="no-preference"):
        ctx=b.new_context(viewport={"width":w,"height":h},color_scheme=scheme,reduced_motion=motion,service_workers="block")
        pg=ctx.new_page()
        pg.add_init_script("window.__t=s=>(0,eval)(s)")
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
        return pg
    pg=page(1280,860)
    pg.goto(BASE+"#home");pg.wait_for_selector(".hero",timeout=15000)
    ids=pg.evaluate("__t('Object.keys(ALL)')")
    views=["home","glossary","cases","theory","tools","drill","timeline","progress","cpd","saved","confusion"]
    for v in views:
        pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(120)
    for i,id_ in enumerate(ids):
        pg.evaluate(f"location.hash='{id_}'");pg.wait_for_timeout(15)
    print("visited",len(ids),"records")
    # case tabs on every case
    cases=[x for x in ids if x.startswith("case-")]
    for c in cases:
        pg.evaluate(f"location.hash='{c}'");pg.wait_for_timeout(20)
        for t in range(4):
            pg.click(f".ftabs [data-ctab='{t}']");
            vis=pg.evaluate("[...document.querySelectorAll('.cpanel')].filter(x=>!x.hidden).length")
            assert vis==1,(c,t,vis)
        pg.click("[data-cexp]");assert pg.evaluate("[...document.querySelectorAll('.cpanel')].filter(x=>!x.hidden).length")==4
        pg.click("[data-cexp]")
    print("case tabs ok on",len(cases))
    pg.evaluate("location.hash='case-nimrod-xv230'");pg.wait_for_timeout(300)
    pg.screenshot(path=out+"/case-desktop.png",full_page=False)
    pg.click(".ftabs [data-ctab='1']");pg.wait_for_timeout(100);pg.screenshot(path=out+"/case-tab2.png")
    # case quiz and return
    pg.click(".chead .hbtns .go");pg.wait_for_timeout(200)
    lab=pg.inner_text(".qcard .kick");print("quiz label:",lab)
    pg.keyboard.press("1");pg.wait_for_timeout(100)
    print("verdict:",pg.inner_text(".verdict"));pg.screenshot(path=out+"/quiz-answered.png")
    pills=pg.eval_on_selector_all(".actrow .apill","e=>e.map(x=>x.textContent)");print("pills",pills)
    pg.keyboard.press("Enter");pg.wait_for_timeout(100);print("after enter:",pg.inner_text(".qcard .kick"))
    pg.keyboard.press("c");pg.wait_for_timeout(200);print("after C hash:",pg.evaluate("location.hash"),"retbar:",pg.inner_text("#retbar"))
    pg.screenshot(path=out+"/retbar.png")
    pg.click("#retbar a");pg.wait_for_timeout(200);print("back:",pg.evaluate("location.hash"),pg.inner_text(".qcard .kick"))
    # finish quiz
    for _ in range(45):
        if not pg.query_selector(".opts [data-m]"):break
        pg.keyboard.press("2");pg.wait_for_timeout(30);pg.keyboard.press("Enter");pg.wait_for_timeout(30)
    print("results return:",pg.eval_on_selector_all(".btn.go","e=>e.map(x=>x.textContent)"))
    pg.screenshot(path=out+"/results.png")
    # nudge with shortened timer
    pg.evaluate("location.hash='term-alarp'");pg.wait_for_timeout(200)
    pg.evaluate("__t('NG.ms=1500')");pg.wait_for_timeout(2600)
    print("term nudge:",pg.evaluate("!!document.querySelector('.nudge-active')"),pg.evaluate("document.querySelector('.nudge-active')?.textContent"))
    pg.screenshot(path=out+"/term-nudge.png")
    pg.hover(".nudge-active");pg.wait_for_timeout(100);print("stopped on hover:",not pg.evaluate("!!document.querySelector('.nudge-active')"))
    pg.evaluate("location.hash='case-piper-alpha'");pg.wait_for_timeout(200);pg.evaluate("__t('NG.ms=1500')");pg.wait_for_timeout(2600)
    print("case nudge:",pg.evaluate("document.querySelector('.nudge-active')?.className"))
    pg.screenshot(path=out+"/case-nudge.png")
    pg.click(".ndis");print("dismissed:",not pg.evaluate("!!document.querySelector('.nudge-active')"))
    pg.evaluate("__t(`startQuiz(()=>true,'Mixed round')`)");pg.wait_for_timeout(200);pg.evaluate("__t('NG.ms=1500')");pg.wait_for_timeout(2600)
    print("quiz hint:",pg.evaluate("!!document.querySelector('#main .refr .chip.nudge-active')"))
    pg.screenshot(path=out+"/quiz-hint.png")
    # practice lab: answer every exercise correctly and expect full marks
    pg.evaluate("location.hash='drill'");pg.wait_for_timeout(150);pg.evaluate("__t(`mode='lab';draw()`)")
    labs=pg.evaluate("__t('LABS.map(l=>[l.id,l.items.length,l.kind])')");bad=[]
    for lid,n,kd in labs:
        for i in range(n):
            pg.evaluate(f"__t(`labNew('{lid}',{i});draw()`)")
            for sel in pg.query_selector_all("[data-labsel]"):
                j=sel.get_attribute("data-labsel")
                if kd=="sort": val=pg.evaluate(f"__t(`labItem().rows[{j}][1]`)")
                else: val="0"
                sel.select_option(val)
            pg.click("[data-labchk]")
            if pg.evaluate("__t('LB.score')")!=pg.evaluate("__t('labCount()')"): bad.append((lid,i))
    print("lab exercises full marks:",sum(n for _,n,_ in labs)-len(bad),"of",sum(n for _,n,_ in labs),bad)
    pg.evaluate(f"__t(`labNew('bowtie',0);draw()`)");pg.screenshot(path=out+"/lab-bowtie.png")
    nav=pg.eval_on_selector_all("#nav a","e=>e.map(x=>x.textContent)");print("tabs:",nav)
    # formula drill button
    pg.evaluate("location.hash='term-mtbf'");pg.wait_for_timeout(200)
    fb=pg.query_selector("[data-drill]");print("formula button:",fb and fb.inner_text())
    if fb: fb.click();pg.wait_for_timeout(200);print("drill mode:",pg.evaluate("__t(`mode+' '+CT`)"))
    for v in ["home","glossary","drill","tools"]:
        pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(250);pg.screenshot(path=f"{out}/{v}-desktop.png")
    # flashcards space
    pg.evaluate("location.hash='drill'");pg.wait_for_timeout(150);pg.evaluate("__t(`mode='flash';fc=null;draw()`)");pg.keyboard.press("Space");pg.wait_for_timeout(100);print("flash flipped:",pg.evaluate("__t('shown')"))
    # study tracks: every tab renders, filters work, practice opens, sector quiz and lab links work
    pg.evaluate("location.hash='tracks'");pg.wait_for_timeout(250)
    print("tracks nav on:",pg.inner_text("#nav a.on"))
    for tab in ["ethics","sectors","hf","ram","life","mgmt"]:
        pg.click(f"[data-trtab='{tab}']");pg.wait_for_timeout(120)
        f=pg.query_selector("[data-trf][data-v]:not([data-v=''])")
        if f: f.click();pg.wait_for_timeout(120)
        n=pg.evaluate("document.querySelectorAll('#main .tile,#main .trm tbody tr,#main .grid2 .card,#main .stack tbody tr').length")
        if not n: errs.append(f"tracks {tab}: nothing rendered after filter")
        pg.screenshot(path=f"{out}/tracks-{tab}.png",full_page=False);print("track",tab,"items",n)
    pg.click("[data-trtab='ethics']");pg.wait_for_timeout(100);pg.click("[data-tropen]");pg.wait_for_timeout(120);pg.click("[data-trshow]");pg.wait_for_timeout(120)
    if not pg.query_selector("#trprac .sec"): errs.append("tracks: marking guide did not open")
    pg.click("[data-trtab='mgmt']");pg.wait_for_timeout(100);pg.click(".trm [data-tropen]");pg.wait_for_timeout(120)
    if not pg.query_selector("#trbrief"): errs.append("tracks: executive brief did not open")
    pg.click("[data-trtab='sectors']");pg.wait_for_timeout(100);pg.evaluate("__t(`TRS.sec='Defence';draw()`)");pg.wait_for_timeout(100);pg.click("[data-trq]");pg.wait_for_timeout(250)
    print("sector quiz:",pg.evaluate("location.hash"),pg.evaluate("__t('QZ&&QZ.lab')"))
    pg.evaluate("location.hash='tracks'");pg.wait_for_timeout(150);pg.click("[data-labgo]");pg.wait_for_timeout(250)
    print("lab link:",pg.evaluate("location.hash"),pg.evaluate("__t('mode+\\' \\'+LB.ex')"))
    m0=page(390,844);m0.goto(BASE+"#tracks");m0.wait_for_selector("[data-trtab]");m0.click("[data-trtab='mgmt']");m0.wait_for_timeout(200)
    print("tracks phone scrollWidth",m0.evaluate("document.documentElement.scrollWidth"));m0.screenshot(path=f"{out}/tracks-phone.png")
    # dark, phone
    for scheme in ["dark","light"]:
        m=page(390,844,scheme)
        m.goto(BASE+"#case-nimrod-xv230");m.wait_for_selector(".chead",timeout=15000);m.wait_for_timeout(300)
        m.screenshot(path=f"{out}/case-phone-{scheme}.png")
        m.evaluate("location.hash='home'");m.wait_for_timeout(300);m.screenshot(path=f"{out}/home-phone-{scheme}.png")
        m.evaluate("location.hash='glossary'");m.wait_for_timeout(300);m.screenshot(path=f"{out}/glossary-phone-{scheme}.png")
        m.evaluate("__t(`startQuiz(()=>true,'Mixed round')`)");m.wait_for_timeout(300);m.click(".opts [data-m]");m.wait_for_timeout(100);m.screenshot(path=f"{out}/quiz-phone-{scheme}.png")
        sw=m.evaluate("document.documentElement.scrollWidth");print(scheme,"phone scrollWidth",sw)
    d=page(1280,860,"dark");d.goto(BASE+"#case-nimrod-xv230");d.wait_for_selector(".chead");d.wait_for_timeout(300);d.screenshot(path=out+"/case-desktop-dark.png")
    r=page(1280,860,"light","reduce");r.goto(BASE+"#term-alarp");r.wait_for_selector(".actrow");r.evaluate("__t('NG.ms=1000')");r.wait_for_timeout(2200)
    print("reduced motion anim:",r.evaluate("getComputedStyle(document.querySelector('.nudge-active')).animationName"),r.evaluate("getComputedStyle(document.querySelector('.nudge-active')).backgroundColor"))
    b.close()
print("ERRORS:",errs[:10],len(errs))

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    for w in (390,1000):
        c=b.new_context(viewport={"width":w,"height":800},service_workers="block");m=c.new_page()
        m.goto(BASE+"#case-nimrod-xv230");m.wait_for_selector(".chead");m.wait_for_timeout(300)
        print(w,"dock at top:",m.evaluate("document.querySelector('.dock').classList.contains('show')"))
        m.mouse.wheel(0,1400);m.wait_for_timeout(400)
        print(w,"dock after scroll:",m.evaluate("getComputedStyle(document.querySelector('.dock')).display"))
        m.screenshot(path=f"{out}/case-scrolled-{w}.png")
        m.evaluate("location.hash='glossary'");m.wait_for_timeout(200);m.screenshot(path=f"{out}/nav-{w}.png",clip={"x":0,"y":0,"width":w,"height":200})
    b.close()
