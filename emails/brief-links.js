/* Shared by every brief / review email.
   - ?role=ext|int|spec shows the matching [data-role] blocks (wholesaler emails)
   - ?scope=region|national shows the matching [data-scope] blocks (leadership emails)
   - ?embed=1 (read inside the portal) turns names, signal pills and figures into
     links: clicking posts {ampGo: target} to the portal, which opens the team
     profile or the pre-filtered dashboard in a pop-up over the brief. */
(function () {
  var p = new URLSearchParams(location.search);
  var role = p.get('role') || 'ext', scope = p.get('scope') || 'region';
  var swap = function (t) { return t; };
  // ?sub={"From":"To",...} swaps names into the same layout (other regions,
  // salespeople and firms). One pass, longest names first, so swaps never chain.
  try {
    var map = JSON.parse(p.get('sub') || '{}'), keys = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
    if (keys.length) {
      var rx = new RegExp('\\b(' + keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'g');
      var sw = function (t) { return t.replace(rx, function (m) { return map[m]; }); };
      swap = sw;
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) n.nodeValue = sw(n.nodeValue);
      document.querySelectorAll('[data-go],[data-label]').forEach(function (e) {
        ['data-go', 'data-label'].forEach(function (a) { if (e.hasAttribute(a)) e.setAttribute(a, sw(e.getAttribute(a))); });
      });
    }
  } catch (e) {}
  // ?plabel= is the data period chosen in the subscription (e.g. MTD, October,
  // Last week, Oct 1–Nov 15); [data-period] templates carry it as {p}.
  var pl = p.get('plabel');
  if (pl) document.querySelectorAll('[data-period]').forEach(function (e) { e.textContent = e.getAttribute('data-period').replace(/\{p\}/g, pl); });
  // Leadership briefs tag their links with the brief's firm or region so the
  // dashboard opens on the same slice (see brief-popup.jsx).
  var root = document.documentElement, ctx = root.getAttribute('data-amp-ctx') || '';
  if (ctx && scope === 'region' && root.getAttribute('data-amp-region')) ctx += ';region:' + root.getAttribute('data-amp-region');
  ctx = swap(ctx);
  // ?h1= replaces the greeting when a leader views someone else's brief.
  var h1 = p.get('h1');
  if (h1) document.querySelectorAll('h1').forEach(function (e) { e.textContent = h1; });
  document.querySelectorAll('[data-role]').forEach(function (e) {
    if (e.getAttribute('data-role').split(' ').indexOf(role) < 0) e.style.display = 'none';
  });
  document.querySelectorAll('[data-scope]').forEach(function (e) {
    if (e.getAttribute('data-scope').split(' ').indexOf(scope) < 0) e.style.display = 'none';
  });
  // Scorecard heat cells in the emails were baked with the old Tailwind ramp;
  // re-shade them on the Field ramp (Error red -> orange -> Warning amber -> green).
  try {
    var OLD = [[239, 68, 68], [249, 115, 22], [234, 179, 8], [132, 204, 22], [16, 185, 129]];
    var NEW = [[240, 82, 82], [255, 138, 76], [227, 160, 8], [49, 196, 141], [14, 159, 110]];
    var at = function (R, t) { var x = Math.max(0, Math.min(1, t)) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), f = x - i; return R[i].map(function (v, j) { return Math.round(v + (R[i + 1][j] - v) * f); }); };
    document.querySelectorAll('.sv[style*="background"]').forEach(function (e) {
      var m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\)/.exec(e.getAttribute('style')); if (!m) return;
      var c = [+m[1], +m[2], +m[3]], best = 1e9, bt = 0;
      for (var s = 0; s <= 200; s++) { var o = at(OLD, s / 200), dd = Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) + Math.abs(o[2] - c[2]); if (dd < best) { best = dd; bt = s / 200; } }
      if (best > 40) return;
      var n = at(NEW, bt); e.style.background = 'rgba(' + n[0] + ',' + n[1] + ',' + n[2] + ',' + (m[4] || 1) + ')';
    });
  } catch (e) {}
  if (!p.get('embed')) return;
  var SIG = { 'Upsell': 'Upsell', 'Cross-sell': 'Cross-sell', 'Perf adv.': 'Performance Advantage', 'Fee adv.': 'Fee Advantage', 'Focus': 'Focus', 'Retention': 'Retention Risk', 'Risk': 'Retention Risk', 'Recovery': 'Fallen Angel', 'Coverage': 'activity:segA' };
  document.querySelectorAll('.nm').forEach(function (e) {
    if (e.hasAttribute('data-go') || e.hasAttribute('data-nolink')) return;
    e.setAttribute('data-go', 'team:' + e.textContent.split(' · ')[0].trim());
  });
  document.querySelectorAll('.add b').forEach(function (e) { if (!e.hasAttribute('data-go')) e.setAttribute('data-go', 'team:' + e.textContent.trim()); });
  document.querySelectorAll('.pill').forEach(function (e) {
    if (e.hasAttribute('data-go')) return;
    var k = e.textContent.split(' · ')[0].trim(), t = SIG[k];
    if (t) e.setAttribute('data-go', t.indexOf(':') > 0 ? t : 'signal:' + t);
  });
  var st = document.createElement('style');
  st.textContent = '[data-go]{cursor:pointer;transition:color .12s,filter .12s}' +
    '.nm[data-go]:hover,b[data-go]:hover,span[data-go]:not(.pill):hover{color:#31C48D;text-decoration:underline;text-underline-offset:3px}' +
    '.pill[data-go]:hover{filter:brightness(1.35)}' +
    '.card[data-go]:hover,.kpi[data-go]:hover{border-color:#31C48D}' +
    '.item[data-go]:hover .ttl{color:#31C48D}' +
    '.go-hint{font-size:11px;color:#6B7280;margin-left:6px}';
  document.head.appendChild(st);
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-go]');
    if (!a) { if (ev.target.closest('a[href="#"]')) ev.preventDefault(); return; }
    ev.preventDefault(); ev.stopPropagation();
    try { window.parent.postMessage({ ampGo: a.getAttribute('data-go'), label: (a.getAttribute('data-label') || a.textContent || '').trim().slice(0, 80), ctx: ctx }, '*'); } catch (e) {}
  }, true);
})();
