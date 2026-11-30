/* 歷史複習頁共用的啟動程式。頁面用 <body data-page="lesson|review|wrong|index" data-lesson="N"> 決定要做什麼。 */
(function () {
  var D = window.Drill, B = document.body, app = document.getElementById('app');
  var LESSON_FILE = { 1: '0001-skeleton-of-japanese-history.html', 2: '0002-rice-builds-a-state.html', 3: '0003-learning-from-china.html', 4: '0004-why-the-court-lost-control.html', 5: '0005-kamakura-shogunate.html' };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function tabs(host, defs) {
    var bar = el('div', 'dr-tabs'); bar.setAttribute('role', 'tablist');
    var panels = [], buttons = [];
    defs.forEach(function (d, i) {
      var b = el('button'); b.type = 'button'; b.textContent = d.label; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      var p = el('div'); p.setAttribute('role', 'tabpanel'); p.hidden = i !== 0;
      b.addEventListener('click', function () { select(i); });
      buttons.push(b); panels.push(p); bar.appendChild(b);
      d.build(p);
    });
    function select(i) { buttons.forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); panels[j].hidden = j !== i; }); }
    host.appendChild(bar); panels.forEach(function (p) { host.appendChild(p); });
    defs.forEach(function (d, i) { if (location.hash === '#' + d.id) select(i); });
  }

  var kind = B.dataset.page;

  if (kind === 'lesson') {
    var L = +B.dataset.lesson, S = DRILL_SETS[L], prev = DRILL_SETS[L - 1];
    var ids = S.pre.concat(prev ? prev.d : []);
    tabs(app, [
      { id: 'pre', label: '課前測', build: function (p) {
        p.appendChild(el('p', 'lede', '讀課文之前先試答 ' + S.pre.length + ' 題。答錯沒關係，這一輪不顯示對錯。' + (prev ? '最後多 ' + prev.d.length + ' 題是上一課的延遲複習，作答結束後會顯示隔一課後還記得幾題。' : '')));
        var h = el('div'); p.appendChild(h);
        D.mountRun(h, {
          runKey: 'h' + L + '-pre', ids: ids, feedback: false, kind: 'pre', title: '課前測',
          delayedIds: prev ? prev.d : [], delayedFromKey: prev ? 'h' + (L - 1) + '-post' : null,
          recordWrong: function (id) { return prev ? prev.d.indexOf(id) >= 0 : false; },
          onResults: D.preResults
        });
      } },
      { id: 'post', label: '課後測', build: function (p) {
        p.appendChild(el('p', 'lede', '讀完課文後作答，和課前測是同一組概念、不同問法，共 ' + S.post.length + ' 題。每題作答後會馬上顯示對錯與說明。結果頁會把每個概念「課前 → 課後」並排。'));
        var h = el('div'); p.appendChild(h);
        D.mountRun(h, {
          runKey: 'h' + L + '-post', ids: S.post, feedback: true, kind: 'post', title: '課後測', preKey: 'h' + L + '-pre',
          onResults: D.postResults
        });
      } }
    ]);
  } else if (kind === 'review') {
    app.appendChild(el('p', 'lede', '第 1–5 課的概念混在一起考，共 ' + DRILL_REVIEW.length + ' 題，順序打亂，每題顯示對錯與說明。結果頁顯示各課的熟練度。'));
    var rh = el('div'); app.appendChild(rh);
    D.mountRun(rh, {
      runKey: 'h-review-01-05', ids: DRILL_REVIEW, feedback: true, shuffle: true, kind: 'review', title: '單元複習',
      lessons: DRILL_LESSONS, onResults: D.reviewResults
    });
  } else if (kind === 'wrong') {
    D.mountWrongbook(app);
    var cl = document.querySelector('#photo-credits ol'), PH = window.DRILL_PHOTOS;
    if (cl && PH) cl.innerHTML = Object.keys(PH).map(function (k) { var c = PH[k]; return '<li>' + D.esc(c.alt) + '：' + D.esc(c.author) + '／<a href="' + c.licUrl + '" target="_blank" rel="noopener">' + D.esc(c.lic) + '</a>／<a href="' + c.page + '" target="_blank" rel="noopener">Wikimedia Commons</a></li>'; }).join('');
  } else if (kind === 'index') {
    [].forEach.call(document.querySelectorAll('[data-run]'), function (n) {
      var run = D.runOf(n.getAttribute('data-run'));
      if (run) { var c = D.counts(run, Object.keys(run.items)); n.insertAdjacentHTML('beforeend', ' <span class="dr-chip ' + (c.sure === c.n ? 'sure' : 'guess') + '">已作答</span>'); }
    });
    var wb = document.getElementById('wrong-count');
    if (wb) { var w = D.store().wrong, n = Object.keys(w).length; wb.textContent = n ? '目前 ' + n + ' 題' : '目前沒有錯題'; }
  }
})();
