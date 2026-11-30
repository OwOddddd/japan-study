/* 課外測驗頁的啟動程式。<body data-ch="guide|scenario|puzzle|locate"> */
(function () {
  var D = window.Drill, type = document.body.dataset.ch, app = document.getElementById('app');
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var seen = {}, credits = [];
  DRILL_CH[type].forEach(function (s, i) {
    app.appendChild(el('h2', '', D.esc(s.title)));
    app.appendChild(el('p', 'small', D.esc(s.intro)));
    var host = el('div'); app.appendChild(host);
    s.ids.forEach(function (id) {
      var q = D.getQ(id);
      if (q && q.photo && !seen[q.photo.page]) { seen[q.photo.page] = 1; credits.push({ p: q.photo, n: i + 1 }); }
    });
    D.mountRun(host, { runKey: 'ch-' + type + '-' + (i + 1), ids: s.ids, feedback: true, kind: 'misc', title: s.title, photoOnce: true });
  });
  var box = document.getElementById('photo-credits');
  if (box && credits.length) {
    box.querySelector('ol').innerHTML = credits.map(function (c) {
      return '<li>第 ' + c.n + ' 關：' + D.esc(c.p.author) + '／<a href="' + c.p.licUrl + '" target="_blank" rel="noopener">' + D.esc(c.p.lic) + '</a>／<a href="' + c.p.page + '" target="_blank" rel="noopener">Wikimedia Commons</a></li>';
    }).join('');
  } else if (box) box.remove();
})();
