#!/usr/bin/env python3
"""Browser test for the whole app. Needs Python Playwright and Chrome.

    python3 tests/smoke.py            # serves the repo on port 8767, tests, prints ERRORS: [] 0 when clean

Visits every term, theory and case, clicks every case tab, runs a case quiz with the keyboard,
checks the Back to Quiz bar, the 30 second nudges (shortened), the formula drill link, flashcards,
phone width in light and dark, reduced motion, and the quiz dock. Screenshots go to /tmp/shots.
"""
import os,subprocess,sys,time,json
from playwright.sync_api import sync_playwright

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME=os.environ.get("CHROME","/usr/bin/google-chrome")
BASE="http://localhost:8767/"

def _check_compare_no_overlap(pg, label):
    """Verify #compare-matrix renders cleanly with zero horizontal page overflow and zero DOM cell overlap."""
    pg.wait_for_selector("#compare-matrix table.cmp-table", timeout=5000)
    res = pg.evaluate("""() => {
      const vw = window.innerWidth, sw = document.documentElement.scrollWidth;
      const tbl = document.querySelector('#compare-matrix table.cmp-table');
      const rows = tbl.querySelectorAll('tbody tr').length;
      const cells = [...tbl.querySelectorAll('th, td')].filter(el => {
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      });
      const rects = cells.map(el => {
        const r = el.getBoundingClientRect();
        return { l: r.left, t: r.top, r: r.right, b: r.bottom, txt: el.textContent.slice(0, 30) };
      });
      const overlaps = [];
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          const ow = Math.min(a.r, b.r) - Math.max(a.l, b.l);
          const oh = Math.min(a.b, b.b) - Math.max(a.t, b.t);
          if (ow > 1.5 && oh > 1.5) overlaps.push([a.txt, b.txt, ow, oh]);
        }
      }
      return { vw, sw, rows, cellCount: rects.length, overlaps, text: tbl.textContent };
    }""")
    assert res["rows"] >= 8, (label, "expected >=8 comparison rows", res["rows"])
    assert res["sw"] <= res["vw"] + 1, (label, "horizontal overflow", res["sw"], res["vw"])
    assert not res["overlaps"], (label, "DOM cell overlap detected", res["overlaps"][:5])
    assert any(st in res["text"] for st in ("[Failed]", "[Missing]", "[Weak]", "[Overwhelmed]", "[Held]")), (label, "missing bow-tie barrier states")
    print(f"compare ok ({label}): {res['rows']} rows, {res['cellCount']} cells, scrollWidth {res['sw']}/{res['vw']}, 0 overlaps")

def _check_home_no_overlap(pg, label):
    """Verify Home hero, telemetry ticker, What's New panel, launch buttons, and header have zero overflow and zero DOM overlaps."""
    pg.wait_for_selector(".telemetry-ticker", timeout=5000)
    res = pg.evaluate("""() => {
      const vw = window.innerWidth, sw = document.documentElement.scrollWidth;
      const ticker = document.querySelector('.telemetry-ticker')?.textContent || '';
      const mainTxt = document.getElementById('main')?.textContent || '';
      function groupOverlaps(selector) {
        const els = [...document.querySelectorAll(selector)].filter(el => {
          const st = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        });
        const rects = els.map(el => {
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, r: r.right, b: r.bottom, tag: el.className || el.id || el.tagName };
        });
        const ov = [];
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i], b = rects[j];
            const ow = Math.min(a.r, b.r) - Math.max(a.l, b.l);
            const oh = Math.min(a.b, b.b) - Math.max(a.t, b.t);
            if (ow > 1.5 && oh > 1.5) ov.push([a.tag, b.tag, ow, oh]);
          }
        }
        return ov;
      }
      return {
        vw, sw, ticker, mainTxt,
        secOv: groupOverlaps('#main > section, #main > .telemetry-ticker, #main > .today'),
        btnOv: groupOverlaps('.launch-deck .launch-btn'),
        hdrOv: groupOverlaps('.htools > button:not([hidden]), .htools > a:not([hidden])')
      };
    }""")
    assert res["sw"] <= res["vw"] + 1, (label, "horizontal overflow", res["sw"], res["vw"])
    assert not res["secOv"], (label, "section overlap", res["secOv"])
    assert not res["btnOv"], (label, "launch button overlap", res["btnOv"])
    assert not res["hdrOv"], (label, "header tool overlap", res["hdrOv"])
    for tok in ("53 CASE STUDIES", "788 EXAM QUESTIONS", "140 PRACTICE LABS", "100 INCOSE ASEP Qs (31 ISO 15288 PROCS)", "105 REG CHECKS (115 DSA REGS)", "ZERO TIER-? CITATIONS"):
        assert tok in res["ticker"], (label, f"missing '{tok}' in telemetry ticker")
    assert "v6.5.0 (31 Dec 2026)" in res["mainTxt"], (label, "missing v6.5.0 (31 Dec 2026) on start screen")
    print(f"home ok ({label}): scrollWidth {res['sw']}/{res['vw']}, 0 overlaps")

def test_smoke():
    srv=subprocess.Popen([sys.executable,"-m","http.server","8767"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    time.sleep(1)
    out="/tmp/shots"
    os.makedirs(out,exist_ok=True)
    errs=[]
    try:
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

            # Helper to verify centered modal geometry, 2-col 44px buttons, and zero clipping/overlap
            def _check_modal(p_obj, label):
                info=p_obj.evaluate("""()=>{
                    const ov=document.getElementById('start-modal');
                    const dlg=document.getElementById('start-modal-dlg');
                    const cs=getComputedStyle(ov);
                    const r=dlg.getBoundingClientRect();
                    const btns=[...dlg.querySelectorAll('.smodal-btn')].map(b=>{
                        const br=b.getBoundingClientRect();
                        return {t:b.textContent.trim(),l:br.left,r:br.right,top:br.top,bot:br.bottom,h:br.height,w:br.width};
                    });
                    const overlaps=[];
                    for(let i=0;i<btns.length;i++){
                        for(let j=i+1;j<btns.length;j++){
                            const a=btns[i],b=btns[j];
                            if(a.l<b.r-1&&a.r>b.l+1&&a.top<b.bot-1&&a.bot>b.top+1)overlaps.push([a.t,b.t]);
                        }
                    }
                    const cols=new Set(btns.map(b=>Math.round(b.l/10))).size;
                    return {
                        hidden:ov.hidden,pos:cs.position,disp:cs.display,z:cs.zIndex,
                        iw:window.innerWidth,sw:document.documentElement.scrollWidth,
                        left:r.left,right:r.right,width:r.width,height:r.height,
                        title:(document.getElementById('smodal-title')||{}).textContent||'',
                        ticker:(dlg.querySelector('.smodal-ticker')||{}).textContent||'',
                        note:!!dlg.querySelector('.smodal-note'),
                        btns,cols,overlaps
                    };
                }""")
                assert not info["hidden"] and info["pos"]=="fixed" and info["disp"]=="grid" and info["z"]=="1000", f"{label}: modal overlay CSS wrong: {info}"
                assert info["left"]>=10 and info["right"]<=info["iw"]-10 and info["width"]<=541, f"{label}: modal clipped or too wide: {info}"
                assert abs((info["left"]+(info["iw"]-info["right"]))/2 - info["left"])<=3, f"{label}: modal not centered: {info}"
                assert info["sw"]<=info["iw"]+1, f"{label}: horizontal overflow {info['sw']}/{info['iw']}"
                assert "SAFETY_TRAINER // v6.5.0 (31 Dec 2026)" in info["title"], f"{label}: bad title {info['title']}"
                assert "53 CASE STUDIES" in info["ticker"] and "100 INCOSE ASEP Qs (31 ISO 15288 PROCS)" in info["ticker"] and "105 REG CHECKS (115 DSA REGS)" in info["ticker"], f"{label}: bad ticker {info['ticker']}"
                assert info["note"] and len(info["btns"])==12 and info["cols"]==2 and not info["overlaps"], f"{label}: modal grid/buttons bad: {info}"
                for bt in info["btns"]:
                    assert bt["h"]>=43.5 and bt["l"]>=info["left"]-1 and bt["r"]<=info["right"]+1, f"{label}: modal button clipped or <44px: {bt}"

            # v6.5.0: Auto-open centered start modal, Clean vs Disco Mode toggle (st_ui_mode), telemetry ticker, What's New launchpad
            assert pg.evaluate("document.documentElement.dataset.uiMode")=="clean"
            assert "v6.5.0" in pg.inner_text(".brand")
            _check_modal(pg, "modal-clean-desktop")
            pg.screenshot(path=out+"/modal-clean-desktop.png",full_page=False)
            # Toggle Disco Mode directly inside modal (modal stays open & updates)
            pg.click("#smodal-mode-btn");pg.wait_for_timeout(150)
            assert pg.evaluate("localStorage.getItem('st_ui_mode')")=="disco"
            assert pg.evaluate("document.documentElement.classList.contains('disco-mode')")
            assert not pg.evaluate("document.getElementById('start-modal').hidden")
            assert "[ DISCO ]" in pg.inner_text("#smodal-mode-btn")
            _check_modal(pg, "modal-disco-desktop")
            pg.screenshot(path=out+"/modal-disco-desktop.png",full_page=False)
            # Escape closes modal
            pg.keyboard.press("Escape");pg.wait_for_timeout(100)
            assert pg.evaluate("document.getElementById('start-modal').hidden")
            _check_home_no_overlap(pg, "home-disco-desktop")
            pg.screenshot(path=out+"/home-disco-desktop.png",full_page=True)
            # Reopen via [ MENU ], close via dark backdrop click
            pg.click("#menu-btn");pg.wait_for_timeout(120)
            assert not pg.evaluate("document.getElementById('start-modal').hidden")
            pg.mouse.click(16,16);pg.wait_for_timeout(100)
            assert pg.evaluate("document.getElementById('start-modal').hidden")
            # Reopen via [ MENU ], enable "Don't show on startup", verify reload respects localStorage + Disco persists
            pg.click("#menu-btn");pg.wait_for_timeout(100)
            pg.check("#smodal-nostart");pg.wait_for_timeout(80)
            assert pg.evaluate("localStorage.getItem('st_hide_start_modal')")=="1"
            pg.reload();pg.wait_for_selector(".hero",timeout=15000)
            assert pg.evaluate("document.getElementById('start-modal').hidden"), "Modal should stay hidden on startup when st_hide_start_modal=1"
            assert pg.evaluate("document.documentElement.classList.contains('disco-mode')"), "Disco mode did not persist across reload"
            # Reopen via [ MENU ] and test quick-launch buttons close modal automatically (including INCOSE ASEP & DLSR v3.0 shortcuts)
            pg.click("#menu-btn");pg.wait_for_timeout(100)
            pg.click("#start-modal [data-go-incose='home']");pg.wait_for_timeout(150)
            assert pg.evaluate("document.getElementById('start-modal').hidden")
            assert pg.evaluate("location.hash")=="#drill" and pg.evaluate("__t('mode')")=="incose" and pg.evaluate("__t('INC_STATE.tab')")=="home"
            pg.click("#menu-btn");pg.wait_for_timeout(100)
            pg.click("#start-modal [data-go-regs='regs_dlsr_2026']");pg.wait_for_timeout(150)
            assert pg.evaluate("document.getElementById('start-modal').hidden")
            assert pg.evaluate("location.hash")=="#regs" and pg.evaluate("__t('REG_STATE.packId')")=="regs_dlsr_2026"
            pg.click("#menu-btn");pg.wait_for_timeout(100)
            pg.click("#start-modal [data-go-track='ethics'][data-go-e='E5']");pg.wait_for_timeout(150)
            assert pg.evaluate("document.getElementById('start-modal').hidden")
            assert pg.evaluate("location.hash")=="#tracks" and pg.evaluate("__t('TRS.tab')")=="ethics" and pg.evaluate("__t('TRS.e')")=="E5"
            pg.click("#menu-btn");pg.wait_for_timeout(100)
            pg.click("#start-modal [data-labgo='area-14-bowtie-sandbox']");pg.wait_for_timeout(150)
            assert pg.evaluate("document.getElementById('start-modal').hidden")
            assert pg.evaluate("location.hash")=="#tools" and pg.evaluate("__t('TLS.tab')")=="lab" and pg.evaluate("__t('LB.ex')")=="area-14-bowtie-sandbox"
            assert not pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"labs\"]').open"), "Labs accordion should auto-collapse after loading Area 14"
            assert "Lab: Bow-tie barrier sandbox" in pg.inner_text("details.nav-accordion[data-acc='labs'] summary")
            # Switch back to Clean Mode and verify all What's New quick-launch buttons on Home
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(120)
            pg.click("#ui-mode-btn");pg.wait_for_timeout(100)
            assert pg.evaluate("localStorage.getItem('st_ui_mode')")=="clean"
            assert not pg.evaluate("document.documentElement.classList.contains('disco-mode')")
            _check_home_no_overlap(pg, "home-clean-desktop")
            pg.screenshot(path=out+"/home-clean-desktop.png",full_page=True)
            pg.click("#whats-new [data-go-incose='home']");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#drill" and pg.evaluate("__t('mode')")=="incose"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-go-regs='regs_dlsr_2026']");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#regs" and pg.evaluate("__t('REG_STATE.packId')")=="regs_dlsr_2026"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-go-regs='regs_dmr_2027']");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#regs" and pg.evaluate("__t('REG_STATE.packId')")=="regs_dmr_2027"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-go-track='ethics'][data-go-e='E5']");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#tracks" and pg.evaluate("__t('TRS.e')")=="E5"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-go-track='ram']");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#tracks" and pg.evaluate("__t('TRS.tab')")=="ram"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-labgo='area-14-bowtie-sandbox']");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#tools" and pg.evaluate("__t('TLS.tab')")=="lab" and pg.evaluate("__t('LB.ex')")=="area-14-bowtie-sandbox"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-go-compare]");pg.wait_for_timeout(150)
            assert pg.evaluate("location.hash")=="#compare" and pg.query_selector("#compare-matrix table.cmp-table") is not None
            assert pg.query_selector("#nav a[href='#tools'].on") is not None, "#compare should highlight Tools tab"
            pg.click("[data-cmp-clear]");pg.wait_for_timeout(80)
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            pg.click("#whats-new [data-weak]");pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#drill" and pg.evaluate("__t('QZ && QZ.lab')")=="Review Weak Areas"
            pg.evaluate("location.hash='home'");pg.wait_for_timeout(100)
            print("v6.5.0 Centered Start Modal, Clean/Disco Mode, telemetry ticker & What's New launchpad ok")

            ids=pg.evaluate("__t('Object.keys(ALL)')")
            views=["home","glossary","cases","theory","timeline","tracks","tools","compare","drill","progress","cpd","saved","confusion"]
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
                    pg.click(f".ftabs [data-ctab='{t}']")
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
            # Practice Lab under Labs (#tools, TLS.tab='lab'): verify 14 areas / 140 exercises & full marks
            pg.evaluate("__t(`navigateTo('tools',null,{labId:'chain',labIdx:0})`)");pg.wait_for_timeout(150)
            labs=pg.evaluate("__t('LABS.map(l=>[l.id,l.items.length,l.kind])')");bad=[]
            assert len(labs)>=14, f"expected >=14 lab areas, got {len(labs)}"
            assert ["area-14-bowtie-sandbox",10,"fields"] in labs, f"Area 14 missing or wrong count: {labs}"
            assert sum(n for _,n,_ in labs)>=140, f"expected >=140 exercises, got {sum(n for _,n,_ in labs)}"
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
            assert not bad, f"lab exercises did not score full marks: {bad}"
            pg.evaluate("__t(`navigateTo('tools',null,{labId:'area-14-bowtie-sandbox',labIdx:0})`)");pg.wait_for_timeout(120)
            pg.screenshot(path=out+"/lab-area14.png")

            # Return-to-Test State Preservation (Desktop): Lab -> Case/Term -> Return without losing partial selections
            sels=pg.query_selector_all("[data-labsel]")
            assert len(sels)>=2
            sels[0].select_option("0");sels[1].select_option("0");pg.wait_for_timeout(60)
            pg.click(".lab-refs a.apill");pg.wait_for_timeout(150)
            assert pg.evaluate("location.hash")!="#tools" and pg.query_selector("#retbar.on a[data-return-test='lab']") is not None, "Missing sticky return bar after jumping from Lab"
            ret_txt=pg.inner_text("#retbar")
            assert "Return to Bow-tie barrier sandbox (Case 1/10)" in ret_txt, f"Unexpected lab return bar text: {ret_txt}"
            pg.click("#retbar a[data-return-test='lab']");pg.wait_for_timeout(150)
            assert pg.evaluate("location.hash")=="#tools" and pg.evaluate("__t('TLS.tab')")=="lab" and pg.evaluate("__t('LB.ex')")=="area-14-bowtie-sandbox" and pg.evaluate("__t('LB.i')")==0
            assert pg.evaluate("__t('LB.sel[0]===0 && LB.sel[1]===0')"), "Lab partial answers were lost on return!"
            print("Desktop Lab -> Case/Term -> Return-to-Lab state preservation ok")

            # Verify Quiz tab has 7 drill modes (6 Safety modes + INCOSE ASEP, no duplicate Practice Lab) inside nav-accordion
            pg.click("#nav a[href='#drill']");pg.wait_for_timeout(120)
            assert pg.evaluate("document.querySelectorAll('details.nav-accordion[data-acc=\"quiz\"] [data-mode]').length")==7
            assert pg.query_selector("details.nav-accordion[data-acc='quiz'] [data-mode='lab']") is None, "Duplicate Practice Lab mode still in Quiz tab!"
            pg.click("details.nav-accordion[data-acc='quiz'] summary");pg.wait_for_timeout(80)
            assert pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"quiz\"]').open")
            pg.click("[data-mode='calc']");pg.wait_for_timeout(120)
            assert not pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"quiz\"]').open"), "Quiz mode accordion did not auto-collapse"
            assert "Mode: Calculations" in pg.inner_text("details.nav-accordion[data-acc='quiz'] summary")

            # INCOSE ASEP / CSEP Master (inside Quiz & Exam #drill, mode='incose')
            pg.click("details.nav-accordion[data-acc='quiz'] summary");pg.wait_for_timeout(80)
            pg.click("[data-mode='incose']");pg.wait_for_selector(".inc-dash",timeout=10000);pg.wait_for_timeout(120)
            assert "Mode: INCOSE ASEP" in pg.inner_text("details.nav-accordion[data-acc='quiz'] summary")
            assert pg.evaluate("__t('INCOSE_DATA.processes.length')")==31 and pg.evaluate("__t('INCOSE_DATA.questions.length')")==100
            assert pg.evaluate("__t('INCOSE_DATA.flashcards.length')")==50 and pg.evaluate("__t('INCOSE_DATA.acronyms.length')")>=60
            assert pg.evaluate("document.documentElement.scrollWidth")<=1281
            pg.screenshot(path=out+"/incose-dash-desktop.png",full_page=False)
            # 1) Daily 10 Practice + Handbook citation + localStorage tracking
            pg.click("[data-inc-start='daily10']");pg.wait_for_selector(".inc-qcard",timeout=5000);pg.wait_for_timeout(100)
            assert pg.evaluate("__t('INC_STATE.session.items.length')")==10
            inc_ok=pg.evaluate("__t('INC_STATE.session.items[0].q.correctAnswer')")
            pg.click(f"[data-inc-pick='{inc_ok}']");pg.wait_for_timeout(100)
            assert "CORRECT" in pg.inner_text(".verdict.ok")
            # 2) Full 100-Q / 100-Min Mock Exam + Pause/Resume + Flag + Navigator Palette + Unanswered Warning + Submit Breakdown
            pg.click("[data-inc-tab='home']");pg.wait_for_timeout(80)
            pg.click("[data-inc-start='mock']");pg.wait_for_selector(".inc-qcard",timeout=5000);pg.wait_for_timeout(100)
            assert pg.evaluate("__t('INC_STATE.session.items.length')")==100 and pg.evaluate("__t('INC_STATE.session.limitSec')")==6000
            pg.click("[data-inc-pick='0']");pg.wait_for_timeout(60)
            pg.click("[data-inc-flag]");pg.wait_for_timeout(60)
            assert pg.evaluate("__t('!!INC_STATE.session.flags[0]')")
            pg.click("[data-inc-pause]");pg.wait_for_timeout(60)
            assert pg.query_selector(".inc-paused") is not None
            pg.click("[data-inc-pause]");pg.wait_for_timeout(60)
            pg.click("[data-inc-palette]");pg.wait_for_timeout(80)
            assert pg.evaluate("document.querySelectorAll('.inc-pal-btn').length")==100
            pg.screenshot(path=out+"/incose-exam-desktop.png",full_page=False)
            pg.click("[data-inc-jump='9']");pg.wait_for_timeout(80)
            assert pg.evaluate("__t('INC_STATE.session.idx')")==9
            pg.click("[data-inc-submit='1']");pg.wait_for_timeout(80)
            assert pg.query_selector(".inc-warn") is not None, "Expected unanswered confirmation warning"
            pg.click("[data-inc-submit='force']");pg.wait_for_selector(".inc-results",timeout=5000);pg.wait_for_timeout(100)
            assert "Domain-by-Domain Diagnostic" in pg.inner_text(".inc-results")
            # 3) 31-Process ISO 15288 IPO Explorer + Search + Upstream/Downstream navigation
            pg.click("[data-inc-tab='processes']");pg.wait_for_selector(".inc-proc-card",timeout=5000);pg.wait_for_timeout(100)
            assert pg.evaluate("document.querySelectorAll('.inc-proc-card').length")==31
            pg.click("[data-inc-proc='verification']");pg.wait_for_selector("#inc-proc-detail",timeout=5000);pg.wait_for_timeout(100)
            assert "EXAM TRAP ALERT" in pg.inner_text("#inc-proc-detail")
            pg.screenshot(path=out+"/incose-ipo-desktop.png",full_page=False)
            pg.click("#inc-proc-detail [data-inc-proc='validation']");pg.wait_for_timeout(100)
            assert "Validation Process" in pg.inner_text("#inc-proc-detail")
            pg.fill("#inc-proc-q","SEMP");pg.wait_for_timeout(80)
            assert pg.evaluate("document.querySelectorAll('.inc-proc-card').length")>=1
            # 4) SM-2 Spaced Repetition Flashcards
            pg.click("[data-inc-tab='flashcards']");pg.wait_for_selector(".inc-flash",timeout=5000);pg.wait_for_timeout(100)
            due_before=pg.evaluate("__t('IncoseAsep.dueFlashcards(\"All\").length')")
            pg.click("[data-inc-flip]");pg.wait_for_timeout(80)
            assert pg.evaluate("document.querySelectorAll('[data-inc-sm2]').length")==4
            pg.click("[data-inc-sm2='good']");pg.wait_for_timeout(80)
            due_after=pg.evaluate("__t('IncoseAsep.dueFlashcards(\"All\").length')")
            assert due_after==due_before-1, f"SM-2 Good rating did not reschedule card: {due_before} -> {due_after}"
            # 5) 65 SE Acronyms live search + bookmark
            pg.click("[data-inc-tab='acronyms']");pg.wait_for_selector(".inc-acr-card",timeout=5000);pg.wait_for_timeout(100)
            assert pg.evaluate("document.querySelectorAll('.inc-acr-card').length")>=60
            pg.fill("#inc-acr-q","MOE");pg.wait_for_timeout(80)
            assert "Measure of Effectiveness" in pg.inner_text(".inc-acr-grid")
            pg.click("[data-inc-tab='home']");pg.wait_for_timeout(80)
            pg.click("[data-inc-reset]");pg.wait_for_timeout(80)
            assert pg.evaluate("localStorage.getItem('st_incose_v1')") is None
            print("Desktop INCOSE ASEP (100-Q Mock Exam, 31-Process IPO Explorer, 50 SM-2 Flashcards, 65 SE Acronyms) ok")

            # Phase 2: RevisionStore (st_weak_mcqs, st_weak_labs, st_flagged_cases), Review Weak Areas, Flag for Review, Reset Progress
            pg.click("#reset-progress");pg.wait_for_timeout(100)
            assert pg.evaluate("localStorage.getItem('st_weak_mcqs')") is None
            assert pg.evaluate("localStorage.getItem('st_weak_labs')") is None
            assert pg.evaluate("localStorage.getItem('st_flagged_cases')") is None
            # Miss one MCQ and verify st_weak_mcqs
            pg.evaluate("__t(`startQuiz(()=>true,'Weak test')`)");pg.wait_for_timeout(150)
            wrong_btn=pg.query_selector(".opts button[data-m]:not([data-m='0'])")
            assert wrong_btn is not None
            wrong_btn.click();pg.wait_for_timeout(100)
            weak_mcqs=pg.evaluate("JSON.parse(localStorage.getItem('st_weak_mcqs')||'[]')")
            assert len(weak_mcqs)==1, f"expected 1 weak mcq, got {weak_mcqs}"
            # Miss one lab row in Area 14 and verify st_weak_labs
            pg.evaluate("__t(`navigateTo('tools',null,{labId:'area-14-bowtie-sandbox',labIdx:0})`)");pg.wait_for_timeout(120)
            for idx_s, sel in enumerate(pg.query_selector_all("[data-labsel]")):
                sel.select_option("1" if idx_s==0 else "0")
            pg.click("[data-labchk]");pg.wait_for_timeout(100)
            weak_labs=pg.evaluate("JSON.parse(localStorage.getItem('st_weak_labs')||'[]')")
            assert "area-14-bowtie-sandbox:0:0" in weak_labs, f"expected missed Area 14 row in st_weak_labs, got {weak_labs}"
            # Flag a case card on Cases view and test Flagged filter inside Filters & Compare accordion
            pg.click("#nav a[href='#cases']");pg.wait_for_timeout(150)
            pg.click("[data-flag-case='case-piper-alpha']");pg.wait_for_timeout(100)
            flagged=pg.evaluate("JSON.parse(localStorage.getItem('st_flagged_cases')||'[]')")
            assert "case-piper-alpha" in flagged, f"expected case-piper-alpha in st_flagged_cases, got {flagged}"
            pg.click("details.nav-accordion[data-acc='cases'] summary");pg.wait_for_timeout(80)
            pg.click("[data-clf-flagged]");pg.wait_for_timeout(100)
            assert pg.evaluate("document.querySelectorAll('.case-card').length")==1
            pg.click("[data-clf-flagged]");pg.wait_for_timeout(100)
            # Review Weak Areas quiz filter
            pg.evaluate("__t(`QZ=null;navigateTo('drill',null,{mode:'quiz'})`)");pg.wait_for_timeout(120)
            pg.click("[data-weak]");pg.wait_for_timeout(150)
            assert pg.evaluate("__t('QZ && QZ.lab')")=="Review Weak Areas"
            assert pg.evaluate("__t('QZ.l.length')")>=1
            # Reset Progress clears all RevisionStore keys
            pg.click("#reset-progress");pg.wait_for_timeout(100)
            assert pg.evaluate("localStorage.getItem('st_weak_mcqs')") is None
            assert pg.evaluate("localStorage.getItem('st_weak_labs')") is None
            assert pg.evaluate("localStorage.getItem('st_flagged_cases')") is None
            print("RevisionStore & Reset Progress ok")

            # Dedicated Compare Cases page wired under Labs accordion; verify #cases and #tracks stay clean (no inline .cmp-bar)
            pg.click("#nav a[href='#cases']");pg.wait_for_timeout(150)
            assert pg.query_selector(".cmp-bar") is None, "Compare bar should no longer clutter top of #cases"
            pg.click("#nav a[href='#tracks']");pg.wait_for_timeout(150)
            assert pg.query_selector(".cmp-bar") is None, "Compare bar should no longer clutter top of #tracks"
            assert pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"study\"]').getBoundingClientRect().bottom <= document.querySelector('#main h1').getBoundingClientRect().top + 2")
            pg.click("#nav a[href='#timeline']");pg.wait_for_timeout(150)
            assert pg.query_selector("#nav a[href='#timeline'].on") is not None, "Timeline tab should be highlighted on #timeline"
            pg.click("#nav a[href='#tools']");pg.wait_for_timeout(150)
            assert pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"labs\"]').getBoundingClientRect().bottom <= document.querySelector('#main h1').getBoundingClientRect().top + 2")
            # Verify 3 grouped Practice Lab categories inside Labs accordion
            pg.click("details.nav-accordion[data-acc='labs'] summary");pg.wait_for_timeout(80)
            grp_hdrs=pg.eval_on_selector_all(".lab-group-h","els=>els.map(e=>e.textContent.trim())")
            assert any("Core Methods" in g for g in grp_hdrs) and any("Ethics & Human Factors" in g for g in grp_hdrs) and any("RAM & Bow-Tie" in g for g in grp_hdrs), f"Missing lab groups: {grp_hdrs}"
            pg.click("[data-tltab='compare']");pg.wait_for_timeout(150)
            assert pg.evaluate("location.hash")=="#compare"
            assert not pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"labs\"]').open")
            assert pg.query_selector("#nav a[href='#tools'].on") is not None and "Labs: Compare cases" in pg.inner_text("details.nav-accordion[data-acc='labs'] summary")
            pg.click("[data-cmp-preset='case-piper-alpha,case-buncefield']");pg.wait_for_timeout(150)
            _check_compare_no_overlap(pg, "compare-2-desktop")
            pg.click("[data-cmp-preset='case-challenger,case-columbia,case-titan']");pg.wait_for_timeout(150)
            _check_compare_no_overlap(pg, "compare-3-desktop")
            pg.screenshot(path=out+"/compare-cases-desktop.png")
            pg.click("[data-cmp-clear]");pg.wait_for_timeout(100)

            nav=pg.eval_on_selector_all("#nav a","e=>e.map(x=>x.textContent)");print("tabs:",nav)
            # formula drill button
            pg.evaluate("location.hash='term-mtbf'");pg.wait_for_timeout(200)
            fb=pg.query_selector("[data-drill]");print("formula button:",fb and fb.inner_text())
            if fb: fb.click();pg.wait_for_timeout(200);print("drill mode:",pg.evaluate("__t(`mode+' '+CT`)"))
            for v in ["home","glossary","drill","tools"]:
                pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(250);pg.screenshot(path=f"{out}/{v}-desktop.png")
            # flashcards space
            pg.evaluate("__t(`navigateTo('drill',null,{mode:'flash'})`)");pg.wait_for_timeout(150);pg.keyboard.press("Space");pg.wait_for_timeout(100);print("flash flipped:",pg.evaluate("__t('shown')"))
            # study tracks: every tab renders via Study accordion (auto-collapses on selection), filters work, practice opens, print revision sheet works, sector quiz and lab links work
            pg.click("#nav a[href='#tracks']");pg.wait_for_timeout(200)
            print("tracks nav on:",pg.inner_text("#nav a.on"))
            for tab in ["ethics","sectors","hf","ram","life","mgmt"]:
                pg.click("details.nav-accordion[data-acc='study'] summary");pg.wait_for_timeout(60)
                pg.click(f"[data-trtab='{tab}']");pg.wait_for_timeout(120)
                assert not pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"study\"]').open"), f"Study accordion did not auto-collapse on {tab}"
                f=pg.query_selector("[data-trf][data-v]:not([data-v=''])")
                if f: f.click();pg.wait_for_timeout(120)
                n=pg.evaluate("document.querySelectorAll('#main .tile,#main .trm tbody tr,#main .grid2 .card,#main .stack tbody tr').length")
                if not n: errs.append(f"tracks {tab}: nothing rendered after filter")
                pg.screenshot(path=f"{out}/tracks-{tab}.png",full_page=False);print("track",tab,"items",n)
            pg.click("details.nav-accordion[data-acc='study'] summary");pg.wait_for_timeout(60)
            pg.click("[data-trtab='ethics']");pg.wait_for_timeout(100);pg.click("[data-tropen]");pg.wait_for_timeout(120);pg.click("[data-trshow]");pg.wait_for_timeout(120)
            if not pg.query_selector("#trprac .sec"): errs.append("tracks: marking guide did not open")
            assert pg.query_selector("#trprac [data-print='trprac']") is not None, "missing Print Revision Sheet button on Chartership Prep"
            # Verify @media print hides nav/tabs/accordions and reveals printable revision sheet on Chartership Prep
            pg.emulate_media(media="print");pg.wait_for_timeout(100)
            assert pg.evaluate("getComputedStyle(document.querySelector('header.top')).display")=="none"
            assert pg.evaluate("getComputedStyle(document.querySelector('.ftabs')).display")=="none"
            assert pg.evaluate("getComputedStyle(document.querySelector('#trprac .rev-print-sheet')).display")=="block"
            sheet_txt=pg.inner_text("#trprac .rev-print-sheet")
            for heading in ("Key Facts","Bow-Tie Barrier Summary","Theories","Interview Hook","Essay Rubric","Key Lesson"):
                assert heading.lower() in sheet_txt.lower(), f"missing '{heading}' in print revision sheet"
            pg.emulate_media(media="screen");pg.wait_for_timeout(80)
            pg.click("details.nav-accordion[data-acc='study'] summary");pg.wait_for_timeout(60)
            pg.click("[data-trtab='mgmt']");pg.wait_for_timeout(100);pg.click(".trm [data-tropen]");pg.wait_for_timeout(120)
            if not pg.query_selector("#trbrief"): errs.append("tracks: executive brief did not open")
            assert pg.query_selector("#trbrief [data-print='trbrief']") is not None, "missing Print Revision Sheet button on Executive Brief"
            pg.emulate_media(media="print");pg.wait_for_timeout(100)
            assert pg.evaluate("getComputedStyle(document.querySelector('#trbrief .rev-print-sheet')).display")=="block"
            pg.emulate_media(media="screen");pg.wait_for_timeout(80)
            print("Print Revision Sheet (@media print) ok on Chartership Prep & Executive Brief")

            pg.click("details.nav-accordion[data-acc='study'] summary");pg.wait_for_timeout(60)
            pg.click("[data-trtab='sectors']");pg.wait_for_timeout(100);pg.evaluate("__t(`TRS.sec='Defence';draw()`)");pg.wait_for_timeout(100);pg.click("[data-trq]");pg.wait_for_timeout(250)
            print("sector quiz:",pg.evaluate("location.hash"),pg.evaluate("__t('QZ&&QZ.lab')"))
            pg.click("#nav a[href='#tracks']");pg.wait_for_timeout(150);pg.click("#main [data-labgo]");pg.wait_for_timeout(250)
            assert pg.evaluate("location.hash")=="#tools" and pg.evaluate("__t('TLS.tab')")=="lab"
            print("lab link:",pg.evaluate("location.hash"),pg.evaluate("__t('TLS.tab+\\' \\'+LB.ex')"))

            # Optional Regulatory Reference & Knowledge Check module (#regs): 2 GOV.UK packs (DMR 2027: 45 items / 62 regs, DLSR v3.0: 60 items / 53 regs), Series Filter, Full Regs Index, Reference Drawer, Crown Copyright, localStorage persistence & Retry Missed
            pg.click("#nav a[href='#regs']");pg.wait_for_selector(".reg-qcard",timeout=10000);pg.wait_for_timeout(120)
            assert pg.evaluate("location.hash")=="#regs" and pg.query_selector("#nav a[href='#regs'].on") is not None
            assert pg.evaluate("__t('REG_PACKS.length')")==2
            assert pg.evaluate("__t('REG_PACKS[0].items.length')")==45 and pg.evaluate("__t('REG_PACKS[0].regulations_index.length')")==62
            assert pg.evaluate("__t('REG_PACKS[1].items.length')")==60 and pg.evaluate("__t('REG_PACKS[1].regulations_index.length')")==53
            assert pg.query_selector("#reg-ref-drawer") is None, "Reference drawer should stay hidden before answer submission"
            # Miss one Definitions & Roles item and verify Reference Drawer + localStorage missed tracking
            wrong_reg=pg.evaluate("""()=>{
              const entry=__t('REG_STATE.deck[REG_STATE.idx]');
              return entry.order.find(idx=>idx!==entry.item.correct_index);
            }""")
            missed_id=pg.evaluate("__t('REG_STATE.deck[REG_STATE.idx].item.id')")
            pg.click(f"[data-reg-pick='{wrong_reg}']");pg.wait_for_timeout(120)
            assert pg.query_selector("#reg-ref-drawer") is not None, "Reference drawer did not open after answer submission"
            drawer_txt=pg.inner_text("#reg-ref-drawer")
            assert "Crown Copyright" in drawer_txt and "Uncontrolled copy" in drawer_txt and "2027 Edition" in drawer_txt, f"Missing citation/Crown note in drawer: {drawer_txt}"
            assert pg.evaluate("document.documentElement.scrollWidth")<=1281
            pg.screenshot(path=out+"/regs-desktop.png",full_page=False)
            # Collapse and re-open Reference Drawer
            pg.click("#reg-ref-drawer [data-reg-drawer]");pg.wait_for_timeout(80)
            assert pg.query_selector("#reg-ref-drawer") is None and pg.query_selector(".reg-drawer-collapsed [data-reg-drawer]") is not None
            pg.click(".reg-drawer-collapsed [data-reg-drawer]");pg.wait_for_timeout(80)
            assert pg.query_selector("#reg-ref-drawer") is not None
            reg_prog=pg.evaluate("JSON.parse(localStorage.getItem('st_regs_progress_v1')||'{}')")
            assert missed_id in reg_prog["regs_dmr_2027"]["missed"] and reg_prog["regs_dmr_2027"]["attempted"]==1 and reg_prog["regs_dmr_2027"]["correct"]==0
            # Switch to Scenario-to-Regulation mode (10-item round from 27-item pool) and answer correctly
            pg.click("[data-reg-mode='scen']");pg.wait_for_timeout(120)
            assert pg.evaluate("__t('REG_STATE.mode')")=="scen" and pg.evaluate("__t('REG_STATE.deck.length')")==10
            right_reg=pg.evaluate("__t('REG_STATE.deck[REG_STATE.idx].item.correct_index')")
            pg.click(f"[data-reg-pick='{right_reg}']");pg.wait_for_timeout(120)
            assert "CORRECT" in pg.inner_text(".verdict.ok")
            # Reload to verify localStorage persistence, then filter Weak Areas / Retry Missed and clear missed item
            pg.reload();pg.wait_for_selector(".reg-qcard",timeout=15000);pg.wait_for_timeout(120)
            assert "ACCURACY: 50%" in pg.inner_text(".reg-stats") and "MISSED: 1" in pg.inner_text(".reg-stats")
            pg.click("[data-reg-weak]");pg.wait_for_timeout(120)
            assert pg.evaluate("__t('REG_STATE.weakOnly')") is True and pg.evaluate("__t('REG_STATE.deck.length')")==1
            assert pg.evaluate("__t('REG_STATE.deck[0].item.id')")==missed_id
            retry_right=pg.evaluate("__t('REG_STATE.deck[0].item.correct_index')")
            pg.click(f"[data-reg-pick='{retry_right}']");pg.wait_for_timeout(120)
            reg_prog2=pg.evaluate("JSON.parse(localStorage.getItem('st_regs_progress_v1')||'{}')")
            assert reg_prog2["regs_dmr_2027"]["missed"]==[] and reg_prog2["regs_dmr_2027"]["correct"]==2
            # Switch packs via Pack accordion to Defence Land Safety & Environmental Regulations (v3.0, April 2026)
            pg.click("details.nav-accordion[data-acc='regs'] summary");pg.wait_for_timeout(80)
            pg.click("[data-reg-pack='regs_dlsr_2026']");pg.wait_for_timeout(120)
            assert pg.evaluate("__t('REG_STATE.packId')")=="regs_dlsr_2026" and not pg.evaluate("document.querySelector('details.nav-accordion[data-acc=\"regs\"]').open")
            assert "version 3.0" in pg.inner_text(".reg-head").lower()
            # Test Full Regs Index (53 active DLSR regs), live search ("DSEAR"), and Drill Series jump
            pg.click("[data-reg-mode='index']");pg.wait_for_timeout(120)
            assert pg.evaluate("document.querySelectorAll('.reg-idx-item').length")==53, "Expected all 53 DLSR regulations in Full Regs Index"
            pg.fill("#reg-idx-q","DSEAR");pg.wait_for_timeout(100)
            assert pg.evaluate("document.querySelectorAll('.reg-idx-item').length")>=1 and "303" in pg.inner_text(".reg-index-card")
            pg.click(".reg-idx-item:first-of-type summary");pg.wait_for_timeout(80)
            pg.click(".reg-idx-item:first-of-type [data-reg-drill-series]");pg.wait_for_timeout(120)
            assert pg.evaluate("__t('REG_STATE.mode')")=="scen" and pg.evaluate("__t('REG_STATE.series')")=="300"
            assert pg.evaluate("__t('REG_STATE.deck.every(e=>e.item.series===\"300\")')")
            pg.screenshot(path=out+"/regs-dlsr-series-desktop.png",full_page=False)
            dlsr_right=pg.evaluate("__t('REG_STATE.deck[REG_STATE.idx].item.correct_index')")
            pg.click(f"[data-reg-pick='{dlsr_right}']");pg.wait_for_timeout(120)
            assert "Version 3.0" in pg.inner_text("#reg-ref-drawer")
            pg.click("[data-reg-reset]");pg.wait_for_timeout(80)
            pg.click("details.nav-accordion[data-acc='regs'] summary");pg.wait_for_timeout(60)
            pg.click("[data-reg-pack='regs_dmr_2027']");pg.wait_for_timeout(80)
            pg.click("[data-reg-reset]");pg.wait_for_timeout(80)
            assert pg.evaluate("JSON.parse(localStorage.getItem('st_regs_progress_v1')||'{}').regs_dmr_2027") is None
            print("Desktop Regs & Knowledge Check (DMR 2027: 45 Qs / 62 regs + DLSR v3.0: 60 Qs / 53 regs, Series Filter, Full Regs Index, drawer & Retry Missed) ok")

            # Mobile phone checks: Centered start modal (Clean & Disco), single-row 8 tabs, Risk Matrix headers, Home, Tracks, Compare Cases, Regs, dark/light
            m0=page(390,844);m0.goto(BASE+"#home");m0.wait_for_selector("#start-modal-dlg .smodal-grid",timeout=15000)
            _check_modal(m0, "modal-clean-mobile")
            m0.screenshot(path=f"{out}/modal-clean-mobile.png",full_page=False)
            # Toggle Disco Mode inside mobile modal and verify zero clipping/overlap
            m0.click("#smodal-mode-btn");m0.wait_for_timeout(150)
            assert m0.evaluate("document.documentElement.classList.contains('disco-mode')")
            _check_modal(m0, "modal-disco-mobile")
            m0.screenshot(path=f"{out}/modal-disco-mobile.png",full_page=False)
            # Close via [ X ] button
            m0.click("#smodal-close");m0.wait_for_timeout(100)
            assert m0.evaluate("document.getElementById('start-modal').hidden"), "[ X ] did not close mobile modal"
            _check_home_no_overlap(m0, "home-disco-mobile")
            m0.screenshot(path=f"{out}/home-disco-mobile.png",full_page=False)
            # Verify 8 top tabs stay on ONE non-wrapping single row on 390px mobile
            nav_info=m0.evaluate("""()=>{
                const nav=document.getElementById('nav');
                const tabs=[...nav.querySelectorAll(':scope > a')].map(a=>{
                    const r=a.getBoundingClientRect();
                    return {t:a.innerText.trim(),l:r.left,r:r.right,top:r.top,bot:r.bottom,w:r.width,h:r.height};
                });
                return {tabs,navSw:nav.scrollWidth,navCw:nav.clientWidth,sw:document.documentElement.scrollWidth};
            }""")
            assert [t["t"] for t in nav_info["tabs"]]==["Quiz","Cases","Theories","Timeline","Study","Labs","Glossary","Regs"], f"Unexpected mobile tabs: {nav_info}"
            bots=[t["bot"] for t in nav_info["tabs"]]
            tops=[t["top"] for t in nav_info["tabs"]]
            assert max(bots)-min(bots)<=2 and max(tops)-min(tops)<=10, f"Mobile top tabs wrapped onto multiple rows: {nav_info}"
            assert nav_info["navSw"]<=nav_info["navCw"]+1 and nav_info["sw"]<=391, f"Mobile top tabs overflowed: {nav_info}"
            for t in nav_info["tabs"]:
                assert t["l"]>=-0.5 and t["r"]<=390.5, f"Mobile tab clipped: {t}"
            print("Mobile single-row 8-tab bar ok:", [t["t"] for t in nav_info["tabs"]])
            # Mobile Regs & Knowledge Check in Disco Mode + Reference Drawer zero overflow
            m0.click("#nav a[href='#regs']");m0.wait_for_selector(".reg-qcard",timeout=10000);m0.wait_for_timeout(120)
            m0.click("[data-reg-pick='0']");m0.wait_for_timeout(120)
            assert m0.query_selector("#reg-ref-drawer") is not None
            assert m0.evaluate("document.documentElement.scrollWidth")<=391, "Mobile Regs caused horizontal overflow"
            m0.screenshot(path=f"{out}/regs-disco-mobile.png",full_page=False)
            print("Mobile Regs & Reference Drawer (Disco Mode, 390px) ok")
            # Mobile INCOSE ASEP (Disco Mode, 390px) zero overflow
            m0.click("#menu-btn");m0.wait_for_timeout(100)
            m0.click("#start-modal [data-go-incose='home']");m0.wait_for_selector(".inc-dash",timeout=10000);m0.wait_for_timeout(120)
            assert m0.evaluate("document.documentElement.scrollWidth")<=391, "Mobile INCOSE Dashboard caused horizontal overflow"
            m0.screenshot(path=f"{out}/incose-disco-mobile.png",full_page=False)
            m0.click("[data-inc-tab='processes']");m0.wait_for_selector(".inc-proc-card",timeout=5000);m0.wait_for_timeout(100)
            m0.click("[data-inc-proc='bma']");m0.wait_for_selector("#inc-proc-detail",timeout=5000);m0.wait_for_timeout(100)
            assert m0.evaluate("document.documentElement.scrollWidth")<=391, "Mobile INCOSE IPO detail caused horizontal overflow"
            print("Mobile INCOSE ASEP Dashboard & IPO Explorer (Disco Mode, 390px) ok")
            # Verify Study accordion auto-collapses & switches cleanly in Disco Mode on 390px mobile
            m0.click("#menu-btn");m0.wait_for_timeout(100)
            m0.click("#start-modal [data-go-track='ram']");m0.wait_for_timeout(150)
            assert m0.evaluate("location.hash")=="#tracks" and m0.inner_text(".tr-subhead").strip()=="Barriers"
            assert not m0.evaluate("document.querySelector('details.nav-accordion[data-acc=\"study\"]').open")
            assert "Track: Barriers" in m0.inner_text("details.nav-accordion[data-acc='study'] summary")
            m0.click("details.nav-accordion[data-acc='study'] summary");m0.wait_for_timeout(80)
            assert m0.evaluate("getComputedStyle(document.querySelector('details.nav-accordion[data-acc=\"study\"] button.on')).backgroundColor")=="rgb(184, 255, 0)", "Active Study Track button not highlighted in Disco Mode"
            m0.click("[data-trtab='sectors']");m0.wait_for_timeout(120)
            assert m0.inner_text(".tr-subhead").strip()=="Sectors"
            assert not m0.evaluate("document.querySelector('details.nav-accordion[data-acc=\"study\"]').open")
            m0.screenshot(path=f"{out}/tracks-disco-mobile.png",full_page=False)
            print("Mobile Study nav-accordion auto-collapse & Disco highlight ok")
            # Switch to Clean Mode, capture home-clean-mobile, then verify Labs nav-accordion & Risk Matrix headers on #tools at 390px
            m0.evaluate("location.hash='home'");m0.wait_for_timeout(120)
            m0.click("#ui-mode-btn");m0.wait_for_timeout(120)
            assert not m0.evaluate("document.documentElement.classList.contains('disco-mode')")
            _check_home_no_overlap(m0, "home-clean-mobile")
            m0.screenshot(path=f"{out}/home-clean-mobile.png",full_page=False)
            m0.click("#nav a[href='#tools']");m0.wait_for_selector(".mx .h-col",timeout=10000);m0.wait_for_timeout(150)
            assert not m0.evaluate("document.querySelector('details.nav-accordion[data-acc=\"labs\"]').open")
            m0.screenshot(path=f"{out}/labs-clean-mobile.png",full_page=False)
            mx_info=m0.evaluate("""()=>{
                const cols=[...document.querySelectorAll('.mx .h-col')].map(el=>{
                    const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
                    return {t:el.textContent.trim(),ws:cs.whiteSpace,h:r.height,w:r.width,sw:el.scrollWidth,cw:el.clientWidth};
                });
                const rows=[...document.querySelectorAll('.mx .h-row')].map(el=>{
                    const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
                    return {t:el.textContent.trim(),ws:cs.whiteSpace,h:r.height,sw:el.scrollWidth,cw:el.clientWidth};
                });
                return {cols,rows,sw:document.documentElement.scrollWidth};
            }""")
            assert [c["t"] for c in mx_info["cols"]]==["Catastrophic","Critical","Marginal","Negligible"], f"Unexpected Risk Matrix cols: {mx_info}"
            for c in mx_info["cols"]:
                assert c["ws"]=="nowrap" and c["h"]<=30 and c["sw"]<=c["cw"]+1, f"Risk Matrix col header broke or clipped: {c}"
            assert mx_info["sw"]<=391, f"Risk Matrix caused page overflow on 390px: {mx_info['sw']}"
            m0.locator("#sec-rm").scroll_into_view_if_needed();m0.wait_for_timeout(100)
            m0.screenshot(path=f"{out}/tools-risk-matrix-mobile.png",full_page=False)
            print("Mobile Labs nav-accordion & Risk Matrix non-breaking headers ok")
            # Switch to Compare cases via Labs nav-accordion and verify dedicated #compare page on 390px mobile
            m0.evaluate("window.scrollTo(0,0)");m0.wait_for_timeout(60)
            m0.click("details.nav-accordion[data-acc='labs'] summary");m0.wait_for_timeout(80)
            m0.click("[data-tltab='compare']");m0.wait_for_timeout(150)
            assert m0.evaluate("location.hash")=="#compare" and not m0.evaluate("document.querySelector('details.nav-accordion[data-acc=\"labs\"]').open")
            m0.click("[data-cmp-preset='case-challenger,case-columbia,case-titan']");m0.wait_for_timeout(150)
            _check_compare_no_overlap(m0, "compare-3-mobile")
            m0.screenshot(path=f"{out}/compare-mobile.png")
            m0.click("[data-cmp-clear]");m0.wait_for_timeout(100)
            # Verify collapsible Theories mini-list & 11-theory picker auto-collapse on 390px mobile
            m0.click("#nav a[href='#theory']");m0.wait_for_selector(".th-item",timeout=10000);m0.wait_for_timeout(120)
            assert m0.evaluate("document.querySelectorAll('.th-item').length")==11
            assert m0.evaluate("document.querySelectorAll('.th-item[open]').length")==0, "Theories should start collapsed"
            m0.click(".th-item:first-of-type .th-sum");m0.wait_for_timeout(100)
            assert m0.evaluate("document.querySelectorAll('.th-item[open]').length")==1
            assert m0.evaluate("document.documentElement.scrollWidth")<=391
            m0.screenshot(path=f"{out}/theory-mobile.png",full_page=False)
            m0.click("[data-th-all]");m0.wait_for_timeout(80)
            assert m0.evaluate("document.querySelectorAll('.th-item[open]').length")==11
            m0.click("[data-th-all]");m0.wait_for_timeout(80)
            assert m0.evaluate("document.querySelectorAll('.th-item[open]').length")==0
            m0.click("details.nav-accordion[data-acc='theory'] summary");m0.wait_for_timeout(80)
            m0.click("[data-th-go='theory-just-culture']");m0.wait_for_timeout(150)
            assert m0.evaluate("location.hash")=="#theory-just-culture" and not m0.evaluate("document.querySelector('details.nav-accordion[data-acc=\"theory\"]').open")
            print("Mobile collapsible Theories mini-list & 11-theory picker auto-collapse ok")
            # Reopen modal via [ MENU ], launch Area 14 under Labs, and test mobile Lab -> Case/Term -> Return-to-Lab preservation
            m0.click("#menu-btn");m0.wait_for_timeout(100)
            assert not m0.evaluate("document.getElementById('start-modal').hidden")
            m0.click("#start-modal [data-labgo='area-14-bowtie-sandbox']");m0.wait_for_timeout(150)
            assert m0.evaluate("document.getElementById('start-modal').hidden")
            assert m0.evaluate("location.hash")=="#tools" and m0.evaluate("__t('TLS.tab')")=="lab" and m0.evaluate("__t('LB.ex')")=="area-14-bowtie-sandbox"
            assert not m0.evaluate("document.querySelector('details.nav-accordion[data-acc=\"labs\"]').open")
            assert "Lab: Bow-tie barrier sandbox" in m0.inner_text("details.nav-accordion[data-acc='labs'] summary")
            m0.screenshot(path=f"{out}/lab-mobile.png",full_page=False)
            m0.query_selector("[data-labsel='0']").select_option("0");m0.wait_for_timeout(60)
            m0.click(".lab-refs a.apill");m0.wait_for_timeout(150)
            assert m0.query_selector("#retbar.on a[data-return-test='lab']") is not None
            assert m0.evaluate("document.documentElement.scrollWidth")<=391
            m0.screenshot(path=f"{out}/retbar-lab-mobile.png",full_page=False)
            m0.click("#retbar a[data-return-test='lab']");m0.wait_for_timeout(150)
            assert m0.evaluate("location.hash")=="#tools" and m0.evaluate("__t('TLS.tab')")=="lab" and m0.evaluate("__t('LB.sel[0]===0')")
            print("Mobile Lab -> Case/Term -> Return-to-Lab state preservation ok")
            m0.click("#nav a[href='#tracks']");m0.wait_for_timeout(120)
            m0.click("details.nav-accordion[data-acc='study'] summary");m0.wait_for_timeout(60)
            m0.click("[data-trtab='mgmt']");m0.wait_for_timeout(200)
            print("tracks phone scrollWidth",m0.evaluate("document.documentElement.scrollWidth"));m0.screenshot(path=f"{out}/tracks-phone.png")
            assert m0.evaluate("document.documentElement.scrollWidth")<=391
            # dark, phone
            for scheme in ["dark","light"]:
                m=page(390,844,scheme)
                m.goto(BASE+"#case-nimrod-xv230");m.wait_for_selector(".chead",timeout=15000);m.wait_for_timeout(300)
                m.screenshot(path=f"{out}/case-phone-{scheme}.png")
                m.evaluate("location.hash='home'");m.wait_for_timeout(300);m.screenshot(path=f"{out}/home-phone-{scheme}.png")
                m.evaluate("location.hash='compare'");m.wait_for_timeout(200)
                m.click("[data-cmp-preset='case-piper-alpha,case-buncefield']");m.wait_for_timeout(150)
                _check_compare_no_overlap(m, f"compare-2-mobile-{scheme}")
                m.evaluate("location.hash='glossary'");m.wait_for_timeout(300);m.screenshot(path=f"{out}/glossary-phone-{scheme}.png")
                m.evaluate("__t(`startQuiz(()=>true,'Mixed round')`)");m.wait_for_timeout(300);m.click(".opts [data-m]");m.wait_for_timeout(100);m.screenshot(path=f"{out}/quiz-phone-{scheme}.png")
                sw=m.evaluate("document.documentElement.scrollWidth");print(scheme,"phone scrollWidth",sw)
                assert sw<=391,(scheme,"phone scrollWidth overflow",sw)
            d=page(1280,860,"dark");d.goto(BASE+"#case-nimrod-xv230");d.wait_for_selector(".chead");d.wait_for_timeout(300);d.screenshot(path=out+"/case-desktop-dark.png")
            r=page(1280,860,"light","reduce");r.goto(BASE+"#term-alarp");r.wait_for_selector(".actrow");r.evaluate("__t('NG.ms=1000')");r.wait_for_timeout(2200)
            print("reduced motion anim:",r.evaluate("getComputedStyle(document.querySelector('.nudge-active')).animationName"),r.evaluate("getComputedStyle(document.querySelector('.nudge-active')).backgroundColor"))
            b.close()
        print("ERRORS:",errs[:10],len(errs))
        assert not errs, f"Browser errors: {errs}"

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
    finally:
        srv.terminate()
        try: srv.wait(timeout=5)
        except Exception: srv.kill()

if __name__=="__main__":
    test_smoke()
