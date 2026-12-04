/* Field-guided vs self-directed activity.
   Every activity is placed in one cell of a 2×2: did the FA/Team carry an open
   signal when the activity happened, and is it in a priority segment (A or B)?
   Field-guided = any cell with a signal or a priority segment; self-directed =
   neither (Segment C or Non-Segmented, no signal). Each cell reports share of
   activity, conversion (activity followed by a sale within 90 days), sales per
   activity, days to sale, average ticket and lift over the FA/Team's own run
   rate. Phase 2 has signals but no segmentation, so it collapses to Signal vs
   No signal. Rolling 12 months, refreshed monthly.
   Sales share per bucket shows where the results came from, not just the time. */

const GD_C = { ink: 'rgb(249,250,251)', txt: 'rgb(229,231,235)', mut: 'rgb(163,163,163)', dim: 'rgb(200,205,213)', line: 'rgba(75,85,99,0.4)', acc: 'rgb(49,196,141)', pri: 'rgb(14,159,110)', blu: 'rgb(118,169,250)', amb: 'rgb(227,160,8)', gry: 'rgb(156,163,175)' };
const GD_CELLS = {
  both: { label: 'Signal + Segment A/B', short: 'Signal + segment', color: 'rgb(14,159,110)' },
  sig:  { label: 'Signal only', short: 'Signal only', sub: 'Segment C or Non-Segmented', color: 'rgb(49,196,141)' },
  seg:  { label: 'Segment A/B only', short: 'Segment only', sub: 'No open signal', color: 'rgb(118,169,250)' },
  self: { label: 'Self-directed', short: 'Self-directed', sub: 'No signal · Segment C or Non-Segmented', color: 'rgb(156,163,175)' },
};
// Team baseline per cell: conversion, sales per activity $K, days to sale, avg ticket $K, lift over run rate.
// Signal + Segment A/B is where Field's work stacks up, so it leads by a wide margin;
// self-directed activity converts at a fraction of it.
const GD_BASE = {
  both: { conv: 0.205, spa: 128, days: 34, ticket: 455, lift: 0.41 },
  sig:  { conv: 0.152, spa: 78, days: 47, ticket: 355, lift: 0.21 },
  seg:  { conv: 0.138, spa: 70, days: 52, ticket: 340, lift: 0.16 },
  self: { conv: 0.061, spa: 24, days: 82, ticket: 250, lift: 0.00 },
};
const gdHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/* One salesperson's split and results. skill (0–1) moves how much of their time
   is Field-guided, and the more of it they do the further guided conversion
   pulls away from their self-directed conversion. Team average ~70% guided. */
function gdPerson(name, skill, acts) {
  const r = lvRng(gdHash(String(name) + '|gd'));
  const s = skill == null ? 0.6 : skill;
  const g = Math.min(0.84, Math.max(0.5, 0.56 + 0.26 * s + (r() - 0.5) * 0.04));
  const share = { both: g * (0.46 + r() * 0.04), sig: 0, seg: g * (0.29 + r() * 0.03), self: 1 - g };
  share.sig = g - share.both - share.seg;
  const t = (g - 0.5) / 0.34;            // 0 at 50% guided, 1 at 84%
  const m = 0.8 + 0.42 * t;              // guided cells get sharper as guided share rises
  const own = 1.08 - 0.2 * t;            // self-directed time gets relatively weaker
  const cells = {};
  Object.keys(GD_BASE).forEach(k => {
    const b = GD_BASE[k], isSelf = k === 'self', jit = 0.96 + r() * 0.08, mm = isSelf ? own * jit : m * jit;
    cells[k] = { share: share[k], acts: Math.round((acts || 0) * share[k]), conv: b.conv * mm, spa: b.spa * mm, days: Math.round(b.days / mm), ticket: b.ticket * (0.9 + mm * 0.1), lift: isSelf ? -0.02 + r() * 0.05 : b.lift * mm };
  });
  return gdRoll({ cells, acts: acts || 0 });
}
/* Derived totals: guided share, guided conversion and the guided ÷ own ratio. */
function gdRoll(x) {
  const c = x.cells, G = Object.keys(c).filter(k => k !== 'self');
  const sh = (k) => (c[k] ? c[k].share : 0);
  const gs = G.reduce((a, k) => a + c[k].share, 0) || 1;
  const w = (f) => G.reduce((a, k) => a + c[k][f] * c[k].share, 0) / gs;
  x.guided = 1 - c.self.share;
  x.sigShare = sh('both') + sh('sig');
  x.segShare = sh('both') + sh('seg');
  x.gConv = w('conv'); x.gSpa = w('spa'); x.gDays = Math.round(w('days')); x.gLift = w('lift');
  x.ratio = c.self.conv ? x.gConv / c.self.conv : 0;
  x.spaRatio = c.self.spa ? x.gSpa / c.self.spa : 0;
  // Sales that followed the activity, $K: activities × conversion × ticket.
  Object.keys(c).forEach(k => { c[k].salesW = c[k].share * c[k].conv * c[k].ticket; c[k].salesK = c[k].acts * c[k].conv * c[k].ticket; });
  const sw = Object.keys(c).reduce((a, k) => a + c[k].salesW, 0) || 1;
  Object.keys(c).forEach(k => { c[k].salesShare = c[k].salesW / sw; });
  x.gSalesShare = 1 - c.self.salesShare;
  // Whole-number percentages that always add to 100 (largest remainder).
  const r100 = (f, out) => {
    const ks = Object.keys(c), raw = ks.map(k => c[k][f] * 100), fl = raw.map(Math.floor);
    let left = 100 - fl.reduce((a, v) => a + v, 0);
    ks.map((k, i) => [i, raw[i] - fl[i]]).sort((a, b) => b[1] - a[1]).forEach(([i]) => { if (left > 0) { fl[i]++; left--; } });
    ks.forEach((k, i) => { c[k][out] = fl[i]; });
  };
  r100('share', 'sharePct'); r100('salesShare', 'salesPct');
  x.guidedPct = 100 - c.self.sharePct; x.gSalesPct = 100 - c.self.salesPct;
  x.top = c.both || c.sig;
  x.topRatio = c.self.conv ? x.top.conv / c.self.conv : 0;
  return x;
}
/* Activity-weighted roll-up across people (a region or the whole team). */
function gdMerge(list) {
  const acts = list.reduce((a, p) => a + p.acts, 0) || 1;
  const cells = {};
  Object.keys(GD_BASE).forEach(k => {
    const ws = list.map(() => 1);
    const wt = ws.reduce((a, v) => a + v, 0) || 1;
    const avg = (f) => list.reduce((a, p, i) => a + p.cells[k][f] * ws[i], 0) / wt;
    const n = list.reduce((a, p) => a + p.cells[k].acts, 0);
    cells[k] = { share: avg('share'), acts: n, conv: avg('conv'), spa: avg('spa'), days: Math.round(avg('days')), ticket: avg('ticket'), lift: avg('lift') };
  });
  return gdRoll({ cells, acts: list.reduce((a, p) => a + p.acts, 0) });
}
/* Phase 2: no segmentation, so two cells — Signal and No signal. */
function gdPhase(x, level) {
  if ((level || window.AMP_PHASE || 3) >= 3) return x;
  const c = x.cells, mix = (a, b) => {
    const t = a.share + b.share || 1, f = (k) => (a[k] * a.share + b[k] * b.share) / t;
    return { share: a.share + b.share, acts: a.acts + b.acts, conv: f('conv'), spa: f('spa'), days: Math.round(f('days')), ticket: f('ticket'), lift: f('lift') };
  };
  return gdRoll({ ...x, cells: { sig: mix(c.both, c.sig), self: mix(c.seg, c.self) }, two: true });
}

/* Leadership: per person from the leadership dataset (activity counts are real,
   the split and results come from gdPerson). Cached per role. */
const _gdCache = {};
function gdPeople(role = 'ext') {
  if (_gdCache[role]) return _gdCache[role];
  const by = {};
  (window.ML_PEOPLE || []).filter(p => p.role === role).forEach(p => {
    const acts = (window.ML_ROWS || []).reduce((a, r) => a + (r[role] === p.name ? r.act[role] || 0 : 0), 0);
    by[p.name] = gdPerson(p.name, p.skill, acts);
  });
  return (_gdCache[role] = by);
}
function gdFor(name, role = 'ext', level) {
  const by = gdPeople(role);
  if (name) return by[name] ? gdPhase(by[name], level) : null;
  return gdPhase(gdMerge(Object.values(by)), level);
}
function gdRegion(region, role = 'ext', level) {
  const ppl = (window.ML_PEOPLE || []).filter(p => p.role === role && (!region || region === 'National' || p.regions.includes(region)));
  const by = gdPeople(role);
  return gdPhase(gdMerge(ppl.map(p => by[p.name]).filter(Boolean)), level);
}
/* The wholesaler's own territory (Territory Analytics, Monthly Review). */
function gdTerritory(level) {
  const me = typeof LV_WHOLESALER !== 'undefined' ? LV_WHOLESALER : 'Morgan Vance';
  const acts = (window.LV_ROWS || []).reduce((a, r) => a + (r.actTotal || 0), 0);
  const mine = gdFor(me, 'ext', 3);
  const x = mine ? gdRoll({ ...mine, acts, cells: Object.fromEntries(Object.entries(mine.cells).map(([k, c]) => [k, { ...c, acts: Math.round(acts * c.share) }])) }) : gdPerson(me, 0.72, acts);
  return gdPhase(x, level);
}
const gdTeamAvg = (level) => gdFor(null, 'ext', level);

const gdPct = (v) => `${Math.round(v * 100)}%`;
const gdK = (k) => (k >= 1000 ? `$${(k / 1000).toFixed(1)}M` : `$${Math.round(k)}K`);
const gdX = (v) => `${v.toFixed(1)}×`;

/* ---------- bucket table ----------
   One row per bucket, best first, so the Signal + Segment A/B row reads as the
   headline and self-directed sits at the bottom as the comparison. */
const GD_COLS = [
  ['sharePct', '% of activity', v => `${v}%`],
  ['salesPct', '% of sales', v => `${v}%`],
  ['conv', 'Conversion', v => `${(v * 100).toFixed(1)}%`],
  ['spa', 'Sales / activity', v => gdK(v)],
  ['days', 'Days to sale', v => `${v}`],
  ['ticket', 'Avg ticket', v => gdK(v)],
  ['lift', 'Lift', v => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%`],
];
const gdKeys = (x) => (x.two ? ['sig', 'self'] : ['both', 'seg', 'sig', 'self']);
const gdLbl = (x, k) => (x.two ? (k === 'sig' ? 'On a signal' : 'Self-directed') : GD_CELLS[k].label);
const gdSub = (x, k) => (x.two ? (k === 'sig' ? 'FA/Team had an open signal' : 'No open signal') : k === 'both' ? 'Open signal on a Segment A/B FA/Team' : GD_CELLS[k].sub);
function GuidedMatrix({ x, compact }) {
  if (!x) return null;
  const keys = gdKeys(x), best = {};
  GD_COLS.forEach(([k]) => { if (k === 'sharePct') return; const v = keys.map(c => x.cells[c][k]); best[k] = k === 'days' ? Math.min(...v) : Math.max(...v); });
  const th = { fontFamily: 'Inter', fontSize: 9.5, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase', color: GD_C.dim, textAlign: 'right', padding: '0 8px 8px', whiteSpace: 'nowrap', borderBottom: `1px solid ${GD_C.line}` };
  const td = { fontFamily: 'Inter', fontSize: 12.5, color: GD_C.txt, textAlign: 'right', padding: compact ? '8px 8px' : '10px 8px', fontVariantNumeric: 'tabular-nums', borderBottom: '1px solid rgba(75,85,99,0.2)', whiteSpace: 'nowrap' };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>
          <th style={{ ...th, textAlign: 'left', paddingLeft: 0 }}>Where the activity went</th>
          {GD_COLS.map(([k, l]) => <th key={k} style={th}>{l}</th>)}
        </tr></thead>
        <tbody>
          {keys.map(k => {
            const c = x.cells[k], self = k === 'self', col = self ? GD_C.gry : GD_CELLS[k].color;
            return (
              <tr key={k} style={{ background: k === 'both' ? 'rgba(14,159,110,0.08)' : 'transparent' }}>
                <td style={{ ...td, textAlign: 'left', paddingLeft: 10, borderLeft: `3px solid ${col}`, whiteSpace: 'normal' }}>
                  <div style={{ fontWeight: 600, color: GD_C.ink }}>{gdLbl(x, k)}</div>
                  <div style={{ fontSize: 10.5, color: GD_C.mut }}>{gdSub(x, k)} · {c.acts.toLocaleString()} activities</div>
                </td>
                {GD_COLS.map(([f, , fmt]) => {
                  const top = f !== 'sharePct' && c[f] === best[f];
                  return <td key={f} style={{ ...td, color: top ? GD_C.acc : self ? GD_C.mut : GD_C.txt, fontWeight: top || f === 'sharePct' ? 700 : 500, fontSize: top ? 13.5 : 12.5 }}>{fmt(c[f])}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* Headline: the best bucket against self-directed, not a blended average. */
function gdHeadline(x) {
  const top = x.two ? 'Activity on a signal' : 'Signal + Segment A/B activity';
  return { top, ratio: x.topRatio, spa: x.top.spa / (x.cells.self.spa || 1), days: x.cells.self.days - x.top.days };
}

const GD_NOTE = 'Rolling 12 months, refreshed monthly. Shares are of activities (meetings, events, connected calls, 1:1 emails). An activity is Field-guided when the FA/Team had an open signal at the time or sits in Segment A or B; self-directed is everything else (no signal, Segment C or Non-Segmented). Conversion = activities followed by a sale within 90 days; lift is against each FA/Team\'s own run rate.';

/* Headline tiles: the Signal + Segment A/B bucket against self-directed, then
   how much of the activity and the sales were Field-guided. */
function GuidedHeadTiles({ x }) {
  if (!x) return null;
  const h = gdHeadline(x);
  const t = [
    [x.two ? 'Signal conversion' : 'Signal + Seg A/B conversion', gdX(h.ratio), `${(x.top.conv * 100).toFixed(1)}% vs ${(x.cells.self.conv * 100).toFixed(1)}% self-directed`, true],
    ['Sales per activity', gdX(h.spa), `${gdK(x.top.spa)} vs ${gdK(x.cells.self.spa)} self-directed`, true],
    ['Days to sale', `${h.days} faster`, `${x.top.days} vs ${x.cells.self.days} days`, false],
    ['Field-guided activity', `${x.guidedPct}%`, `${100 - x.guidedPct}% self-directed`, false],
    ['Sales from guided', `${x.gSalesPct}%`, `${100 - x.gSalesPct}% from self-directed`, true],
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 10 }}>
      {t.map(([l, v, s, g]) => (
        <div key={l} style={{ padding: '10px 12px', borderRadius: 10, background: g ? 'rgba(14,159,110,0.08)' : 'rgba(255,255,255,0.03)', border: `1px solid ${g ? 'rgba(14,159,110,0.4)' : GD_C.line}`, minWidth: 0 }}>
          <div style={{ fontFamily: 'Inter', fontSize: 9.5, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase', color: GD_C.dim, lineHeight: 1.3 }}>{l}</div>
          <div style={{ fontFamily: "'Inter Display', Inter", fontSize: 22, fontWeight: 600, color: g ? GD_C.acc : GD_C.ink, fontVariantNumeric: 'tabular-nums' }}>{v}</div>
          <div style={{ fontFamily: 'Inter', fontSize: 10.5, color: GD_C.mut, lineHeight: 1.35 }}>{s}</div>
        </div>
      ))}
    </div>
  );
}

/* Detail pop-up shared by the tiles. */
function GuidedPopup({ x, team, title, sub, onClose }) {
  const h = gdHeadline(x);
  return ReactDOM.createPortal(
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(3,7,18,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 900, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', background: 'rgb(17,25,40)', border: `1px solid ${GD_C.line}`, borderRadius: 14, boxShadow: '0 24px 60px rgba(0,0,0,0.55)', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'Inter', fontSize: 15, fontWeight: 600, color: GD_C.ink }}>{title}</div>
            <div style={{ fontFamily: 'Inter', fontSize: 11.5, color: GD_C.mut, marginTop: 2 }}>{sub}</div>
          </div>
          <button onClick={onClose} title="Close" style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${GD_C.line}`, background: 'transparent', color: GD_C.mut, cursor: 'pointer' }}><i className="fa-solid fa-xmark" /></button>
        </div>
        <GuidedHeadTiles x={x} />
        {team && <div style={{ fontFamily: 'Inter', fontSize: 11.5, color: GD_C.mut, marginTop: -6 }}>Team average {team.guidedPct}% Field-guided.</div>}
        <GuidedMatrix x={x} />
        <div style={{ fontFamily: 'Inter', fontSize: 10.5, color: GD_C.mut, lineHeight: 1.5 }}>{GD_NOTE}</div>
      </div>
    </div>, document.body);
}

/* Territory Analytics: tiles in the header band; click for the detail. */
function GuidedTiles({ period = 'Rolling 12' } = {}) {
  const level = window.AMP_PHASE || 3;
  const [open, setOpen] = React.useState(false);
  const [hov, setHov] = React.useState(false);
  const [roiS] = window.useRoi ? useRoi() : [null];
  if (level < 2 || !window.LvTriKpi) return null;
  // Your sales lift for the dashboard period (always against your prior-12-month
  // run rate) leads the tile; the activity mix behind it stays rolling 12.
  const pkS = period === 'Rolling 12' ? 'R12' : period;
  const rq = roiS && window.roiQuick ? roiQuick(level, { period, person: (window.rosterWholesaler && rosterWholesaler()) || (typeof LV_WHOLESALER !== 'undefined' ? LV_WHOLESALER : 'Morgan Vance') }) : null;
  const x = gdTerritory(level), team = gdTeamAvg(level), h = gdHeadline(x);
  const me = typeof LV_WHOLESALER !== 'undefined' ? LV_WHOLESALER : 'Morgan Vance', terr = typeof LV_TERRITORY !== 'undefined' ? LV_TERRITORY : 'Northeast';
  return (
    <>
      <div onClick={() => setOpen(true)} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} title="Open the breakdown"
        style={{ position: 'relative', cursor: 'pointer', borderRadius: 12, outline: hov ? '1px solid rgba(49,196,141,0.6)' : 'none', transition: 'outline-color .12s' }}>
        <LvTriKpi title={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>{rq ? 'Your sales lift & where it came from' : 'Where your results come from · rolling 12'}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 20, padding: '0 9px', borderRadius: 9999, background: hov ? 'rgba(14,159,110,0.28)' : 'rgba(14,159,110,0.14)', border: '1px solid rgba(49,196,141,0.55)', color: 'rgb(49,196,141)', fontSize: 10.5, fontWeight: 600 }}>
            <i className="fa-solid fa-magnifying-glass-chart" style={{ fontSize: 10 }} />View breakdown<i className="fa-solid fa-chevron-right" style={{ fontSize: 8 }} />
          </span></span>} note={rq ? `Lift ${pkS} vs your run rate · activity mix rolling 12, Signal + Segment A/B vs self-directed` : 'Signal + Segment A/B against your self-directed activity'} items={[
          ...(rq ? [
            { label: `Sales lift · ${pkS}`, value: roiM(rq.lift), strong: true, sub: `${(rq.liftPct * 100).toFixed(1)}% above run rate` },
            { label: 'Revenue lift', value: roiM(rq.lift * rq.r.fee), sub: 'Annual fee on the lift' },
            { label: 'Signals left unworked', value: roiM(rq.r.sig * 0.42), sub: 'Not yet acted on' },
          ] : []),
          { label: level >= 3 ? 'Sig + Seg A/B conversion' : 'Signal conversion', value: gdX(h.ratio), strong: true, sub: `${(x.top.conv * 100).toFixed(1)}% vs ${(x.cells.self.conv * 100).toFixed(1)}% self-directed` },
          { label: 'Sales per activity', value: gdX(h.spa), strong: true, sub: `${gdK(x.top.spa)} vs ${gdK(x.cells.self.spa)} self-directed` },
          { label: 'Days to sale', value: `${h.days} faster`, sub: `${x.top.days} vs ${x.cells.self.days} days` },
          { label: 'Field-guided activity', value: `${x.guidedPct}%`, sub: `Team average ${team.guidedPct}%` },
          { label: 'Self-directed', value: `${100 - x.guidedPct}%`, sub: level >= 3 ? 'No signal · Seg C / Non-Seg.' : 'No open signal' },
          { label: 'Sales from guided', value: `${x.gSalesPct}%`, sub: `${100 - x.gSalesPct}% from self-directed` },
        ]} />
      {rq && <button onClick={e => { e.stopPropagation(); roiGoPage('l3intel'); }} title="Open Segmentation & Signals" style={{ position: 'absolute', top: 9, right: 14, display: 'inline-flex', alignItems: 'center', gap: 5, height: 20, padding: '0 9px', borderRadius: 9999, cursor: 'pointer', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.55)', color: 'rgb(49,196,141)', fontFamily: 'Inter', fontSize: 10.5, fontWeight: 600 }}>Work your signals<i className="fa-solid fa-arrow-right" style={{ fontSize: 8 }} /></button>}
      </div>
      {open && <GuidedPopup x={x} team={team} title="Where your time went" sub={`${me} · ${terr} territory · ${x.acts.toLocaleString()} activities, rolling 12 months`} onClose={() => setOpen(false)} />}
    </>
  );
}
const GuidedStrip = GuidedTiles;

Object.assign(window, { GD_CELLS, GD_BASE, GD_NOTE, gdPerson, gdFor, gdRegion, gdTerritory, gdTeamAvg, gdPeople, gdHeadline, GuidedHeadTiles, GuidedMatrix, GuidedPopup, GuidedTiles, GuidedStrip });
