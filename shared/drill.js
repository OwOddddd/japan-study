/* 複習系統引擎：課前測、課後測、延遲複習、信心標記、錯題本。
   題型：choice 單選、multi 複選、order 因果排序、findwrong 找錯環節、short 簡答（自評）、
        era 時代軸點選、guide 找錯導遊（標出錯句再選正確說法）。
   作答紀錄存在 localStorage 'jp-drill-v1'（只在這個瀏覽器），不做匯入。
   題庫放在各頁引用的 bank 檔，用 Drill.concept()、Drill.mk.* 登錄。 */
window.Drill = (function () {
  'use strict';
  var KEY = 'jp-drill-v1';
  var mem = null;

  /* ---------- 儲存 ---------- */
  function store() {
    if (mem) return mem;
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object') s = {};
    if (!s.runs) s.runs = {};
    if (!s.wrong) s.wrong = {};
    mem = s;
    return mem;
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(store())); } catch (e) {} }

  /* ---------- 小工具 ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, text) { var b = el('button', cls); b.type = 'button'; b.textContent = text; return b; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function bank() { return window.DRILL_BANK || (window.DRILL_BANK = { concepts: {}, q: {} }); }
  function getQ(id) { return bank().q[id]; }
  function concept(id, lesson, label) { bank().concepts[id] = { lesson: lesson, label: label }; }

  var ERAS = [
    { id: 'yayoi', t: '彌生', y: '' },
    { id: 'kofun', t: '古墳', y: '' },
    { id: 'asuka', t: '飛鳥', y: '592–710' },
    { id: 'nara', t: '奈良', y: '710–794' },
    { id: 'heian', t: '平安', y: '794–1185' },
    { id: 'kamakura', t: '鎌倉', y: '1185–1333' },
    { id: 'muromachi', t: '室町・戰國', y: '1336–' },
    { id: 'edo', t: '江戶', y: '1603–1867' }
  ];
  function eraName(id) { for (var i = 0; i < ERAS.length; i++) if (ERAS[i].id === id) return ERAS[i].t; return id; }

  var TYPE_LABEL = { choice: '單選', multi: '複選', order: '因果排序', findwrong: '找錯環節', short: '簡答', era: '時代軸', guide: '找錯導遊' };

  /* ---------- 題庫建構 ---------- */
  function reg(q) {
    var c = bank().concepts[q.concept];
    q.lesson = c ? c.lesson : 0;
    if (!q.from) q.from = q.lesson ? '第 ' + q.lesson + ' 課' : '課外測驗';
    bank().q[q.id] = q;
    return q;
  }
  var mk = {
    choice: function (id, concept, stem, correct, wrongs, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'choice', stem: stem, o: [correct].concat(wrongs), explain: explain }, o || {})); },
    multi: function (id, concept, stem, rights, wrongs, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'multi', stem: stem, o: rights.concat(wrongs), n: rights.length, explain: explain }, o || {})); },
    order: function (id, concept, stem, items, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'order', stem: stem, items: items, explain: explain }, o || {})); },
    findwrong: function (id, concept, stem, steps, bad, fix, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'findwrong', stem: stem, steps: steps, bad: bad, fix: fix, explain: explain }, o || {})); },
    short: function (id, concept, stem, ref, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'short', stem: stem, ref: ref, explain: explain || '' }, o || {})); },
    era: function (id, concept, stem, era, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'era', stem: stem, era: era, explain: explain }, o || {})); },
    guide: function (id, concept, stem, sentences, explain, o) { return reg(Object.assign({ id: id, concept: concept, type: 'guide', stem: stem, sentences: sentences, explain: explain || '' }, o || {})); }
  };

  /* ---------- 正解文字（回饋與錯題本共用） ---------- */
  function correctText(q) {
    switch (q.type) {
      case 'choice': return q.o[0];
      case 'multi': return q.o.slice(0, q.n).join('；');
      case 'order': return q.items.join(' → ');
      case 'findwrong': return '第 ' + (q.bad + 1) + ' 環有問題：「' + q.steps[q.bad] + '」。' + q.fix;
      case 'short': return q.ref;
      case 'era': return eraName(q.era);
      case 'guide': return q.sentences.map(function (s, i) { return s.bad ? '第 ' + (i + 1) + ' 句：' + s.fix.o[0] : null; }).filter(Boolean).join('；');
    }
    return '';
  }
  function questionText(q) {
    var t = q.stem;
    if (q.type === 'choice' || q.type === 'multi') t += '（選項：' + q.o.join('／') + '）';
    if (q.type === 'findwrong') t += '（' + q.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join(' ') + '）';
    if (q.type === 'order') t += '（' + q.items.concat(q.decoys || []).sort().join('／') + '）';
    if (q.type === 'guide') t += '（' + q.sentences.map(function (s, i) { return (i + 1) + '. ' + s.t; }).join(' ') + '）';
    return t;
  }

  /* ---------- 各題型控制器 ----------
     ctl = { node, ready(), submit() → 結果物件或 null（還需要下一階段）, label, lock(showFb) }
     結果物件 { ok, mine } */
  function cChoice(q, ctx) {
    var opts = shuffle(q.o.map(function (t, i) { return { t: t, ok: i === 0 }; }));
    var box = el('div', 'dr-opts'), sel = -1, bs = [], locked = false;
    opts.forEach(function (o, i) {
      var b = btn('dr-opt', o.t);
      b.addEventListener('click', function () {
        if (locked) return; sel = i;
        bs.forEach(function (x, j) { x.classList.toggle('sel', j === i); x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        ctx.changed();
      });
      bs.push(b); box.appendChild(b);
    });
    return {
      node: box, label: '確認答案',
      ready: function () { return sel >= 0; },
      submit: function () { return { ok: opts[sel].ok, mine: opts[sel].t }; },
      lock: function (fb) { locked = true; bs.forEach(function (b, i) { b.disabled = true; if (fb) { b.classList.remove('sel'); if (opts[i].ok) b.classList.add('right'); else if (i === sel) b.classList.add('bad'); } }); }
    };
  }

  function cMulti(q, ctx) {
    var opts = shuffle(q.o.map(function (t, i) { return { t: t, ok: i < q.n }; }));
    var box = el('div', 'dr-opts'), on = {}, bs = [], locked = false;
    opts.forEach(function (o, i) {
      var b = btn('dr-opt', o.t);
      b.addEventListener('click', function () {
        if (locked) return; on[i] = !on[i];
        b.classList.toggle('sel', !!on[i]); b.setAttribute('aria-pressed', on[i] ? 'true' : 'false');
        ctx.changed();
      });
      bs.push(b); box.appendChild(b);
    });
    function picked() { return opts.map(function (o, i) { return on[i] ? i : -1; }).filter(function (i) { return i >= 0; }); }
    return {
      node: box, label: '確認答案', hint: '可複選。全部選對才算對。',
      ready: function () { return picked().length > 0; },
      submit: function () {
        var p = picked();
        var ok = p.length === q.n && p.every(function (i) { return opts[i].ok; });
        return { ok: ok, mine: p.map(function (i) { return opts[i].t; }).join('；') };
      },
      lock: function (fb) { locked = true; bs.forEach(function (b, i) { b.disabled = true; if (fb) { b.classList.remove('sel'); if (opts[i].ok) b.classList.add('right'); else if (on[i]) b.classList.add('bad'); } }); }
    };
  }

  function cOrder(q, ctx) {
    var all = shuffle(q.items.concat(q.decoys || []));
    var seq = [], locked = false, tags = q.tags || {};
    var wrap = el('div'), lab1 = el('div', 'dr-label', '你排的順序（由先到後）'), seqBox = el('div', 'dr-seq'),
      lab2 = el('div', 'dr-label', '卡片'), pool = el('div', 'dr-pool'), tools = el('div', 'dr-tools');
    var clear = btn('', '全部拿回');
    tools.appendChild(clear);
    wrap.appendChild(lab1); wrap.appendChild(seqBox); wrap.appendChild(lab2); wrap.appendChild(pool); wrap.appendChild(tools);
    function label(t) { return esc(t) + (tags[t] && locked ? '<span class="dr-tag">' + esc(tags[t]) + '</span>' : ''); }
    function draw() {
      seqBox.innerHTML = ''; pool.innerHTML = '';
      seq.forEach(function (t, i) {
        var b = el('button', 'dr-item', '<span class="num">' + (i + 1) + '</span>' + label(t)); b.type = 'button';
        b.setAttribute('aria-label', '第 ' + (i + 1) + ' 位：' + t + '，點一下拿回');
        b.addEventListener('click', function () { if (locked) return; seq.splice(i, 1); draw(); ctx.changed(); });
        b.disabled = locked; seqBox.appendChild(b);
      });
      all.forEach(function (t) {
        if (seq.indexOf(t) >= 0) return;
        var b = el('button', 'dr-item', label(t)); b.type = 'button';
        b.addEventListener('click', function () { if (locked) return; seq.push(t); draw(); ctx.changed(); });
        b.disabled = locked; pool.appendChild(b);
      });
    }
    clear.addEventListener('click', function () { if (locked) return; seq = []; draw(); ctx.changed(); });
    draw();
    return {
      node: wrap, label: '確認順序', hint: q.decoys && q.decoys.length ? '有 ' + q.decoys.length + ' 張卡片不屬於這條鏈，留在下面不要放。' : '',
      ready: function () { return seq.length >= 2; },
      submit: function () {
        var ok = seq.length === q.items.length && seq.every(function (t, i) { return t === q.items[i]; });
        return { ok: ok, mine: seq.join(' → ') };
      },
      lock: function (fb) {
        locked = true; clear.disabled = true;
        if (fb) {
          draw();
          [].forEach.call(seqBox.children, function (b, i) { b.classList.add(seq[i] === q.items[i] ? 'right' : 'bad'); });
        } else draw();
      }
    };
  }

  function cFind(q, ctx) {
    var ol = el('ol', 'dr-chain'), sel = -1, bs = [], locked = false;
    q.steps.forEach(function (t, i) {
      var li = el('li'), b = el('button', 'dr-step', '<span class="num">' + (i + 1) + '</span>' + esc(t)); b.type = 'button';
      b.addEventListener('click', function () {
        if (locked) return; sel = i;
        bs.forEach(function (x, j) { x.classList.toggle('sel', j === i); x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        ctx.changed();
      });
      bs.push(b); li.appendChild(b); ol.appendChild(li);
    });
    return {
      node: ol, label: '確認答案', hint: '點選你認為有問題的那一環。',
      ready: function () { return sel >= 0; },
      submit: function () { return { ok: sel === q.bad, mine: '第 ' + (sel + 1) + ' 環：' + q.steps[sel] }; },
      lock: function (fb) { locked = true; bs.forEach(function (b, i) { b.disabled = true; if (fb) { b.classList.remove('sel'); if (i === q.bad) b.classList.add('flaw'); else if (i === sel) b.classList.add('bad'); } }); }
    };
  }

  function cEra(q, ctx) {
    var box = el('div', 'dr-eras'), sel = null, bs = [], locked = false;
    ERAS.forEach(function (e) {
      var b = el('button', 'dr-era', esc(e.t) + (e.y ? '<small>' + e.y + '</small>' : '')); b.type = 'button';
      b.addEventListener('click', function () {
        if (locked) return; sel = e.id;
        bs.forEach(function (x, j) { x.classList.toggle('sel', ERAS[j].id === sel); x.setAttribute('aria-pressed', ERAS[j].id === sel ? 'true' : 'false'); });
        ctx.changed();
      });
      bs.push(b); box.appendChild(b);
    });
    return {
      node: box, label: '確認答案', hint: '選一個時代。',
      ready: function () { return !!sel; },
      submit: function () { return { ok: sel === q.era, mine: eraName(sel) }; },
      lock: function (fb) { locked = true; bs.forEach(function (b, i) { b.disabled = true; if (fb) { b.classList.remove('sel'); if (ERAS[i].id === q.era) b.classList.add('right'); else if (ERAS[i].id === sel) b.classList.add('bad'); } }); }
    };
  }

  function cShort(q, ctx) {
    var wrap = el('div'), ta = el('textarea'); ta.placeholder = '用自己的話寫（可以留白，只給自己看，不會上傳）';
    var refBox = el('div', 'dr-fb'), grade = el('div', 'dr-grade'); refBox.hidden = true;
    wrap.appendChild(ta); wrap.appendChild(refBox); wrap.appendChild(grade);
    var stage = 0, result = null, done = null;
    return {
      node: wrap, label: '看參考答案',
      ready: function () { return stage === 0; },
      submit: function (finish) {
        stage = 1; ta.disabled = true;
        refBox.hidden = false; refBox.innerHTML = '<p class="ans">參考答案：' + esc(q.ref) + '</p><p>對照你寫的，自評：</p>';
        [['答到了', true], ['漏了一部分', false], ['沒答到', false]].forEach(function (g) {
          var b = btn('', g[0]);
          b.addEventListener('click', function () {
            [].forEach.call(grade.children, function (x) { x.disabled = true; });
            b.classList.add('sel'); finish({ ok: g[1], mine: (ta.value.trim() || '（未填）') + '〔自評：' + g[0] + '〕' });
          });
          grade.appendChild(b);
        });
        return null;
      },
      noConfirmAfter: true,
      lock: function () { ta.disabled = true; }
    };
  }

  function cGuide(q, ctx) {
    var wrap = el('div'), list = el('div', 'dr-guide'), flags = {}, bs = [], locked = false, stage = 0;
    var fixBox = el('div'); fixBox.hidden = true;
    var nBad = q.sentences.filter(function (s) { return s.bad; }).length;
    q.sentences.forEach(function (s, i) {
      var b = el('button', 'dr-sent', '<span class="num">' + (i + 1) + '</span>' + esc(s.t)); b.type = 'button';
      b.addEventListener('click', function () {
        if (locked) return; flags[i] = !flags[i];
        b.classList.toggle('sel', !!flags[i]); b.setAttribute('aria-pressed', flags[i] ? 'true' : 'false'); ctx.changed();
      });
      bs.push(b); list.appendChild(b);
    });
    wrap.appendChild(list); wrap.appendChild(fixBox);
    var fixSel = {}, fixOpts = {};
    function flagged() { return q.sentences.map(function (s, i) { return flags[i] ? i : -1; }).filter(function (i) { return i >= 0; }); }
    return {
      node: wrap, label: '標好了，看哪裡有錯', hint: '這段解說藏了 ' + nBad + ' 處錯誤。點選你認為有錯的句子，可以標記任意句數。',
      ready: function () { return stage === 0 ? flagged().length > 0 : Object.keys(fixSel).length === nBad; },
      stageTwo: false,
      submit: function (finish, setBtn) {
        if (stage === 0) {
          stage = 1; locked = true;
          bs.forEach(function (b, i) { b.disabled = true; b.classList.remove('sel'); if (q.sentences[i].bad) b.classList.add('flaw'); if (flags[i]) b.setAttribute('data-flag', '1'); });
          fixBox.hidden = false; fixBox.innerHTML = '<div class="dr-label">紅框是有錯的句子。每一句選出正確的說法：</div>';
          q.sentences.forEach(function (s, i) {
            if (!s.bad) return;
            var fq = el('div', 'dr-fixq'), quote = el('p', 'dr-quote', '第 ' + (i + 1) + ' 句' + (flags[i] ? '（你有標到）' : '（你沒標到）') + '：' + esc(s.t));
            var ob = el('div', 'dr-opts'); fq.appendChild(quote); fq.appendChild(ob);
            var os = shuffle(s.fix.o.map(function (t, k) { return { t: t, ok: k === 0 }; })); fixOpts[i] = os;
            var obs = [];
            os.forEach(function (o, k) {
              var b = btn('dr-opt', o.t);
              b.addEventListener('click', function () { if (fq.locked) return; fixSel[i] = k; obs.forEach(function (x, j) { x.classList.toggle('sel', j === k); }); setBtn(); });
              obs.push(b); ob.appendChild(b);
            });
            fq.obs = obs; fixBox.appendChild(fq);
          });
          setBtn('確認改正');
          return null;
        }
        var found = 0, falsePos = 0, fixRight = 0, mineFix = [];
        q.sentences.forEach(function (s, i) {
          if (flags[i] && s.bad) found++;
          if (flags[i] && !s.bad) falsePos++;
          if (s.bad) { var o = fixOpts[i][fixSel[i]]; if (o.ok) fixRight++; mineFix.push('第 ' + (i + 1) + ' 句選「' + o.t + '」'); }
        });
        var ok = found === nBad && falsePos === 0 && fixRight === nBad;
        return { ok: ok, mine: '標記第 ' + (flagged().map(function (i) { return i + 1; }).join('、') || '（無）') + ' 句；' + mineFix.join('；'), detail: '找到 ' + found + '/' + nBad + ' 處錯誤，多標 ' + falsePos + ' 句，改正選對 ' + fixRight + '/' + nBad };
      },
      lock: function (fb) {
        [].forEach.call(fixBox.querySelectorAll('.dr-fixq'), function (fq) { fq.locked = true; });
        var idx = 0;
        q.sentences.forEach(function (s, i) {
          if (!s.bad) return;
          var fq = fixBox.querySelectorAll('.dr-fixq')[idx++];
          (fq.obs || []).forEach(function (b, k) { b.disabled = true; b.classList.remove('sel'); if (fb) { if (fixOpts[i][k].ok) b.classList.add('right'); else if (fixSel[i] === k) b.classList.add('bad'); } });
        });
      }
    };
  }

  var CTL = { choice: cChoice, multi: cMulti, order: cOrder, findwrong: cFind, era: cEra, short: cShort, guide: cGuide };

  /* ---------- 單題卡片 ---------- */
  function figure(q, compact) {
    var p = q.photo; if (!p) return null;
    var f = el('figure', 'dr-photo' + (compact ? ' small' : ''));
    f.innerHTML = '<a href="' + esc(p.page) + '" target="_blank" rel="noopener"><img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" loading="lazy"></a>' + (p.cap && !compact ? '<figcaption>' + esc(p.cap) + '</figcaption>' : '');
    return f;
  }

  /* opts: { feedback, index, total, nextLabel, showPhoto, onDone(res) } */
  function renderQuestion(q, host, opts) {
    var card = el('section', 'dr-card'); card.setAttribute('aria-label', '題目');
    var head = el('div', 'dr-head');
    head.innerHTML = '<span>' + (opts.total ? '第 ' + opts.index + ' / ' + opts.total + ' 題' : '') + '</span><span class="dr-type">' + (TYPE_LABEL[q.type] || '') + '</span>';
    card.appendChild(head);
    var fg = figure(q, opts.showPhoto === false); if (fg) card.appendChild(fg);
    card.appendChild(el('p', 'dr-stem', esc(q.stem)));
    var sure = null, locked = false;
    var ctx = { changed: function () { update(); } };
    var ctl = CTL[q.type](q, ctx);
    if (ctl.hint) card.appendChild(el('p', 'dr-hint', esc(ctl.hint)));
    card.appendChild(ctl.node);

    var conf = el('div', 'dr-conf'); conf.appendChild(el('span', '', '這題你有多確定？'));
    var bSure = btn('', '確定'), bGuess = btn('', '用猜的');
    [bSure, bGuess].forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    bSure.addEventListener('click', function () { if (locked) return; sure = true; bSure.classList.add('sel'); bGuess.classList.remove('sel'); bSure.setAttribute('aria-pressed', 'true'); bGuess.setAttribute('aria-pressed', 'false'); update(); });
    bGuess.addEventListener('click', function () { if (locked) return; sure = false; bGuess.classList.add('sel'); bSure.classList.remove('sel'); bGuess.setAttribute('aria-pressed', 'true'); bSure.setAttribute('aria-pressed', 'false'); update(); });
    conf.appendChild(bSure); conf.appendChild(bGuess);
    card.appendChild(conf);

    var actions = el('div', 'dr-actions'), go = btn('btn', ctl.label);
    actions.appendChild(go); card.appendChild(actions);
    var fb = el('div', 'dr-fb'); fb.hidden = true; card.appendChild(fb);
    host.appendChild(card);

    function update() { go.disabled = locked || sure === null || !ctl.ready(); }
    function setBtn(label) { if (label) go.textContent = label; update(); }
    update();

    function finish(r) {
      locked = true; go.hidden = true; bSure.disabled = true; bGuess.disabled = true;
      ctl.lock(opts.feedback);
      var res = { ok: !!r.ok, sure: !!sure, mine: r.mine }; if (r.detail) res.detail = r.detail;
      fb.hidden = false;
      if (opts.feedback) {
        var cls = res.ok ? (res.sure ? 'ok' : 'mid') : 'no';
        var msg = res.ok ? (res.sure ? '答對。' : '答對，但你選了「用猜的」，這題還不算熟。') : (res.sure ? '答錯。你當時選的是「確定」，這裡值得多看一眼。' : '答錯。');
        var h = '<p class="ans">' + msg + (r.detail ? '（' + esc(r.detail) + '）' : '') + '</p>';
        if (!res.ok) h += '<p>正解：' + esc(correctText(q)) + '</p>';
        if (q.explain) h += '<p>' + esc(q.explain) + '</p>';
        fb.className = 'dr-fb ' + cls; fb.innerHTML = h;
      } else {
        fb.className = 'dr-fb'; fb.innerHTML = '<p>已記錄。這一輪不顯示對錯，課文會講到。</p>';
      }
      var nx = btn('btn', opts.nextLabel || '下一題');
      nx.addEventListener('click', function () { nx.disabled = true; opts.onDone(res); });
      var row = el('div', 'dr-actions'); row.appendChild(nx); card.appendChild(row);
      nx.focus({ preventScroll: true });
    }
    go.addEventListener('click', function () {
      if (go.disabled) return;
      var r = ctl.submit(finish, setBtn);
      if (r) finish(r);
      else { bSure.disabled = true; bGuess.disabled = true; if (ctl.noConfirmAfter) go.hidden = true; update(); }
    });
    return card;
  }

  /* ---------- 狀態判斷 ---------- */
  function stateOf(it) {
    if (!it) return 'none';
    if (it.ok) return it.sure ? 'sure' : 'guess';
    return it.sure ? 'wrongsure' : 'wrong';
  }
  var STATE_LABEL = { sure: '熟', guess: '猜對', wrong: '猜錯', wrongsure: '確定卻錯', none: '未作答' };
  function chip(st) { return '<span class="dr-chip ' + st + '">' + STATE_LABEL[st] + '</span>'; }
  function runOf(key) { return store().runs[key] || null; }
  function conceptState(run, cid) {
    if (!run) return 'none';
    var best = 'none', rank = { none: 0, wrong: 1, wrongsure: 1, guess: 2, sure: 3 };
    Object.keys(run.items).forEach(function (id) {
      var q = getQ(id); if (!q || q.concept !== cid) return;
      var s = stateOf(run.items[id]);
      if (best === 'none' || rank[s] < rank[best]) best = s; // 同一概念有多題時取最弱的
    });
    return best;
  }
  function counts(run, ids) {
    var c = { sure: 0, guess: 0, wrong: 0, wrongsure: 0, n: 0 };
    ids.forEach(function (id) { var it = run && run.items[id]; if (!it) return; c.n++; c[stateOf(it)]++; });
    return c;
  }

  /* ---------- 執行一輪 ---------- */
  /* cfg: { runKey, ids, feedback, kind: 'pre'|'post'|'review'|'misc'|'wrong', title, intro, recordWrong(id)→bool,
            preKey, postKey, delayedIds, delayedFromKey, showPhotoOnce, onResults(run, host) } */
  function mountRun(host, cfg) {
    host.classList.add('dr-host');
    var stage = el('div'); host.appendChild(stage);

    function dateStr(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

    function showStart() {
      stage.innerHTML = '';
      var run = runOf(cfg.runKey);
      var box = el('div', 'dr-start');
      box.innerHTML = (cfg.intro ? '<p>' + esc(cfg.intro) + '</p>' : '') + '<p class="dr-note">共 ' + cfg.ids.length + ' 題。每題要選「確定」或「用猜的」。' + (cfg.feedback ? '' : '這一輪不顯示對錯。') + '</p>';
      var row = el('div', 'dr-actions');
      if (run) {
        box.appendChild(el('p', 'dr-note', '上次作答：' + dateStr(run.ts)));
        var seeB = btn('btn', '看上次結果'); seeB.addEventListener('click', function () { showResults(run); });
        var redo = btn('btn ghost', '重做'); redo.addEventListener('click', start);
        row.appendChild(seeB); row.appendChild(redo);
      } else {
        var s = btn('btn', '開始'); s.addEventListener('click', start); row.appendChild(s);
      }
      box.appendChild(row); stage.appendChild(box);
    }

    function start() {
      var ids = cfg.shuffle ? shuffle(cfg.ids) : cfg.ids.slice();
      var items = {}, i = 0, seenPhoto = {};
      stage.innerHTML = '';
      var barWrap = el('div'); var bar = el('div', 'dr-bar'), fill = el('i'); bar.appendChild(fill); barWrap.appendChild(bar);
      var qhost = el('div'); stage.appendChild(barWrap); stage.appendChild(qhost);
      function next() {
        qhost.innerHTML = '';
        fill.style.width = (i / ids.length * 100) + '%';
        if (i >= ids.length) { finishRun(); return; }
        var q = getQ(ids[i]);
        if (!q) { i++; next(); return; }
        var showPhoto = true;
        if (cfg.photoOnce && q.photo) { showPhoto = !seenPhoto[q.photo.src]; seenPhoto[q.photo.src] = 1; }
        renderQuestion(q, qhost, {
          feedback: cfg.feedback, index: i + 1, total: ids.length, showPhoto: showPhoto,
          nextLabel: i === ids.length - 1 ? '看結果' : '下一題',
          onDone: function (res) { items[q.id] = res; i++; next(); window.scrollTo({ top: Math.max(0, stage.getBoundingClientRect().top + window.pageYOffset - 70), behavior: 'auto' }); }
        });
      }
      function finishRun() {
        var s = store();
        var prev = s.runs[cfg.runKey];
        var hist = (prev && prev.hist) ? prev.hist.slice(-9) : [];
        if (prev) hist.push({ ts: prev.ts, c: counts(prev, Object.keys(prev.items)) });
        var run = { ts: Date.now(), items: items, order: ids, hist: hist };
        s.runs[cfg.runKey] = run;
        Object.keys(items).forEach(function (id) {
          var it = items[id];
          var rec = cfg.recordWrong ? cfg.recordWrong(id) : true;
          if (!it.ok && rec) s.wrong[id] = { ts: Date.now(), mine: it.mine, from: cfg.runKey };
          if (it.ok && cfg.kind === 'wrong') delete s.wrong[id];
        });
        persist();
        showResults(run);
      }
      next();
    }

    function showResults(run) {
      stage.innerHTML = '';
      var res = el('div');
      (cfg.onResults || defaultResults)(run, res, cfg);
      stage.appendChild(res);
      if (cfg.kind === 'wrong') return;
      var row = el('div', 'dr-actions');
      var redo = btn('btn ghost', '重做這一輪'); redo.addEventListener('click', start);
      row.appendChild(redo); stage.appendChild(row);
    }
    showStart();
    return { restart: start };
  }

  /* ---------- 結果頁 ---------- */
  function conceptLabel(cid) { var c = bank().concepts[cid]; return c ? c.label : cid; }
  function itemsTable(run, ids) {
    var rows = ids.map(function (id) {
      var q = getQ(id), it = run.items[id]; if (!q) return '';
      return '<tr><td>' + esc(q.stem.length > 34 ? q.stem.slice(0, 34) + '…' : q.stem) + '</td><td>' + chip(stateOf(it)) + (it.detail ? '<br><span class="dr-note">' + esc(it.detail) + '</span>' : '') + '</td></tr>';
    }).join('');
    return '<table><thead><tr><th>題目</th><th>結果</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function wrongList(run, ids) {
    var out = '';
    ids.forEach(function (id) {
      var q = getQ(id), it = run.items[id]; if (!q || !it || it.ok) return;
      out += '<div class="dr-wrongitem"><b>' + esc(q.stem) + '</b><br>你的答案：' + esc(it.mine || '') + '<br>正解：' + esc(correctText(q)) + (q.explain ? '<br><span class="dr-note">' + esc(q.explain) + '</span>' : '') + '</div>';
    });
    return out;
  }

  function defaultResults(run, host, cfg) {
    var ids = (run.order || Object.keys(run.items)).filter(function (id) { return run.items[id]; });
    var c = counts(run, ids);
    var box = el('div', 'dr-res');
    var h = '<h3>' + esc(cfg.title || '結果') + '</h3><p class="sum">答對 ' + (c.sure + c.guess) + ' / ' + c.n + ' 題；其中確定答對（熟）' + c.sure + ' 題，用猜的答對 ' + c.guess + ' 題，答錯 ' + (c.wrong + c.wrongsure) + ' 題。</p>';
    h += '<p class="dr-note">猜對不算熟。熟的定義是「確定」而且答對。</p>' + itemsTable(run, ids);
    var wl = wrongList(run, ids);
    if (wl) h += '<h3>答錯的題目</h3>' + wl + '<p class="dr-note">答錯的題目已進錯題本。</p>';
    box.innerHTML = h; host.appendChild(box);
  }

  /* 課前測結果：只顯示信心分佈；延遲題另外顯示對錯 */
  function preResults(run, host, cfg) {
    var own = cfg.ids.filter(function (id) { return !(cfg.delayedIds || []).includes(id); });
    var del = (cfg.delayedIds || []).filter(function (id) { return run.items[id]; });
    var box = el('div', 'dr-res');
    var guessN = own.filter(function (id) { return run.items[id] && !run.items[id].sure; }).length;
    var h = '<h3>課前測：已記錄</h3><p class="sum">這一輪不顯示對錯，答錯沒關係。你對其中 ' + guessN + ' 題標了「用猜的」，讀課文時留意這幾題的主題。</p><p class="dr-note">讀完課文後做課後測，結果頁會把每個概念「課前 → 課後」並排。</p>';
    box.innerHTML = h; host.appendChild(box);
    if (del.length) {
      var d = el('div', 'dr-res'), cnt = counts(run, del), prev = cfg.delayedFromKey ? runOf(cfg.delayedFromKey) : null;
      var t = '<h3>隔一課後還記得幾題</h3><p class="sum">' + del.length + ' 題裡答對 ' + (cnt.sure + cnt.guess) + ' 題（確定 ' + cnt.sure + ' 題、用猜的 ' + cnt.guess + ' 題），答錯 ' + (cnt.wrong + cnt.wrongsure) + ' 題。</p><p class="dr-note">照實顯示，沒有加分。用猜的答對不算熟。' + (prev ? '' : '上一課還沒做課後測，所以沒有「課後」欄可以對照。') + '</p>';
      t += '<table><thead><tr><th>概念</th><th>上一課課後測</th><th>現在</th></tr></thead><tbody>';
      del.forEach(function (id) {
        var q = getQ(id);
        t += '<tr><td>' + esc(conceptLabel(q.concept)) + '</td><td>' + chip(conceptState(prev, q.concept)) + '</td><td>' + chip(stateOf(run.items[id])) + '</td></tr>';
      });
      t += '</tbody></table>';
      var wl = wrongList(run, del);
      if (wl) t += '<h3>答錯的題目</h3>' + wl + '<p class="dr-note">已進錯題本。</p>';
      d.innerHTML = t; host.appendChild(d);
    }
  }

  /* 課後測結果：每個概念課前 → 課後 */
  function postResults(run, host, cfg) {
    var ids = cfg.ids.filter(function (id) { return run.items[id]; });
    var pre = runOf(cfg.preKey), box = el('div', 'dr-res');
    var cs = [], seen = {};
    ids.forEach(function (id) { var cid = getQ(id).concept; if (!seen[cid]) { seen[cid] = 1; cs.push(cid); } });
    var postC = counts(run, ids);
    var h = '<h3>課後測結果</h3><p class="sum">答對 ' + (postC.sure + postC.guess) + ' / ' + postC.n + ' 題。確定答對（熟）' + postC.sure + ' 題，用猜的答對 ' + postC.guess + ' 題，答錯 ' + (postC.wrong + postC.wrongsure) + ' 題。猜對不算熟。</p>';
    h += '<table><thead><tr><th>概念</th><th>課前</th><th>課後</th></tr></thead><tbody>';
    var gain = 0, guessToSure = 0, wrongToRight = 0, preSure = 0, postSure = 0;
    cs.forEach(function (cid) {
      var a = conceptState(pre, cid), b = conceptState(run, cid);
      if (a === 'sure') preSure++;
      if (b === 'sure') postSure++;
      if (pre) {
        if ((a === 'guess' || a === 'wrong') && b === 'sure') guessToSure++;
        if ((a === 'wrong' || a === 'wrongsure') && (b === 'sure' || b === 'guess')) wrongToRight++;
        if (a !== 'sure' && b === 'sure') gain++;
      }
      h += '<tr><td>' + esc(conceptLabel(cid)) + '</td><td>' + chip(a) + '</td><td>' + chip(b) + '</td></tr>';
    });
    h += '</tbody></table>';
    if (pre) {
      h += '<p class="sum">熟的概念：課前 ' + preSure + ' → 課後 ' + postSure + '（共 ' + cs.length + ' 個）。</p>';
      h += '<p class="sum">課前用猜的，課後確定答對：' + guessToSure + ' 個。課前答錯，課後答對：' + wrongToRight + ' 個。</p>';
    } else {
      h += '<p class="dr-note">這一課還沒做課前測，所以沒有「課前」可以對照。</p>';
    }
    var wl = wrongList(run, ids);
    if (wl) h += '<h3>答錯的題目</h3>' + wl + '<p class="dr-note">已進錯題本，可以到錯題本重做。</p>';
    box.innerHTML = h; host.appendChild(box);
  }

  /* 單元複習結果：各課熟練度 */
  function reviewResults(run, host, cfg) {
    var ids = cfg.ids.filter(function (id) { return run.items[id]; }), box = el('div', 'dr-res');
    var all = counts(run, ids);
    var h = '<h3>單元複習結果</h3><p class="sum">答對 ' + (all.sure + all.guess) + ' / ' + all.n + ' 題。確定答對（熟）' + all.sure + ' 題，用猜的答對 ' + all.guess + ' 題，答錯 ' + (all.wrong + all.wrongsure) + ' 題。</p>';
    h += '<table><thead><tr><th>課</th><th>熟練度</th><th>熟 / 猜對 / 錯</th><th>該課課後測</th></tr></thead><tbody>';
    (cfg.lessons || []).forEach(function (L) {
      var lids = ids.filter(function (id) { return getQ(id).lesson === L.n; });
      var c = counts(run, lids), n = c.n || 1;
      var post = runOf('h' + L.n + '-post'), pc = null;
      if (post) { var pids = Object.keys(post.items); pc = counts(post, pids); }
      var w = c.wrong + c.wrongsure;
      h += '<tr><td>第 ' + L.n + ' 課<br><span class="dr-note">' + esc(L.t) + '</span></td><td><div class="dr-stack" role="img" aria-label="熟 ' + c.sure + '，猜對 ' + c.guess + '，錯 ' + w + '"><i class="s" style="width:' + (c.sure / n * 100) + '%"></i><i class="g" style="width:' + (c.guess / n * 100) + '%"></i><i class="w" style="width:' + (w / n * 100) + '%"></i></div></td><td>' + c.sure + ' / ' + c.guess + ' / ' + w + '</td><td>' + (pc ? '熟 ' + pc.sure + '/' + pc.n : '<span class="dr-note">未做</span>') + '</td></tr>';
    });
    h += '</tbody></table><p class="dr-note">綠＝確定答對，黃＝用猜的答對，紅＝答錯。猜對不算熟。</p>';
    if (run.hist && run.hist.length) {
      var last = run.hist[run.hist.length - 1];
      h += '<p class="sum">上一次這份複習：熟 ' + last.c.sure + ' / ' + last.c.n + ' 題，這次熟 ' + all.sure + ' / ' + all.n + ' 題。</p>';
    }
    var wl = wrongList(run, ids);
    if (wl) h += '<h3>答錯的題目</h3>' + wl + '<p class="dr-note">已進錯題本。</p>';
    box.innerHTML = h; host.appendChild(box);
  }

  /* ---------- 錯題本 ---------- */
  function wrongIds() {
    var w = store().wrong;
    return Object.keys(w).filter(function (id) { return getQ(id); }).sort(function (a, b) { return w[a].ts - w[b].ts; });
  }
  function wrongText() {
    var w = store().wrong, ids = wrongIds();
    var t = '日本歷史錯題整理（' + today() + '，共 ' + ids.length + ' 題）\n';
    ids.forEach(function (id, i) {
      var q = getQ(id);
      t += '\n' + (i + 1) + '. 【' + q.from + '】' + questionText(q) + '\n   我的答案：' + (w[id].mine || '') + '\n   正解：' + correctText(q) + '\n';
    });
    return t;
  }
  function copyText(text, done) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta); done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }

  function mountWrongbook(host) {
    host.classList.add('dr-host');
    var top = el('div'), runBox = el('div'); host.appendChild(top); host.appendChild(runBox);
    function draw() {
      top.innerHTML = ''; runBox.innerHTML = '';
      var ids = wrongIds(), w = store().wrong;
      var box = el('div', 'dr-res');
      if (!ids.length) {
        box.innerHTML = '<h3>錯題本是空的</h3><p>課後測、單元複習、課外測驗答錯的題目會集中在這裡。課前測的答錯不收（那一輪本來就是在試答）。</p>';
        top.appendChild(box); return;
      }
      box.innerHTML = '<h3>目前有 ' + ids.length + ' 題</h3><p class="dr-note">重做到答對就會移出錯題本。「複製錯題文字」會把題目、你的答案、正解整理成純文字。</p>';
      var row = el('div', 'dr-actions'), redo = btn('btn', '重做錯題'), cp = btn('btn ghost', '複製錯題文字'), msg = el('span', 'dr-note');
      row.appendChild(redo); row.appendChild(cp); row.appendChild(msg); box.appendChild(row);
      var list = el('div');
      ids.forEach(function (id) {
        var q = getQ(id);
        list.appendChild(el('div', 'dr-wrongitem', '<b>' + esc(q.stem) + '</b> <span class="dr-tag">' + esc(q.from) + '</span><br>你的答案：' + esc(w[id].mine || '') + '<br>正解：' + esc(correctText(q))));
      });
      box.appendChild(list); top.appendChild(box);
      cp.addEventListener('click', function () {
        var text = wrongText();
        copyText(text, function (ok) {
          if (ok) { msg.textContent = '已複製。'; return; }
          msg.textContent = '這個瀏覽器不讓程式寫入剪貼簿，請從下面的方框全選複製。';
          var ta = el('textarea', 'dr-copybox'); ta.value = text; ta.readOnly = true; box.appendChild(ta); ta.focus(); ta.select();
        });
      });
      redo.addEventListener('click', function () {
        top.hidden = true; runBox.innerHTML = '';
        var inner = el('div'); runBox.appendChild(inner);
        var before = ids.length;
        mountRunNow(inner, {
          runKey: 'wrongbook', ids: ids, feedback: true, kind: 'wrong', shuffle: true,
          onResults: function (run, h) {
            var left = wrongIds().length, c = counts(run, Object.keys(run.items));
            var r = el('div', 'dr-res');
            r.innerHTML = '<h3>重做結果</h3><p class="sum">這次答對 ' + (c.sure + c.guess) + ' / ' + c.n + ' 題，答對的已移出錯題本，還剩 ' + left + ' 題。</p>';
            var back = btn('btn', '回到錯題本'); back.addEventListener('click', function () { top.hidden = false; draw(); });
            r.appendChild(back); h.appendChild(r);
          }
        });
      });
    }
    function mountRunNow(h, cfg) { var m = mountRun(h, cfg); m.restart(); return m; }
    draw();
  }

  return {
    store: store, mk: mk, concept: concept, bank: bank, getQ: getQ, ERAS: ERAS,
    mountRun: mountRun, mountWrongbook: mountWrongbook, renderQuestion: renderQuestion,
    preResults: preResults, postResults: postResults, reviewResults: reviewResults, defaultResults: defaultResults,
    runOf: runOf, counts: counts, stateOf: stateOf, chip: chip, correctText: correctText, esc: esc
  };
})();
