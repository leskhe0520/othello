#!/usr/bin/env python3
"""미리보기 그림 docs/thumb.png: 홈 화면 윗부분"""
import pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(viewport={'width': 1200, 'height': 630}); g.goto((R/'docs/index.html').as_uri()); g.wait_for_selector('#meet:not([hidden])')
    g.add_style_tag(content='#meet,#menu,#foot,.hb,#medal{display:none!important}#poster{min-height:400px!important}#home{padding-top:16px!important}#home h2{display:none}#ladder{margin-top:26px}'); g.wait_for_timeout(1500); g.screenshot(path=R/'docs/thumb.png'); b.close()
