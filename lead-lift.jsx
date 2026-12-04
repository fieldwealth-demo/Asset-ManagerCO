/* Sales Leadership — "What worked": two side-by-side sales-lift panels.
   Left: Activity type ⇄ Conferences. Right: Signals ⇄ Segmentation (Level 3).
   Lift = actual sales since the activity ÷ expected sales, where expected is the
   FA/Team's prior-12-month daily run rate × days elapsed since the activity. */

const ML_LIFT_PERIODS = { T30: { label: 'Trailing 30 days', nx: 0.34, lx: 0.94, bx: 0.45 }, T90: { label: 'Trailing 90 days', nx: 1, lx: 1, bx: 1 }, R12: { label: 'Rolling 12 months', nx: 3.9, lx: 1.04, bx: 2.2 } };
// n = activities in trailing 90 days (full book), lift, base = avg expected $K per activity
const ML_LIFT_DATA = {
  touch: { label: 'Activity type', rows: [
    ['In-person meeting', 340, 2.4, 42], ['Conference / event', 60, 1.9, 38], ['Webinar + follow-up ≤48h', 110, 1.8, 30],
    ['Virtual meeting', 190, 1.5, 34], ['Connected call', 410, 1.2, 26], ['Webinar, no follow-up', 140, 1.1, 22], ['1:1 sales email', 380, 1.1, 18], ['Voicemail · not acted on', 240, 1.0, 14], ['Mass email · not acted on', 200, 1.0, 12]] },
  signal: { label: 'Signals', rows: [
    ['Performance Advantage', 150, 2.6, 46], ['Upsell', 120, 2.2, 40], ['Focus: Muni Ladder SMA', 90, 1.9, 36],
    ['Focus: Core Equity ETF', 105, 1.7, 32], ['Recovery', 70, 1.4, 30], ['Fee Advantage', 85, 1.2, 28], ['No signal (self-directed)', 620, 1.0, 16]] },
  segment: { label: 'Segmentation', rows: [
    ['Segment A', 420, 2.1, 52], ['Segment B', 560, 1.6, 34], ['Segment C', 510, 1.2, 22], ['Non-Segmented', 340, 1.0, 14]] },
  // Signal × segment: Field-guided activity against self-directed.
  guided: { label: 'Guided vs self', rows: [
    ['Signal + Segment A/B', 560, 2.3, 48], ['Signal only', 310, 1.8, 36], ['Segment A/B only', 420, 1.4, 30], ['Self-directed', 540, 1.0, 16]] },
};
// [name, FAs attending, attendees with a follow-up activity after the event, cost $K, lift, base $K per activity]
const ML_CONFERENCES = [
  ['Regional Advisor Summit · Boston', 64, 41, 85, 2.3, 40], ['Wealth Management EDGE', 48, 29, 120, 1.9, 44],
  ['Muni Income Forum · Chicago', 31, 24, 42, 2.1, 36], ['Financial Advisor Expo · Dallas', 55, 18, 64, 1.4, 30],
  ['Retirement Planning Roundtable', 22, 9, 18, 1.2, 26],
];

const mlLiftFmt = k => (k >= 1000 ? `$${(k / 1000).toFixed(1)}M` : `$${Math.round(k)}K`);
const mlLiftGood = l => l >= 1.5;
const mlLiftTh = { fontFamily: 'Inter', fontSize: 9.5, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase', color: ML_DIM, textAlign: 'right', whiteSpace: 'nowrap' };
const mlLiftNum = { fontFamily: 'Inter', fontSize: 12, fontVariantNumeric: 'tabular-nums', textAlign: 'right', whiteSpace: 'nowrap' };

/* Sortable lift table. cols: [{k, label, f, c?, bar?}] — first col is the label. */
function MlLiftTable({ items, cols, total, firstLabel }) {
  const [sort, setSort] = React.useState({ k: 'lift', d: -1 });
  React.useEffect(() => { if (!cols.some(c => c.k === sort.k)) setSort({ k: 'lift', d: -1 }); }, [cols.map(c => c.k).join()]);
  const list = items.slice().sort((a, b) => (sort.k === 'label' ? a.label.localeCompare(b.label) : a[sort.k] - b[sort.k]) * sort.d);
  const maxL = Math.max(...items.map(x => x.lift), 1);
  const onSort = k => setSort(s => (s.k === k ? { k, d: -s.d } : { k, d: k === 'label' ? 1 : -1 }));
  const caret = k => sort.k === k && <i className={`fa-solid fa-caret-${sort.d > 0 ? 'up' : 'down'}`} style={{ marginLeft: 4, fontSize: 9 }} />;
  const cell = (c, x, isTot) => {
    const v = x[c.k];
    if (c.bar) return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
        {!isTot && <div style={{ width: 56, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}><div style={{ width: `${(v / maxL) * 100}%`, height: '100%', background: mlLiftGood(v) ? 'rgb(16,185,129)' : 'rgb(107,114,128)' }}></div></div>}
        <span style={{ fontWeight: 700, color: mlLiftGood(v) ? 'rgb(52,211,153)' : 'rgb(209,213,219)' }}>{v.toFixed(1)}x</span>
      </div>);
    return <span style={{ color: c.c ? c.c(v) : 'rgb(209,213,219)', fontWeight: isTot || c.b ? 600 : 400 }}>{c.f(v)}</span>;
  };
  const td = { padding: '9px 8px', borderBottom: '1px solid rgba(75,85,99,0.16)' };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>
          <th onClick={() => onSort('label')} style={{ ...mlLiftTh, textAlign: 'left', padding: '10px 8px 10px 18px', cursor: 'pointer', color: sort.k === 'label' ? 'rgb(52,211,153)' : ML_DIM, borderBottom: `1px solid ${ML_LINE}` }}>{firstLabel}{caret('label')}</th>
          {cols.map((c, i) => <th key={c.k} title={c.tip} onClick={() => onSort(c.k)} style={{ ...mlLiftTh, padding: '10px 8px', paddingRight: i === cols.length - 1 ? 18 : 8, width: '1%', cursor: 'pointer', color: sort.k === c.k ? 'rgb(52,211,153)' : ML_DIM, borderBottom: `1px solid ${ML_LINE}` }}>{c.label}{caret(c.k)}</th>)}
        </tr></thead>
        <tbody>
          {list.map(x => (
            <tr key={x.label}>
              <td style={{ ...td, paddingLeft: 18, fontFamily: 'Inter', fontSize: 12.5, color: ML_INK, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={x.label}>{x.label}</td>
              {cols.map((c, i) => <td key={c.k} style={{ ...td, ...mlLiftNum, paddingRight: i === cols.length - 1 ? 18 : 8 }}>{cell(c, x)}</td>)}
            </tr>
          ))}
          <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
            <td style={{ ...td, paddingLeft: 18, borderBottom: 'none', fontFamily: 'Inter', fontSize: 12, fontWeight: 700, color: ML_INK }}>Total</td>
            {cols.map((c, i) => <td key={c.k} style={{ ...td, ...mlLiftNum, borderBottom: 'none', paddingRight: i === cols.length - 1 ? 18 : 8 }}>{cell(c, total, true)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* Signals down the side, segments across the top, one view. Segment A is where
   the model points the team, so lift and ticket size should be highest there
   and fall away sharply through B, C and Non-Segmented. */
const ML_X_SEGS = [['A', 'Segment A'], ['B', 'Segment B'], ['C', 'Segment C'], ['N', 'Non-Segmented']];
const ML_X_MIX = { sig: [0.5, 0.28, 0.14, 0.08], none: [0.22, 0.24, 0.26, 0.28] };
const ML_X_BASE = [1.45, 1.12, 0.98, 0.9];       // lift with no signal, by segment
const ML_X_F = [0.8, 0.45, 0.2, 0.05];           // how much of a signal's lift lands in each segment
const ML_X_TICKET = [520, 310, 160, 70];         // avg ticket $K
function MlLiftCross({ p, scale, liftAdj, k = 1 }) {
  const sigRows = ML_LIFT_DATA.signal.rows.filter(r => !/^No signal/.test(r[0]));
  const rows = [...sigRows.map(([label, n0, l0, base]) => ({ label, n0, l0, base, mix: ML_X_MIX.sig })), { label: 'No signal (self-directed)', n0: 620, l0: 1, base: 16, mix: ML_X_MIX.none, none: true }];
  const cell = (r, j) => {
    const lift0 = r.none ? ML_X_BASE[j] : ML_X_BASE[j] * (1 + (r.l0 - 1) * ML_X_F[j]);
    const n = Math.max(0, Math.round(r.n0 * r.mix[j] * p.nx * scale));
    // k: how the selected people/region perform against the team on guided work.
    const lift = Math.max(0.6, Math.round((1 + (lift0 - 1) * p.lx * (r.none ? 1 : k)) * 10) / 10);
    const exp = n * r.base * p.bx * (j === 0 ? 1.4 : j === 1 ? 1 : j === 2 ? 0.7 : 0.45);
    return { n, lift, exp, act: exp * lift };
  };
  const grid = rows.map(r => ({ r, cells: ML_X_SEGS.map((_, j) => cell(r, j)) }));
  const sum = (cs) => { const e = cs.reduce((a, c) => a + c.exp, 0), x = cs.reduce((a, c) => a + c.act, 0); return { n: cs.reduce((a, c) => a + c.n, 0), lift: e ? x / e : 0, act: x }; };
  const colTot = ML_X_SEGS.map((_, j) => sum(grid.map(g => g.cells[j])));
  const all = sum(grid.flatMap(g => g.cells));
  const shade = (l) => (l >= 2.5 ? 'rgba(14,159,110,0.42)' : l >= 1.8 ? 'rgba(14,159,110,0.28)' : l >= 1.4 ? 'rgba(14,159,110,0.15)' : l >= 1.1 ? 'rgba(255,255,255,0.04)' : 'rgba(240,82,82,0.10)');
  const th = { ...mlLiftTh, padding: '10px 8px', borderBottom: `1px solid ${ML_LINE}`, textAlign: 'right' };
  const td = { padding: '6px 4px', borderBottom: '1px solid rgba(75,85,99,0.16)', textAlign: 'right' };
  // Stacked bars: one row per signal, sales split by segment, total and lift on the right.
  const SEGC = ['rgb(14,159,110)', 'rgb(118,169,250)', 'rgb(156,163,175)', 'rgb(75,85,99)'];
  const list = grid.map(g => ({ ...g, tot: sum(g.cells) })).sort((a, b) => ((a.r.none ? 1 : 0) - (b.r.none ? 1 : 0)) || (b.tot.act - a.tot.act));
  const maxAct = Math.max(1, ...list.map(g => g.tot.act));
  const liftCol = (l) => (l >= 1.5 ? 'rgb(49,196,141)' : l < 1 ? 'rgb(240,82,82)' : 'rgb(209,213,219)');
  const [hov, setHov] = React.useState(null);
  const rowG = 'minmax(150px,190px) minmax(0,1fr) 64px 48px';
  return (
    <div style={{ padding: '12px 18px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontFamily: 'Inter', fontSize: 10.5, color: ML_MUT }}>
        {ML_X_SEGS.map(([k, l], j) => <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: SEGC[j] }} />{l}</span>)}
        <span style={{ marginLeft: 'auto' }}>Bar = sales after the activity · hover a segment for detail</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: rowG, gap: 10, fontFamily: 'Inter', fontSize: 9.5, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase', color: ML_DIM, paddingBottom: 4, borderBottom: `1px solid ${ML_LINE}` }}>
        <span>Signal acted on</span><span>Sales by segment</span><span style={{ textAlign: 'right' }}>Sales</span><span style={{ textAlign: 'right' }}>Lift</span>
      </div>
      {list.map(g => (
        <div key={g.r.label} style={{ display: 'grid', gridTemplateColumns: rowG, gap: 10, alignItems: 'center', padding: '3px 0' }}>
          <span style={{ fontFamily: 'Inter', fontSize: 12, color: g.r.none ? ML_MUT : ML_INK, fontStyle: g.r.none ? 'italic' : 'normal', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.r.label}</span>
          <div style={{ position: 'relative', height: 16 }}>
            <div style={{ display: 'flex', width: `${(g.tot.act / maxAct) * 100}%`, height: '100%', borderRadius: 4, overflow: 'hidden', opacity: g.r.none ? 0.55 : 1 }}>
              {g.cells.map((c, j) => (
                <div key={j} onMouseEnter={() => setHov({ k: g.r.label + j, g, c, j })} onMouseLeave={() => setHov(null)}
                  style={{ width: `${g.tot.act ? (c.act / g.tot.act) * 100 : 0}%`, background: SEGC[j], borderRight: j < 3 ? '1px solid rgb(17,24,39)' : 'none', filter: hov && hov.k === g.r.label + j ? 'brightness(1.25)' : 'none', cursor: 'default' }} />
              ))}
            </div>
            {hov && hov.g === g && (
              <div style={{ position: 'absolute', left: 0, top: 20, zIndex: 5, pointerEvents: 'none', padding: '7px 10px', borderRadius: 8, background: 'rgb(17,24,39)', border: '1px solid rgba(75,85,99,0.7)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', fontFamily: 'Inter', fontSize: 11, color: 'rgb(229,231,235)', whiteSpace: 'nowrap' }}>
                <b>{g.r.label} · {ML_X_SEGS[hov.j][1]}</b><br />{mlLiftFmt(hov.c.act)} of sales · <b style={{ color: liftCol(hov.c.lift) }}>{hov.c.lift.toFixed(1)}x</b> lift · {hov.c.n.toLocaleString()} activities
              </div>
            )}
          </div>
          <span style={{ fontFamily: 'Inter', fontSize: 12.5, fontWeight: 600, color: ML_INK, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{mlLiftFmt(g.tot.act)}</span>
          <span style={{ fontFamily: 'Inter', fontSize: 12.5, fontWeight: 700, color: liftCol(g.tot.lift), textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{g.tot.lift.toFixed(1)}x</span>
        </div>
      ))}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8, marginTop: 6, paddingTop: 10, borderTop: `1px solid ${ML_LINE}` }}>
        {ML_X_SEGS.map(([sk, l], j) => (
          <div key={sk} style={{ padding: '7px 10px', borderRadius: 8, borderLeft: `3px solid ${SEGC[j]}`, background: 'rgba(255,255,255,0.03)' }}>
            <div style={{ fontFamily: 'Inter', fontSize: 10, fontWeight: 600, color: ML_DIM }}>{l}</div>
            <div style={{ fontFamily: 'Inter', fontSize: 15, fontWeight: 700, color: liftCol(colTot[j].lift), fontVariantNumeric: 'tabular-nums' }}>{colTot[j].lift.toFixed(1)}x <span style={{ fontSize: 10.5, fontWeight: 500, color: ML_MUT }}>lift</span></div>
            <div style={{ fontFamily: 'Inter', fontSize: 10.5, color: ML_MUT, fontVariantNumeric: 'tabular-nums' }}>{mlLiftFmt(colTot[j].act)} sales · {mlLiftFmt(ML_X_TICKET[j] * (j < 2 ? k : 1))} ticket</div>
          </div>
        ))}
      </div>
    </div>
  );
  // Sales first (what the activity produced), then lift and activity count.
  const val = (c, strong) => (
    <div title={`${mlLiftFmt(c.act)} of sales after ${c.n.toLocaleString()} activities · ${c.lift.toFixed(1)}x expected`} style={{ textAlign: 'right', padding: '2px 4px' }}>
      <div style={{ fontFamily: 'Inter', fontSize: strong ? 13 : 12.5, fontWeight: strong ? 700 : 600, color: ML_INK, fontVariantNumeric: 'tabular-nums' }}>{mlLiftFmt(c.act)}</div>
      <div style={{ fontFamily: 'Inter', fontSize: 10, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}><b style={{ color: c.lift >= 1.5 ? 'rgb(49,196,141)' : c.lift < 1 ? 'rgb(240,82,82)' : 'rgb(209,213,219)' }}>{c.lift.toFixed(1)}x</b> <span style={{ color: ML_MUT }}>· {c.n.toLocaleString()}</span></div>
    </div>
  );
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>
          <th style={{ ...th, textAlign: 'left', paddingLeft: 18 }}>Signal acted on</th>
          {ML_X_SEGS.map(([k, l]) => <th key={k} style={th}>{l}</th>)}
          <th style={{ ...th, paddingRight: 18 }}>All</th>
        </tr></thead>
        <tbody>
          {grid.map(g => (
            <tr key={g.r.label} style={{ background: g.r.none ? 'rgba(156,163,175,0.06)' : undefined }}>
              <td style={{ ...td, textAlign: 'left', paddingLeft: 18, fontFamily: 'Inter', fontSize: 12, color: g.r.none ? ML_MUT : ML_INK, fontStyle: g.r.none ? 'italic' : 'normal', whiteSpace: 'nowrap' }}>{g.r.label}</td>
              {g.cells.map((c, j) => <td key={j} style={td}>{val(c)}</td>)}
              <td style={{ ...td, paddingRight: 18 }}>{val(sum(g.cells), true)}</td>
            </tr>
          ))}
          <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
            <td style={{ ...td, textAlign: 'left', paddingLeft: 18, fontFamily: 'Inter', fontSize: 12, fontWeight: 700, color: ML_INK }}>All activity</td>
            {colTot.map((c, j) => <td key={j} style={td}>{val(c, true)}</td>)}
            <td style={{ ...td, paddingRight: 18 }}>{val(all, true)}</td>
          </tr>
          <tr>
            <td style={{ ...td, textAlign: 'left', paddingLeft: 18, fontFamily: 'Inter', fontSize: 12, color: ML_INK, borderBottom: 'none' }}>Avg ticket</td>
            {ML_X_TICKET.map((t, j) => <td key={j} style={{ ...td, borderBottom: 'none', paddingRight: 8, fontFamily: 'Inter', fontSize: 12.5, fontWeight: 700, color: j === 0 ? 'rgb(49,196,141)' : j === 3 ? 'rgb(240,82,82)' : ML_INK }}>{mlLiftFmt(t * (j < 2 ? k : 1))}</td>)}
            <td style={{ ...td, borderBottom: 'none', paddingRight: 18 }} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function MlLiftPanel({ title, tabs, value, onChange, children }) {
  return (
    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', border: `1px solid ${ML_LINE}`, borderRadius: 10, background: 'rgba(255,255,255,0.015)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '12px 18px', borderBottom: `1px solid ${ML_LINE}` }}>
        <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 600, color: ML_INK }}>{title}</span>
        {tabs && <TabPills options={tabs.map(t => t.key)} labels={Object.fromEntries(tabs.map(t => [t.key, t.label]))} value={value} onChange={onChange} />}
      </div>
      {children}
    </div>
  );
}

function MlSalesLift({ rows, level, xf, role = 'ext' }) {
  const L3 = level >= 3;
  const [period, setPeriod] = React.useState('T90');
  const [left, setLeft] = React.useState('touch');
  const [right, setRight] = React.useState('signal');
  const p = ML_LIFT_PERIODS[period];
  const scale = rows.length / Math.max(1, ML_ROWS.length);
  const liftAdj = l0 => Math.max(0.8, Math.round((1 + (l0 - 1) * p.lx) * 10) / 10);
  const totals = (items, extra = {}) => {
    const exp = items.reduce((a, x) => a + x.exp, 0), act = items.reduce((a, x) => a + x.act, 0);
    const t = { n: 0, lift: exp ? act / exp : 0, usd: act - exp, ...extra };
    items.forEach(x => { t.n += x.n; Object.keys(extra).forEach(k => { t[k] += x[k]; }); });
    return t;
  };
  const build = key => {
    const items = ML_LIFT_DATA[key].rows.map(([label, n0, l0, base]) => {
      const n = Math.max(0, Math.round(n0 * p.nx * scale)), lift = liftAdj(l0), exp = n * base * p.bx;
      return { label, n, lift, exp, act: exp * lift, usd: exp * (lift - 1) };
    });
    return { items, total: totals(items) };
  };
  const conf = (() => {
    const items = ML_CONFERENCES.map(([label, fa0, fu0, cost0, l0, base]) => {
      const k = Math.min(p.nx, 2.4) * scale, fas = Math.max(0, Math.round(fa0 * k)), fu = Math.min(fas, Math.max(0, Math.round(fu0 * k)));
      const lift = liftAdj(l0), exp = fas * base * p.bx;
      return { label, fas, fu, n: 0, cost: cost0 * Math.min(p.nx, 3.9) * Math.max(scale, 0.25), lift, exp, act: exp * lift, usd: exp * (lift - 1) };
    });
    return { items, total: totals(items, { fas: 0, fu: 0, cost: 0 }) };
  })();
  const usdCol = { k: 'usd', label: 'Lift $', f: v => (v > 0 ? `+${mlLiftFmt(v)}` : '$0'), c: v => (v > 0 ? 'rgb(52,211,153)' : ML_MUT), b: true };
  const liftCol = { k: 'lift', label: 'Lift', bar: true };
  const nCol = { k: 'n', label: 'Activities', f: v => v.toLocaleString() };
  const baseCols = [nCol, liftCol, usdCol];
  const confCols = [{ k: 'fas', label: 'FAs', f: v => v.toLocaleString(), tip: 'FA/Teams reached at the conference' }, { k: 'fu', label: 'Follow-up', f: v => v.toLocaleString(), tip: 'Attendees the sales team had an activity with after the event' }, { k: 'cost', label: 'Cost', f: mlLiftFmt, tip: 'Sponsorship, booth and travel' }, liftCol, usdCol];
  const L = left === 'conf' && L3 ? conf : build('touch');
  const R = build(right);
  const confPanel = (
    <MlLiftPanel title="Conferences">
      <MlLiftTable items={conf.items} total={conf.total} firstLabel="Conference" cols={confCols} />
    </MlLiftPanel>
  );

  return (
    <Tile title="What worked" subtitle={`Sales lift: actual sales since each activity vs. the FA/Team's expected sales · ${p.label}`}
      right={<TabPills options={['T30', 'T90', 'R12']} labels={{ T30: 'Trailing 30', T90: 'Trailing 90', R12: 'Rolling 12' }} value={period} onChange={setPeriod} />} pad={0}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(420px,1fr))', gap: 16, padding: 16 }}>
        <MlLiftPanel title="Activities" tabs={L3 ? [{ key: 'touch', label: 'Activity type' }, { key: 'conf', label: 'Conferences' }] : null} value={left} onChange={setLeft}>
          <MlLiftTable items={L.items} total={L.total} firstLabel={L3 && left === 'conf' ? 'Conference' : 'Activity type'} cols={L3 && left === 'conf' ? confCols : baseCols} />
        </MlLiftPanel>
        {!L3 && confPanel}
        {L3 && (
          <MlLiftPanel title={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>Signals × segments <span style={{ fontWeight: 400, color: ML_MUT, fontSize: 11 }}>· sales after the activity, then lift · activities · follows the page filters</span></span>}>
            <MlLiftCross p={p} scale={scale} liftAdj={liftAdj} k={(() => {
              if (!window.gdFor || !xf) return 1;
              const team = gdFor(null, role, level), x = xf.person && xf.person.length === 1 ? gdFor(xf.person[0], role, level) : xf.region && xf.region.length === 1 ? gdRegion(xf.region[0], role, level) : team;
              return x && team && team.topRatio ? Math.max(0.7, Math.min(1.3, x.topRatio / team.topRatio)) : 1;
            })()} />
          </MlLiftPanel>
        )}
      </div>
      <div style={{ padding: '12px 18px 16px', borderTop: `1px solid ${ML_LINE}`, fontFamily: 'Inter', fontSize: 11, lineHeight: 1.55, color: ML_MUT, textWrap: 'pretty' }}>
        <strong style={{ color: 'rgb(209,213,219)', fontWeight: 600 }}>Sales lift</strong> compares actual sales since the activity with expected sales, where expected = the FA/Team's daily run rate over the 12 months before the activity (12-month sales ÷ 365) × days elapsed since the activity. Days are capped at the ROI measurement window (180 days by default). Lift = actual ÷ expected; Lift $ = actual − expected. Conference lift is measured across the FA/Teams reached. Self-directed = activity on FA/Teams with no open signal in Segment C or Non-Segmented. Acted on = meeting, event, connected call or 1:1 sales email; voicemails and mass or marketing email are tracked but don't count toward signal ROI.
      </div>
    </Tile>
  );
}

Object.assign(window, { MlSalesLift });
