/* Quarterly Business Review — sales leadership managing up to the CEO, the
   board or (multi-boutique) an investment boutique. Firm-wide: the only filter
   is the boutique. Built from the same monthly inflows, outflows, goals, AUM,
   market opportunity and ROI ledger the Leadership views use.

   The review renders as a document in a frame so the brief exporters in
   brief-export.js turn it into a PDF or PowerPoint without new code:
     .em > .qhead (h1 + lede) + .kpis       -> executive summary slide
     .em > .sec (h2 + content)               -> one slide each
   The cover is drawn by the exporter. Text marked data-k is editable in place;
   edits are kept per period + boutique. Next-quarter priorities written in one
   review become the "last quarter's priorities" of the next. */

const QBR_TAB = ['lqbr', 'Quarterly Review', 'chart-pie'];
const QBR_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* Monthly firm-wide inflows, $M. t = 0 is Jan 2024; data through Oct 2026.
   Ties to the Leadership Monthly Review (Aug 2026 $512M, Sep 2026 $548M). */
const QBR_SALES = [
  330, 338, 360, 350, 365, 377, 410, 405, 440, 420, 412, 470,
  362, 371, 398, 385, 402, 415, 452, 447, 489, 466, 455, 520,
  418, 431, 472, 455, 476, 493, 520, 512, 548, 561,
];
const QBR_LAST = QBR_SALES.length - 1;
/* Sales goals: firm-wide and focus strategies only (no vehicle / channel goals yet). */
const QBR_GOALS = {
  2025: [355, 365, 390, 395, 405, 420, 440, 450, 470, 470, 475, 510],
  2026: [430, 440, 465, 470, 480, 495, 515, 525, 553, 560, 565, 600],
};
const QBR_RR_W = [0.01, -0.01, 0, 0.015, -0.005, 0.01, -0.01, 0.005, -0.015, 0, 0.01, -0.005];
const QBR_MKT_W = [0.012, -0.006, 0.009, -0.014, 0.008, 0.011, -0.004, 0.009, -0.01, 0.013, 0.006, 0.004];
const QBR_AUM0 = 39600;
const QBR_FEE_BPS = 46; // ROI Center default net management fee
/* Data refresh date: last day of the latest month loaded. */
const QBR_ASOF = new Date(2024 + Math.floor(QBR_LAST / 12), (QBR_LAST % 12) + 1, 0).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const QBR_LS_BRAND = 'amp_qbr_brand_v1';

/* Shares linear from Jan 2024 (a) to Oct 2026 (b): inflows (a/b), AUM (aa/ab);
   om = outflow rate relative to the firm average. */
const QBR_VEH = [
  { id: 'mf', name: 'Mutual funds', a: 0.46, b: 0.38, aa: 0.55, ab: 0.50, om: 1.18, bps: 55 },
  { id: 'etf', name: 'ETFs', a: 0.18, b: 0.25, aa: 0.12, ab: 0.17, om: 0.78, bps: 22 },
  { id: 'sma', name: 'SMAs & models', a: 0.20, b: 0.22, aa: 0.18, ab: 0.19, om: 0.82, bps: 35 },
  { id: 'cit', name: 'CITs', a: 0.11, b: 0.08, aa: 0.12, ab: 0.10, om: 1.05, bps: 30 },
  { id: 'pvt', name: 'Private & interval funds', a: 0.05, b: 0.07, aa: 0.03, ab: 0.04, om: 0.45, bps: 125 },
];
const QBR_CHAN = [
  { id: 'wh', name: 'Wirehouse', a: 0.36, b: 0.30 },
  { id: 'ibd', name: 'Independent BD', a: 0.27, b: 0.25 },
  { id: 'ria', name: 'RIA', a: 0.19, b: 0.28 },
  { id: 'bank', name: 'Bank & trust', a: 0.10, b: 0.10 },
  { id: 'ret', name: 'Retirement / DCIO', a: 0.08, b: 0.07 },
];
/* Focus strategies: inflow share (a→b), goal share (g), AUM share (aa→ab).
   Market share comes from the data packs on both sides (apples to apples):
   your sales as the packs report them (cov = share of your inflows the packs
   capture) ÷ market opportunity in the same packs (sa→sb). */
const QBR_FOCUS = [
  { id: 'pc', cov: 0.62, name: 'Private Credit', veh: 'Interval fund', a: 0.060, b: 0.145, g: 0.115, aa: 0.018, ab: 0.046, sa: 0.042, sb: 0.074, bq: 'crest' },
  { id: 'lg', cov: 0.74, name: 'Large Growth', veh: 'MF · ETF', a: 0.245, b: 0.256, g: 0.250, aa: 0.215, ab: 0.220, sa: 0.0385, sb: 0.042, bq: 'north' },
  { id: 'cp', cov: 0.71, name: 'Core Plus', veh: 'MF · ETF', a: 0.190, b: 0.140, g: 0.180, aa: 0.165, ab: 0.135, sa: 0.047, sb: 0.036, bq: 'crest' },
  { id: 'muni', cov: 0.38, name: 'Muni Ladder SMA', veh: 'SMA', a: 0.045, b: 0.062, g: 0.058, aa: 0.040, ab: 0.052, sa: 0.019, sb: 0.027, sma: true, bq: 'crest' },
];
const QBR_CLIENTS = [
  ['Contoso Wealth', 'Wirehouse', 0.072, 0.081], ['Northwind Securities', 'Wirehouse', 0.068, 0.064],
  ['Fabrikam Private Wealth', 'RIA', 0.028, 0.052], ['Summit Ridge Financial Network', 'Independent BD', 0.045, 0.049],
  ['Harborview Advisors', 'RIA', 0.022, 0.038], ['Meridian Trust & Banking', 'Bank & trust', 0.035, 0.036],
  ['Bluewater Wealth Partners', 'Independent BD', 0.031, 0.029], ['Atlas Securities', 'Wirehouse', 0.041, 0.030],
  ['Granite Peak Capital', 'RIA', 0.012, 0.027], ['Lakeshore Investment Services', 'Independent BD', 0.026, 0.024],
  ['Keystone Retirement Group', 'Retirement / DCIO', 0.024, 0.022], ['Pinecrest Family Office Network', 'RIA', 0.010, 0.019],
];
/* Multi-boutique: each boutique sees its own strategies and its share of the rest. */
const QBR_BOUTIQUES = [
  { id: 'crest', name: 'Crestline Credit Partners', share: 0.36 },
  { id: 'north', name: 'Northgate Equity Advisors', share: 0.64 },
];
const QBR_SECS = [
  ['results', 'Inflows & net flows vs. goal'],
  ['vehicle', 'Results by vehicle'],
  ['focus', 'Focus strategies: opportunity & share'],
  ['channel', 'Results by channel'],
  ['clients', 'Top clients'],
  ['roi', "What's working: signals, segments & campaigns"],
  ['proof', 'Proof points'],
  ['priorities', 'Priorities: progress & next quarter'],
  ['notes', 'Additional commentary'],
];
const QBR_DEFAULT_ON = ['results', 'vehicle', 'focus', 'channel', 'clients', 'roi', 'proof', 'priorities'];
/* Touch and signal lift (national, from the Leadership Monthly Review). */
const QBR_LIFT = {
  worked: [['Specialist-joined meetings', 2.8], ['Leading with Performance Advantage', 2.6], ['In-person meetings', 2.4], ['Webinar + follow-up inside 48h', 1.8]],
  didnt: [['Webinar, no follow-up', 1.1], ['Email-only touches', 1.0], ['Segment C coverage', 0.8]],
};
const QBR_ROI_FALLBACK = {
  sig: [0, 0, 0, 0, 1, 4, 8, 12, 15, 18, 20, 21, 22, 22, 23, 23, 23, 24, 24, 24, 25, 25, 25, 26],
  camp: [0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  ret: [0, 0, 0, 0, 1, 3, 4, 5, 6, 6, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8],
};
const QBR_EVENTS_FALLBACK = [['Regional Advisor Summit · Boston', 85, 64, 41, 11.9], ['Wealth Management EDGE', 120, 48, 29, 8.2], ['Muni Income Forum · Chicago', 42, 31, 24, 10.1], ['Financial Advisor Expo · Dallas', 64, 55, 18, 3.7], ['Retirement Planning Roundtable', 18, 22, 9, 1.8]];

/* ---------- helpers ---------- */
const qbrYear = (t) => 2024 + Math.floor(t / 12);
const qbrMonLbl = (t) => `${QBR_MON[t % 12]} ${qbrYear(t)}`;
const qbrLerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t / QBR_LAST));
const qbrSalesAt = (t) => QBR_SALES[t] || 0;
const qbrGoalAt = (t) => { const g = QBR_GOALS[qbrYear(t)]; return g ? g[t % 12] : qbrSalesAt(t) * 1.02; };
const qbrRR = (t) => 0.77 - 0.004 * t + QBR_RR_W[t % 12];
const QBR_AUM = (() => { const o = []; let a = QBR_AUM0; for (let t = 0; t <= QBR_LAST; t++) { a = a * (1 + QBR_MKT_W[t % 12]) + qbrSalesAt(t) * (1 - qbrRR(t)); o.push(a); } return o; })();
const qbrRange = (a, b) => { const o = []; for (let t = Math.max(0, a); t <= Math.min(b, QBR_LAST); t++) o.push(t); return o; };
const qbrSum = (ts, f) => ts.reduce((s, t) => s + f(t), 0);
const qbrQtrMonths = (y, q) => { const s = (y - 2024) * 12 + (q - 1) * 3; return [s, s + 2]; };
const qbrQtrOf = (t) => ({ y: qbrYear(t), q: Math.floor((t % 12) / 3) + 1 });

function qbrM(m) {
  const n = Math.abs(m), s = m < 0 ? '−' : '';
  if (n >= 1000) return `${s}$${(n / 1000).toFixed(n >= 10000 ? 1 : 2)}B`;
  if (n >= 100) return `${s}$${Math.round(n)}M`;
  if (n >= 1) return `${s}$${n.toFixed(1)}M`;
  return `${s}$${Math.round(n * 1000)}K`;
}
const qbrP = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
const qbrChg = (x, d = 0) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(d)}%`;
const qbrPts = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1)} pts`;
const qbrEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function qbrPeriodOptions() {
  const out = [];
  let { y, q } = qbrQtrOf(QBR_LAST);
  while (y >= 2025) {
    const [a, b] = qbrQtrMonths(y, q), partial = b > QBR_LAST;
    out.push({ key: `q:${y}:${q}`, label: `Q${q} ${y}${partial ? ` QTD (${QBR_MON[a % 12]}${QBR_LAST > a ? '–' + QBR_MON[QBR_LAST % 12] : ''})` : ''}` });
    q--; if (q === 0) { q = 4; y--; }
  }
  out.push({ key: 'custom', label: 'Custom range…' });
  return out;
}
const QBR_FIRST_PERIOD_T = 12; // custom ranges start Jan 2025 so every month has a prior year
function qbrMonthOptions() { const o = []; for (let t = QBR_FIRST_PERIOD_T; t <= QBR_LAST; t++) o.push({ key: String(t), label: qbrMonLbl(t) }); return o; }

/* Resolve the period config to months, labels and comparison windows. */
function qbrPeriod(p) {
  let a, b, label, short, isQ = false, prevA, prevB;
  if (p.kind === 'c') {
    a = Math.max(QBR_FIRST_PERIOD_T, Math.min(p.from, p.to)); b = Math.min(QBR_LAST, Math.max(p.from, p.to));
    label = qbrYear(a) === qbrYear(b) ? (a === b ? qbrMonLbl(a) : `${QBR_MON[a % 12]}–${QBR_MON[b % 12]} ${qbrYear(b)}`) : `${qbrMonLbl(a)} – ${qbrMonLbl(b)}`;
    short = 'Period'; prevB = a - 1; prevA = a - (b - a + 1);
  } else {
    [a, b] = qbrQtrMonths(p.y, p.q); isQ = true;
    const partial = b > QBR_LAST; b = Math.min(b, QBR_LAST);
    label = `Q${p.q} ${p.y}${partial ? ' QTD' : ''}`; short = `Q${p.q}`;
    prevA = a - 3; prevB = a - 1;
  }
  const y = qbrYear(b), ys = (y - 2024) * 12;
  return { a, b, label, short, isQ, year: y, months: qbrRange(a, b), py: qbrRange(a - 12, b - 12), ytd: qbrRange(ys, b), pyYtd: qbrRange(ys - 12, b - 12), monthsInYear: b - ys + 1, key: `${a}-${b}`, prevKey: `${prevA}-${prevB}`, endLbl: qbrMonLbl(b) };
}

/* Everything the review shows, computed once per period / boutique. */
function qbrData(cfg) {
  const P = qbrPeriod(cfg.period);
  const bq = cfg.bq && cfg.bq !== 'all' ? QBR_BOUTIQUES.find(x => x.id === cfg.bq) || null : null;
  const k = bq ? bq.share : 1;
  const S = (t) => qbrSalesAt(t) * k, G = (t) => qbrGoalAt(t) * k, O = (t) => S(t) * qbrRR(t);
  // Net flow goal: the inflow goal less planned outflows (plan outflow rate, no monthly noise).
  const NG = (t) => G(t) * (1 - (0.775 - 0.004 * t));
  const AUM = (t) => (QBR_AUM[Math.min(t, QBR_LAST)] || 0) * k;
  const sales = qbrSum(P.months, S), py = qbrSum(P.py, S), goal = qbrSum(P.months, G);
  const out = qbrSum(P.months, O), pyOut = qbrSum(P.py, O);
  const net = sales - out, pyNet = py - pyOut;
  const aum = AUM(P.b), pyAum = AUM(P.b - 12), aumStart = AUM(P.a - 1), mkt = aum - aumStart - net;
  const ytd = qbrSum(P.ytd, S), ytdGoal = qbrSum(P.ytd, G), pyYtd = qbrSum(P.pyYtd, S);
  const yearGoal = (QBR_GOALS[P.year] || []).reduce((a, g) => a + g, 0) * k;
  const pace = ytd / P.monthsInYear * 12;

  // Vehicles: inflows, outflows at each vehicle's rate, AUM, and fee revenue on all flows.
  const vIn = (v, t) => S(t) * qbrLerp(v.a, v.b, t);
  const vNorm = (t) => QBR_VEH.reduce((s, v) => s + qbrLerp(v.a, v.b, t) * v.om, 0);
  const vOut = (v, t) => O(t) * qbrLerp(v.a, v.b, t) * v.om / vNorm(t);
  const vAum = (v, t) => AUM(t) * qbrLerp(v.aa, v.ab, t);
  const veh = QBR_VEH.map(v => {
    const s = qbrSum(P.months, t => vIn(v, t)), p = qbrSum(P.py, t => vIn(v, t)), o = qbrSum(P.months, t => vOut(v, t)), po = qbrSum(P.py, t => vOut(v, t));
    const au = vAum(v, P.b), pau = vAum(v, P.b - 12);
    const nt = s - o, pn = p - po;
    return { ...v, sales: s, py: p, yoy: p ? s / p - 1 : 0, out: o, net: nt, pyNet: pn, netYoy: pn ? (nt - pn) / Math.abs(pn) : 0, mix: s / sales, pyMix: p / py, aum: au, aumYoy: pau ? au / pau - 1 : 0, aumRev: au * v.bps / 1e4, revIn: s * v.bps / 1e4, revOut: o * v.bps / 1e4, rev: nt * v.bps / 1e4, pyRev: pn * v.bps / 1e4 };
  });
  const revIn = veh.reduce((a, v) => a + v.revIn, 0), revOut = veh.reduce((a, v) => a + v.revOut, 0);
  const rev = revIn - revOut, pyRev = veh.reduce((a, v) => a + v.pyRev, 0);
  // Annualized fee revenue on inflows and on net flows, for any set of months.
  const revOver = (ts) => QBR_VEH.reduce((acc, v) => { const i = qbrSum(ts, t => vIn(v, t)), o = qbrSum(ts, t => vOut(v, t)); acc.in += i * v.bps / 1e4; acc.net += (i - o) * v.bps / 1e4; return acc; }, { in: 0, net: 0 });
  const pyQRev = revOver(P.py), ytdRev = revOver(P.ytd), pyYtdRev = revOver(P.pyYtd);
  const ytdNet = ytd - qbrSum(P.ytd, O), pyYtdNet = pyYtd - qbrSum(P.pyYtd, O);
  const netGoal = qbrSum(P.months, NG), ytdNetGoal = qbrSum(P.ytd, NG);
  const aumRev = veh.reduce((a, v) => a + v.aumRev, 0);

  const chan = QBR_CHAN.map(c => {
    const f = (t) => S(t) * qbrLerp(c.a, c.b, t), s = qbrSum(P.months, f), p = qbrSum(P.py, f);
    return { ...c, sales: s, py: p, yoy: p ? s / p - 1 : 0, mix: s / sales, pyMix: p / py, net: s - qbrSum(P.months, t => f(t) * qbrRR(t)) };
  });

  const fList = QBR_FOCUS.filter(f => !bq || f.bq === bq.id);
  const qEnd = qbrQtrOf(P.b), trendQ = [];
  for (let i = 4, y = qEnd.y, q = qEnd.q; i >= 0; i--) { trendQ.unshift({ y, q }); q--; if (q === 0) { q = 4; y--; } }
  const focus = fList.map(f => {
    const fs = (t) => qbrSalesAt(t) * qbrLerp(f.a, f.b, t), sh = (t) => qbrLerp(f.sa, f.sb, t), pk = (t) => fs(t) * f.cov, opp = (t) => pk(t) / sh(t);
    const fa = (t) => (QBR_AUM[Math.min(t, QBR_LAST)] || 0) * qbrLerp(f.aa, f.ab, t);
    const s = qbrSum(P.months, fs), p = qbrSum(P.py, fs), g = qbrSum(P.months, t => qbrGoalAt(t) * f.g);
    const cat = qbrSum(P.months, opp), pyCat = qbrSum(P.py, opp), yours = qbrSum(P.months, pk), pyYours = qbrSum(P.py, pk);
    const trend = trendQ.map(({ y, q }) => { const [a, b] = qbrQtrMonths(y, q), ts = qbrRange(a, b); return { lbl: `Q${q} '${String(y).slice(2)}`, v: qbrSum(ts, pk) / qbrSum(ts, opp) }; });
    return { ...f, sales: s, py: p, goal: g, toGoal: s / g, yoy: p ? s / p - 1 : 0, cat, yours, share: yours / cat, pyShare: pyYours / pyCat, trend, aum: fa(P.b), aumYoy: fa(P.b) / fa(P.b - 12) - 1 };
  });
  const fSales = focus.reduce((a, f) => a + f.sales, 0), fGoal = focus.reduce((a, f) => a + f.goal, 0);

  const cl = (ts) => QBR_CLIENTS.map(([n, ch, a, b]) => ({ name: n, chan: ch, sales: qbrSum(ts, t => S(t) * qbrLerp(a, b, t)) }));
  const cNow = cl(P.months).sort((x, y) => y.sales - x.sales), cPy = cl(P.py).sort((x, y) => y.sales - x.sales);
  const cYtd = cl(P.ytd);
  const clients = cNow.slice(0, 10).map((c, i) => {
    const p = cPy.find(x => x.name === c.name);
    return { ...c, rank: i + 1, pyRank: cPy.indexOf(p) + 1, py: p.sales, yoy: p.sales ? c.sales / p.sales - 1 : 0, ytd: cYtd.find(x => x.name === c.name).sales, mix: c.sales / sales };
  });
  const top10 = clients.reduce((a, c) => a + c.sales, 0);

  const qtot = (y, q) => { const [a, b0] = qbrQtrMonths(y, q), b = Math.min(b0, QBR_LAST), ts = qbrRange(a, b); return { ts, partial: b0 > QBR_LAST, a, b }; };
  const qs = trendQ.map(({ y, q }) => {
    const { ts, partial, a, b } = qtot(y, q);
    const pts = qbrRange(a - 12, b - 12);
    return { lbl: `Q${q} '${String(y).slice(2)}`, partial, sales: qbrSum(ts, S), goal: qbrSum(ts, G), py: qbrSum(pts, S), net: qbrSum(ts, t => S(t) - O(t)), netGoal: qbrSum(ts, NG), pyNet: qbrSum(pts, t => S(t) - O(t)) };
  });
  const allQ = []; for (let y = 2024; y <= qEnd.y; y++) for (let q = 1; q <= 4; q++) { const [a, b] = qbrQtrMonths(y, q); if (b <= QBR_LAST) allQ.push(qbrSum(qbrRange(a, b), S)); }
  const record = P.isQ && P.b - P.a === 2 && sales >= Math.max(...allQ) - 0.01;
  let streak = 0;
  for (let y = qEnd.y, q = qEnd.q; y >= 2025; ) { const { ts, a, b } = qtot(y, q); if (qbrSum(ts, S) > qbrSum(qbrRange(a - 12, b - 12), S)) streak++; else break; q--; if (q === 0) { q = 4; y--; } }

  // ROI ledger (ROI Center): $M per month since go-live Oct 2024.
  const RS = (typeof ROI_SERIES !== 'undefined' && ROI_SERIES && ROI_SERIES.sig) ? ROI_SERIES : QBR_ROI_FALLBACK;
  const ri = (arr, t) => { const i = t - 9; if (i < 0) return 0; return arr[Math.min(i, arr.length - 1)] || 0; };
  const roiInc = qbrSum(P.months, t => (ri(RS.sig, t) + ri(RS.camp, t)) * k), roiRet = qbrSum(P.months, t => ri(RS.ret, t) * k);
  const roiPyInc = qbrSum(P.py, t => (ri(RS.sig, t) + ri(RS.camp, t)) * k);
  let pv = 3.2;
  try { if (typeof roiPV === 'function' && typeof roiDefaults === 'function') { const v = roiPV(roiDefaults()); if (v > 0 && v < 20) pv = v; } } catch (e) {}
  const roiVal = (roiInc + roiRet) * QBR_FEE_BPS / 1e4 * pv;
  const sigConv = Math.round(qbrSum(P.months, t => ri(RS.sig, t) * 26.5 * k));
  const EV = (typeof ROI_EVENTS !== 'undefined' && Array.isArray(ROI_EVENTS)) ? ROI_EVENTS : QBR_EVENTS_FALLBACK;
  const events = EV.map(([n, cost, fas, fu, lift]) => ({ name: n, cost, lift, followed: fu / fas, roi: lift * QBR_FEE_BPS / 1e4 * pv * 1000 / cost })).sort((x, y) => y.roi - x.roi);

  return {
    P, bq, k, sales, py, goal, toGoal: sales / goal, yoy: py ? sales / py - 1 : 0, out, pyOut, outYoy: pyOut ? out / pyOut - 1 : 0, rr: out / sales, pyRr: pyOut / py,
    net, pyNet, netYoy: pyNet ? net / pyNet - 1 : 0, aum, pyAum, aumYoy: pyAum ? aum / pyAum - 1 : 0, mkt,
    ytd, ytdGoal, ytdToGoal: ytd / ytdGoal, pyYtd, ytdYoy: pyYtd ? ytd / pyYtd - 1 : 0, yearGoal, ofYear: ytd / yearGoal, pace,
    veh, revIn, revOut, rev, pyRev, pyQRev, ytdRev, pyYtdRev, ytdNet, pyYtdNet, netGoal, netToGoal: net / netGoal, ytdNetGoal, ytdNetToGoal: ytdNet / ytdNetGoal, ytdNetYoy: pyYtdNet ? (ytdNet - pyYtdNet) / Math.abs(pyYtdNet) : 0, aumRev, chan, focus, fSales, fGoal, clients, top10, qs, record, streak,
    roi: { inc: roiInc, ret: roiRet, pyInc: roiPyInc, val: roiVal, pv, sigConv, liftPct: roiInc / sales, events },
  };
}

/* Last quarter's priorities, scored against this period's numbers. */
function qbrProgressDefaults(d) {
  const st = (v, done, track) => (v >= done ? 'Done' : v >= track ? 'On track' : 'Behind');
  const etf = d.veh.find(v => v.id === 'etf'), ria = d.chan.find(c => c.id === 'ria');
  const F = (id) => d.focus.find(f => f.id === id);
  const out = [
    { t: 'Grow ETF inflows 20%+ year over year', s: st(etf.yoy, 0.2, 0.1), r: `ETFs ${qbrChg(etf.yoy)} YoY` },
    F('pc') && { t: 'Private Credit at 110%+ of goal', s: st(F('pc').toGoal, 1.1, 0.95), r: `${qbrP(F('pc').toGoal)} of goal` },
    F('cp') && { t: 'Lift Core Plus to 95% of goal', s: st(F('cp').toGoal, 0.95, 0.88), r: `${qbrP(F('cp').toGoal)} of goal · share ${qbrPts(F('cp').share - F('cp').pyShare)}` },
    F('lg') && { t: 'Hold Large Growth market share', s: F('lg').share >= F('lg').pyShare ? 'Done' : 'Behind', r: `Share ${qbrP(F('lg').share, 1)} (${qbrPts(F('lg').share - F('lg').pyShare)})` },
    { t: 'Grow RIA to 25%+ of inflows', s: st(ria.mix, 0.25, 0.23), r: `RIA ${qbrP(ria.mix)} of inflows` },
    { t: 'Specialist-joined meetings in every region', s: 'Done', r: '96 meetings in Sep · 2.8x lift' },
  ].filter(Boolean);
  return out.slice(0, 5);
}

/* Auto-written copy. Every line is editable in the review. */
function qbrCopy(d) {
  const P = d.P;
  const vTop = [...d.veh].sort((a, b) => b.yoy - a.yoy), vLow = [...d.veh].sort((a, b) => a.yoy - b.yoy)[0];
  const fBest = [...d.focus].sort((a, b) => (b.share - b.pyShare) - (a.share - a.pyShare))[0];
  const fWorst = [...d.focus].sort((a, b) => a.toGoal - b.toGoal)[0];
  const cFast = [...d.chan].sort((a, b) => b.yoy - a.yoy)[0];
  const clMover = [...d.clients].sort((a, b) => b.yoy - a.yoy)[0];
  const ev = d.roi.events[0];
  const gap = fWorst && fWorst.toGoal < 0.95 ? fWorst : null;
  const c = {
    h1: d.record ? `${P.label}: best quarter on record` : `${P.label}: inflows ${qbrChg(d.yoy)} year over year`,
    lede: `${d.record ? 'Record inflows' : `Inflows ${d.yoy >= 0 ? 'up' : 'down'} on last year`}, with growth led by ${vTop[0].name} and ${vTop[1].name}.${gap ? ` ${gap.name} is the gap to close.` : ''}`,
    kp: [
      d.streak > 1 ? `${d.streak} straight quarters of year-over-year growth` : `Inflows ${qbrChg(d.yoy)} on last year`,
      `${vTop[0].name} ${qbrChg(vTop[0].yoy)}, ${vTop[1].name} ${qbrChg(vTop[1].yoy)} YoY`,
      fBest ? `${fBest.name} share ${qbrPts(fBest.share - fBest.pyShare)} to ${qbrP(fBest.share, 1)}` : `${cFast.name} inflows ${qbrChg(cFast.yoy)}`,
      `${cFast.name} inflows ${qbrChg(cFast.yoy)}, now ${qbrP(cFast.mix)} of the mix`,
      `${qbrM(d.roi.inc)} incremental inflows from signals & campaigns`,
      gap ? `Watch: ${gap.name} at ${qbrP(gap.toGoal)} of goal, losing share` : `Watch: ${vLow.name} outflows as mix shifts`,
    ],
    so: {
      results: `Inflows of ${qbrM(d.sales)} were ${qbrP(d.toGoal)} to goal and ${qbrChg(d.yoy, 1)} YoY; net flows of ${qbrM(d.net)} were ${qbrP(d.netToGoal)} to goal and ${qbrChg(d.netYoy)} YoY as outflows fell to ${qbrP(d.rr)} of inflows.`,
      vehicle: `${vTop[0].name} (${qbrChg(vTop[0].yoy)}) and ${vTop[1].name} (${qbrChg(vTop[1].yoy)}) drove growth. Inflows carry ${qbrM(d.revIn)} of annualized fee revenue; net flows add ${qbrM(d.rev)}.`,
      focus: d.focus.length ? `Focus strategies delivered ${qbrM(d.fSales)} in inflows, ${qbrP(d.fSales / d.fGoal)} to goal. ${fBest.name} gained the most share: ${qbrP(fBest.pyShare, 1)} to ${qbrP(fBest.share, 1)}.` : 'No focus strategies in scope.',
      channel: `${cFast.name} grew fastest (${qbrChg(cFast.yoy)} YoY) and is now ${qbrP(cFast.mix)} of inflows.`,
      clients: `Top 10 clients delivered ${qbrM(d.top10)}, ${qbrP(d.top10 / d.sales)} of inflows. ${clMover.name} grew ${qbrChg(clMover.yoy)} YoY.`,
      roi: `Signals and campaigns added ${qbrM(d.roi.inc)} of incremental inflows and kept ${qbrM(d.roi.ret)} of at-risk assets. Best event: ${ev.name}, ${ev.roi.toFixed(1)}x ROI.`,
      proof: 'Results we can point to, with the action behind each one.',
    },
    proof: [],
    head: [], next: [],
  };
  c.proof.push({ tag: 'Client win', big: `+${qbrM(clMover.sales - clMover.py)}`, h: `${clMover.name}: inflows ${qbrChg(clMover.yoy)} YoY`, d: 'Performance Advantage signal, then a specialist-joined meeting; now a top-10 client.' });
  if (fBest) c.proof.push({ tag: 'Market share', big: qbrPts(fBest.share - fBest.pyShare).replace(' pts', ''), h: `${fBest.name}: share ${qbrP(fBest.pyShare, 1)} → ${qbrP(fBest.share, 1)}`, d: `AUM ${qbrM(fBest.aum)}, ${qbrChg(fBest.aumYoy)} YoY; ${qbrP(fBest.toGoal)} of inflow goal.` });
  c.proof.push({ tag: 'Campaign', big: `${ev.roi.toFixed(1)}x`, h: `${ev.name}`, d: `${qbrP(ev.followed)} of attendees followed up inside 48h; ${qbrM(ev.lift)} inflow lift on $${ev.cost}K spend.` });
  c.proof.push({ tag: 'Signals', big: d.roi.sigConv.toLocaleString('en-US'), h: 'Signals converted to inflows', d: 'Leading with Performance Advantage lifted inflows 2.6x vs. the 30 days before.' });
  d.veh.filter(v => v.yoy < 0).forEach(v => c.head.push(`${v.name} inflows ${qbrChg(v.yoy)} YoY as advisors move to lower-cost vehicles`));
  d.focus.filter(f => f.toGoal < 0.9).forEach(f => c.head.push(`${f.name} at ${qbrP(f.toGoal)} of goal; share ${qbrPts(f.share - f.pyShare)}`));
  if (d.rr > d.pyRr) c.head.push(`Outflows at ${qbrP(d.rr)} of inflows, up from ${qbrP(d.pyRr)}`);
  if (!c.head.length) c.head.push('No material headwinds this period');
  c.head = c.head.slice(0, 3);
  c.next = [
    'Specialist-joined meetings in every region (2.8x lift)',
    gap ? `${gap.name}: lead with Performance Advantage in the top 50 FA/Teams` : 'Hold focus-strategy share gains',
    `Add ${cFast.name} coverage where inflows grew ${qbrChg(cFast.yoy)}`,
    'Decision needed: [add the resources or approvals you are asking for]',
  ];
  return c;
}

/* Every word on the slides is editable: elements drafted above carry their own
   data-k; this pass gives the remaining labels, headings, footnotes and table
   headers a key from their original text. Figures (tiles, table values, chart
   values) stay tied to the data and are not editable. */
function qbrHash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
function qbrAutoEdit(html, ed) {
  return html.replace(/<(div|span|p|b|i)((?:\s+class="([^"]*)")?(?:\s+style="[^"]*")?)>([^<]{1,400})<\/\1>/g, (m, tag, attrs, cls, txt) => {
    const c = cls || '';
    const prose = /\b(lbl|note|sub|chip|ty|pd|kick|nm|tg)\b/.test(c);
    const word = !/\b(kv|ks|num|q|mut|up|dn|am|mk|bg|lph)\b/.test(c) && /[A-Za-z]{2}/.test(txt) && !/[0-9$%]/.test(txt);
    if (!prose && !word) return m;
    const key = 'a.' + qbrHash(c + '|' + txt);
    return `<${tag}${attrs} data-k="${key}">${ed[key] != null ? qbrEsc(ed[key]) : txt}</${tag}>`;
  });
}

/* ---------- the review document (rendered in the frame) ---------- */
const QBR_CSS = `
*{box-sizing:border-box}
html{color-scheme:dark}
html,body{margin:0;background:transparent;color:#fff;font-family:Inter,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.em{width:100%;margin:0 auto;display:flex;flex-direction:column;gap:24px;padding:0 0 8px}
.qcov{min-height:400px;display:flex;flex-direction:column;justify-content:space-between;background:#111928;border:1px solid rgba(75,85,99,.7);border-radius:12px;padding:32px 40px;position:relative;overflow:hidden}
.qcov .brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px}
.qcov .lph{height:36px;padding:0 14px;border:1px dashed #4B5563;border-radius:6px;display:flex;align-items:center;font-size:12px;font-weight:500;color:#9CA3AF}
.qcov .mk{width:28px;height:28px;border-radius:6px;background:#0E9F6E;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px}
.qcov .rule{height:3px;background:#31C48D;border-radius:2px;margin:0 0 18px}
.qcov .ty{font-size:13px;font-weight:700;color:#31C48D;letter-spacing:.18em;text-transform:uppercase;margin-bottom:10px}
.qcov .tt{font-size:38px;font-weight:700;line-height:1.12;letter-spacing:-.02em}
.qcov .pd{font-size:20px;color:#D1D5DB;margin-top:8px}
.qcov .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;border-top:1px solid #374151;padding-top:16px}
.qcov .meta b{display:block;font-size:11px;letter-spacing:.12em;color:#9CA3AF;margin-bottom:4px}
.qcov .meta span{font-size:14px;font-weight:600}.qcov .meta i{display:block;font-style:normal;font-size:12px;color:#9CA3AF;margin-top:2px}
.qhead{display:flex;flex-direction:column;gap:8px;padding:4px 4px 0}
.qhead .kick{font-size:12px;font-weight:700;color:#31C48D;letter-spacing:.14em;text-transform:uppercase}
h1{margin:0;font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.2}
.qhead p{margin:0;font-size:16px;color:#9CA3AF;line-height:1.5}
.kpis{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:16px}
.kgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 10px;align-content:start}
.krow{grid-column:1/-1;font-size:11px;font-weight:700;color:#31C48D;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}
.kgrid .kpi{padding:11px 12px}.kgrid .kv{font-size:20px}.kgrid .lbl{font-size:10px}.kgrid .ks{font-size:11px}
.card{background:rgba(255,255,255,.051);border:1px solid #4B5563;border-radius:12px}
.kpi{padding:14px 16px;display:flex;flex-direction:column;gap:4px}
.lbl{font-size:11px;font-weight:600;color:#9CA3AF;text-transform:uppercase;letter-spacing:.06em}
.kv{font-size:24px;font-weight:700;line-height:1.15}
.ks{font-size:12px;color:#9CA3AF;line-height:1.35}
.pts{padding:16px 18px;display:flex;flex-direction:column;gap:10px}
.pts ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}
.pts li{display:grid;grid-template-columns:10px minmax(0,1fr);gap:10px;font-size:14px;font-weight:500;line-height:1.4;color:#F9FAFB}
.pts li:before{content:"";width:8px;height:8px;border-radius:9999px;background:#31C48D;margin-top:6px}
.pts li.w:before{background:#E3A008}
.sec{display:flex;flex-direction:column;gap:14px;background:#111928;border:1px solid rgba(75,85,99,.7);border-radius:12px;padding:24px 28px}
.sec>h2{margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em}
.sec>.sub{margin:-8px 0 0;font-size:13px;color:#9CA3AF}
.so{display:flex;gap:10px;align-items:flex-start;background:rgba(14,159,110,.08);border:1px solid rgba(49,196,141,.35);border-left:3px solid #31C48D;border-radius:8px;padding:10px 14px;font-size:14px;line-height:1.45;color:#F9FAFB}
.so .q{color:#31C48D;font-weight:800;font-size:16px;line-height:1.2}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.pad{padding:14px 16px}
.num{text-align:right}
.up{color:#31C48D}.dn{color:#F05252}.am{color:#E3A008}.mut{color:#9CA3AF}
.tb{display:grid;font-size:13px}
.tb>div{display:grid;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #374151}
.tb>div:last-child{border-bottom:0}
.th{font-size:10.5px!important;font-weight:600;color:#9CA3AF;text-transform:uppercase;letter-spacing:.06em;padding-top:0!important}
.th span:not(:first-child){text-align:right}
.bar{height:8px;border-radius:9999px;background:#374151;overflow:hidden}.bar>i{display:block;height:8px;border-radius:9999px;background:#0E9F6E}
.chart{display:flex;align-items:flex-end;gap:14px;height:160px;padding:0 4px;border-bottom:1px solid #4B5563}
.col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;position:relative}
.col .bs{display:flex;align-items:flex-end;gap:4px;width:100%;justify-content:center;height:100%;position:relative}
.col .b{width:38%;border-radius:3px 3px 0 0}
.col .b.cur{background:rgba(14,159,110,.55);border:1.5px solid #31C48D;border-bottom:0}
.col .b.py{background:rgba(156,163,175,.22);border:1.5px solid #6B7280;border-bottom:0}
.col .gl{position:absolute;left:8%;right:8%;height:0;border-top:2px dashed #E3A008}
.xl{display:flex;gap:14px;padding:6px 4px 0}.xl span{flex:1;text-align:center;font-size:11px;color:#9CA3AF}
.lg{display:flex;gap:16px;font-size:11px;color:#9CA3AF;flex-wrap:wrap}.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}
.fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fc{padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.fc .nm{font-size:15px;font-weight:700}
.chip{font-size:10.5px;font-weight:600;color:#D1D5DB;border:1px solid #4B5563;border-radius:4px;padding:1px 6px;white-space:nowrap}
.fstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.fstats b{display:block;font-size:15px}.fstats span{font-size:10px;color:#9CA3AF;text-transform:uppercase;letter-spacing:.05em}
.spark{display:flex;align-items:flex-end;gap:5px;height:30px}
.spark i{flex:1;background:rgba(118,169,250,.35);border:1px solid #76A9FA;border-bottom:0;border-radius:2px 2px 0 0}
.spark i.last{background:rgba(14,159,110,.6);border-color:#31C48D}
.hb{display:grid;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #374151;font-size:13px}
.hb:last-child{border-bottom:0}
.lift{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 40px;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid #374151;font-size:13px}
.lift:last-child{border-bottom:0}
.mini{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.list li{display:grid;grid-template-columns:14px minmax(0,1fr);gap:8px;font-size:13.5px;line-height:1.45;color:#E5E7EB}
.list li:before{content:"";width:8px;height:8px;border-radius:9999px;margin-top:6px;background:#E3A008}
.list.g li:before{background:#31C48D}
.pg{display:grid;grid-template-columns:minmax(0,1fr) 76px;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid #374151}
.pg:last-child{border-bottom:0}
.pg .t{font-size:13.5px;font-weight:600;color:#F9FAFB;line-height:1.35}.pg .r{font-size:12px;color:#9CA3AF;margin-top:2px}
.pill{font-size:11px;font-weight:700;border-radius:9999px;padding:2px 8px;text-align:center;white-space:nowrap;border:1px solid}
.p-done{color:#31C48D;background:rgba(49,196,141,.14);border-color:rgba(49,196,141,.5)}
.p-track{color:#76A9FA;background:rgba(118,169,250,.12);border-color:rgba(118,169,250,.45)}
.p-behind{color:#E3A008;background:rgba(227,160,8,.14);border-color:rgba(227,160,8,.5)}
.p-other{color:#D1D5DB;background:rgba(156,163,175,.1);border-color:#4B5563}
.pf{padding:14px 16px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;align-items:start}
.pf .tg{grid-column:1/3;font-size:10.5px;font-weight:700;color:#31C48D;text-transform:uppercase;letter-spacing:.1em}
.pf .h{font-size:15px;font-weight:700;line-height:1.3}.pf .d{grid-column:1/2;font-size:12.5px;color:#9CA3AF;line-height:1.45}
.pf .bg{grid-row:2/4;grid-column:2/3;font-size:26px;font-weight:700;color:#31C48D;align-self:center}
.note{font-size:11.5px;color:#9CA3AF;line-height:1.45}
.qfoot{font-size:12px;color:#9CA3AF;line-height:1.5;padding:4px 4px 0}
[data-k]{white-space:pre-wrap}
.editing [data-k]{outline:1px dashed rgba(49,196,141,.6);outline-offset:3px;border-radius:2px;cursor:text}
.editing [data-k]:hover{background:rgba(49,196,141,.06)}
.editing [data-k]:focus{outline:2px solid #31C48D;background:rgba(49,196,141,.08)}
`;

function qbrHtml(d, secs, ed, prevEd, meta) {
  const P = d.P, c = qbrCopy(d);
  const V = (k, dflt) => (ed[k] != null ? ed[k] : dflt);
  const T = (k, dflt, tag = 'span', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''} data-k="${k}">${qbrEsc(V(k, dflt))}</${tag}>`;
  const yo = (x, d0 = 0) => `<span class="${x >= 0 ? 'up' : 'dn'}">${qbrChg(x, d0)}</span>`;
  const tg = (x) => `<span class="${x >= 1 ? 'up' : x >= 0.9 ? '' : 'am'}">${qbrP(x)}</span>`;
  const so = (id) => `<div class="so"><span class="q">“</span>${T(id + '.so', c.so[id] || '')}</div>`;
  const h2 = (id, lbl) => `<h2 data-k="${id}.title">${qbrEsc(V(id + '.title', lbl))}</h2>`;
  const out = [];

  // Cover (preview only; the exporter draws its own cover from the same fields)
  const brandHtml = meta.logo ? `<img src="${meta.logo}" alt="" style="height:36px;width:auto;max-width:240px;object-fit:contain">` : `<div class="lph">Your logo</div>`;
  out.push(`<div class="row qcov"><div class="brand">${brandHtml}${meta.brandName ? `<span>${qbrEsc(meta.brandName)}</span>` : ''}</div>
<div><div class="rule"></div><div class="ty">Quarterly Business Review</div>${T('cover.title', meta.coverTitle, 'div', 'tt')}<div class="pd">${qbrEsc(P.label)}${d.bq ? ' · ' + qbrEsc(d.bq.name) : ''}</div></div>
<div class="meta"><div><b>PREPARED FOR</b>${T('cover.for', meta.forWho, 'span')}${T('cover.role', meta.forRole, 'i')}</div>${meta.powered ? '<div><b>POWERED BY</b><span>Field</span><i>fieldwealth.ai</i></div>' : '<div></div>'}<div><b>DATE</b>${T('cover.date', meta.date, 'span')}<i>Reporting period: ${qbrEsc(P.label)} · Data as of ${qbrEsc(meta.asOf)}</i></div></div></div>`);

  // Executive summary (head slide): headline, one-line story, six tiles, punchy bullets.
  out.push(`<div class="qhead"><div class="kick">Executive summary · ${qbrEsc(P.label)}${d.bq ? ' · ' + qbrEsc(d.bq.name) : ''}</div>${T('h1', c.h1, 'h1')}${T('lede', c.lede, 'p')}</div>`);
  const tile = (l, v, sub, hi) => `<div class="card kpi"><div class="lbl">${l}</div><div class="kv"${hi ? ' style="color:#31C48D"' : ''}>${v}</div><div class="ks">${sub}</div></div>`;
  const rv = (x) => `${x >= 0 ? '+' : ''}${qbrM(x)}`;
  const rows = [
    [P.isQ ? P.label : 'Period', [
      ['Inflows', qbrM(d.sales), `${qbrP(d.toGoal)} to goal · ${qbrChg(d.yoy)} YoY`, true],
      ['Net flows', qbrM(d.net), `${qbrP(d.netToGoal)} to goal · ${qbrChg(d.netYoy)} YoY`],
      ['Inflow revenue', rv(d.revIn), `Annualized · ${qbrChg(d.revIn / d.pyQRev.in - 1)} YoY`],
      ['Net flow revenue', rv(d.rev), `Annualized · ${qbrChg((d.rev - d.pyQRev.net) / Math.abs(d.pyQRev.net))} YoY`],
    ]],
    [`Year to date · ${P.endLbl}`, [
      ['Inflows', qbrM(d.ytd), `${qbrP(d.ytdToGoal)} of YTD goal · ${qbrChg(d.ytdYoy)} YoY`],
      ['Net flows', qbrM(d.ytdNet), `${qbrP(d.ytdNetToGoal)} of YTD goal · ${qbrChg(d.ytdNetYoy)} YoY`],
      ['Inflow revenue', rv(d.ytdRev.in), `Annualized · ${qbrChg(d.ytdRev.in / d.pyYtdRev.in - 1)} YoY`],
      ['Net flow revenue', rv(d.ytdRev.net), `Annualized · ${qbrChg((d.ytdRev.net - d.pyYtdRev.net) / Math.abs(d.pyYtdRev.net))} YoY`],
    ]],
  ];
  out.push(`<div class="kpis"><div class="kgrid">${rows.map(([h, ts]) => `<div class="krow">${qbrEsc(h)}</div>${ts.map(t => tile(...t)).join('')}`).join('')}</div>
<div class="card pts"><div class="lbl">Key points</div><ol>${c.kp.map((t, i) => `<li${/^Watch/i.test(V('kp.' + i, t)) ? ' class="w"' : ''}>${T('kp.' + i, t)}</li>`).join('')}</ol></div></div>`);

  const S = {};
  S.results = () => {
    const mx = Math.max(...d.qs.map(q => Math.max(q.sales, q.goal, q.py))) * 1.12;
    const nx = Math.max(...d.qs.map(q => Math.max(q.net, q.pyNet, q.netGoal, 1))) * 1.15;
    const h = (v, m) => `${(Math.max(0, v) / m * 100).toFixed(1)}%`;
    const chart = (title, key, pyKey, m, goal) => `<div class="card pad"><div class="lbl" style="margin-bottom:10px">${title}</div>
<div class="chart" style="height:130px">${d.qs.map((q, i) => `<div class="col"><div class="bs"><div class="b py" style="height:${h(q[pyKey], m)}"></div><div class="b cur" style="height:${h(q[key], m)}${i === d.qs.length - 1 ? ';background:rgba(49,196,141,.75)' : ''}"></div>${goal ? `<div class="gl" style="bottom:${h(q[goal], m)}"></div>` : ''}</div></div>`).join('')}</div>
<div class="xl">${d.qs.map(q => `<span><b style="color:#F9FAFB">${qbrM(q[key])}</b><br>${q.lbl}${q.partial ? ' QTD' : ''}</span>`).join('')}</div></div>`;
    const cols = 'grid-template-columns:minmax(90px,1.1fr) repeat(4,minmax(0,1fr)) 14px repeat(4,minmax(0,1fr));white-space:nowrap';
    const grp = (a, b) => `<span style="grid-column:${a};text-align:center;border-bottom:1px solid #4B5563;padding-bottom:4px">${b}</span>`;
    const row = (l, v, p, y, g) => `<span class="num">${qbrM(v)}</span><span class="num mut">${qbrM(p)}</span><span class="num">${yo(y)}</span><span class="num">${g == null ? '<span class="mut">—</span>' : tg(g)}</span>`;
    return `<div class="two">${chart('Inflows by quarter', 'sales', 'py', mx, 'goal')}${chart('Net flows by quarter', 'net', 'pyNet', nx, 'netGoal')}</div>
<div class="lg"><span><i style="background:rgba(14,159,110,.55);border:1px solid #31C48D"></i>This year</span><span><i style="background:rgba(156,163,175,.22);border:1px solid #6B7280"></i>Same quarter last year</span><span><i style="border-top:2px dashed #E3A008;height:0;border-radius:0"></i>Goal</span></div>
<div class="card pad"><div class="tb">
<div class="th" style="${cols};padding-bottom:2px;border-bottom:0"><span></span>${grp('2/6', qbrEsc(P.isQ ? P.label : 'Period'))}<span></span>${grp('7/11', 'Year to date · ' + qbrEsc(P.endLbl))}</div>
<div class="th" style="${cols}"><span></span><span>Actual</span><span>Last year</span><span>YoY</span><span>To goal</span><span></span><span>Actual</span><span>Last year</span><span>YoY</span><span>To goal</span></div>
<div style="${cols}"><span style="font-weight:600">Inflows</span>${row('', d.sales, d.py, d.yoy, d.toGoal)}<span></span>${row('', d.ytd, d.pyYtd, d.ytdYoy, d.ytdToGoal)}</div>
<div style="${cols}"><span style="font-weight:600">Net flows</span>${row('', d.net, d.pyNet, d.netYoy, d.netToGoal)}<span></span>${row('', d.ytdNet, d.pyYtdNet, d.ytdNetYoy, d.ytdNetToGoal)}</div>
</div>
<div style="margin-top:12px;display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;font-size:12px"><span class="lbl">YTD inflows vs. ${P.year} goal</span><span class="num"><b>${qbrM(d.ytd)}</b> <span class="mut">of ${qbrM(d.yearGoal)}</span></span></div>
<div class="bar" style="height:10px"><i style="height:10px;width:${Math.min(100, d.ofYear * 100).toFixed(1)}%"></i></div>
<div class="note">Net flow goal is the inflow goal less planned outflows (net flow goal ${qbrM(d.netGoal)} for ${qbrEsc(P.label)}). Run-rate pace for ${P.year}: ${qbrM(d.pace)}, ${qbrP(d.pace / d.yearGoal)} of goal.</div></div></div>${so('results')}`;
  };
  S.vehicle = () => {
    const g = 'grid-template-columns:minmax(120px,1.4fr) repeat(8,minmax(0,1fr));white-space:nowrap';
    const r = (x) => `<span class="num ${x < 0 ? 'dn' : ''}">${qbrM(x)}</span>`;
    return `<div class="card pad"><div class="hb th" style="${g};padding-bottom:2px;border-bottom:0"><span></span><span style="grid-column:2/5;text-align:center;border-bottom:1px solid #4B5563;padding-bottom:4px">Inflows</span><span style="grid-column:5/8;text-align:center;border-bottom:1px solid #4B5563;padding-bottom:4px">Net flows</span><span style="grid-column:8/10;text-align:center;border-bottom:1px solid #4B5563;padding-bottom:4px">AUM</span></div>
<div class="hb th" style="${g}"><span>Vehicle</span><span class="num">${qbrEsc(P.short)}</span><span class="num">YoY</span><span class="num">Revenue</span><span class="num">${qbrEsc(P.short)}</span><span class="num">YoY</span><span class="num">Revenue</span><span class="num">End of period</span><span class="num">Revenue</span></div>
${d.veh.map(v => `<div class="hb" style="${g}"><span style="font-weight:600">${v.name}</span><span class="num">${qbrM(v.sales)}</span><span class="num">${yo(v.yoy)}</span>${r(v.revIn)}${r(v.net)}<span class="num">${yo(v.netYoy)}</span>${r(v.rev)}<span class="num">${qbrM(v.aum)}</span>${r(v.aumRev)}</div>`).join('')}
<div class="hb" style="${g};font-weight:700"><span>Total</span><span class="num">${qbrM(d.sales)}</span><span class="num">${yo(d.yoy)}</span>${r(d.revIn)}${r(d.net)}<span class="num">${yo(d.netYoy)}</span>${r(d.rev)}<span class="num">${qbrM(d.aum)}</span>${r(d.aumRev)}</div></div>
<div class="note">Revenue is annualized net management fee at each vehicle's rate (${d.veh.map(v => `${v.name.split(' ')[0]} ${v.bps} bps`).join(' · ')}): on inflows, on net flows (inflows less outflows), and on AUM at period end.</div>${so('vehicle')}`;
  };
  S.focus = () => d.focus.length ? `<div class="fgrid">${d.focus.map(f => {
    const tmax = Math.max(...f.trend.map(x => x.v)), tmin = Math.min(...f.trend.map(x => x.v)) * 0.85;
    return `<div class="card fc"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="nm">${f.name}</span><span style="display:flex;gap:8px;align-items:center"><span style="font-size:12px;color:#9CA3AF">AUM <b style="color:#F9FAFB">${qbrM(f.aum)}</b> <span class="${f.aumYoy >= 0 ? 'up' : 'dn'}">${qbrChg(f.aumYoy)}</span></span><span class="chip">${f.veh}</span></span></div>
<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:10px;align-items:center"><div class="bar"><i style="width:${Math.min(100, f.toGoal * 100).toFixed(1)}%;background:${f.toGoal >= 0.95 ? '#0E9F6E' : '#E3A008'}"></i></div><span class="num" style="font-weight:700;font-size:13px">${tg(f.toGoal)} <span class="mut" style="font-weight:500;font-size:11px">to goal</span></span></div>
<div class="fstats"><div><b>${qbrM(f.sales)}</b><span>Inflows ${qbrChg(f.yoy)}</span></div><div><b>${qbrM(f.cat)}</b><span>Mkt opp.</span></div><div><b>${qbrM(f.yours)}</b><span>Yours (packs)</span></div><div><b>${qbrP(f.share, 1)}</b><span>Mkt share <span class="${f.share >= f.pyShare ? 'up' : 'dn'}">${qbrPts(f.share - f.pyShare)}</span></span></div></div>
<div><div class="spark">${f.trend.map((x, i) => `<i class="${i === f.trend.length - 1 ? 'last' : ''}" style="height:${(12 + (x.v - tmin) / (tmax - tmin || 1) * 88).toFixed(1)}%"></i>`).join('')}</div><div style="display:flex;justify-content:space-between;font-size:9.5px;color:#9CA3AF;margin-top:3px"><span>${f.trend[0].lbl}</span><span>Market share trend</span><span>${f.trend[f.trend.length - 1].lbl}</span></div></div></div>`;
  }).join('')}</div>
<div class="note">Market share = your sales as reported in the data packs ÷ market opportunity in the same packs, so both sides cover the same firms and vehicles. Packs don't capture every sale, so Yours (packs) runs below inflows. Muni Ladder SMA uses the Morgan Stanley and LPL packs only.</div>${so('focus')}` : `<div class="note">No focus strategies for this boutique.</div>`;
  S.channel = () => {
    const g = 'grid-template-columns:minmax(140px,1.6fr) repeat(5,minmax(0,1fr));white-space:nowrap';
    const chNet = (x) => { const p = x.py - (x.py * d.pyRr); return p ? (x.net - p) / Math.abs(p) : 0; };
    return `<div class="card pad"><div class="hb th" style="${g}"><span>Channel</span><span class="num">${qbrEsc(P.short)} inflows</span><span class="num">YoY</span><span class="num">% of inflows</span><span class="num">Net flows</span><span class="num">YoY</span></div>
${d.chan.map(x => `<div class="hb" style="${g}"><span style="font-weight:600">${x.name}</span><span class="num">${qbrM(x.sales)}</span><span class="num">${yo(x.yoy)}</span><span class="num mut">${qbrP(x.mix)}</span><span class="num ${x.net < 0 ? 'dn' : ''}">${qbrM(x.net)}</span><span class="num">${yo(chNet(x))}</span></div>`).join('')}
<div class="hb" style="${g};font-weight:700"><span>Total</span><span class="num">${qbrM(d.sales)}</span><span class="num">${yo(d.yoy)}</span><span class="num mut">100%</span><span class="num">${qbrM(d.net)}</span><span class="num">${yo(d.netYoy)}</span></div></div>${so('channel')}`;
  };
  S.clients = () => {
    const g = 'grid-template-columns:28px minmax(0,1.9fr) minmax(0,1fr) 78px 64px 78px 52px';
    return `<div class="card pad"><div class="tb">
<div class="th" style="${g}"><span>#</span><span style="text-align:left">Client</span><span style="text-align:left">Channel</span><span>${qbrEsc(P.short)} inflows</span><span>YoY</span><span>YTD</span><span>Rank</span></div>
${d.clients.map(x => { const dr = x.pyRank - x.rank; return `<div style="${g}"><span class="mut">${x.rank}</span><span style="font-weight:600">${qbrEsc(x.name)}</span><span class="mut">${x.chan}</span><span class="num">${qbrM(x.sales)}</span><span class="num">${yo(x.yoy)}</span><span class="num mut">${qbrM(x.ytd)}</span><span class="num ${dr > 0 ? 'up' : dr < 0 ? 'dn' : 'mut'}">${dr > 0 ? '▲' + dr : dr < 0 ? '▼' + (-dr) : '—'}</span></div>`; }).join('')}
</div></div>${so('clients')}`;
  };
  S.roi = () => {
    const row = ([n, x], good) => `<div class="lift"><span>${n}</span><div class="bar"><i style="width:${(x / 2.8 * 100).toFixed(1)}%;background:${good ? '#31C48D' : '#E3A008'}"></i></div><span class="num" style="font-weight:700;color:${good ? '#31C48D' : '#E3A008'}">${x.toFixed(1)}x</span></div>`;
    return `<div class="two"><div style="display:flex;flex-direction:column;gap:12px"><div class="mini">
<div class="card kpi"><div class="lbl">Incremental inflows</div><div class="kv" style="color:#31C48D">${qbrM(d.roi.inc)}</div><div class="ks">${qbrP(d.roi.liftPct, 1)} lift over run rate${d.roi.pyInc ? ' · ' + qbrChg(d.roi.inc / d.roi.pyInc - 1) + ' YoY' : ''}</div></div>
<div class="card kpi"><div class="lbl">Revenue value</div><div class="kv">${qbrM(d.roi.val)}</div><div class="ks">Life-of-asset fees at ${QBR_FEE_BPS} bps</div></div>
<div class="card kpi"><div class="lbl">Assets retained</div><div class="kv">${qbrM(d.roi.ret)}</div><div class="ks">Retention Risk signals acted on</div></div>
<div class="card kpi"><div class="lbl">Signals converted</div><div class="kv">${d.roi.sigConv.toLocaleString('en-US')}</div><div class="ks">Followed by inflows within 30 days</div></div></div>
<div class="card pad"><div class="lbl" style="margin-bottom:6px">Campaigns & events · ROI</div>${d.roi.events.slice(0, 4).map(e => `<div class="lift" style="grid-template-columns:minmax(0,1.6fr) 70px 46px"><span>${qbrEsc(e.name)}</span><span class="num mut">${qbrM(e.lift)} lift</span><span class="num" style="font-weight:700;color:${e.roi >= 1 ? '#31C48D' : '#E3A008'}">${e.roi.toFixed(1)}x</span></div>`).join('')}</div></div>
<div class="card pad" style="display:flex;flex-direction:column;gap:4px"><div class="lbl" style="color:#31C48D">What worked · inflow lift</div>${QBR_LIFT.worked.map(x => row(x, true)).join('')}
<div class="lbl" style="color:#E3A008;margin-top:12px">What didn't</div>${QBR_LIFT.didnt.map(x => row(x, false)).join('')}
<div class="note" style="margin-top:8px">Lift: daily inflow run rate in the 30 days after a touch vs. the 30 days before. Incremental inflows and ROI from the ROI Center ledger; each dollar counted once.</div></div></div>${so('roi')}`;
  };
  S.proof = () => `<div class="fgrid">${c.proof.map((p, i) => `<div class="card pf"><div class="tg">${p.tag}</div>${T(`pf.${i}.h`, p.h, 'div', 'h')}<div class="bg">${qbrEsc(p.big)}</div>${T(`pf.${i}.d`, p.d, 'div', 'd')}</div>`).join('')}</div>`;
  S.priorities = () => {
    const dflt = qbrProgressDefaults(d);
    const prevHas = Object.keys(prevEd).some(x => x.startsWith('pri.n.'));
    const carried = !prevHas ? [] : [0, 1, 2, 3, 4].map(i => (prevEd['pri.n.' + i] != null ? prevEd['pri.n.' + i] : (meta.prevNext || [])[i])).filter(x => x != null && x.trim() && !/^Decision needed|\[add/i.test(x));
    const items = carried.length ? carried.map(t => ({ t, s: 'Update', r: 'Add the result' })) : dflt;
    const pill = (s) => { const x = String(s).toLowerCase(); return x.startsWith('done') ? 'p-done' : x.startsWith('on track') ? 'p-track' : x.startsWith('behind') ? 'p-behind' : 'p-other'; };
    return `<div class="two"><div class="card pad"><div class="lbl" style="margin-bottom:4px">Last quarter's priorities · progress</div>
${items.map((it, i) => { const st = V(`pri.s.${i}`, it.s); return `<div class="pg"><div>${T(`pri.p.${i}`, it.t, 'div', 't')}${T(`pri.r.${i}`, it.r, 'div', 'r')}</div><span class="pill ${pill(st)}" data-k="pri.s.${i}">${qbrEsc(st)}</span></div>`; }).join('')}
<div class="note" style="margin-top:6px">${carried.length ? 'Carried from the next-quarter priorities in the prior review.' : 'Scored against this period. Set your own in last quarter’s review and they carry here.'}</div></div>
<div style="display:flex;flex-direction:column;gap:12px"><div class="card pad"><div class="lbl" style="color:#E3A008;margin-bottom:10px">Headwinds</div><ul class="list">${c.head.map((t, i) => `<li>${T('pri.h.' + i, t)}</li>`).join('')}</ul></div>
<div class="card pad"><div class="lbl" style="color:#31C48D;margin-bottom:10px">Next-quarter priorities</div><ul class="list g">${c.next.map((t, i) => `<li>${T('pri.n.' + i, t)}</li>`).join('')}</ul></div></div></div>`;
  };
  S.notes = () => `<div class="card pad" style="min-height:160px">${T('notes.body', 'Add commentary: market backdrop, product launches, team changes, or anything the numbers need explained.', 'div', '')}</div>`;

  secs.filter(([, on]) => on).forEach(([id]) => {
    if (!S[id]) return;
    const lbl = (QBR_SECS.find(x => x[0] === id) || [id, id])[1];
    const sub = id === 'focus' ? `${P.label} · inflows to goal, market opportunity, share and AUM` : id === 'roi' ? `${P.label} · what moved inflows` : id === 'proof' ? `${P.label} · ${c.so.proof}` : `${P.label}${d.bq ? ' · ' + d.bq.name : ' · firm-wide'}`;
    out.push(`<div class="sec" data-sec="${id}">${h2(id, lbl)}<p class="sub">${qbrEsc(sub)}</p>${S[id]()}</div>`);
  });
  out.push(`<div class="row qfoot"><b style="color:#E5E7EB">Data as of ${qbrEsc(meta.asOf)}.</b> <b style="color:#E5E7EB">How this was built:</b> monthly inflows, outflows, AUM and goals for the whole distribution team${d.bq ? `, scoped to ${qbrEsc(d.bq.name)}` : ''}; goals are firm-wide and by focus strategy; revenue at net management fee by vehicle on all flows; market share is your sales against market opportunity, both from the data packs; incremental inflows and ROI from the ROI Center ledger.</div>`);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"><style>${QBR_CSS}</style></head><body><div class="em">${qbrAutoEdit(out.join('\n'), ed)}</div></body></html>`;
}

/* ---------- state ---------- */
const QBR_LS = 'amp_qbr_v2', QBR_LS_ED = 'amp_qbr_edits_v2';
function qbrDefaultSecs() { return [...QBR_DEFAULT_ON.map(id => [id, true]), ...QBR_SECS.filter(([id]) => !QBR_DEFAULT_ON.includes(id)).map(([id]) => [id, false])]; }
function qbrLoad() {
  const cur = qbrQtrOf(QBR_LAST), lastFull = cur.q === 1 ? { y: cur.y - 1, q: 4 } : { y: cur.y, q: cur.q - 1 };
  const dflt = { period: { kind: 'q', ...lastFull }, bq: 'all', secs: qbrDefaultSecs() };
  try {
    const v = JSON.parse(localStorage.getItem(QBR_LS));
    if (v && v.period && Array.isArray(v.secs)) {
      const known = v.secs.filter(([id]) => QBR_SECS.some(x => x[0] === id));
      QBR_SECS.forEach(([id]) => { if (!known.some(x => x[0] === id)) known.push([id, false]); });
      return { ...dflt, ...v, secs: known };
    }
  } catch (e) {}
  return dflt;
}

function QbrPick({ value, options, onChange, title }) {
  if (typeof MlPicker === 'function') return <MlPicker value={value} options={options} onChange={onChange} title={title} />;
  return (
    <select value={value} onChange={e => onChange(e.target.value)} title={title} style={{ height: 26, padding: '0 8px', borderRadius: 6, background: 'rgb(31,42,55)', border: '1px solid rgba(75,85,99,0.7)', color: 'rgb(249,250,251)', fontFamily: 'Inter', fontSize: 12 }}>
      {options.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
    </select>
  );
}

/* Laid out like the other Leadership briefs: tabs, then Download · Email · Edit
   on the right; the second row reads out what the review covers. Edit opens the
   review settings (period, boutique, slides, text). */
function QbrPage({ tabs }) {
  const [cfg, setCfg] = React.useState(qbrLoad);
  React.useEffect(() => { try { localStorage.setItem(QBR_LS, JSON.stringify(cfg)); } catch (e) {} }, [cfg]);
  const set = (p) => setCfg(c => ({ ...c, ...p }));
  const secs = cfg.secs;
  const setSecs = (s) => set({ secs: s });
  const data = React.useMemo(() => qbrData(cfg), [JSON.stringify(cfg.period), cfg.bq]);
  const scope = `${data.P.key}|${cfg.bq || 'all'}`, prevScope = `${data.P.prevKey}|${cfg.bq || 'all'}`;

  const edRef = React.useRef(null);
  if (!edRef.current) { try { edRef.current = JSON.parse(localStorage.getItem(QBR_LS_ED)) || {}; } catch (e) { edRef.current = {}; } }
  const [nonce, setNonce] = React.useState(0);
  const [editing, setEditing] = React.useState(false);
  const editingRef = React.useRef(false);
  const [panel, setPanel] = React.useState(false);
  const [edCount, setEdCount] = React.useState(0);
  const saveT = React.useRef(0);
  const persistEd = () => { clearTimeout(saveT.current); saveT.current = setTimeout(() => { try { localStorage.setItem(QBR_LS_ED, JSON.stringify(edRef.current)); } catch (e) {} }, 300); };

  const bqObj = QBR_BOUTIQUES.find(b => b.id === cfg.bq);
  // The asset manager's own branding on the cover; Field attribution is optional.
  const [brand, setBrand] = React.useState(() => { try { return { name: '', logo: '', powered: true, ...(JSON.parse(localStorage.getItem(QBR_LS_BRAND)) || {}) }; } catch (e) { return { name: '', logo: '', powered: true }; } });
  React.useEffect(() => { try { localStorage.setItem(QBR_LS_BRAND, JSON.stringify(brand)); } catch (e) {} }, [brand]);
  const [logoMsg, setLogoMsg] = React.useState('');
  const onLogo = (file) => {
    if (!file) return;
    if (file.size > 600 * 1024) { setLogoMsg('Use a logo under 600 KB'); return; }
    const r = new FileReader(); r.onload = () => { setLogoMsg(''); setBrand(b => ({ ...b, logo: String(r.result) })); }; r.readAsDataURL(file);
  };
  const meta = {
    forWho: bqObj ? bqObj.name : 'Executive Committee',
    forRole: 'Prepared by National Sales Leadership',
    coverTitle: `${data.P.label} Distribution Results`,
    date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    asOf: QBR_ASOF, logo: brand.logo, brandName: brand.name, powered: brand.powered,
  };
  const prevEd = edRef.current[prevScope] || {};
  if (Object.keys(prevEd).some(x => x.startsWith('pri.n.'))) {
    const [pa, pb] = data.P.prevKey.split('-').map(Number);
    try { meta.prevNext = qbrCopy(qbrData({ ...cfg, period: { kind: 'c', from: pa, to: pb } })).next; } catch (e) {}
  }
  const html = React.useMemo(() => qbrHtml(data, secs, edRef.current[scope] || {}, prevEd, meta), [data, JSON.stringify(secs), scope, nonce, brand.logo, brand.name, brand.powered]);
  React.useEffect(() => setEdCount(Object.keys(edRef.current[scope] || {}).length), [scope, nonce]);

  const ref = React.useRef(null);
  const [h, setH] = React.useState(1600);
  const measure = () => {
    try {
      const d = ref.current.contentDocument, el = d.querySelector('.em');
      const nh = Math.ceil(el.getBoundingClientRect().bottom + d.defaultView.scrollY) + 8;
      setH(prev => (Math.abs(prev - nh) > 2 ? nh : prev));
    } catch (e) {}
  };
  const applyEditing = (on) => {
    try {
      const d = ref.current.contentDocument;
      d.documentElement.classList.toggle('editing', on);
      d.querySelectorAll('[data-k]').forEach(el => {
        if (on) { el.setAttribute('contenteditable', 'plaintext-only'); if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true'); el.spellcheck = true; }
        else el.removeAttribute('contenteditable');
      });
    } catch (e) {}
  };
  React.useEffect(() => {
    const f = ref.current; if (!f) return;
    let ro, done = false;
    const onLoad = () => {
      if (done) return; done = true;
      const d = f.contentDocument;
      measure();
      try { ro = new ResizeObserver(measure); ro.observe(d.querySelector('.em')); } catch (e) {}
      applyEditing(editingRef.current);
      d.addEventListener('input', (e) => {
        const el = e.target.closest && e.target.closest('[data-k]'); if (!el) return;
        const all = edRef.current, mine = all[scope] || (all[scope] = {});
        mine[el.getAttribute('data-k')] = el.innerText.replace(/\n+$/, '');
        persistEd(); setEdCount(Object.keys(mine).length);
      });
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest && e.target.closest('[data-k]') && !e.target.closest('[data-k="notes.body"]')) { e.preventDefault(); e.target.blur(); } });
    };
    f.addEventListener('load', onLoad);
    try { const d0 = f.contentDocument; if (d0 && d0.readyState === 'complete' && d0.querySelector('.em')) onLoad(); } catch (e) {}
    return () => { f.removeEventListener('load', onLoad); ro && ro.disconnect(); };
  }, [html]);
  React.useEffect(() => { editingRef.current = editing; applyEditing(editing); }, [editing]);

  const [dl, setDl] = React.useState(false);
  const [busy, setBusy] = React.useState('');
  const [drafted, setDrafted] = React.useState('');
  const ed = () => edRef.current[scope] || {};
  const coverOf = () => ({
    type: 'Quarterly Business Review', title: ed()['cover.title'] || meta.coverTitle, forWho: ed()['cover.for'] || meta.forWho, forRole: ed()['cover.role'] || meta.forRole,
    period: data.P.label, date: ed()['cover.date'] || meta.date, asOf: QBR_ASOF,
    logo: brand.logo || '', brandName: brand.name || '', poweredBy: brand.powered,
    footer: [brand.name, `Data as of ${QBR_ASOF}`, brand.powered ? 'Powered by Field' : ''].filter(Boolean).join(' · '),
  });
  const fileOf = () => `Quarterly Business Review - ${data.P.label}${bqObj ? ' - ' + bqObj.name : ''}`;
  const withClean = (fn) => { const was = editingRef.current; applyEditing(false); return Promise.resolve().then(fn).finally(() => applyEditing(was)); };
  const doDl = (kind) => {
    setDl(false); setDrafted('');
    if (!window.briefPdf || !window.briefPptx) { setBusy('Export is still loading'); return; }
    const cover = coverOf(), file = fileOf(), pdf = kind === 'pdf';
    setBusy(pdf ? 'Preparing PDF preview…' : 'Preparing PowerPoint preview…');
    // PowerPoint is built natively for 16:9 (qbr-deck.jsx); PDF uses the page snapshot.
    const job = pdf ? withClean(() => briefPdf(ref.current, file, cover))
      : (window.qbrDownloadPptx ? qbrDownloadPptx({ d: data, secs, ed: edRef.current[scope] || {}, prevEd, meta, cover: { ...cover, footer: [brand.name, `Data as of ${QBR_ASOF}`, brand.powered ? 'Powered by Field' : ''].filter(Boolean).join(' · ') }, file }).then(r => { setDrafted(r === 'saved' || r === undefined ? 'PowerPoint downloaded' : ''); })
        : withClean(() => briefPptx(ref.current, { title: cover.title, subtitle: `Quarterly Business Review · ${data.P.label}`, file, cover })));
    job.then(() => setBusy('')).catch(e => setBusy((e && e.message) || `Could not build the ${pdf ? 'PDF' : 'deck'}`));
  };
  const doEmail = () => {
    setDrafted('');
    if (!window.briefEmailImage || !window.ampCompose) { setBusy('Email is still loading'); return; }
    setBusy('Preparing email…');
    withClean(() => briefEmailImage(ref.current))
      .then(img => { setBusy(''); return ampCompose({ to: '', subject: `Quarterly Business Review · ${data.P.label}${bqObj ? ' · ' + bqObj.name : ''}`, image: img }); })
      .then(m => setDrafted(m || '')).catch(() => { setBusy(''); setDrafted('Could not build the email'); });
  };

  const move = (i, dir) => { const s = [...secs], j = i + dir; if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; setSecs(s); };
  const toggle = (i) => setSecs(secs.map((x, j) => (j === i ? [x[0], !x[1]] : x)));
  const onCount = secs.filter(x => x[1]).length;
  const pKey = cfg.period.kind === 'c' ? 'custom' : `q:${cfg.period.y}:${cfg.period.q}`;
  const setPeriod = (k) => {
    if (k === 'custom') { const P = data.P; set({ period: { kind: 'c', from: Math.max(QBR_FIRST_PERIOD_T, P.a), to: P.b } }); return; }
    const [, y, q] = k.split(':'); set({ period: { kind: 'q', y: +y, q: +q } });
  };
  const bqOpts = [{ key: 'all', label: 'All boutiques (firm)' }, ...QBR_BOUTIQUES.map(b => ({ key: b.id, label: b.name }))];

  // Same button treatment as the other briefs (briefs.jsx).
  const tbtn = (on, primary) => ({
    height: 30, padding: '0 10px', borderRadius: 8, cursor: 'pointer', border: `1px solid ${primary ? 'rgb(14,159,110)' : 'rgba(75,85,99,0.7)'}`,
    background: primary ? 'rgb(14,159,110)' : on ? 'rgba(255,255,255,0.06)' : 'transparent', color: primary ? '#fff' : 'rgb(229,231,235)',
    fontFamily: 'Inter', fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap',
  });
  const lbl = { fontFamily: 'Inter', fontSize: 10, fontWeight: 600, color: 'rgb(200,205,213)', textTransform: 'uppercase', letterSpacing: 0.6 };
  const small = { fontFamily: 'Inter', fontSize: 11.5, color: 'rgb(156,163,175)' };

  return (
    <div style={{ padding: '20px 24px 48px', display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 928, margin: '0 auto', boxSizing: 'border-box', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {tabs}
        <div style={{ flex: 1 }} />
        <span style={{ position: 'relative', order: 3 }}>
          <button onClick={() => setDl(o => !o)} title="Save the review as a PDF or PowerPoint" style={tbtn(dl)}><i className="fa-solid fa-download" style={{ fontSize: 11 }} />Download<i className="fa-solid fa-chevron-down" style={{ fontSize: 9 }} /></button>
          {dl && (
            <div style={{ position: 'absolute', right: 0, top: 36, zIndex: 20, minWidth: 230, padding: 4, borderRadius: 10, background: 'rgb(31,42,55)', border: '1px solid rgba(75,85,99,0.7)', boxShadow: '0 10px 30px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {[['pdf', 'file-pdf', 'PDF', 'Preview, then download'], ['ppt', 'file-powerpoint', 'PowerPoint', `16:9 deck, editable · cover, summary + ${onCount} slides`]].map(([k2, ic, l, dsc]) => (
                <button key={k2} onClick={() => doDl(k2)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: 'none', borderRadius: 7, background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <i className={`fa-solid fa-${ic}`} style={{ fontSize: 14, width: 16, color: 'rgb(49,196,141)' }} />
                  <span style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontFamily: 'Inter', fontSize: 12.5, fontWeight: 600, color: 'rgb(249,250,251)' }}>{l}</span><span style={{ fontFamily: 'Inter', fontSize: 11, color: 'rgb(156,163,175)' }}>{dsc}</span></span>
                </button>
              ))}
            </div>
          )}
        </span>
        <button onClick={doEmail} title="Email this review" style={{ ...tbtn(false), order: 1 }}><i className="fa-solid fa-share" style={{ fontSize: 11 }} />Email</button>
        <button onClick={() => setPanel(o => !o)} title="Period, boutique, branding, slides and text" style={{ ...tbtn(panel), order: 2 }}><i className="fa-solid fa-sliders" style={{ fontSize: 11 }} />Edit</button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={lbl}>Period</span><span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 600, color: 'rgb(249,250,251)' }}>{data.P.label}</span>
        <span style={{ ...lbl, marginLeft: 8 }}>Boutique</span><span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 600, color: 'rgb(249,250,251)' }}>{bqObj ? bqObj.name : 'All (firm)'}</span>
        <span style={{ ...lbl, marginLeft: 8 }}>Slides</span><span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 600, color: 'rgb(249,250,251)' }}>{onCount + 2}</span>
        <div style={{ flex: 1 }} />
        {editing && <span style={{ ...small, color: 'rgb(49,196,141)', display: 'inline-flex', alignItems: 'center', gap: 6 }}><i className="fa-solid fa-pen-to-square" />Click any headline, point or sound bite to rewrite</span>}
        {drafted && <span style={{ ...small, color: 'rgb(132,225,188)', display: 'inline-flex', alignItems: 'center', gap: 6 }}><i className="fa-solid fa-circle-check" />{drafted}</span>}
        {busy && <span style={{ ...small, color: 'rgb(209,213,219)', display: 'inline-flex', alignItems: 'center', gap: 6 }}><i className="fa-solid fa-spinner fa-spin" />{busy}</span>}
      </div>

      {panel && (
        <div style={{ background: 'rgba(255,255,255,0.051)', border: '1px solid rgb(75,85,99)', borderRadius: 12, padding: 16, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)', gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={lbl}>Period</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <QbrPick value={pKey} options={qbrPeriodOptions()} onChange={setPeriod} title="Period" />
                {cfg.period.kind === 'c' && <>
                  <QbrPick value={String(cfg.period.from)} options={qbrMonthOptions()} onChange={v => set({ period: { ...cfg.period, from: +v } })} title="From" />
                  <span style={small}>to</span>
                  <QbrPick value={String(cfg.period.to)} options={qbrMonthOptions()} onChange={v => set({ period: { ...cfg.period, to: +v } })} title="To" />
                </>}
              </div>
              <span style={small}>Against goal, the same period last year, and YTD through {data.P.endLbl}.</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={lbl}>Boutique</span>
              <div><QbrPick value={cfg.bq || 'all'} options={bqOpts} onChange={v => set({ bq: v })} title="Boutique" /></div>
              <span style={small}>Firm-wide by default. A boutique narrows the review to its strategies and its share of firm flows.</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={lbl}>Cover branding</span>
              <input value={brand.name} onChange={e => setBrand(b => ({ ...b, name: e.target.value }))} placeholder="Your firm name" style={{ height: 28, padding: '0 9px', borderRadius: 6, background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(75,85,99,0.6)', color: 'rgb(249,250,251)', fontFamily: 'Inter', fontSize: 12, outline: 'none' }} />
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ ...tbtn(false), height: 28, cursor: 'pointer' }}><i className="fa-solid fa-arrow-up-from-bracket" style={{ fontSize: 10 }} />{brand.logo ? 'Replace logo' : 'Upload logo'}
                  <input type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display: 'none' }} onChange={e => { onLogo(e.target.files && e.target.files[0]); e.target.value = ''; }} /></label>
                {brand.logo && <img src={brand.logo} alt="" style={{ height: 24, maxWidth: 120, objectFit: 'contain' }} />}
                {brand.logo && <button onClick={() => setBrand(b => ({ ...b, logo: '' }))} style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', ...small }}><i className="fa-solid fa-xmark" style={{ fontSize: 9, marginRight: 4 }} />Remove</button>}
                {logoMsg && <span style={{ ...small, color: 'rgb(240,82,82)' }}>{logoMsg}</span>}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', ...small, color: 'rgb(209,213,219)' }}>
                <input type="checkbox" checked={brand.powered} onChange={e => setBrand(b => ({ ...b, powered: e.target.checked }))} style={{ accentColor: 'rgb(14,159,110)' }} />Show "Powered by Field" on the cover and footer
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={lbl}>Text</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button onClick={() => setEditing(e => !e)} style={{ ...tbtn(editing), height: 28, borderColor: editing ? 'rgb(14,159,110)' : 'rgba(75,85,99,0.7)', color: editing ? 'rgb(49,196,141)' : 'rgb(229,231,235)' }}>
                  <i className={`fa-solid fa-${editing ? 'check' : 'pen-to-square'}`} style={{ fontSize: 11 }} />{editing ? 'Done editing text' : 'Edit text on slides'}
                </button>
                {edCount > 0 && <button onClick={() => { delete edRef.current[scope]; persistEd(); setNonce(n => n + 1); }} style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', ...small }}><i className="fa-solid fa-rotate-left" style={{ fontSize: 9, marginRight: 5 }} />Reset {edCount} edit{edCount === 1 ? '' : 's'}</button>}
              </div>
              <span style={small}>Every word on the slides is editable, including titles, labels, footnotes and the cover date. Figures stay tied to the data, stamped as of {QBR_ASOF}.</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><span style={lbl}>Slides</span><span style={small}>Cover and executive summary always included</span></div>
            {secs.map(([id, on], i) => {
              const l = (QBR_SECS.find(x => x[0] === id) || [id, id])[1];
              return (
                <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button onClick={() => toggle(i)} title={on ? 'Remove from the review' : 'Add to the review'} style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, cursor: 'pointer', padding: 0, border: `1px solid ${on ? 'rgb(14,159,110)' : 'rgba(107,114,128,0.8)'}`, background: on ? 'rgb(14,159,110)' : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{on && <i className="fa-solid fa-check" style={{ fontSize: 8, color: '#fff' }} />}</button>
                  <span onClick={() => toggle(i)} style={{ flex: 1, cursor: 'pointer', fontFamily: 'Inter', fontSize: 12.5, color: on ? 'rgb(249,250,251)' : 'rgb(156,163,175)' }}>{l}</span>
                  <button onClick={() => move(i, -1)} disabled={i === 0} title="Move up" style={{ width: 20, height: 20, padding: 0, border: 'none', background: 'transparent', cursor: i === 0 ? 'default' : 'pointer', color: i === 0 ? 'rgb(75,85,99)' : 'rgb(156,163,175)' }}><i className="fa-solid fa-arrow-up" style={{ fontSize: 10 }} /></button>
                  <button onClick={() => move(i, 1)} disabled={i === secs.length - 1} title="Move down" style={{ width: 20, height: 20, padding: 0, border: 'none', background: 'transparent', cursor: i === secs.length - 1 ? 'default' : 'pointer', color: i === secs.length - 1 ? 'rgb(75,85,99)' : 'rgb(156,163,175)' }}><i className="fa-solid fa-arrow-down" style={{ fontSize: 10 }} /></button>
                </div>
              );
            })}
            <button onClick={() => setSecs(qbrDefaultSecs())} style={{ alignSelf: 'flex-start', marginTop: 2, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', ...small, fontSize: 11 }}><i className="fa-solid fa-rotate-left" style={{ fontSize: 9, marginRight: 5 }} />Default slides</button>
          </div>
        </div>
      )}

      <iframe ref={ref} key={html.length + ':' + scope + ':' + nonce} srcDoc={html} scrolling="no" title="Quarterly Business Review"
        style={{ width: '100%', height: h, border: 0, background: 'transparent', colorScheme: 'dark', display: 'block' }} />
    </div>
  );
}

Object.assign(window, { QbrPage, QBR_TAB, qbrData, qbrHtml });
