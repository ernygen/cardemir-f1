# Writes the cardemir composition: index.html + one file per scene, from the live UI fragments.
import json, re, pathlib
W = pathlib.Path(__file__).parent
C = W.parent / 'composition'
F = json.load(open(W / 'fragments.json', encoding='utf-8'))
audio = json.load(open('C:/Users/Eren Aygen/Documents/GitHub/f1cc-wiki/brag-output/work/audio-data.json'))
rms = [round(f['rms'], 3) for f in audio['frames']]
def rms_from(t0, t1): return json.dumps(rms[round(t0 * 30):round(t1 * 30) + 1])
def ids(table, p):
    n = [0]
    def tr(m):
        n[0] += 1; return f'<tr id="{p}-row-{n[0]}"'
    head, body = table.split('<tbody>', 1)
    return head.replace('<table>', f'<table id="{p}-tbl">') + '<tbody>' + re.sub(r'<tr\b', tr, body)

def scene(cid, css, html, js):
    (C / 'compositions' / f'{cid}.html').write_text(f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; overflow: hidden; }}
{css}
  </style>
  <div id="root" data-composition-id="{cid}" data-width="1920" data-height="1080">
{html}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
''', encoding='utf-8')

PAGE = '''    #{p}-page {{ position: absolute; left: 0; top: 0; width: 1280px; height: 720px; font-family: var(--body); color: var(--txt); font-size: 15px; }}
    .{p}-hero {{ padding: 44px 44px 20px; }}
    .{p}-eyebrow {{ color: var(--mint); font-size: 13px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }}
    .{p}-title {{ font-size: 54px; font-weight: 900; line-height: 1.05; margin: 8px 0 8px; letter-spacing: -.01em; }}
    .{p}-sub {{ color: var(--mut); font-size: 18px; margin: 0; }}
    .{p}-card {{ margin: 0 44px; }}
    #{p}-tbl td {{ font-size: 16px; padding-top: 11px; padding-bottom: 11px; }}'''

def table_scene(cid, p, eyebrow, title, sub, table, dur, exit_js, extra_js=''):
    css = PAGE.format(p=p)
    html = f'''    <div id="{p}-page">
      <div class="{p}-hero">
        <div class="{p}-eyebrow" id="{p}-eyebrow">{eyebrow}</div>
        <div class="{p}-title" id="{p}-title">{title}</div>
        <p class="{p}-sub" id="{p}-sub">{sub}</p>
      </div>
      <div class="{p}-card" id="{p}-card">
        {ids(table, p)}
      </div>
    </div>'''
    js = f'''    tl.set("#{p}-page", {{ scale: 1.5, transformOrigin: "0 0" }}, 0);
    tl.fromTo("#{p}-page", {{ x: 300, filter: "blur(12px)", opacity: 0 }}, {{ x: 0, filter: "blur(0px)", opacity: 1, duration: 0.45, ease: "expo.out" }}, 0);
    tl.fromTo("#{p}-title", {{ opacity: 0, filter: "blur(8px)" }}, {{ opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power3.out" }}, 0.12);
    tl.fromTo("#{p}-sub", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.3, ease: "power2.out" }}, 0.3);
    tl.fromTo("#{p}-tbl thead", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.25 }}, 0.3);
    for (let i = 1; i <= 6; i++) {{
      tl.fromTo("#{p}-row-" + i, {{ opacity: 0, y: -18 }}, {{ opacity: 1, y: 0, duration: 0.32, ease: "expo.out" }}, 0.33 + i * 0.06);
    }}
    // the champion's row lights up in the site's mint
    tl.fromTo("#{p}-row-1 td", {{ backgroundColor: "rgba(143,211,199,0)" }}, {{ backgroundColor: "rgba(143,211,199,0.16)", duration: 0.35, ease: "power2.out" }}, 0.9);
    tl.fromTo("#{p}-row-1 .pts", {{ color: "#f0fdf9" }}, {{ color: "#8fd3c7", duration: 0.35 }}, 0.9);
{extra_js}{exit_js}'''
    scene(cid, css, html, js)

# 1 hook: the real "Title decided" card, big
scene('hook', '''    #hk-page { position: absolute; left: 0; top: 0; width: 800px; height: 450px; font-family: var(--body); color: var(--txt); }
    #hk-eyebrow { position: absolute; left: 120px; top: 122px; color: var(--mut); font-size: 13px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
    #hk-card { position: absolute; left: 120px; top: 150px; width: 560px; padding: 20px 22px; gap: 10px; }
    #hk-card .bhead { font-size: 13px; }
    #hk-card .tag { font-size: 12px; padding: 3px 10px; }
    #hk-card .bname { font-size: 34px; font-weight: 900; line-height: 1.1; }
    #hk-card .bmeta { font-size: 16px; }''',
f'''    <div id="hk-page">
      <div id="hk-eyebrow">2026 &middot; Drivers' Championship</div>
      {F["battle"]}
    </div>''',
'''    tl.set("#hk-page", { scale: 2.4, transformOrigin: "0 0" }, 0);
    tl.fromTo("#hk-eyebrow", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.1);
    // beat-grid: card 0.56, tag 1.09, meta 1.64
    tl.fromTo("#hk-card", { opacity: 0, y: 30, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.42, ease: "expo.out" }, 0.5);
    tl.fromTo("#hk-tag", { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, 1.07);
    tl.fromTo("#hk-meta", { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.62);
    tl.fromTo("#hk-name", { color: "#f0fdf9" }, { color: "#8fd3c7", duration: 0.3, ease: "power2.out" }, 1.62);
    tl.to("#hk-page", { opacity: 0, filter: "blur(8px)", duration: 0.18, ease: "power2.in" }, 3.06);''')

# 2 deadpan
scene('deadpan', '''    #dp-line { position: absolute; left: 0; right: 0; top: 460px; text-align: center; font-family: var(--body); font-weight: 900; font-size: 124px; color: var(--txt); letter-spacing: -.01em; }
    .dp-w { display: inline-block; margin: 0 .12em; }
    #dp-w3 { color: var(--mint); }''',
'''    <div id="dp-line"><span class="dp-w" id="dp-w1">Which</span><span class="dp-w" id="dp-w2">championship,</span><span class="dp-w" id="dp-w3">though?</span></div>''',
'''    ["#dp-w1", "#dp-w2", "#dp-w3"].forEach((w, i) => {
      tl.fromTo(w, { opacity: 0, filter: "blur(10px)", y: 20 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.3, ease: "expo.out" }, 0.22 + i * 0.12);
    });
    tl.to("#dp-line", { opacity: 0, filter: "blur(8px)", duration: 0.2, ease: "power2.in" }, 2.5);''')

# 3 reveal: the real header and tab bar
tabs = re.sub(r'<button>', lambda m, c=iter(range(1, 9)): f'<button id="rv-tab-{next(c)}">', F['header'])
scene('reveal', '''    #rv-page { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; font-family: var(--body); color: var(--txt); background: var(--bg); }
    #rv-page header, #rv-page nav#tabs { position: relative; top: 0; }
    #rv-hero { padding: 90px 44px 0; }
    #rv-title { font-size: 64px; font-weight: 900; line-height: 1.05; letter-spacing: -.01em; max-width: 1000px; }
    #rv-title b { color: var(--mint); }
    #rv-sub { color: var(--mut); font-size: 20px; margin-top: 18px; }''',
f'''    <div id="rv-page">
      {tabs}
      <div id="rv-hero">
        <div id="rv-title">Custom F1 championships on <b>live data</b>.</div>
        <div id="rv-sub">Data: Jolpica F1 API (live calendar + results)</div>
      </div>
    </div>''',
'''    tl.set("#rv-page", { scale: 1.5, transformOrigin: "0 0" }, 0);
    tl.fromTo("#rv-page", { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }, 0);
    // tabs tick on one after another
    for (let i = 1; i <= 8; i++) {
      tl.fromTo("#rv-tab-" + i, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.25, ease: "expo.out" }, 0.25 + i * 0.07);
    }
    tl.fromTo("#rv-title", { opacity: 0, filter: "blur(10px)", y: 20 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.4, ease: "expo.out" }, 0.55);
    tl.fromTo("#rv-sub", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.0);
    // the two tabs this film is about light up
    tl.to("#rv-tab-5, #rv-tab-6", { color: "#8fd3c7", borderBottomColor: "#8fd3c7", duration: 0.2 }, 1.64);
    tl.to("#rv-page", { x: -300, filter: "blur(12px)", opacity: 0, duration: 0.22, ease: "power3.in" }, 3.05);''')

# 4 PGC, 5 Reverse
table_scene('pgc', 'pg', 'Position Gain &middot; PGC (split)', 'Position Gaining Championship',
            'Top 10 gainers per event score 25-18-15&hellip; points.', F['pgc'], 3.82,
            '    tl.to("#pg-page", { x: -300, filter: "blur(12px)", opacity: 0, duration: 0.22, ease: "power3.in" }, 3.58);')
table_scene('ters', 'rv2', 'Reverse Championship', 'Last place gets 25.',
            'Classified finishers scored back-to-front, no DNFs.', F['ters'], 3.27,
            '    tl.to("#rv2-page", { opacity: 0, filter: "blur(8px)", duration: 0.18, ease: "power2.in" }, 3.06);')

# 6 trio: three champions of the same season
cards = [('Drivers\' Championship', 'Andrea Kimi Antonelli', '427'), ('Position Gaining Championship', 'Liam Lawson', '192.39'), ('Reverse Championship', 'Sergio Pérez', '323')]
cards_html = '\n'.join(f'''        <div class="battle decided tr-card" id="tr-c{i}"><div class="bhead"><span>{h}</span><span class="tag champ">Champion</span></div> <div class="bname">{n}</div> <div class="bmeta"><span class="num">{pts}</span> pts</div></div>''' for i, (h, n, pts) in enumerate(cards, 1))
scene('trio', '''    #tr-page { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; font-family: var(--body); color: var(--txt); }
    #tr-title { position: absolute; left: 44px; top: 150px; font-size: 54px; font-weight: 900; letter-spacing: -.01em; }
    #tr-title b { color: var(--mint); }
    #tr-grid { position: absolute; left: 44px; right: 44px; top: 260px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
    .tr-card { padding: 26px 24px 28px; gap: 14px; }
    .tr-card .bhead { font-size: 12px; }
    .tr-card .bname { font-size: 34px; font-weight: 900; line-height: 1.1; }
    .tr-card .bmeta { font-size: 22px; }
    .tr-card .num { color: var(--txt); font-weight: 700; }''',
f'''    <div id="tr-page">
      <div id="tr-title">Same season. <b>Three champions.</b></div>
      <div id="tr-grid">
{cards_html}
      </div>
    </div>''',
'''    tl.set("#tr-page", { scale: 1.5, transformOrigin: "0 0" }, 0);
    tl.fromTo("#tr-title", { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }, 0.05);
    // beat-grid: cards at 16.93 / 17.47 / 18.02 (scene 0.55 / 1.09 / 1.64)
    [0.55, 1.09, 1.64].forEach((b, i) => {
      tl.fromTo("#tr-c" + (i + 1), { opacity: 0, y: 40, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.4, ease: "expo.out" }, b - 0.04);
    });
    tl.to("#tr-page", { opacity: 0, filter: "blur(8px)", duration: 0.18, ease: "power2.in" }, 3.07);''')

# 7 outro: brand mark, line, url; halo follows the music
scene('outro', '''    #ot-halo { position: absolute; left: 460px; top: 140px; width: 1000px; height: 600px; border-radius: 50%; background: radial-gradient(closest-side, rgba(143,211,199,0.22), rgba(143,211,199,0)); }
    #ot-brand { position: absolute; left: 0; right: 0; top: 330px; display: flex; justify-content: center; align-items: center; gap: 34px; }
    #ot-name { font-family: var(--num); font-weight: 700; font-size: 128px; letter-spacing: .12em; color: var(--mint); }
    #ot-f1 { font-family: var(--body); font-weight: 900; font-size: 80px; letter-spacing: .06em; color: var(--bg); background: var(--mint); padding: 6px 30px; border-radius: 22px; }
    #ot-line { position: absolute; left: 0; right: 0; top: 560px; text-align: center; font-family: var(--body); font-weight: 700; font-size: 56px; color: var(--txt); }
    #ot-url { position: absolute; left: 0; right: 0; top: 690px; text-align: center; font-family: var(--num); font-weight: 500; font-size: 40px; color: var(--mut); }''',
'''    <div id="ot-halo"></div>
    <div id="ot-brand"><span id="ot-name">CARDEMIR</span><span id="ot-f1">F1</span></div>
    <div id="ot-line">Same season. Different champions.</div>
    <div id="ot-url">ernygen.github.io/cardemir-f1</div>''',
f'''    const RMS = {rms_from(19.66, 23.5)};
    // beat-locked: 19.66 (scene 0) the brand lands
    tl.fromTo("#ot-brand", {{ opacity: 0, scale: 1.12, filter: "blur(14px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.5, ease: "expo.out" }}, 0);
    tl.fromTo("#ot-halo", {{ opacity: 0 }}, {{ opacity: 0.7, duration: 0.5, ease: "power2.out" }}, 0);
    tl.fromTo("#ot-line", {{ opacity: 0, filter: "blur(6px)" }}, {{ opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "power3.out" }}, 0.55);
    tl.fromTo("#ot-url", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }}, 1.64);
    // audio-reactive halo: music RMS sampled on each beat, gentle
    [0.55, 1.09, 1.64, 2.18, 2.73].forEach(b => {{
      const e = RMS[Math.min(RMS.length - 1, Math.round(b * 30))] || 0.3;
      tl.to("#ot-halo", {{ opacity: 0.45 + e * 0.7, duration: 0.22, ease: "power2.out" }}, b);
      tl.to("#ot-halo", {{ opacity: 0.55, duration: 0.3, ease: "power2.inOut" }}, b + 0.22);
    }});''')

scenes = [('hook', 0, 3.27), ('deadpan', 3.27, 2.73), ('reveal', 6, 3.29), ('pgc', 9.29, 3.82), ('ters', 13.11, 3.27), ('trio', 16.38, 3.28), ('outro', 19.66, 3.84)]
hosts = '\n'.join(f'      <div id="{s}" data-composition-id="{s}" data-composition-src="compositions/{s}.html" data-start="{a}" data-duration="{d}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>' for s, a, d in scenes)
sfx = [('hook-1', 0.54, 0.19, 0.7, 'impact/impactSoft_medium_001.ogg'), ('hook-2', 1.07, 0.11, 0.6, 'interface/drop_001.ogg'), ('hook-3', 1.62, 0.19, 0.6, 'interface/drop_002.ogg'),
       ('reveal', 6.0, 0.19, 0.75, 'impact/impactSoft_medium_001.ogg'), ('pgc', 9.62, 0.72, 0.55, 'casino/card-fan-1.ogg'), ('ters', 13.4, 0.58, 0.5, 'casino/card-slide-2.ogg'),
       ('trio-1', 16.89, 0.19, 0.6, 'interface/drop_002.ogg'), ('trio-2', 17.43, 0.11, 0.6, 'interface/drop_001.ogg'), ('trio-3', 17.98, 0.19, 0.65, 'impact/impactSoft_medium_001.ogg'),
       ('outro', 19.66, 1.48, 0.55, 'impact/impactBell_heavy_000.ogg')]
sfx_html = '\n'.join(f'      <audio id="sfx-{i}" class="clip" data-start="{a}" data-duration="{d}" data-track-index="11" data-volume="{v}" src="assets/sfx/{f}"></audio>' for i, a, d, v, f in sfx)
(C / 'index.html').write_text(f'''<!doctype html>
<html
  lang="en"
  data-composition-variables='[
    {{"id":"bg","type":"color","label":"Background","default":"#0b0d0e"}},
    {{"id":"mint","type":"color","label":"Brand mint","default":"#8fd3c7"}},
    {{"id":"red","type":"color","label":"Race red","default":"#e10600"}}
  ]'
>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/site/site.css" />
    <style>
      @font-face {{ font-family: 'Titillium Web'; font-weight: 400; src: url('assets/fonts/TitilliumWeb-400.woff2') format('woff2'); }}
      @font-face {{ font-family: 'Titillium Web'; font-weight: 600; src: url('assets/fonts/TitilliumWeb-600.woff2') format('woff2'); }}
      @font-face {{ font-family: 'Titillium Web'; font-weight: 700; src: url('assets/fonts/TitilliumWeb-700.woff2') format('woff2'); }}
      @font-face {{ font-family: 'Titillium Web'; font-weight: 900; src: url('assets/fonts/TitilliumWeb-900.woff2') format('woff2'); }}
      html, body {{ margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: var(--bg); }}
      #root {{ width: 100%; height: 100%; position: relative; }}
      /* the site's near-black ground with a faint mint glow and a red race edge */
      #stage {{
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 10% 8%, rgba(143,211,199,0.10), transparent 40%),
          radial-gradient(circle at 100% 100%, rgba(225,6,0,0.10), transparent 42%),
          var(--bg);
      }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="23.5" data-width="1920" data-height="1080">
      <div id="stage"></div>

{hosts}

      <audio id="music" class="clip" data-start="0" data-duration="23.5" data-track-index="10" data-volume="0.34" data-fade-out="1.6" src="assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3"></audio>
      <!-- beat-grid hook 0.56/1.09/1.64, trio 16.93/17.47/18.02; beat-locked: reveal 6.00, outro 19.66 -->
{sfx_html}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
''', encoding='utf-8')
print('built', len(scenes), 'scenes')
