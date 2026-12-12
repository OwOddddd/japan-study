/* 各縣篇共用腳本
   - 外觀：跟主站共用 localStorage 的 jp-skin。路線圖＝車站、和柄＝布料、像素＝遊戲，簡潔用車站。
     麵包屑最後的切換鈕改的也是 jp-skin，所以回主站時外觀一致。
   - 方塊地圖：.tilemap（data-here 標出目前的縣；.big 是一覽頁的大地圖）
   - 一覽頁的地方清單：ul.pref-list[data-region] */
(function () {
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/assets\/[^\/]*$/, '');
  var MAP = { route: 'station', wa: 'fabric', pixel: 'game', plain: 'station' };
  var CHOICES = [['route', '車站'], ['wa', '布料'], ['pixel', '遊戲']];
  var skin = 'route';
  try { var saved = localStorage.getItem('jp-skin'); if (MAP[saved]) skin = saved; } catch (e) {}
  var style = MAP[skin];
  var link = document.getElementById('pref-style');
  if (link) link.href = BASE + 'styles/' + style + '.css';
  document.documentElement.setAttribute('data-style', style);

  function short(n) { return n === '北海道' ? n : n.replace(/[縣府都]$/, ''); }
  function file(code) { return (code < 10 ? '0' : '') + code + '.html'; }

  document.addEventListener('DOMContentLoaded', function () {
    var pdir = /\/p\/[^\/]*$/.test(location.pathname) ? '' : 'p/';

    // 外觀切換
    var crumbs = document.querySelector('.pref-crumbs');
    if (crumbs) {
      var sw = document.createElement('span');
      sw.className = 'skin-switch';
      sw.innerHTML = '外觀' + CHOICES.map(function (c) {
        return '<button type="button" data-skin="' + c[0] + '" aria-pressed="' + (MAP[c[0]] === style) + '">' + c[1] + '</button>';
      }).join('');
      sw.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        try { localStorage.setItem('jp-skin', b.dataset.skin); } catch (e2) {}
        location.reload();
      });
      crumbs.appendChild(sw);
    }

    // 方塊地圖
    document.querySelectorAll('.tilemap').forEach(function (el) {
      var here = parseInt(el.dataset.here || '0', 10);
      el.innerHTML = '';
      PREFS.forEach(function (p) {
        var a = document.createElement('a');
        a.className = 'tile' + (p[0] === here ? ' here' : '');
        a.href = pdir + file(p[0]);
        a.dataset.region = p[4];
        a.dataset.code = p[0];
        a.style.gridColumn = (p[5] + 1);
        a.style.gridRow = (p[6] + 1);
        a.title = p[1];
        a.innerHTML = '<span class="tile-name">' + short(p[1]) + '</span><span class="tile-num">' + p[0] + '</span>';
        el.appendChild(a);
      });
    });

    // 一覽頁的地方清單
    document.querySelectorAll('ul.pref-list[data-region]').forEach(function (ul) {
      PREFS.filter(function (p) { return p[4] === ul.dataset.region; }).forEach(function (p) {
        var li = document.createElement('li');
        li.innerHTML = '<a href="' + pdir + file(p[0]) + '"><span class="pl-num">' + (p[0] < 10 ? '0' : '') + p[0] + '</span>' +
          '<span class="pl-name">' + p[1] + '</span><span class="pl-kana" lang="ja">' + p[2] + '</span></a>';
        ul.appendChild(li);
      });
    });
  });
})();

/* 因果句的出處上標（課程頁由 shared/study.js 做，各縣篇不載入 study.js，所以這裡做最小版本）：
   有 data-src 的元素句尾加上標，點了打開頁尾資料來源並捲到那句原文短句 */
document.addEventListener('DOMContentLoaded', function () {
  var det = document.querySelector('details.sources');
  document.querySelectorAll('[data-src]').forEach(function (el) {
    var sup = document.createElement('sup');
    sup.className = 'claim-cite';
    sup.innerHTML = el.dataset.src.split(/\s+/).map(function (q) {
      return '<a href="#q' + q + '" title="' + (el.dataset.cert || '') + '">' + q + '</a>';
    }).join(',');
    el.appendChild(sup);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.claim-cite a');
    if (!a || !det) return;
    det.open = true;
    var t = document.getElementById(a.getAttribute('href').slice(1));
    if (t) { e.preventDefault(); t.scrollIntoView({ block: 'center' }); t.classList.add('flash'); setTimeout(function () { t.classList.remove('flash'); }, 1600); }
  });
});
