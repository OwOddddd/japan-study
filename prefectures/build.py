"""產生 47 縣的頁面（prefectures/p/01.html … 47.html）。

用法：python -I -X utf8 prefectures/build.py

三個來源合成一頁：
- template.html：版型。改版型就改這裡再重跑。
- assets/data.js：縣名、讀音、地方、方塊地圖位置。
- ../總管交接/各縣資料/基本資料.json：縣廳、面積、人口、舊國名與出處（查證過的資料，不要手改頁面上的數字）。
- ../總管交接/各縣資料/頁首照片.json：每縣預設頁首照片（Commons 縮圖、作者、授權），頁尾自動加署名。
- content/NN.html（可省略）：這一縣寫好的內文，取代版型裡 <!--CONTENT--> 到 <!--/CONTENT--> 之間的測試內容。
  還沒寫的縣改放「準備中」與相關課程。
  內文檔最後可以接一行 <!--SOURCES-->，後面是內文自己的資料來源 <li>（格式照 lesson-spec 的 claims.md）。
  這些 <li> 排在頁尾資料來源最前面，所以出處編號從 1 起算；基本資料與頁首照片的出處接在後面。
"""
import html
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
data = (HERE / "assets" / "data.js").read_text(encoding="utf-8")
regions = dict(re.findall(r"(\w+): '([^']+)'", data.split("window.PREFS")[0]))
prefs = re.findall(r"\[(\d+), '([^']+)', '([^']+)', '([^']+)', '(\w+)', \d+, \d+\]", data)
basic = {int(x["code"]): x for x in json.loads((HERE.parent / "總管交接" / "各縣資料" / "基本資料.json").read_text(encoding="utf-8"))}
tpl = (HERE / "template.html").read_text(encoding="utf-8")
index = json.loads((HERE.parent / "總管交接" / "各縣資料" / "跨主題索引.json").read_text(encoding="utf-8"))
SECTION_TOPICS = {"history": ["history"], "geography": ["geography"], "religion": ["religion"], "festivals": ["festivals"],
                  "food": ["food"], "castles": ["castles", "architecture"], "railways": ["railways"], "japanese": ["japanese"]}
TOPIC_NAMES = {"history": "日本歷史", "geography": "日本地理", "religion": "宗教與信仰", "festivals": "年中行事與祭典", "food": "飲食文化",
               "castles": "城與城下町", "architecture": "建築", "railways": "鐵道與交通", "japanese": "日文"}
hero = json.loads((HERE.parent / "總管交接" / "各縣資料" / "頁首照片.json").read_text(encoding="utf-8"))


def short(name):
    return name if name == "北海道" else re.sub(r"[縣府都]$", "", name)


def tw(s):
    """日文用字改成本站繁體寫法（只用在顯示，出處原文不改）。"""
    for a, b in (("区", "區"), ("県", "縣"), ("国", "國"), ("沖縄", "沖繩"), ("戸", "戶"), ("蔵", "藏"), ("摂", "攝"), ("横", "橫"),
                 ("浜", "濱"), ("沢", "澤"), ("広", "廣"), ("静", "靜"), ("徳", "德"), ("児", "兒"), ("騨", "驒"), ("隠", "隱"),
                 ("芸", "藝"), ("豊", "豐"), ("壱", "壹"), ("対", "對"), ("讃", "讚")):
        s = s.replace(a, b)
    return s


def provinces(b):
    if not b["provinces_main"] and not b["provinces_part"]:
        return "不屬於令制國"
    main = [tw(p).replace("（一部分）", "的一部分") for p in b["provinces_main"]]
    part = [tw(p).replace("（一部分）", "的一部分") if "（" in p else tw(p) + "的一部分" for p in b["provinces_part"]]
    return "、".join(main) + ("；另含" + "、".join(part) if part else "")


def sources(b):
    S = b["sources"]
    items = [
        (S["capital"]["url"], f"縣廳所在地：{tw(b['name'])}官網" if "kotobank" not in S["capital"]["url"] else "縣廳所在地：kotobank"),
        (S["area"]["url"], f"面積：{b['area_basis']}"),
        (S["population"]["url"], f"人口：總務省統計局 {b['population_basis']}"),
        (S["provinces"]["url"], f"舊國名：kotobank（{S['provinces'].get('dictionary', '')}）"),
    ]
    out = [f'  <li><a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(t)}</a></li>' for u, t in items]
    h = hero[b["code"]]
    lic = f'<a href="{html.escape(h["license_url"])}" target="_blank" rel="noopener">{html.escape(h["license"])}</a>' if h["license_url"] else html.escape(h["license"])
    out.append(f'  <li>照片「{html.escape(h["caption"])}」：{html.escape(h["author"])}／{lic}／<a href="{html.escape(h["page"])}" target="_blank" rel="noopener">Wikimedia Commons</a></li>')
    return "\n".join(out)


def see(c, section):
    """相關課程：跨主題索引裡提到這一縣的課，每個主題依提到次數取前 3 課，最後接主題目錄。索引只是線索，寫內文時要人工確認。"""
    links = []
    for topic in SECTION_TOPICS[section]:
        # 日文課是文法課，提到地名多半只是例句，不自動列課
        hits = [] if topic == "japanese" else sorted((h for h in index.get(str(c), []) if h["topic"] == topic), key=lambda h: (-h["count"], h["lesson"]))[:3]
        links += [f'<a href="../../{h["file"]}">{TOPIC_NAMES[topic]} 第 {int(h["lesson"])} 課「{html.escape(h["title"])}」</a>' for h in hits]
        links.append(f'<a href="../../{topic}/index.html">{TOPIC_NAMES[topic]}目錄</a>')
    # 沒有對應的課時只有主題目錄，不叫「相關課程」
    return ("相關課程：" if len(links) > len(SECTION_TOPICS[section]) else "主題目錄：") + "、".join(links)


def related_list(c):
    hits = sorted((h for h in index.get(str(c), []) if h["topic"] != "japanese"), key=lambda h: (h["file"]))
    if not hits:
        return "<p>目前的課程還沒有提到這個縣。</p>"
    return '<ul class="related">' + "".join(f'<li><a href="../../{h["file"]}">{TOPIC_NAMES.get(h["topic"], h["topic_name"])} 第 {int(h["lesson"])} 課「{html.escape(h["title"])}」</a></li>' for h in hits) + "</ul>"


# 還沒寫內文的縣：版型裡的測試內容不上線，改放「準備中」與相關課程（版型的測試內容留作寫內文時的範本）
PENDING = """<section class="pref-intro">
  <h2>內容準備中</h2>
  <p>{{SHORT}}的介紹還在寫。上面的基本資料已經查證過，可以先用；下面是課程裡提到{{SHORT}}的地方。</p>
</section>

<section class="topic" id="related">
  <h2><span class="t-mark">課</span>課程裡的{{SHORT}}</h2>
  {{RELATED_LIST}}
</section>"""


out = HERE / "p"
out.mkdir(exist_ok=True)
for i, (code, name, kana, roman, rkey) in enumerate(prefs):
    c = int(code)
    prev, nxt = prefs[i - 1], prefs[(i + 1) % len(prefs)]
    b = basic[c]
    page = tpl
    content = HERE / "content" / f"{c:02d}.html"
    body = content.read_text(encoding="utf-8").strip() if content.exists() else PENDING
    body, _, own_sources = body.partition("<!--SOURCES-->")
    body = body.strip()
    page = re.sub(r"<!--CONTENT-->.*?<!--/CONTENT-->", lambda m: "<!--CONTENT-->\n" + body + "\n<!--/CONTENT-->", page, flags=re.S)
    for k, v in {
        "NAME": name, "SHORT": short(name), "INITIAL": name[0], "KANA": kana, "ROMAJI": roman,
        "CODE": f"{c:02d}", "REGION": regions[rkey], "REGION_KEY": rkey,
        "PREV": prev[1], "PREV_FILE": f"{int(prev[0]):02d}.html",
        "NEXT": nxt[1], "NEXT_FILE": f"{int(nxt[0]):02d}.html",
        "CAPITAL": tw(b["capital"]),
        "AREA": f"{b['area_km2']:,.2f} km²" + ("（有未定縣界，為概算）" if "参考値" in b["sources"]["area"]["quote"] else ""),
        "POP": f"約 {b['population_man']:,} 萬人（2025 年）",
        "PROV": provinces(b),
        "BASIC_SOURCES": (own_sources.strip() + "\n" if own_sources.strip() else "") + sources(b),
        **{f"SEE_{k}": see(c, k) for k in SECTION_TOPICS},
        "RELATED_LIST": related_list(c),
        "HERO_SRC": html.escape(hero[f"{c:02d}"]["src"]),
        "HERO_ALT": html.escape(hero[f"{c:02d}"]["caption"]),
    }.items():
        page = page.replace("{{" + k + "}}", v)
    left = re.findall(r"\{\{\w+\}\}", page)
    assert not left, (c, left)
    (out / f"{c:02d}.html").write_text(page, encoding="utf-8")
print(f"{len(prefs)} 頁 → {out}")
