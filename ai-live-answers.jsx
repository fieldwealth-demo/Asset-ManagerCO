/* ---- Live answers for the rest of the suggested prompts ------------------
   Every answer reads the same territory book the dashboards use (LV_ROWS, at
   the current rollout phase), so names, cities and figures tie out with
   Territory Analytics and Segmentation & Signals. Free-text questions are
   routed to the closest answer by keyword. */
const AIS_BOOK = { label: 'Territory Analytics · live book', icon: 'handshake' };
const AIS_PACKS = { label: 'Data packs · territory book', icon: 'database' };
const aisM = (v) => (window.lvFmtM ? lvFmtM(v || 0) : aisFmt(v || 0));
const aisK = (k) => (Math.abs(k) >= 1000 ? `$${(k / 1000).toFixed(1)}M` : `$${Math.round(k)}K`);
const aisPct = (v) => `${(v * 100).toFixed(Math.abs(v) < 0.1 ? 1 : 0)}%`;
const aisEsc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const aisCatKey = (c) => String(c || '').toLowerCase().replace(/^(int\.|intermediate)\s*/, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
const aisRows = () => (window.LV_ROWS || []).map(p => (window.lvPhaseRow ? lvPhaseRow(p) : p));
const aisLoc = (p) => `${p.city}${p.state ? ', ' + p.state : ''}`;
const aisSub = (p) => `${p.firm} · ${aisLoc(p)}${p.segment ? ' · Segment ' + p.segment : ''}`;
const aisExtDays = (p) => (p.act && p.act.ext ? p.act.ext.days : null);
const aisExtTag = (p) => { const d = aisExtDays(p); return d == null ? 'No external meeting on record' : `External: ${d} days`; };
const aisCatW = (p, cat) => { const m = (p.catMix || []).find(c => c.cat === cat); return m ? m.w : 0; };
const aisCatHeld = (p, cat) => (p.holdings || []).filter(h => h.cat === cat).reduce((a, h) => a + (h.aumM || 0), 0);
const aisCatProducts = (cat) => (window.LV_CATALOG || []).filter(c => c.cat === cat).map(c => c.name.replace(/^Field /, ''));
const aisIsFocus = (cat) => (window.isFocusCat ? isFocusCat(cat) : true);
function aisCatOf(text) {
  const k = ' ' + String(text || '').toLowerCase().replace(/-/g, ' ').replace(/[?.,!:;()]/g, ' ').replace(/\s+/g, ' ') + ' ';
  return (window.LV_PROD_CATEGORIES || []).find(c => k.includes(' ' + aisCatKey(c) + ' ')) || null;
}
const aisFindCat = (re) => (window.LV_PROD_CATEGORIES || []).find(c => re.test(c)) || null;
function aisRank(list, n) { return list.slice(0, n).map((x, i) => ({ ...x, rank: i + 1 })); }

/* Top opportunities in one category: market opportunity less your AUM there.
   Fit is the confidence of the FA/Team's best signal on a product in the
   category, or its competitive-advantage grade when there is none. The fit
   insight always names an FA/Team from the list above it. */
function aisCategoryOpps(cat) {
  const prods = new Set(aisCatProducts(cat));
  const rows = aisRows().map(p => {
    const opp = p.oppAum * aisCatW(p, cat), yours = Math.min(aisCatHeld(p, cat), opp);
    const s = (p.signals || []).filter(x => x.product && prods.has(x.product)).sort((a, b) => b.confidence - a.confidence)[0];
    const fit = s ? s.confidence : Math.min(80, Math.round(({ Strong: 70, Moderate: 60, Low: 50 }[p.compAdv] || 55) + (p.q || 0.5) * 10));
    return { p, opp, yours, gap: opp - yours, s, fit };
  }).filter(x => x.gap > 0).sort((a, b) => b.gap - a.gap);
  if (!rows.length) return { source: AIS_PACKS, summary: `No FA/Team in your territory shows a <b>${cat}</b> opportunity in the current data packs.`, ctas: [aisCta.l2] };
  const top = rows.slice(0, 5);
  const gap = top.reduce((a, x) => a + x.gap, 0), opp = top.reduce((a, x) => a + x.opp, 0), yours = top.reduce((a, x) => a + x.yours, 0);
  const best = top.slice().sort((a, b) => b.fit - a.fit)[0];
  const cold = top.filter(x => { const d = aisExtDays(x.p); return d == null || d > 90; });
  const lead = (x) => (x.s ? x.s.product : aisCatProducts(cat)[0] || cat);
  return {
    source: AIS_PACKS,
    summary: `Your top 5 <b>${cat}</b> opportunities, ranked by the gap between market opportunity and your AUM: <b>${aisM(gap)}</b> of incremental upside across ${aisM(opp)} of opportunity, where you hold ${aisM(yours)} today.`,
    items: top.map((x, i) => ({
      rank: i + 1, title: x.p.name, sub: aisSub(x.p), pill: [`Fit ${x.fit}`, x.fit >= 72 ? 'g' : 'a'],
      body: `<b>${aisM(x.opp)}</b> ${cat} opportunity, ${aisM(x.yours)} with you (${aisPct(x.opp ? x.yours / x.opp : 0)} share). ${x.p.compAdv} competitive advantage. Lead with <b>${lead(x)}</b>.`,
      tags: [`Gap ${aisM(x.gap)}`, ...(x.s ? [`${x.s.type} · ${x.s.confidence}`] : []), aisExtTag(x.p)],
    })),
    insights: [
      { icon: 'arrow-trend-up', color: 'rgb(52,211,153)', title: `${aisM(gap)} of incremental ${cat} upside`, body: `${top[0].p.name} alone is ${Math.round((top[0].gap / (gap || 1)) * 100)}% of it. Across the five, opportunity runs ${(opp / Math.max(yours, 0.1)).toFixed(1)}x your current AUM.` },
      { icon: 'bullseye', color: 'rgb(96,165,250)', title: `${best.p.name} has the highest fit score (${best.fit})`, body: best.s ? `${best.s.type} on ${best.s.product} at ${best.s.confidence} confidence, with ${best.p.compAdv.toLowerCase()} competitive advantage.` : `${best.p.compAdv} competitive advantage and ${aisM(best.gap)} of the gap.` },
      cold.length
        ? { icon: 'clock', color: 'rgb(251,146,60)', title: `${cold.length} of the 5 ${cold.length === 1 ? 'has' : 'have'} had no external meeting in 90 days`, body: `${cold.map(x => x.p.name).join(', ')}. Book these first.` }
        : { icon: 'calendar-check', color: 'rgb(52,211,153)', title: 'All five have had an external meeting in the last 90 days', body: 'Coverage is current, so lead with the product case on the next touch.' },
    ],
    ctas: [aisCta.l2, aisCta.l3],
  };
}

function aisStrongLowShare() {
  const rows = aisRows().filter(p => p.compAdv === 'Strong' && p.shareAum < 0.10).sort((a, b) => b.oppAum - a.oppAum);
  if (!rows.length) return { source: AIS_PACKS, summary: 'No FA/Team with a <b>Strong</b> competitive advantage sits under 10% share today.', ctas: [aisCta.l2] };
  const opp = rows.reduce((a, p) => a + p.oppAum, 0), adv = rows.reduce((a, p) => a + p.perfAdvAum + p.feeAdvAum, 0);
  return {
    source: AIS_PACKS,
    summary: `<b>${rows.length} FA/Teams</b> grade <b>Strong</b> on competitive advantage but give you under 10% share, across <b>${aisM(opp)}</b> of opportunity. Largest first.`,
    items: rows.slice(0, 8).map(p => ({ title: p.name, sub: aisSub(p), pill: [`${aisPct(p.shareAum)} share`, 'a'],
      body: `<b>${aisM(p.oppAum)}</b> opportunity, ${aisM(p.yoursAum)} with you. Your advantage opens <b>${aisM(p.perfAdvAum)}</b> on performance and <b>${aisM(p.feeAdvAum)}</b> on fees.`, tags: [aisExtTag(p)] })),
    insights: [{ icon: 'trophy', color: 'rgb(52,211,153)', title: `${aisM(adv)} put in play by your advantage`, body: 'Performance plus fee advantage, sized as the slice of each opportunity the advantage opens up.' }],
    ctas: [aisCta.l2, aisCta.l3],
  };
}

function aisLowShareTop() {
  const all = aisRows().slice().sort((a, b) => b.oppAum - a.oppAum);
  const top = all.slice(0, Math.max(10, Math.ceil(all.length / 4))).sort((a, b) => a.shareAum - b.shareAum).slice(0, 10);
  if (!top.length) return null;
  const opp = top.reduce((a, p) => a + p.oppAum, 0), yours = top.reduce((a, p) => a + p.yoursAum, 0);
  return {
    source: AIS_PACKS,
    summary: `From the top quarter of your FA/Teams by opportunity, these <b>${top.length}</b> give you the lowest share: <b>${aisM(opp)}</b> of opportunity at ${aisPct(opp ? yours / opp : 0)} share.`,
    items: top.map((p, i) => ({ rank: i + 1, title: p.name, sub: aisSub(p), pill: [`${aisPct(p.shareAum)} share`, p.shareAum < 0.05 ? 'r' : 'a'],
      body: `<b>${aisM(p.oppAum)}</b> opportunity, ${aisM(p.yoursAum)} with you. ${p.compAdv} competitive advantage.`, tags: [aisExtTag(p)] })),
    ctas: [aisCta.l2],
  };
}

/* Group the book by a key (firm, city, category) over a value function. */
function aisGroup(rows, keyOf, f) {
  const m = {};
  rows.forEach(p => { const k = keyOf(p); if (!k) return; const g = m[k] || (m[k] = { key: k, n: 0, opp: 0, yours: 0, x: 0, top: null, topV: -1 }); const v = f(p); g.n++; g.opp += v.opp || 0; g.yours += v.yours || 0; g.x += v.x || 0; if ((v.opp || 0) > g.topV) { g.topV = v.opp || 0; g.top = p; } });
  return Object.values(m);
}
const aisFocusOpp = (p) => (p.catMix || []).filter(c => aisIsFocus(c.cat)).reduce((a, c) => a + p.oppAum * c.w, 0);
const aisFocusHeld = (p) => (p.holdings || []).filter(h => aisIsFocus(h.cat)).reduce((a, h) => a + (h.aumM || 0), 0);
const aisFocusNames = () => ((window.FOCUS_STRATEGIES || []).join(', '));

function aisFirmsFocus() {
  const gs = aisGroup(aisRows(), p => p.firm, p => ({ opp: aisFocusOpp(p), yours: aisFocusHeld(p) })).filter(g => g.opp > 0).sort((a, b) => b.opp - a.opp);
  if (!gs.length) return null;
  const tot = gs.reduce((a, g) => a + g.opp, 0);
  return {
    source: AIS_PACKS,
    summary: `<b>${gs[0].key}</b> holds the most opportunity in your focus categories (${aisFocusNames()}): <b>${aisM(gs[0].opp)}</b> of ${aisM(tot)} across your territory.`,
    items: aisRank(gs.slice(0, 8).map(g => ({ noLink: true, title: g.key, sub: `${g.n} FA/Team${g.n === 1 ? '' : 's'} in your territory`, pill: [`${aisPct(g.opp ? Math.min(g.yours, g.opp) / g.opp : 0)} share`, 'b'],
      body: `<b>${aisM(g.opp)}</b> focus-category opportunity, ${aisM(Math.min(g.yours, g.opp))} with you. Largest: <b>${g.top.name}</b> (${aisM(aisFocusOpp(g.top))}).` })), 8),
    insights: [{ icon: 'building-columns', color: 'rgb(96,165,250)', title: `Top 3 firms hold ${aisPct((gs.slice(0, 3).reduce((a, g) => a + g.opp, 0)) / (tot || 1))} of it`, body: 'Home-office relationships at these firms reach the most focus-category opportunity per touch.' }],
    ctas: [aisCta.l2],
  };
}

function aisFirmsFeeAdv() {
  const gs = aisGroup(aisRows(), p => p.firm, p => ({ opp: p.oppAum, yours: p.yoursAum, x: p.feeAdvAum })).filter(g => g.x > 0).sort((a, b) => b.x - a.x);
  if (!gs.length) return null;
  return {
    source: AIS_PACKS,
    summary: `Ranked by the opportunity your <b>fee advantage</b> opens up. <b>${gs[0].key}</b> leads with ${aisM(gs[0].x)} on ${aisM(gs[0].opp)} of opportunity.`,
    items: aisRank(gs.slice(0, 8).map(g => ({ noLink: true, title: g.key, sub: `${g.n} FA/Team${g.n === 1 ? '' : 's'} in your territory`, pill: [`${aisM(g.x)} fee adv.`, 'g'],
      body: `<b>${aisM(g.opp)}</b> opportunity, ${aisM(g.yours)} with you (${aisPct(g.opp ? g.yours / g.opp : 0)}). Largest: <b>${g.top.name}</b>.` })), 8),
    ctas: [{ label: 'Open Competitive Advantage', icon: 'trophy', nav: 'advantage' }, aisCta.l2],
  };
}

function aisCitiesFocus() {
  const gs = aisGroup(aisRows(), p => aisLoc(p), p => ({ opp: aisFocusOpp(p), yours: aisFocusHeld(p) })).filter(g => g.opp > 0).sort((a, b) => b.opp - a.opp);
  if (!gs.length) return null;
  return {
    source: AIS_PACKS,
    summary: `<b>${gs[0].key}</b> has the largest opportunity in your focus categories: <b>${aisM(gs[0].opp)}</b> across ${gs[0].n} FA/Teams.`,
    items: aisRank(gs.slice(0, 8).map(g => ({ noLink: true, title: g.key, sub: `${g.n} FA/Team${g.n === 1 ? '' : 's'}`, pill: [`${aisPct(g.opp ? Math.min(g.yours, g.opp) / g.opp : 0)} share`, 'b'],
      body: `<b>${aisM(g.opp)}</b> focus-category opportunity, ${aisM(Math.min(g.yours, g.opp))} with you. Largest: <b>${g.top.name}</b>.` })), 8),
    insights: [{ icon: 'route', color: 'rgb(96,165,250)', title: 'Plan travel around the top two', body: `${gs.slice(0, 2).map(g => g.key).join(' and ')} together hold ${aisM(gs.slice(0, 2).reduce((a, g) => a + g.opp, 0))} of focus-category opportunity.` }],
    ctas: [aisCta.l2],
  };
}

function aisCatFlows() {
  const cats = window.LV_PROD_CATEGORIES || [];
  const gs = cats.map(cat => {
    let flows = 0, perf = 0, yours = 0;
    aisRows().forEach(p => { const w = aisCatW(p, cat); flows += p.oppIn * w; perf += p.perfAdvIn * w; const tot = (p.holdings || []).reduce((a, h) => a + (h.aumM || 0), 0); if (tot) yours += p.yoursIn * aisCatHeld(p, cat) / tot; });
    return { cat, flows, perf, yours, ratio: flows ? perf / flows : 0 };
  }).filter(g => g.flows > 0).sort((a, b) => b.flows - a.flows);
  if (!gs.length) return null;
  const cut = gs.map(g => g.ratio).sort((a, b) => b - a)[Math.max(0, Math.ceil(gs.length / 4) - 1)];
  const tq = gs.filter(g => g.ratio >= cut);
  return {
    source: AIS_PACKS,
    summary: `Market inflows by category over the last 12 months. Your funds rank <b>top quartile</b> on performance in <b>${tq.map(g => g.cat).join(' and ')}</b>, where the performance case opens ${aisM(tq.reduce((a, g) => a + g.perf, 0))} of inflows.`,
    items: gs.map(g => ({ noLink: true, title: g.cat, sub: aisCatProducts(g.cat).join(' · '), pill: [g.ratio >= cut ? 'Top quartile' : `${aisM(g.flows)} inflows`, g.ratio >= cut ? 'g' : 'b'],
      body: `<b>${aisM(g.flows)}</b> of market inflows. You took ${aisM(g.yours)} (${aisPct(g.flows ? g.yours / g.flows : 0)}); the performance case opens <b>${aisM(g.perf)}</b>.` })),
    ctas: [{ label: 'Open Competitive Advantage', icon: 'trophy', nav: 'advantage' }],
  };
}

function aisNoMeeting90() {
  const all = aisRows().slice().sort((a, b) => b.oppAum - a.oppAum);
  const pool = all.slice(0, Math.max(20, Math.ceil(all.length / 4)));
  const rows = pool.filter(p => { const d = aisExtDays(p); return d == null || d > 90; });
  if (!rows.length) return { source: AIS_BOOK, summary: 'Every top-opportunity FA/Team has had an external meeting in the last 90 days.', ctas: [aisCta.l2] };
  const opp = rows.reduce((a, p) => a + p.oppAum, 0);
  return {
    source: AIS_BOOK,
    summary: `<b>${rows.length} of your top ${pool.length}</b> FA/Teams by opportunity have had no external meeting in 90 days, holding <b>${aisM(opp)}</b> of opportunity. Largest first.`,
    items: rows.slice(0, 8).map(p => ({ sig: p.signals && p.signals[0] ? p.signals[0] : undefined, title: p.name, sub: aisSub(p), pill: [aisExtDays(p) == null ? 'Never met' : `${aisExtDays(p)} days`, 'a'],
      body: `<b>${aisM(p.oppAum)}</b> opportunity, ${aisM(p.yoursAum)} with you (${aisPct(p.shareAum)}).${p.signals && p.signals[0] ? ' ' + p.signals[0].desc : ''}`, tags: [`${p.prodCat}`, `R12 ${aisK(p.r12ProdK)}`] })),
    insights: [{ icon: 'user-clock', color: 'rgb(251,146,60)', title: `${rows.filter(p => p.segment === 'A').length} of them are Segment A`, body: 'Book the Segment A relationships first; they carry the most addressable opportunity.' }],
    ctas: [aisCta.l2, aisCta.l3],
  };
}

function aisProducersNotMet() {
  const rows = aisRows().filter(p => p.prodCat === 'Producer').sort((a, b) => b.r12ProdK - a.r12ProdK)
    .filter(p => { const d = aisExtDays(p); return d == null || d > 83; });
  if (!rows.length) return { source: AIS_BOOK, summary: 'You have met every producer this quarter.', ctas: [aisCta.l2] };
  return {
    source: AIS_BOOK,
    summary: `<b>${rows.length} producers</b> have had no external meeting this quarter, with <b>${aisK(rows.reduce((a, p) => a + p.r12ProdK, 0))}</b> of R12 production between them. Largest first.`,
    items: rows.slice(0, 8).map((p, i) => ({ rank: i + 1, sig: p.signals && p.signals[0] ? p.signals[0] : undefined, title: p.name, sub: aisSub(p), pill: [`R12 ${aisK(p.r12ProdK)}`, 'g'],
      body: `Sales ${p.salesTrend >= 0 ? 'up' : 'down'} <b>${Math.abs(Math.round(p.salesTrend * 100))}%</b> on the prior 12 months. ${aisM(p.yoursAum)} with you.`, tags: [aisExtTag(p)] })),
    ctas: [aisCta.l2, aisCta.brief],
  };
}

function aisFallen() {
  const rows = aisRows().map(p => ({ p, s: (p.signals || []).find(x => x.type === 'Fallen Angel') })).filter(x => x.s).sort((a, b) => b.p.prior12K - a.p.prior12K);
  if (!rows.length) return { source: AIS_BOOK, summary: 'No former producers have gone quiet in your territory.', ctas: [aisCta.l2] };
  return {
    source: AIS_BOOK,
    summary: `<b>${rows.length} former producers</b> have gone quiet. Together they sold <b>${aisK(rows.reduce((a, x) => a + x.p.prior12K, 0))}</b> in the prior 12 months and <b>${aisK(rows.reduce((a, x) => a + x.p.r12ProdK, 0))}</b> since.`,
    items: rows.slice(0, 8).map(({ p, s }) => aisSigItem(p, s, [`${aisK(p.prior12K)} → ${aisK(p.r12ProdK)}`, 'r'])),
    insights: [{ icon: 'circle-info', color: 'rgb(163,163,163)', title: 'How they are flagged', body: 'Produced meaningfully in the last 24 months, then trailing-12 production fell more than 60% with no redemption event.' }],
    ctas: [aisCta.l3, aisCta.l2],
  };
}

function aisBusyNoLift() {
  const all = aisRows().filter(p => p.actTotal > 0).sort((a, b) => b.actTotal - a.actTotal);
  const cut = all[Math.max(0, Math.ceil(all.length / 4) - 1)];
  const rows = all.filter(p => cut && p.actTotal >= cut.actTotal && p.salesTrend <= 0.05);
  if (!rows.length) return { source: AIS_BOOK, summary: 'Every heavily covered FA/Team is showing sales lift.', ctas: [aisCta.l2] };
  const self = rows.filter(p => !(p.signals || []).length && (p.segment === 'C' || p.segment === 'N'));
  return {
    source: AIS_BOOK,
    summary: `<b>${rows.length} FA/Teams</b> sit in your top quarter for activity but sales are flat or down on the prior 12 months. Most activity first.`,
    items: rows.slice(0, 8).map(p => ({ sig: p.signals && p.signals[0] ? p.signals[0] : undefined, title: p.name, sub: aisSub(p), pill: [`${p.actTotal} activities`, 'a'],
      body: `R12 sales <b>${aisK(p.r12ProdK)}</b>, ${p.salesTrend >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(p.salesTrend * 100))}% on the prior 12 months. ${aisM(p.oppAum)} opportunity.`, tags: [aisExtTag(p)] })),
    insights: [{ icon: 'scale-unbalanced', color: 'rgb(251,146,60)', title: `${self.length} of them have no open signal and sit outside Segment A/B`, body: 'That time is self-directed. Shifting it to signal or Segment A/B relationships is where the lift has come from.' }],
    ctas: [aisCta.l2, aisCta.monthly],
  };
}

function aisCampaign(cat) {
  cat = cat || aisFindCat(/muni/i);
  if (!cat) return null;
  const prods = new Set(aisCatProducts(cat));
  const rows = aisRows().map(p => ({ p, s: (p.signals || []).filter(x => x.product && prods.has(x.product)).sort((a, b) => b.confidence - a.confidence)[0], holds: (p.holdings || []).some(h => h.cat === cat), opp: p.oppAum * aisCatW(p, cat) }))
    .filter(x => x.s || (x.opp > 0 && !x.holds)).sort((a, b) => (b.s ? b.s.confidence : 0) - (a.s ? a.s.confidence : 0) || b.opp - a.opp);
  if (!rows.length) return null;
  const sigN = rows.filter(x => x.s).length, opp = rows.reduce((a, x) => a + x.opp, 0);
  return {
    source: AIS_LIVE,
    summary: `<b>${rows.length} FA/Teams</b> fit a ${cat} campaign: ${sigN} carry an open signal on ${[...prods].join(' or ')} and ${rows.length - sigN} have ${cat} opportunity but no position with you, <b>${aisM(opp)}</b> of opportunity in all. Top matches:`,
    items: rows.slice(0, 8).map(x => (x.s ? aisSigItem(x.p, x.s) : { title: x.p.name, sub: aisSub(x.p), pill: ['No position', 'b'], body: `<b>${aisM(x.opp)}</b> ${cat} opportunity and no ${cat} product with you yet.`, tags: [aisExtTag(x.p)] })),
    insights: [{ icon: 'bullhorn', color: 'rgb(167,139,250)', title: 'Build it in Campaign Builder', body: `Pick the Growth signal family with ${cat} as the product focus to get this audience, then sync it to your CRM campaign.` }],
    ctas: [{ label: 'Open Campaign Builder', icon: 'bullhorn', nav: 'mktbuilder' }, aisCta.l3],
  };
}

function aisLosingShare(cat) {
  cat = cat || aisFindCat(/core.?plus/i);
  if (!cat) return null;
  const rows = aisRows().map(p => { const hs = (p.holdings || []).filter(h => h.cat === cat); const net = hs.reduce((a, h) => a + ((h.net || [])[4] || 0), 0); const prev = hs.reduce((a, h) => a + ((h.net || [])[3] || 0), 0); return { p, hs, net, prev, risk: (p.signals || []).find(s => s.type === 'Retention Risk') }; })
    .filter(x => x.hs.length && (x.net < x.prev || x.risk)).sort((a, b) => (a.net - a.prev) - (b.net - b.prev));
  if (!rows.length) return { source: AIS_BOOK, summary: `You are not losing share in <b>${cat}</b>: net flows are holding up across every FA/Team that owns it.`, ctas: [aisCta.l2] };
  const drop = rows.reduce((a, x) => a + (x.prev - x.net), 0);
  return {
    source: AIS_BOOK,
    summary: `<b>${rows.length} FA/Teams</b> that hold your ${cat} products are slowing or redeeming: net flows are down <b>${aisM(drop)}</b> on the prior year. Biggest declines first.`,
    items: rows.slice(0, 8).map(x => ({ sig: x.risk, title: x.p.name, sub: aisSub(x.p), pill: [`Net ${x.net < 0 ? '−' : ''}${aisM(Math.abs(x.net))}`, x.net < 0 ? 'r' : 'a'],
      body: `${x.hs.map(h => h.product.replace(/^Field /, '')).join(', ')}: net flows ${aisM(x.prev)} → ${x.net < 0 ? '−' : ''}${aisM(Math.abs(x.net))} year on year.${x.risk ? ' Retention Risk is open.' : ''}`, tags: [aisExtTag(x.p)] })),
    ctas: [aisCta.l2, aisCta.l3],
  };
}

function aisFirmsGrowth() {
  const ytd = (p) => (p.sales && p.sales.YTD != null ? p.sales.YTD : p.r12ProdK * 0.72);
  const gs = aisGroup(aisRows(), p => p.firm, p => ({ opp: ytd(p), yours: (p.prior12K || 0) * 0.72 })).map(g => ({ ...g, growth: g.opp - g.yours })).sort((a, b) => b.growth - a.growth);
  const up = gs.filter(g => g.growth > 0);
  if (!up.length) return null;
  const tot = up.reduce((a, g) => a + g.growth, 0);
  return {
    source: AIS_BOOK,
    summary: `<b>${up[0].key}</b> drove the most YTD sales growth: <b>+${aisK(up[0].growth)}</b> on the same period last year. ${up.length} firms grew, adding ${aisK(tot)} in all.`,
    items: aisRank(up.slice(0, 8).map(g => ({ noLink: true, title: g.key, sub: `${g.n} FA/Team${g.n === 1 ? '' : 's'} in your territory`, pill: [`+${aisPct(g.yours ? g.growth / g.yours : 1)}`, 'g'],
      body: `YTD sales <b>${aisK(g.opp)}</b> against ${aisK(g.yours)} a year ago, <b>+${aisK(g.growth)}</b>. Largest contributor: ${g.top.name}.` })), 8),
    ctas: [aisCta.l2, aisCta.monthly],
  };
}

const AIS_HELP = [
  'What are my top client opportunities in Large Blend?',
  'Which top-opportunity FA/Teams have had no meeting in 90 days?',
  'Where are my Retention Risk signals, and how much AUM is exposed?',
  'Which next best actions are most likely to convert this month?',
  'Which firms hold the most opportunity in our focus categories?',
];
function aisHelp(prompt) {
  return {
    source: AIS_BOOK,
    summary: `I don't have an answer for <b>${aisEsc(prompt)}</b> in this demo yet. Here are questions I can answer from your live book:`,
    insights: AIS_HELP.map(t => ({ icon: 'circle-question', color: 'rgb(52,211,153)', title: t, body: '' })),
    ctas: [aisCta.l2, aisCta.l3],
  };
}

function aisRouteBase(k) {
  const has = (re) => re.test(k);
  const cat = aisCatOf(k);
  if (has(/strong competitive advantage|advantage but under|under 10% share/)) return aisStrongLowShare();
  if (has(/share is lowest|lowest (market )?share/)) return aisLowShareTop();
  if (has(/top quartile|categor(y|ies) .*flows?/)) return aisCatFlows();
  if (has(/fee advantage/) && has(/firm/)) return aisFirmsFeeAdv();
  if (has(/firms? .*(drove|driving|grow)|sales growth/)) return aisFirmsGrowth();
  if (has(/\bfirms?\b/)) return aisFirmsFocus();
  if (has(/\bcit(y|ies)\b/)) return aisCitiesFocus();
  if (has(/fallen angel|gone quiet|went quiet|former producer/)) return aisFallen();
  if (has(/activity (is )?high|high activity|lift (is )?low|low lift/)) return aisBusyNoLift();
  if (has(/producers?\b.*(haven't|have not|not) (met|seen)/)) return aisProducersNotMet();
  if (has(/no meeting|not been met|haven't (met|seen)|90 days/)) return aisNoMeeting90();
  if (has(/losing share|lost share|share loss/)) return aisLosingShare(cat);
  if (has(/campaign/)) return aisCampaign(cat);
  if (has(/retention|redemption|outflow|at risk/)) return aisRetention();
  if (has(/next best|likely to convert|\bnba\b/)) return aisTopNba();
  if (cat) return aisCategoryOpps(cat);
  if (has(/opportunit/)) return aisLowShareTop();
  return null;
}

/* Follow-up filters: "<question> — Segment A only" / "— No meeting in 90 days"
   re-run the question on the filtered book. Filters stack. Answers drawn from
   the Territory Brief or Monthly Review keep their brief content. */
const AIS_FILTERS = {
  'segment a only': (p) => p.segment === 'A',
  'no meeting in 90 days': (p) => { const d = aisExtDays(p); return d == null || d > 90; },
};
function aisRoute(k) {
  const fm = /\s+[\u2014-]\s+(segment a only|no meeting in 90 days)$/.exec(k);
  if (!fm) return aisRouteBase(k);
  const base = k.slice(0, fm.index), all = window.LV_ROWS;
  let a = null;
  try {
    window.LV_ROWS = (all || []).filter(AIS_FILTERS[fm[1]]);
    a = window.aiSignalAnswer ? aiSignalAnswer(base) : aisRouteBase(base);
  } finally { window.LV_ROWS = all; }
  if (!a) return null;
  const label = fm[1] === 'segment a only' ? 'Segment A only' : 'No meeting in 90 days';
  const brief = a.source && /Brief|Review/.test(a.source.label || '');
  const tag = `<span style="display:inline-block;font-size:11px;font-weight:600;color:rgb(52,211,153);border:1px solid rgba(52,211,153,0.45);border-radius:9999px;padding:1px 8px;margin-right:6px">Filtered: ${label}</span>`;
  return { ...a, summary: tag + (brief ? 'This answer comes from your brief, so the filter is not applied to it. ' : '') + a.summary };
}

Object.assign(window, { aisRoute, aisRouteBase, aisHelp, aisCategoryOpps, aisSub, aisLoc });
