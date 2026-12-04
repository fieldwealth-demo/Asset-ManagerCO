/* Practice growth and the Rising Practice signal.
   Practice growth is the FA/Team's own organic growth from the data packs:
   net new assets across every manager over the rolling 12 months, divided by
   the AUM they started with. Market movement is excluded, so a team only looks
   fast-growing when advisors are bringing in new money.
   Rising Practice fires on the fastest-growing practices (top decile of the
   territory) that clear a minimum book size and where your share sits below
   the territory median: a growing book you are under-represented in.
   Loaded after lead-data.jsx so the leadership dataset keeps its own signal mix. */

const LV_PG_MIN_PCTL = 0.35;   // practices below the 35th percentile of opportunity are too small to rank
const LV_PG_TOP = 0.10;        // top decile of eligible practices = fastest growing

/* Register the type everywhere signal types are listed. Data-pack driven, so
   it is live from Phase 1. */
if (!LV_SIG_TYPES.includes('Rising Practice')) LV_SIG_TYPES.splice(LV_SIG_TYPES.indexOf('Cross-sell') + 1, 0, 'Rising Practice');
LV_SIG_META['Rising Practice'] = { short: 'Rising', icon: 'seedling', color: 'rgb(132,204,22)', group: 'Growth' };
LV_SIG_CALC['Rising Practice'] = 'Organic practice growth from the data packs: net new assets across every manager over the rolling 12 months ÷ starting AUM, so market movement is excluded. Fires when the practice is in the top 10% of your territory, clears a minimum book size (35th percentile of opportunity) and your share is below the territory median.';
if (window.LV_PHASE_SIGS) [1, 2].forEach(k => { if (LV_PHASE_SIGS[k] && !LV_PHASE_SIGS[k].includes('Rising Practice')) LV_PHASE_SIGS[k].push('Rising Practice'); });

(() => {
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  LV_ROWS.forEach(row => {
    const r = lvRng(hash(row.name + '|pg'));
    // Skewed: most practices grow 0–10% a year organically, a few much faster,
    // some shrink. Higher-quality books lean faster.
    const base = -0.05 + Math.pow(r(), 1.7) * 0.26 + (row.q || 0.5) * 0.06;
    row.practiceGrowth = Math.round(base * 1000) / 1000;
    row.practiceGrowthPrior = Math.round((base - 0.03 + r() * 0.06) * 1000) / 1000;
  });
  const opps = LV_ROWS.map(r => r.oppAum).sort((a, b) => a - b);
  const floor = opps[Math.floor(opps.length * LV_PG_MIN_PCTL)] || 0;
  const elig = LV_ROWS.filter(r => r.oppAum >= floor);
  const gs = elig.map(r => r.practiceGrowth).sort((a, b) => b - a);
  const cut = gs[Math.max(0, Math.floor(gs.length * LV_PG_TOP) - 1)] || Infinity;
  const shares = LV_ROWS.map(r => r.shareAum).filter(v => v > 0).sort((a, b) => a - b); // median among FA/Teams you already have share with
  const medShare = shares[Math.floor(shares.length / 2)] || 0;
  window.LV_PG = { floor, cut, medShare };
  LV_ROWS.forEach(row => {
    row.pgEligible = row.oppAum >= floor;
    row.pgTop = row.pgEligible && row.practiceGrowth >= cut;
    if (!row.pgTop || row.shareAum >= medShare) return;
    const r = lvRng(hash(row.name + '|rp'));
    const head = Math.max(row.oppIn - row.yoursIn, 1.5);
    const amt = head * (0.006 + r() * 0.012);
    const M = (x) => Math.max(0.2, Math.round(x * 10) / 10);
    const g = Math.round(row.practiceGrowth * 100);
    // Product fit from the relationship and the practice: the product they
    // already buy most from you, else the best-scored focus product for them.
    const held = (row.holdings || []).slice().sort((x, y) => (y.aumM || 0) - (x.aumM || 0))[0];
    const focus = row.signals.find(x => x.type.startsWith('Focus') && x.product);
    const prod = held ? held.product.replace(/^Field /, '') : focus ? focus.product : LV_PRODUCTS[0];
    const sig = lvSig('Rising Practice', prod, M(amt * 0.6), M(amt), Math.round(32 + r() * 26),
      `Practice grew <strong>${g}%</strong> organically over the last 12 months, in the top 10% of your territory, while your share sits at <strong>${lvFmtPct(row.shareAum)}</strong>, below the territory median. ${held ? `Grow with <strong>${prod}</strong>, which they already buy from you.` : `Lead with <strong>${prod}</strong>, their best product fit.`}`,
      'Monthly · data packs');
    sig.action = held ? `Grow ${prod} with a fast-growing practice` : `Bring ${prod} to a fast-growing practice`;
    row.signals = row.signals.concat(sig).sort((a, b) => b.confidence - a.confidence);
    row.signalOpp = row.signals.reduce((a, s) => a + s.oppMax, 0);
    row.signalOppMin = row.signals.reduce((a, s) => a + s.oppMin, 0);
    row.wtdConfidence = lvWtdConf(row.signals);
    row.nba = lvNextBest(row);
  });
})();

/* Meeting Opportunity always carries something to talk about: the FA/Team's
   strongest product signal, or the product they hold most of with you. */
LV_ROWS.forEach(row => {
  row.signals.forEach(sg => {
    if (sg.type !== 'Meeting Opportunity' || sg.product) return;
    const other = row.signals.find(x => x !== sg && x.product && x.type !== 'Retention Risk');
    const held = (row.holdings || []).slice().sort((x, y) => (y.aumM || 0) - (x.aumM || 0))[0];
    const prod = other ? other.product : held ? held.product.replace(/^Field /, '') : LV_PRODUCTS[0];
    const isHeld = (row.holdings || []).some(h => h.product.replace(/^Field /, '') === prod);
    sg.topic = prod;
    sg.action = isHeld ? `Meet to expand ${prod}` : `Meet and introduce ${prod}`;
    if (sg.desc && !/Lead with/.test(sg.desc)) sg.desc += ` Lead with <strong>${prod}</strong>${other ? ` (${other.type}, ${other.confidence})` : ''}.`;
  });
});

/* Next best action wording: signals that carry their own action use it. */
(() => {
  const base = lvNextBest;
  window.lvNextBest = lvNextBest = function (p) {
    const n = base(p), best = p.signals && p.signals[0];
    if (n && best && best.action) { n.label = best.action; n.object = best.product || best.topic || n.object; n.verb = best.action.split(' ')[0]; }
    return n;
  };
  if (typeof lvNbaLabel === 'function') {
    const lb = lvNbaLabel;
    window.lvNbaLabel = lvNbaLabel = function (s) { return s && s.action ? s.action : lb(s); };
  }
  LV_ROWS.forEach(r => { if (r.signals[0]) r.nba = lvNextBest(r); });
})();

/* Non-Segmented: FA/Teams outside the covered focus list (leadership view). */
LV_SEG_META.N = { label: 'Non-Segmented', short: 'N', dot: 'rgb(107,114,128)', fill: 'rgba(107,114,128,0.45)', desc: 'Outside the covered focus list: not scored by the segmentation model.' };
/* Territory book: the lowest-ranked slice of the focus list sits outside the
   model's scored segments, so the territory shows Non-Segmented too. */
(() => {
  const ranked = LV_ROWS.slice().sort((a, b) => a.addressable - b.addressable);
  ranked.slice(0, Math.round(ranked.length * 0.15)).forEach(r => { r.segment = 'N'; });
  if (!LV_SEGMENTS.includes('N')) LV_SEGMENTS.push('N');
})();
/* One colour per signal family everywhere (type chips, pipeline, campaigns). */
const LV_FAM_COLOR = { Advantage: 'rgb(52,211,153)', 'Focus product': 'rgb(96,165,250)', Growth: 'rgb(251,191,36)', Recovery: 'rgb(240,82,82)', Coverage: 'rgb(167,139,250)' };
Object.keys(LV_SIG_META).forEach(t => { const c = LV_FAM_COLOR[LV_SIG_META[t].group]; if (c) LV_SIG_META[t].color = c; });
if (window.ML_FAM_COLORS) Object.assign(ML_FAM_COLORS, LV_FAM_COLOR);
LV_ROWS.forEach(r => { if (r.nba && r.signals[0] && LV_SIG_META[r.signals[0].type]) r.nba.color = LV_SIG_META[r.signals[0].type].color; });
if (window.ML_DIMS && ML_DIMS.segment) {
  ML_DIMS.segment.order = () => LV_SEGMENTS;
  ML_DIMS.segment.label_ = k => (k === 'N' ? 'Non-Segmented' : `Segment ${k}`);
}

const lvFmtGrowth = (g) => (g == null ? '—' : `${g >= 0 ? '+' : '−'}${Math.abs(g * 100).toFixed(1)}%`);
Object.assign(window, { lvFmtGrowth, LV_PG_TOP });
