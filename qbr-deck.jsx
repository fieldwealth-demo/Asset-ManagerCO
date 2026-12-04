/* Quarterly Business Review as a native, landscape PowerPoint (16:9).
   Every slide is laid out for the 13.33 x 7.5 in canvas: native tables and
   charts, real text boxes (editable in PowerPoint), Field dark theme, the
   client's branding on the cover. Text edits made in the portal carry over;
   figures come from the same qbrData() the review shows. */

const QD = { bg: '111928', card: 'FFFFFF', line: '4B5563', rule: '374151', ink: 'F9FAFB', txt: 'E5E7EB', mut: '9CA3AF', grn: '31C48D', pri: '0E9F6E', amb: 'E3A008', red: 'F05252', blu: '76A9FA', gry: '6B7280', F: 'Inter' };
const QD_W = 13.333, QD_M = 0.5, QD_CW = QD_W - 2 * QD_M;

function qdLoad() {
  if (window.PptxGenJS) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load PowerPoint builder')); document.head.appendChild(s); });
}
const qdChg = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(0)}%`;
const qdUp = (x) => (x >= 0 ? QD.grn : QD.red);
const qdGoal = (x) => (x >= 1 ? QD.grn : x >= 0.9 ? QD.ink : QD.amb);

function qbrPptx(d, secs, ed, prevEd, meta, cover) {
  const P = d.P, c = qbrCopy(d);
  const V = (k, dflt) => (ed[k] != null ? ed[k] : dflt);
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; pptx.title = cover.title;
  pptx.defineSlideMaster({
    title: 'QBR', background: { color: QD.bg },
    objects: [
      { rect: { x: QD_M, y: 7.02, w: QD_CW, h: 0.01, fill: { color: QD.rule } } },
      { text: { text: cover.footer || '', options: { x: QD_M, y: 7.07, w: 9, h: 0.3, fontFace: QD.F, fontSize: 10, color: QD.mut } } },
    ],
    slideNumber: { x: QD_W - 1.2, y: 7.07, w: 0.7, h: 0.3, fontFace: QD.F, fontSize: 10, color: QD.mut, align: 'right' },
  });
  const tx = (s, text, o) => s.addText(text, { fontFace: QD.F, color: QD.ink, margin: 0, valign: 'top', ...o });
  const card = (s, x, y, w, h, o = {}) => s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: QD.card, transparency: 95 }, line: { color: QD.line, width: 0.75 }, ...o });
  const lbl = (s, text, x, y, w, color) => tx(s, String(text).toUpperCase(), { x, y, w, h: 0.25, fontSize: 9, bold: true, color: color || QD.mut, charSpacing: 1 });
  const slide = (id, dfltTitle, sub) => {
    const s = pptx.addSlide({ masterName: 'QBR' });
    tx(s, V(`${id}.title`, dfltTitle), { x: QD_M, y: 0.32, w: QD_CW, h: 0.55, fontSize: 26, bold: true });
    tx(s, sub || `${P.label}${d.bq ? ' · ' + d.bq.name : ' · firm-wide'}`, { x: QD_M, y: 0.86, w: QD_CW, h: 0.3, fontSize: 12, color: QD.mut });
    return s;
  };
  const soundBite = (s, id, y = 6.2) => {
    const t = V(`${id}.so`, c.so[id] || ''); if (!t) return;
    s.addShape(pptx.ShapeType.roundRect, { x: QD_M, y, w: QD_CW, h: 0.62, rectRadius: 0.06, fill: { color: QD.pri, transparency: 88 }, line: { color: QD.grn, width: 0.75 } });
    s.addShape(pptx.ShapeType.rect, { x: QD_M, y, w: 0.06, h: 0.62, fill: { color: QD.grn }, line: { color: QD.grn, width: 0 } });
    tx(s, t, { x: QD_M + 0.25, y, w: QD_CW - 0.4, h: 0.62, fontSize: 13, valign: 'middle' });
  };
  const cell = (text, o = {}) => ({ text: String(text), options: { fontFace: QD.F, fontSize: 12, color: QD.txt, valign: 'middle', ...o } });
  const head = (text, o = {}) => cell(String(text).toUpperCase(), { fontSize: 9, bold: true, color: QD.mut, ...o });
  const table = (s, rows, o) => s.addTable(rows, { fontFace: QD.F, border: { type: 'solid', pt: 0.5, color: QD.rule }, fill: { color: QD.bg }, margin: 0.06, ...o });
  const bar = (s, x, y, w, frac, color, h = 0.12) => {
    s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: h / 2, fill: { color: QD.rule }, line: { color: QD.rule, width: 0 } });
    if (frac > 0) s.addShape(pptx.ShapeType.roundRect, { x, y, w: Math.max(h, w * Math.min(1, frac)), h, rectRadius: h / 2, fill: { color }, line: { color, width: 0 } });
  };
  const chartBase = { catAxisLabelColor: QD.mut, valAxisLabelColor: QD.mut, catAxisLabelFontFace: QD.F, valAxisLabelFontFace: QD.F, catAxisLabelFontSize: 10, valAxisLabelFontSize: 9, valGridLine: { color: QD.rule, style: 'dash', size: 0.5 }, catAxisLineShow: true, catAxisLineColor: QD.line, valAxisLineShow: false, showLegend: false, dataLabelColor: QD.ink, dataLabelFontSize: 9, dataLabelFontFace: QD.F };
  const fmt$ = (m) => qbrM(m).replace('−', '-');

  /* 1 · Cover */
  {
    const s = pptx.addSlide(); s.background = { color: QD.bg };
    let bx = 0.7;
    if (cover.logo) { s.addImage({ data: cover.logo, x: 0.7, y: 0.6, h: 0.45, w: 0.45 * (cover.logoAr || 3), sizing: { type: 'contain', w: 0.45 * (cover.logoAr || 3), h: 0.45 } }); bx = 0.7 + 0.45 * (cover.logoAr || 3) + 0.15; }
    if (cover.brandName) tx(s, cover.brandName, { x: bx, y: 0.62, w: 6, h: 0.42, fontSize: 16, bold: true, valign: 'middle' });
    s.addShape(pptx.ShapeType.rect, { x: 0.7, y: 2.35, w: QD_W - 1.4, h: 0.035, fill: { color: QD.grn }, line: { color: QD.grn, width: 0 } });
    tx(s, 'QUARTERLY BUSINESS REVIEW', { x: 0.7, y: 2.6, w: QD_W - 1.4, h: 0.35, fontSize: 13, bold: true, color: QD.grn, charSpacing: 4 });
    tx(s, cover.title, { x: 0.7, y: 3.05, w: QD_W - 1.4, h: 1.0, fontSize: 44, bold: true });
    tx(s, `${P.label}${d.bq ? ' · ' + d.bq.name : ''}`, { x: 0.7, y: 4.1, w: QD_W - 1.4, h: 0.45, fontSize: 20, color: 'D1D5DB' });
    s.addShape(pptx.ShapeType.rect, { x: 0.7, y: 5.45, w: QD_W - 1.4, h: 0.01, fill: { color: QD.rule }, line: { color: QD.rule, width: 0 } });
    const meta3 = [['PREPARED FOR', cover.forWho, cover.forRole], cover.poweredBy ? ['POWERED BY', 'Field', 'fieldwealth.ai'] : null, ['DATE', cover.date, `Reporting period: ${P.label} · Data as of ${cover.asOf}`]].filter(Boolean);
    const cw = (QD_W - 1.4) / 3;
    meta3.forEach(([k, v, sub], i) => {
      const x = 0.7 + (i === meta3.length - 1 ? 2 : i) * cw;
      lbl(s, k, x, 5.62, cw - 0.2);
      tx(s, v || '', { x, y: 5.9, w: cw - 0.2, h: 0.35, fontSize: 14, bold: true });
      tx(s, sub || '', { x, y: 6.25, w: cw - 0.2, h: 0.4, fontSize: 11, color: QD.mut });
    });
  }

  /* 2 · Executive summary: two rows of tiles (quarter / YTD) + key points */
  {
    const s = pptx.addSlide({ masterName: 'QBR' });
    tx(s, `EXECUTIVE SUMMARY · ${P.label}${d.bq ? ' · ' + d.bq.name : ''}`.toUpperCase(), { x: QD_M, y: 0.32, w: QD_CW, h: 0.3, fontSize: 11, bold: true, color: QD.grn, charSpacing: 2 });
    tx(s, V('h1', c.h1), { x: QD_M, y: 0.62, w: QD_CW, h: 0.6, fontSize: 28, bold: true });
    tx(s, V('lede', c.lede), { x: QD_M, y: 1.25, w: QD_CW, h: 0.45, fontSize: 14, color: QD.mut });
    const rv = (x) => `${x >= 0 ? '+' : ''}${fmt$(x)}`;
    const rows = [
      [P.isQ ? P.label : 'Period', [
        ['Inflows', fmt$(d.sales), `${qbrP(d.toGoal)} to goal · ${qdChg(d.yoy)} YoY`, QD.grn],
        ['Net flows', fmt$(d.net), `${qbrP(d.netToGoal)} to goal · ${qdChg(d.netYoy)} YoY`],
        ['Inflow revenue', rv(d.revIn), `Annualized · ${qdChg(d.revIn / d.pyQRev.in - 1)} YoY`],
        ['Net flow revenue', rv(d.rev), `Annualized · ${qdChg((d.rev - d.pyQRev.net) / Math.abs(d.pyQRev.net))} YoY`]]],
      [`Year to date · ${P.endLbl}`, [
        ['Inflows', fmt$(d.ytd), `${qbrP(d.ytdToGoal)} of YTD goal · ${qdChg(d.ytdYoy)} YoY`],
        ['Net flows', fmt$(d.ytdNet), `${qbrP(d.ytdNetToGoal)} of YTD goal · ${qdChg(d.ytdNetYoy)} YoY`],
        ['Inflow revenue', rv(d.ytdRev.in), `Annualized · ${qdChg(d.ytdRev.in / d.pyYtdRev.in - 1)} YoY`],
        ['Net flow revenue', rv(d.ytdRev.net), `Annualized · ${qdChg((d.ytdRev.net - d.pyYtdRev.net) / Math.abs(d.pyYtdRev.net))} YoY`]]],
    ];
    const X0 = QD_M, AW = 7.9, gap = 0.14, cw = (AW - 3 * gap) / 4;
    rows.forEach(([h, ts], r) => {
      const y0 = 1.95 + r * 2.42;
      lbl(s, h, X0, y0, AW, QD.grn);
      ts.forEach(([l, v, sub, col], i) => {
        const x = X0 + i * (cw + gap), y = y0 + 0.3;
        card(s, x, y, cw, 1.95);
        lbl(s, l, x + 0.15, y + 0.15, cw - 0.3);
        tx(s, v, { x: x + 0.15, y: y + 0.45, w: cw - 0.3, h: 0.55, fontSize: 24, bold: true, color: col || QD.ink });
        tx(s, sub, { x: x + 0.15, y: y + 1.1, w: cw - 0.3, h: 0.7, fontSize: 10.5, color: QD.mut });
      });
    });
    const kx = X0 + AW + 0.25, kw = QD_CW - AW - 0.25;
    card(s, kx, 1.95, kw, 4.8);
    lbl(s, 'Key points', kx + 0.25, 2.12, kw - 0.5);
    const pts = c.kp.map((t, i) => V('kp.' + i, t));
    s.addText(pts.map((t, i) => ({ text: t, options: { bullet: { code: '25CF' }, color: /^Watch/i.test(t) ? QD.amb : QD.ink, breakLine: i < pts.length - 1, paraSpaceAfter: 10 } })),
      { x: kx + 0.25, y: 2.45, w: kw - 0.45, h: 4.2, fontFace: QD.F, fontSize: 14, valign: 'top', margin: 0 });
  }

  const S = {};
  S.results = () => {
    const s = slide('results', 'Inflows & net flows vs. goal');
    const qs = d.qs, labels = qs.map(q => q.lbl + (q.partial ? ' QTD' : ''));
    const combo = (key, pyKey, goalKey, x, title) => {
      lbl(s, title, x, 1.3, 6);
      s.addChart([
        { type: pptx.ChartType.bar, data: [{ name: 'Last year', labels, values: qs.map(q => Math.round(q[pyKey])) }, { name: 'This year', labels, values: qs.map(q => Math.round(q[key])) }], options: { barDir: 'col', barGapWidthPct: 60, chartColors: [QD.gry, QD.pri] } },
        { type: pptx.ChartType.line, data: [{ name: 'Goal', labels, values: qs.map(q => Math.round(q[goalKey])) }], options: { chartColors: [QD.amb], lineSize: 2, lineDash: 'dash', lineDataSymbol: 'none' } },
      ], { x, y: 1.55, w: 6.0, h: 2.75, ...chartBase, showLegend: true, legendPos: 'b', legendColor: QD.mut, legendFontSize: 9, legendFontFace: QD.F, valAxisLabelFormatCode: '$#,##0"M"' });
    };
    combo('sales', 'py', 'goal', QD_M, 'Inflows by quarter ($M)');
    combo('net', 'pyNet', 'netGoal', QD_M + 6.33, 'Net flows by quarter ($M)');
    const g = (x) => cell(qbrP(x), { align: 'right', bold: true, color: qdGoal(x) });
    const r = (l, a, py, y, tg, b, bpy, by, btg) => [cell(l, { bold: true, color: QD.ink }), cell(fmt$(a), { align: 'right', color: QD.ink }), cell(fmt$(py), { align: 'right', color: QD.mut }), cell(qdChg(y), { align: 'right', color: qdUp(y) }), g(tg), cell(fmt$(b), { align: 'right', color: QD.ink }), cell(fmt$(bpy), { align: 'right', color: QD.mut }), cell(qdChg(by), { align: 'right', color: qdUp(by) }), g(btg)];
    table(s, [
      [cell(''), head(P.label, { colspan: 4, align: 'center', color: QD.grn }), head(`Year to date · ${P.endLbl}`, { colspan: 4, align: 'center', color: QD.grn })],
      [cell(''), ...['Actual', 'Last year', 'YoY', 'To goal', 'Actual', 'Last year', 'YoY', 'To goal'].map(t => head(t, { align: 'right' }))],
      r('Inflows', d.sales, d.py, d.yoy, d.toGoal, d.ytd, d.pyYtd, d.ytdYoy, d.ytdToGoal),
      r('Net flows', d.net, d.pyNet, d.netYoy, d.netToGoal, d.ytdNet, d.pyYtdNet, d.ytdNetYoy, d.ytdNetToGoal),
    ], { x: QD_M, y: 4.55, w: QD_CW, colW: [2.33, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25], rowH: 0.36, fontSize: 13 });
    soundBite(s, 'results');
  };
  S.vehicle = () => {
    const s = slide('vehicle', 'Results by vehicle');
    const n = (x, o = {}) => cell(fmt$(x), { align: 'right', color: x < 0 ? QD.red : QD.ink, ...o });
    const y = (x) => cell(qdChg(x), { align: 'right', color: qdUp(x) });
    const rows = [
      [cell(''), head('Inflows', { colspan: 3, align: 'center', color: QD.grn }), head('Net flows', { colspan: 3, align: 'center', color: QD.grn }), head('AUM', { colspan: 2, align: 'center', color: QD.grn })],
      [head('Vehicle'), ...[P.short, 'YoY', 'Revenue', P.short, 'YoY', 'Revenue', 'End of period', 'Revenue'].map(t => head(t, { align: 'right' }))],
      ...d.veh.map(v => [cell(v.name, { bold: true, color: QD.ink }), n(v.sales), y(v.yoy), n(v.revIn, { color: QD.txt }), n(v.net), y(v.netYoy), n(v.rev, { color: QD.txt }), n(v.aum), n(v.aumRev, { color: QD.txt })]),
      [cell('Total', { bold: true, color: QD.ink }), n(d.sales, { bold: true }), y(d.yoy), n(d.revIn, { bold: true }), n(d.net, { bold: true }), y(d.netYoy), n(d.rev, { bold: true }), n(d.aum, { bold: true }), n(d.aumRev, { bold: true })],
    ];
    table(s, rows, { x: QD_M, y: 1.35, w: QD_CW, colW: [2.73, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2], rowH: 0.5, fontSize: 13 });
    tx(s, `Revenue = annualized net management fee at each vehicle's rate (${d.veh.map(v => `${v.name.split(' ')[0]} ${v.bps} bps`).join(' · ')}): on inflows, on net flows (inflows less outflows), and on AUM at period end.`, { x: QD_M, y: 5.5, w: QD_CW, h: 0.5, fontSize: 10, color: QD.mut });
    soundBite(s, 'vehicle');
  };
  S.focus = () => {
    const s = slide('focus', 'Focus strategies: opportunity & share', `${P.label} · inflows to goal, market opportunity, share and AUM`);
    const F = d.focus; if (!F.length) { tx(s, 'No focus strategies for this boutique.', { x: QD_M, y: 1.5, w: QD_CW, h: 0.4, fontSize: 14, color: QD.mut }); return; }
    const cols = F.length > 1 ? 2 : 1, rowsN = Math.ceil(F.length / cols), gw = 0.25, cw = (QD_CW - (cols - 1) * gw) / cols, ch = (4.55 - (rowsN - 1) * 0.2) / rowsN;
    F.forEach((f, i) => {
      const x = QD_M + (i % cols) * (cw + gw), y = 1.3 + Math.floor(i / cols) * (ch + 0.2);
      card(s, x, y, cw, ch);
      tx(s, f.name, { x: x + 0.2, y: y + 0.15, w: cw * 0.5, h: 0.35, fontSize: 16, bold: true });
      tx(s, `${f.veh}  ·  AUM ${fmt$(f.aum)} (${qdChg(f.aumYoy)} YoY)`, { x: x + cw * 0.42, y: y + 0.18, w: cw * 0.58 - 0.2, h: 0.3, fontSize: 10.5, color: QD.mut, align: 'right' });
      const lw = cw * 0.6;
      bar(s, x + 0.2, y + 0.65, lw - 1.1, f.toGoal, f.toGoal >= 0.95 ? QD.pri : QD.amb, 0.14);
      tx(s, `${qbrP(f.toGoal)} to goal`, { x: x + lw - 0.85, y: y + 0.58, w: 1.0, h: 0.28, fontSize: 11, bold: true, color: qdGoal(f.toGoal) });
      const st = [[fmt$(f.sales), `Inflows ${qdChg(f.yoy)}`], [fmt$(f.cat), 'Mkt opp.'], [fmt$(f.yours), 'Yours (packs)'], [qbrP(f.share, 1), `Share ${(f.share - f.pyShare) >= 0 ? '+' : '−'}${Math.abs((f.share - f.pyShare) * 100).toFixed(1)} pts`]];
      const sw = (lw - 0.2) / 4;
      st.forEach(([v, l], j) => {
        tx(s, v, { x: x + 0.2 + j * sw, y: y + 1.0, w: sw - 0.05, h: 0.35, fontSize: 13, bold: true, color: j === 3 ? qdUp(f.share - f.pyShare) : QD.ink });
        tx(s, l, { x: x + 0.2 + j * sw, y: y + 1.35, w: sw, h: 0.25, fontSize: 9, color: QD.mut });
      });
      s.addChart(pptx.ChartType.bar, [{ name: 'Mkt share', labels: f.trend.map(t => t.lbl), values: f.trend.map(t => Math.round(t.v * 1000) / 10) }],
        { x: x + lw + 0.05, y: y + 0.5, w: cw - lw - 0.2, h: ch - 0.6, barDir: 'col', chartColors: [QD.blu], ...chartBase, valAxisHidden: true, valGridLine: { style: 'none' }, showValue: true, dataLabelFormatCode: '0.0"%"', catAxisLabelFontSize: 8, barGapWidthPct: 40 });
    });
    tx(s, 'Market share = your sales as reported in the data packs ÷ market opportunity in the same packs. Muni Ladder SMA uses the Morgan Stanley and LPL packs only.', { x: QD_M, y: 5.88, w: QD_CW, h: 0.3, fontSize: 9.5, color: QD.mut });
    soundBite(s, 'focus', 6.25);
  };
  S.channel = () => {
    const s = slide('channel', 'Results by channel');
    const chNet = (x) => { const p = x.py - (x.py * d.pyRr); return p ? (x.net - p) / Math.abs(p) : 0; };
    table(s, [
      [head('Channel'), ...[`${P.short} inflows`, 'YoY', '% of inflows', 'Net flows', 'YoY'].map(t => head(t, { align: 'right' }))],
      ...d.chan.map(x => [cell(x.name, { bold: true, color: QD.ink }), cell(fmt$(x.sales), { align: 'right', color: QD.ink }), cell(qdChg(x.yoy), { align: 'right', color: qdUp(x.yoy) }), cell(qbrP(x.mix), { align: 'right', color: QD.mut }), cell(fmt$(x.net), { align: 'right', color: QD.ink }), cell(qdChg(chNet(x)), { align: 'right', color: qdUp(chNet(x)) })]),
      [cell('Total', { bold: true, color: QD.ink }), cell(fmt$(d.sales), { align: 'right', bold: true, color: QD.ink }), cell(qdChg(d.yoy), { align: 'right', color: qdUp(d.yoy) }), cell('100%', { align: 'right', color: QD.mut }), cell(fmt$(d.net), { align: 'right', bold: true, color: QD.ink }), cell(qdChg(d.netYoy), { align: 'right', color: qdUp(d.netYoy) })],
    ], { x: QD_M, y: 1.35, w: 7.3, colW: [2.1, 1.1, 0.9, 1.1, 1.1, 1.0], rowH: 0.52 });
    lbl(s, `Inflows by channel · ${P.short} vs. last year ($M)`, 8.1, 1.35, 4.7);
    s.addChart(pptx.ChartType.bar, [{ name: 'Last year', labels: d.chan.map(x => x.name), values: d.chan.map(x => Math.round(x.py)) }, { name: 'This year', labels: d.chan.map(x => x.name), values: d.chan.map(x => Math.round(x.sales)) }],
      { x: 8.0, y: 1.6, w: 4.83, h: 4.1, barDir: 'bar', chartColors: [QD.gry, QD.pri], ...chartBase, showLegend: true, legendPos: 'b', legendColor: QD.mut, legendFontSize: 9, catAxisOrientation: 'maxMin', valAxisLabelFormatCode: '$#,##0', barGapWidthPct: 50 });
    soundBite(s, 'channel');
  };
  S.clients = () => {
    const s = slide('clients', 'Top clients');
    table(s, [
      [head('#'), head('Client'), head('Channel'), ...[`${P.short} inflows`, 'YoY', 'YTD', 'Rank chg.'].map(t => head(t, { align: 'right' }))],
      ...d.clients.map(x => { const dr = x.pyRank - x.rank; return [cell(x.rank, { color: QD.mut }), cell(x.name, { bold: true, color: QD.ink }), cell(x.chan, { color: QD.mut }), cell(fmt$(x.sales), { align: 'right', color: QD.ink }), cell(qdChg(x.yoy), { align: 'right', color: qdUp(x.yoy) }), cell(fmt$(x.ytd), { align: 'right', color: QD.mut }), cell(dr > 0 ? '▲' + dr : dr < 0 ? '▼' + -dr : '—', { align: 'right', color: dr > 0 ? QD.grn : dr < 0 ? QD.red : QD.mut })]; }),
    ], { x: QD_M, y: 1.3, w: QD_CW, colW: [0.5, 4.1, 2.3, 1.45, 1.2, 1.45, 1.33], rowH: 0.4, fontSize: 12 });
    soundBite(s, 'clients');
  };
  S.roi = () => {
    const s = slide('roi', "What's working: signals, segments & campaigns", `${P.label} · what moved inflows`);
    const k = [['Incremental inflows', fmt$(d.roi.inc), `${qbrP(d.roi.liftPct, 1)} lift over run rate`, QD.grn], ['Revenue value', fmt$(d.roi.val), `Life-of-asset fees at ${QBR_FEE_BPS} bps`], ['Assets retained', fmt$(d.roi.ret), 'Retention Risk signals acted on'], ['Signals converted', d.roi.sigConv.toLocaleString('en-US'), 'Followed by inflows within 30 days']];
    const cw = 2.9;
    k.forEach(([l, v, sub, col], i) => { const x = QD_M + (i % 2) * (cw + 0.15), y = 1.3 + Math.floor(i / 2) * 1.32; card(s, x, y, cw, 1.2); lbl(s, l, x + 0.15, y + 0.12, cw - 0.3); tx(s, v, { x: x + 0.15, y: y + 0.38, w: cw - 0.3, h: 0.45, fontSize: 22, bold: true, color: col || QD.ink }); tx(s, sub, { x: x + 0.15, y: y + 0.85, w: cw - 0.3, h: 0.3, fontSize: 9.5, color: QD.mut }); });
    lbl(s, 'Campaigns & events · ROI', QD_M, 4.02, 6);
    table(s, d.roi.events.slice(0, 4).map(e => [cell(e.name, { color: QD.ink }), cell(`${fmt$(e.lift)} lift`, { align: 'right', color: QD.mut }), cell(`${e.roi.toFixed(1)}x`, { align: 'right', bold: true, color: e.roi >= 1 ? QD.grn : QD.amb })]), { x: QD_M, y: 4.3, w: 5.95, colW: [3.75, 1.3, 0.9], rowH: 0.36 });
    const rx = 6.85, rw = QD_CW - (rx - QD_M);
    card(s, rx, 1.3, rw, 4.55);
    const rowL = (arr, y0, good, title) => {
      lbl(s, title, rx + 0.25, y0, rw - 0.5, good ? QD.grn : QD.amb);
      arr.forEach(([n, x], i) => { const y = y0 + 0.32 + i * 0.42; tx(s, n, { x: rx + 0.25, y, w: 2.9, h: 0.3, fontSize: 12, color: QD.ink, valign: 'middle' }); bar(s, rx + 3.2, y + 0.09, rw - 4.15, x / 2.8, good ? QD.grn : QD.amb, 0.13); tx(s, `${x.toFixed(1)}x`, { x: rx + rw - 0.8, y, w: 0.6, h: 0.3, fontSize: 12, bold: true, align: 'right', color: good ? QD.grn : QD.amb, valign: 'middle' }); });
    };
    rowL(QBR_LIFT.worked, 1.5, true, 'What worked · inflow lift');
    rowL(QBR_LIFT.didnt, 3.55, false, "What didn't");
    tx(s, 'Lift: daily inflow run rate 30 days after a touch vs. 30 days before. Incremental inflows and ROI from the ROI Center ledger; each dollar counted once.', { x: rx + 0.25, y: 5.2, w: rw - 0.5, h: 0.55, fontSize: 9.5, color: QD.mut });
    soundBite(s, 'roi');
  };
  S.proof = () => {
    const s = slide('proof', 'Proof points', `${P.label} · results we can point to, with the action behind each one`);
    const cw = (QD_CW - 0.25) / 2, ch = 2.25;
    c.proof.slice(0, 4).forEach((p, i) => {
      const x = QD_M + (i % 2) * (cw + 0.25), y = 1.35 + Math.floor(i / 2) * (ch + 0.25);
      card(s, x, y, cw, ch);
      lbl(s, p.tag, x + 0.3, y + 0.25, cw - 2.4, QD.grn);
      tx(s, V(`pf.${i}.h`, p.h), { x: x + 0.3, y: y + 0.6, w: cw - 2.5, h: 0.65, fontSize: 17, bold: true });
      tx(s, V(`pf.${i}.d`, p.d), { x: x + 0.3, y: y + 1.3, w: cw - 2.5, h: 0.8, fontSize: 12, color: QD.mut });
      tx(s, p.big, { x: x + cw - 2.15, y: y + 0.5, w: 1.95, h: 1.2, fontSize: 34, bold: true, color: QD.grn, align: 'right', valign: 'middle' });
    });
  };
  S.priorities = () => {
    const s = slide('priorities', 'Priorities: progress & next quarter');
    const dflt = qbrProgressDefaults(d);
    const prevHas = Object.keys(prevEd).some(x => x.startsWith('pri.n.'));
    const carried = !prevHas ? [] : [0, 1, 2, 3, 4].map(i => (prevEd['pri.n.' + i] != null ? prevEd['pri.n.' + i] : (meta.prevNext || [])[i])).filter(x => x != null && x.trim() && !/^Decision needed|\[add/i.test(x));
    const items = carried.length ? carried.map(t => ({ t, s: 'Update', r: 'Add the result' })) : dflt;
    const lw = 7.1;
    card(s, QD_M, 1.3, lw, 4.7);
    lbl(s, "Last quarter's priorities · progress", QD_M + 0.25, 1.45, lw - 0.5);
    items.forEach((it, i) => {
      const y = 1.8 + i * 0.82, st = V(`pri.s.${i}`, it.s), sl = String(st).toLowerCase();
      const col = sl.startsWith('done') ? QD.grn : sl.startsWith('on track') ? QD.blu : sl.startsWith('behind') ? QD.amb : QD.mut;
      tx(s, V(`pri.p.${i}`, it.t), { x: QD_M + 0.25, y, w: lw - 1.9, h: 0.32, fontSize: 13, bold: true });
      tx(s, V(`pri.r.${i}`, it.r), { x: QD_M + 0.25, y: y + 0.32, w: lw - 1.9, h: 0.28, fontSize: 11, color: QD.mut });
      s.addShape(pptx.ShapeType.roundRect, { x: QD_M + lw - 1.45, y: y + 0.08, w: 1.2, h: 0.34, rectRadius: 0.17, fill: { color: col, transparency: 85 }, line: { color: col, width: 0.75 } });
      tx(s, st, { x: QD_M + lw - 1.45, y: y + 0.08, w: 1.2, h: 0.34, fontSize: 10.5, bold: true, color: col, align: 'center', valign: 'middle' });
      if (i < items.length - 1) s.addShape(pptx.ShapeType.line, { x: QD_M + 0.25, y: y + 0.72, w: lw - 0.5, h: 0, line: { color: QD.rule, width: 0.5 } });
    });
    const rx = QD_M + lw + 0.25, rw = QD_CW - lw - 0.25;
    const list = (title, arr, key, y, h, color) => {
      card(s, rx, y, rw, h); lbl(s, title, rx + 0.25, y + 0.15, rw - 0.5, color);
      const t = arr.map((x, i) => V(`${key}.${i}`, x));
      s.addText(t.map((x, i) => ({ text: x, options: { bullet: { code: '25CF' }, breakLine: i < t.length - 1, paraSpaceAfter: 6 } })), { x: rx + 0.25, y: y + 0.45, w: rw - 0.45, h: h - 0.55, fontFace: QD.F, fontSize: 12, color: QD.ink, valign: 'top', margin: 0 });
    };
    list('Headwinds', c.head, 'pri.h', 1.3, 1.85, QD.amb);
    list('Next-quarter priorities', c.next, 'pri.n', 3.3, 2.7, QD.grn);
  };
  S.notes = () => {
    const s = slide('notes', 'Additional commentary');
    card(s, QD_M, 1.35, QD_CW, 5.3);
    tx(s, V('notes.body', 'Add commentary: market backdrop, product launches, team changes, or anything the numbers need explained.'), { x: QD_M + 0.3, y: 1.6, w: QD_CW - 0.6, h: 4.8, fontSize: 15, color: QD.txt });
  };
  secs.filter(([, on]) => on).forEach(([id]) => S[id] && S[id]());
  return pptx;
}

/* Build and save the deck. Returns a promise. */
async function qbrDownloadPptx(args) {
  await qdLoad();
  if (args.cover.logo) {
    args.cover.logoAr = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i.width / i.height || 3); i.onerror = () => ok(3); i.src = args.cover.logo; });
  }
  const pptx = qbrPptx(args.d, args.secs, args.ed, args.prevEd, args.meta, args.cover);
  const blob = await pptx.write({ outputType: 'blob' });
  const name = String(args.file).replace(/[\\/:*?"<>|]+/g, '-').trim() + '.pptx';
  if (window.ampSave) return window.ampSave(name, blob);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  return 'saved';
}

Object.assign(window, { qbrPptx, qbrDownloadPptx });
