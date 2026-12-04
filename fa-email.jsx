/* FA/Team email drafts, opened from the FA/Team profile next to Meeting prep.
   Three drafts the wholesaler edits and sends from their own email:
     - Meeting request (no meeting booked): signal-led email to get one, written
       differently for a prospect, a dabbler and a producer.
     - Pre-meeting: confirm the meeting, the agenda (led by the top signal), what
       changed since the last meeting (CRM notes, positions) and content to review.
     - Post-meeting: thanks, recap from the meeting notes, follow-ups, content.
   Field only drafts the text; sending and compliance stay with the firm.
   Built on the same facts as the meeting prep brief (mpBuild in mtg-prep.jsx). */

const FE = { ink: 'rgb(249,250,251)', txt: 'rgb(229,231,235)', dim: 'rgb(156,163,175)', line: 'rgba(75,85,99,0.55)', acc: 'rgb(49,196,141)', pri: 'rgb(14,159,110)' };
const FE_ME = 'Morgan Vance';
const feDay = (addBiz) => { const d = new Date(); let n = addBiz; while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; };
const feFmt = (d, o) => d.toLocaleDateString('en-US', o || { weekday: 'long', month: 'short', day: 'numeric' });
const feM = (m) => (window.lvFmtM ? lvFmtM(m) : `$${(+m || 0).toFixed(1)}M`);
const feShort = (p) => String(p || '').replace(/^Field /, '');

function feFacts(row, d) {
  let b = null;
  try { if (typeof mpBuild === 'function') b = mpBuild(row, d, 3); } catch (e) { b = null; }
  const mem = (d && d.members) || [];
  const first = mem[0] ? mem[0].name.split(' ')[0] : 'there';
  const second = mem[1] ? mem[1].name.split(' ')[0] : null;
  const P = b && b.opps && b.opps[0], Q = b && b.opps && b.opps[1];
  const prod = P && P.product ? P.product : null;
  const cat = P && P.x && P.x.cat ? P.x.cat : null;
  const book = (b && b.book) || (row.holdings || []).map(h => ({ product: feShort(h.product), aum: h.aumM, inflow: 0 }));
  const top = book.slice().sort((x, y) => (y.aum || 0) - (x.aum || 0))[0];
  const ext = b && b.notes ? b.notes.find(n => n.kind === 'External meeting') : null;
  const call = b && b.notes ? b.notes.find(n => n.kind === 'Call') : null;
  const sig = P && P.sig ? P.sig : (row.signals || [])[0];
  const aum = book.reduce((a, h) => a + (h.aum || 0), 0);
  const tier = !book.length || aum <= 0 ? 'Prospect' : aum < 2 ? 'Dabbler' : 'Producer';
  const mkt = b && b.notes ? b.notes.find(n => n.who === 'Marketing') : null;
  return { b, first, second, P, Q, prod, cat, top, ext, call, sig, tier, aum, book, mkt, seg: row.segment, firm: (d && d.firm) || '', name: (d && (d.fullName || d.name)) || row.name };
}

/* Demo meeting calendar: a meeting in the last 7 days (post-meeting email),
   one booked in the next few business days (pre-meeting), or none (meeting request). */
function feMeeting(row) {
  let h = 0; const n = String(row.name || ''); for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
  const ext = row.act && row.act.ext ? row.act.ext.days : null;
  if (ext != null && ext <= 7) { const d = new Date(); d.setDate(d.getDate() - ext); return { state: 'met', date: d }; }
  if (h % 6 === 0) return { state: 'upcoming', date: feDay(1 + (h % 4)) };
  return { state: 'none' };
}
/* What was sent (copied) and when, per FA/Team, kept in this browser. */
const FE_LS = 'amp_fa_email_sent_v1';
const feSentAll = () => { try { return JSON.parse(localStorage.getItem(FE_LS)) || {}; } catch (e) { return {}; } };
const feSent = (name, kind) => { const v = feSentAll()[`${name}|${kind}`]; return v ? new Date(v) : null; };
const feMarkSent = (name, kind) => { try { const a = feSentAll(); a[`${name}|${kind}`] = new Date().toISOString(); localStorage.setItem(FE_LS, JSON.stringify(a)); } catch (e) {} };
const feDaysAgo = (d) => Math.floor((Date.now() - d.getTime()) / 864e5);
/* Any 1:1 email from the salesperson in the last 14 days (days ago, or null).
   Campaign Builder holds these FA/Teams out of marketing sends. Demo: what was
   marked sent here, plus a few FA/Teams with an email already logged in the CRM. */
function feRecentEmail(name) {
  const a = feSentAll(); let best = null;
  ['out', 'pre', 'post'].forEach(k => { const v = a[`${name}|${k}`]; if (v) { const n = feDaysAgo(new Date(v)); if (n <= 14 && (best == null || n < best)) best = n; } });
  if (best != null) return best;
  let h = 7; const t = String(name || ''); for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0;
  return h % 19 === 0 ? h % 14 : null;
}
/* Reminder settings, per salesperson: pre/post follow-ups on by default;
   meeting request follow-up reminders opt-in, since they can get noisy. */
const FE_REM_LS = 'amp_fe_rem_v1';
const feRem = () => { try { return { pre: true, post: true, out: false, ...(JSON.parse(localStorage.getItem(FE_REM_LS)) || {}) }; } catch (e) { return { pre: true, post: true, out: false }; } };
const feSetRem = (p) => { try { localStorage.setItem(FE_REM_LS, JSON.stringify({ ...feRem(), ...p })); } catch (e) {} };

function feWhy(P, f) {
  if (!P) return 'Your current allocation and plans for next quarter';
  const k = P.kind;
  if (k === 'ret') return 'A check-in on recent changes in your book and what we can do better';
  if (k === 'fallen') return 'A review of the positions you still hold with us';
  if (k === 'adv') return `${P.product} next to your current ${f.cat || ''} hold${P.type === 'Fee Advantage' ? ', with the fee comparison' : ''}`.replace(/\s+,/, ',');
  if (k === 'upsell') return `Where ${P.product} sits in your model today and room to grow it`;
  return `${P.product}: how it could sit alongside ${f.top ? f.top.product : 'what you own today'}`;
}
function feYou(P) {
  if (!P) return 'Share any allocation changes you are planning';
  if (P.kind === 'ret') return 'Let me know what would make the current positions work better';
  if (P.kind === 'fallen' || P.kind === 'meet') return 'Pick a date to review the model together';
  return `Review ${P.product} with the team ahead of the next model rebalance`;
}

function feDraft(kind, row, d) {
  const f = feFacts(row, d);
  const mtg = feDay(2), when = `${feFmt(mtg)} at 10:00 AM`;
  const bullets = (a) => a.filter(Boolean).map(x => `• ${x}`).join('\n');
  const content = [f.prod && `${f.prod} overview [link]`, f.cat && `${f.cat} market perspective [link]`].filter(Boolean);
  if (kind === 'pre') {
    const since = [
      f.ext && /asked for (.+?)\.?$/i.test(f.ext.text) ? `Last time you asked for ${f.ext.text.match(/asked for (.+?)\.?$/i)[1].replace(/\btheir\b/g, 'your')}. I'll bring it.` : f.ext ? `Following up on our last meeting (${feFmt(new Date(Date.now() - f.ext.when * 864e5), { month: 'short', day: 'numeric' })}).` : null,
      f.call && /reviewing (.+?) allocations/i.test(f.call.text) ? `I hear the team is reviewing ${f.call.text.match(/reviewing (.+?) allocations/i)[1]} allocations next quarter.` : null,
      f.top ? `You hold ${feM(f.top.aum)} in ${f.top.product} with us${f.top.inflow > 0 ? `, with ${feM(f.top.inflow)} added over the last 12 months` : ''}.` : null,
    ];
    return {
      subject: `Confirming ${feFmt(mtg, { weekday: 'short', month: 'short', day: 'numeric' })} · ${f.prod ? f.prod : 'portfolio check-in'}`,
      body: `Hi ${f.first},

Looking forward to ${when}${f.second ? `, with ${f.second} as well` : ''}.

What I'd like to cover:
${bullets([feWhy(f.P, f), f.Q && f.Q.product ? `${f.Q.product}, if there's time` : 'Your plans for the next quarter', 'Anything on your side'])}

Since we last spoke:
${bullets(since)}
${content.length ? `
Worth a look before we meet:
${bullets(content)}
` : ''}
Anything you'd like to add?

Best,
${FE_ME}`,
      sources: [f.sig && `Top signal: ${f.sig.type}${f.sig.confidence ? ` · ${f.sig.confidence} confidence` : ''}`, f.ext && 'Last meeting note (CRM)', f.call && 'Desk call note (CRM)', f.top && 'Positions with you (sales data)'].filter(Boolean),
    };
  }
  if (kind === 'out') return feOutreach(f, content, bullets);
  const steps = (f.b && f.b.steps ? f.b.steps : []).filter(s => !/^Log the meeting/i.test(s)).slice(0, 2)
    .map((s, i) => `Me: ${s.replace(/^Bring /, 'Send ').replace(/^Have (.+) materials ready if there's time$/, 'Send $1 materials').replace(/\btheir\b/g, 'your')} by ${feFmt(feDay(2 + i * 2), { weekday: 'short', month: 'short', day: 'numeric' })}`);
  return {
    subject: `Thank you · next steps${f.prod ? ` on ${f.prod}` : ''}`,
    body: `Hi ${f.first},

Thanks for the time today${f.second ? `, and to ${f.second} for joining` : ''}.

What we covered:
${bullets([feWhy(f.P, f), f.cat ? `Your ${f.cat} allocation and plans for next quarter` : 'Your current allocation and plans', f.Q && f.Q.product ? `${f.Q.product} as a possible next step` : null])}

Next steps:
${bullets([...steps, `You: ${feYou(f.P)}`])}
${content.length ? `
As promised:
${bullets(content.slice(0, 1))}
` : ''}
I'll check in the week of ${feFmt(feDay(10), { month: 'short', day: 'numeric' })}.

Best,
${FE_ME}`,
    sources: ['Meeting notes (CRM)', f.sig && `Top signal: ${f.sig.type}`, f.b && f.b.steps && 'Follow-ups from meeting prep'].filter(Boolean),
  };
}

/* Meeting request: signal-led, to get a meeting. The angle comes from the top signal;
   the voice from the relationship (prospect / dabbler / producer). */
function feOutreach(f, content, bullets) {
  const P = f.P, k = P ? P.kind : 'meet', prod = f.prod, cat = f.cat || 'the category';
  const held = f.top ? f.top.product : null;
  const angle = {
    adv: `${prod} may be worth a side-by-side with your current ${cat} holding; happy to walk through it.`,
    focus: `${prod} is approved on the ${f.firm || 'firm'} platform and fits the ${cat} sleeve of a book like yours.`,
    cross: `Teams with a similar book are adding ${prod} alongside ${held || 'their core holdings'}.`,
    upsell: `There may be room to do more with ${prod} in your model; similar teams hold more of it.`,
    ret: `I noticed some recent changes in your ${cat} positioning and wanted to check in.`,
    fallen: `It's been a while since we connected, and I'd like to hear how the book has evolved.`,
    meet: `I'd like to learn how you're allocating in ${cat} this year.`,
  }[k] || `I'd like to learn how you're allocating in ${cat} this year.`;
  const soft = k === 'ret' || k === 'fallen';
  const why = [
    angle,
    !soft && f.P && f.P.basket ? `${f.P.basket.conf}% of look-alike teams added it within 12 months.` : null,
    !soft && f.tier !== 'Prospect' && held ? `It sits naturally next to the ${held} you already use with us.` : null,
    !soft && f.tier === 'Prospect' ? `About ${f.firm ? f.firm + ' advisors' : 'advisors'} like you are using it for ${cat} exposure.`.replace('About ', '') : null,
  ].filter(Boolean).slice(0, 3);
  const open = {
    Prospect: `I cover ${f.firm || 'your firm'} advisors in your area and wanted to share an idea for your book.`,
    Dabbler: `Thanks for using ${held || 'our strategies'} with us. I wanted to share a natural next step.`,
    Producer: `Thank you for the partnership; you hold ${feM(f.aum)} with us today. One idea worth a look:`,
  }[f.tier];
  const ask = {
    Prospect: 'Open to a 20-minute intro next week? I can do Tuesday or Thursday.',
    Dabbler: `Could I get 20 minutes to walk through how it fits next to ${held || 'what you hold'}?`,
    Producer: `Worth a 30-minute review of your ${cat} sleeve? Happy to come to you.`,
  }[f.tier];
  const subj = soft ? (k === 'ret' ? 'Quick check-in' : 'Catching up') : f.tier === 'Prospect' ? `An idea for your ${cat} allocation` : `${prod}: a next step for your book`;
  return {
    subject: subj,
    body: `Hi ${f.first},

${soft ? angle : open}
${soft ? '' : `
Why it may fit:
${bullets(why)}
`}${!soft && content.length ? `
Worth a look:
${bullets(content.slice(0, 1))}
` : ''}
${soft ? 'Do you have 20 minutes in the next couple of weeks?' : ask}

Best,
${FE_ME}`,
    sources: [f.sig && `Top signal: ${f.sig.type}${f.sig.confidence ? ` · ${f.sig.confidence} confidence` : ''}`, `${f.tier}${f.seg ? ` · Segment ${f.seg}` : ''}`, f.tier !== 'Prospect' ? 'Positions with you (sales data)' : 'Holdings (data packs)'].filter(Boolean),
  };
}

function FaEmailDraft({ row, d, kind: k0, onClose, onSent }) {
  const [kind, setKind] = React.useState(k0);
  const fresh = React.useMemo(() => ({ pre: feDraft('pre', row, d), post: feDraft('post', row, d), out: feDraft('out', row, d) }), [row, d]);
  const [drafts, setDrafts] = React.useState(fresh);
  const [msg, setMsg] = React.useState('');
  const [rem, setRem] = React.useState(feRem);
  React.useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const cur = drafts[kind];
  const setCur = (p) => setDrafts(x => ({ ...x, [kind]: { ...x[kind], ...p } }));
  const f = feFacts(row, d);
  const copy = () => {
    const t = `Subject: ${cur.subject}\n\n${cur.body}`;
    feMarkSent(f.name, kind); onSent && onSent();
    try { navigator.clipboard.writeText(t).then(() => setMsg('Copied · marked as sent'), () => setMsg('Marked as sent · select the text to copy')); } catch (e) { setMsg('Marked as sent · select the text to copy'); }
    setTimeout(() => setMsg(''), 2200);
  };
  const tab = (k, l, ic) => (
    <button key={k} onClick={() => setKind(k)} style={{ height: 28, padding: '0 10px', borderRadius: 7, border: 'none', cursor: 'pointer', background: kind === k ? 'rgba(14,159,110,0.18)' : 'transparent', color: kind === k ? FE.acc : 'rgb(209,213,219)', fontFamily: 'Inter', fontSize: 12, fontWeight: kind === k ? 600 : 500, display: 'inline-flex', alignItems: 'center', gap: 6 }}><i className={`fa-solid fa-${ic}`} style={{ fontSize: 10 }} />{l}</button>
  );
  const btn = { height: 30, padding: '0 11px', borderRadius: 8, border: `1px solid ${FE.line}`, background: 'transparent', color: FE.txt, fontFamily: 'Inter', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 };
  const field = { display: 'grid', gridTemplateColumns: '70px minmax(0,1fr)', alignItems: 'center', borderBottom: `1px solid ${FE.line}`, padding: '0 16px', minHeight: 38 };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(5,10,18,0.72)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 20px', overflow: 'auto' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(720px, 96vw)', borderRadius: 12, border: `1px solid ${FE.line}`, background: 'rgb(17,25,40)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)', overflow: 'hidden', fontFamily: 'Inter' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'rgb(31,42,55)', borderBottom: `1px solid ${FE.line}` }}>
          <div style={{ display: 'inline-flex', padding: 3, borderRadius: 9, background: 'rgba(0,0,0,0.35)', border: `1px solid ${FE.line}`, gap: 2 }}>
            {tab('out', 'Meeting request', 'paper-plane')}{tab('pre', 'Pre-meeting', 'calendar-check')}{tab('post', 'Post-meeting', 'handshake')}
          </div>
          <i className="fa-solid fa-envelope" style={{ color: FE.acc, fontSize: 12 }} />
          <span style={{ fontSize: 12, color: FE.dim, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Draft for {f.name}</span>
          <span style={{ flex: 1 }} />
          {msg && <span style={{ fontSize: 11.5, color: FE.acc }}><i className="fa-solid fa-circle-check" style={{ marginRight: 5 }} />{msg}</span>}
          <button onClick={() => setCur(fresh[kind])} title="Back to the drafted text" style={btn}><i className="fa-solid fa-rotate-left" style={{ fontSize: 10 }} />Reset</button>
          <button onClick={copy} style={{ ...btn, background: FE.pri, borderColor: FE.pri, color: '#fff' }}><i className="fa-solid fa-copy" style={{ fontSize: 11 }} />Copy</button>
          <button onClick={onClose} title="Close" style={{ ...btn, width: 30, padding: 0, justifyContent: 'center' }}><i className="fa-solid fa-xmark" /></button>
        </div>
        {kind === 'out' && (() => {
          // Coordination with marketing: one voice per FA/Team in any 14-day window.
          const mk = f.mkt && f.mkt.when <= 14 ? f.mkt : null, mine = feSent(f.name, 'out'), mineD = mine ? feDaysAgo(mine) : null;
          const camp = mk && /the (.+?) campaign/i.test(mk.text) ? mk.text.match(/the (.+?) campaign/i)[1] : null;
          const note = mk ? `Marketing sent ${camp ? 'the ' + camp + ' campaign' : 'a campaign email'} to this FA/Team ${mk.when} day${mk.when === 1 ? '' : 's'} ago. Consider waiting until ${feFmt(new Date(Date.now() + (14 - mk.when) * 864e5), { month: 'short', day: 'numeric' })} or referencing it.`
            : mineD != null && mineD <= 14 ? `You sent a meeting request ${mineD === 0 ? 'today' : mineD + ' days ago'}. This FA/Team is held out of marketing sends until ${feFmt(new Date(mine.getTime() + 14 * 864e5), { month: 'short', day: 'numeric' })}.`
            : 'No marketing email in the last 14 days. Sending this holds the FA/Team out of marketing campaigns for 14 days.';
          const warn = !!mk;
          return <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '9px 16px', borderBottom: `1px solid ${FE.line}`, background: warn ? 'rgba(227,160,8,0.10)' : 'rgba(14,159,110,0.07)', fontSize: 12, color: warn ? 'rgb(227,160,8)' : 'rgb(209,213,219)', lineHeight: 1.45 }}><i className={`fa-solid fa-${warn ? 'triangle-exclamation' : 'circle-info'}`} style={{ marginTop: 2, fontSize: 11 }} />{note}</div>;
        })()}
        <div style={field}><span style={{ fontSize: 12, color: FE.dim }}>From</span><span style={{ fontSize: 13, color: FE.txt }}>{FE_ME} <span style={{ color: FE.dim }}>· your email</span></span></div>
        <div style={field}><span style={{ fontSize: 12, color: FE.dim }}>To</span><span style={{ fontSize: 13, color: FE.txt }}>{((d && d.members) || []).slice(0, 2).map(m => m.name).join('; ') || f.name}</span></div>
        <div style={field}><span style={{ fontSize: 12, color: FE.dim }}>Subject</span>
          <input value={cur.subject} onChange={e => setCur({ subject: e.target.value })} style={{ border: 'none', outline: 'none', background: 'transparent', color: FE.ink, fontFamily: 'Inter', fontSize: 13, fontWeight: 600, padding: '9px 0' }} /></div>
        {/* Shown as it will arrive: a plain email from the wholesaler's own inbox, not Field-branded. */}
        <div style={{ padding: '18px 16px', background: 'rgb(11,18,32)' }}>
          <textarea value={cur.body} onChange={e => setCur({ body: e.target.value })} spellCheck
            style={{ display: 'block', width: '100%', boxSizing: 'border-box', minHeight: 480, resize: 'vertical', border: '1px solid rgb(229,231,235)', borderRadius: 6, outline: 'none', background: '#FFFFFF', color: 'rgb(31,42,55)', fontFamily: 'Calibri, "Segoe UI", Helvetica, Arial, sans-serif', fontSize: 14, lineHeight: 1.55, padding: '18px 20px' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', padding: '10px 16px', borderTop: `1px solid ${FE.line}`, background: 'rgba(255,255,255,0.02)' }}>
          <span style={{ fontSize: 10.5, fontWeight: 600, color: FE.dim, textTransform: 'uppercase', letterSpacing: 0.6, marginRight: 4 }}>Built from</span>
          {cur.sources.map(s => <span key={s} style={{ fontSize: 11, color: 'rgb(209,213,219)', border: `1px solid ${FE.line}`, borderRadius: 4, padding: '1px 7px' }}>{s}</span>)}
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: 11, color: FE.dim }}>Draft only · send from your own email under your firm's review</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', padding: '9px 16px', borderTop: `1px solid ${FE.line}`, fontSize: 11.5, color: 'rgb(209,213,219)' }}>
          <span style={{ fontSize: 10.5, fontWeight: 600, color: FE.dim, textTransform: 'uppercase', letterSpacing: 0.6 }}><i className="fa-solid fa-bell" style={{ marginRight: 5 }} />Reminders</span>
          {[['pre', 'Pre-meeting email due'], ['post', 'Post-meeting email due'], ['out', 'Meeting request follow-up after 7 days']].map(([k, l]) => (
            <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={rem[k]} onChange={e => { feSetRem({ [k]: e.target.checked }); setRem(feRem()); onSent && onSent(); }} style={{ accentColor: 'rgb(14,159,110)' }} />{l}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Header pills follow the calendar: meeting request when nothing is booked, pre-meeting
   when a meeting is coming up, post-meeting after one. A dot marks a follow-up
   that is due (the reminder layer, kept apart from data signals). All three
   drafts stay reachable from the tabs inside the window. */
function FaEmailLaunchers({ row, d }) {
  const [open, setOpen] = React.useState(null);
  const [, bump] = React.useState(0);
  if (!row) return null;
  const name = (d && (d.fullName || d.name)) || row.name;
  const m = feMeeting(row), R = feRem();
  const sent = { out: feSent(name, 'out'), pre: feSent(name, 'pre'), post: feSent(name, 'post') };
  const fmt = (x) => feFmt(x, { weekday: 'short', month: 'short', day: 'numeric' });
  const pill = { height: 30, padding: '0 12px', borderRadius: 6, border: '1px solid rgba(118,169,250,0.55)', background: 'rgba(118,169,250,0.10)', color: 'rgb(118,169,250)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: 'Inter', fontSize: 12, fontWeight: 600, position: 'relative' };
  const badge = (text, warn) => <span style={{ marginLeft: 2, padding: '0 6px', borderRadius: 9999, fontSize: 10, fontWeight: 700, background: warn ? 'rgba(227,160,8,0.18)' : 'rgba(49,196,141,0.16)', color: warn ? 'rgb(227,160,8)' : 'rgb(49,196,141)' }}>{text}</span>;
  let btn;
  if (m.state === 'upcoming') {
    const soon = (m.date - Date.now()) / 864e5 <= 2;
    btn = <button onClick={(e) => { e.stopPropagation(); setOpen('pre'); }} title={`Meeting ${fmt(m.date)} · draft the confirmation`} style={pill}><i className="fa-solid fa-calendar-check" style={{ fontSize: 12 }} />Pre-meeting email{sent.pre ? badge(`Sent ${fmt(sent.pre).split(', ')[1] || ''}`) : soon && R.pre ? badge('Due', true) : null}</button>;
  } else if (m.state === 'met') {
    const late = !sent.post || sent.post < m.date;
    btn = <button onClick={(e) => { e.stopPropagation(); setOpen('post'); }} title={`Met ${fmt(m.date)} · draft the follow-up`} style={pill}><i className="fa-solid fa-handshake" style={{ fontSize: 12 }} />Post-meeting email{late ? (R.post ? badge('Due', true) : null) : badge('Sent')}</button>;
  } else {
    const fu = R.out && sent.out && feDaysAgo(sent.out) >= 7;
    btn = <button onClick={(e) => { e.stopPropagation(); setOpen('out'); }} title="No meeting booked · signal-led email to get one" style={pill}><i className="fa-solid fa-paper-plane" style={{ fontSize: 12 }} />Meeting request{sent.out ? badge(fu ? 'Follow up' : `Sent ${feDaysAgo(sent.out) === 0 ? 'today' : feDaysAgo(sent.out) + 'd ago'}`, fu) : null}</button>;
  }
  const status = m.state === 'upcoming' ? `Meeting ${fmt(m.date)}` : m.state === 'met' ? `Met ${fmt(m.date)}` : 'No meeting booked';
  return (
    <>
      <span style={{ alignSelf: 'center', fontFamily: 'Inter', fontSize: 11, color: 'rgb(156,163,175)', display: 'inline-flex', alignItems: 'center', gap: 5 }}><i className="fa-solid fa-calendar-check" style={{ fontSize: 10 }} />{status}</span>
      {btn}
      {open && ReactDOM.createPortal(<FaEmailDraft row={row} d={d} kind={open} onClose={() => setOpen(null)} onSent={() => bump(x => x + 1)} />, document.body)}
    </>
  );
}

/* The one reminder (if any) an FA/Team carries right now, honoring the
   salesperson's reminder settings. Used by the profile pills, the Territory
   Analytics "Email reminders" filter and Ask Field. */
const FE_REM_LABELS = ['Pre-meeting email due', 'Post-meeting email due', 'Meeting request follow-up'];
function feReminder(row) {
  if (!row || !row.name) return null;
  const R = feRem(), m = feMeeting(row), name = row.name;
  if (m.state === 'upcoming' && R.pre && !feSent(name, 'pre') && (m.date - Date.now()) / 864e5 <= 4) return { kind: 'pre', label: FE_REM_LABELS[0], date: m.date, text: `Meeting ${feFmt(m.date, { weekday: 'short', month: 'short', day: 'numeric' })}. Confirm it and share the agenda.` };
  if (m.state === 'met' && R.post) { const p = feSent(name, 'post'); if (!p || p < m.date) return { kind: 'post', label: FE_REM_LABELS[1], date: m.date, text: `Met ${feFmt(m.date, { weekday: 'short', month: 'short', day: 'numeric' })}. Send the recap and follow-ups.` }; }
  if (m.state === 'none' && R.out) { const o = feSent(name, 'out'); if (o && feDaysAgo(o) >= 7) return { kind: 'req', label: FE_REM_LABELS[2], date: o, text: `Meeting request sent ${feDaysAgo(o)} days ago and no meeting booked.` }; }
  return null;
}
/* Ask Field: "give me all my post-meeting reminders", "pre-meeting", "meeting request", or all. */
function feReminderAnswer(q) {
  const want = /post/.test(q) ? 'post' : /pre[- ]?meet|confirm/.test(q) ? 'pre' : /request|follow/.test(q) ? 'req' : null;
  const rows = (window.LV_ROWS || []).map(r => ({ r, x: feReminder(r) })).filter(o => o.x && (!want || o.x.kind === want))
    .sort((a, b) => (a.x.kind === 'post' ? 0 : a.x.kind === 'pre' ? 1 : 2) - (b.x.kind === 'post' ? 0 : b.x.kind === 'pre' ? 1 : 2) || a.x.date - b.x.date);
  const n = (k) => rows.filter(o => o.x.kind === k).length;
  const what = { post: 'post-meeting email', pre: 'pre-meeting email', req: 'meeting request follow-up' };
  const R = feRem();
  const off = want && !R[want === 'req' ? 'out' : want];
  return {
    source: { label: 'Your email reminders · live', icon: 'bell' },
    summary: off ? `${what[want][0].toUpperCase() + what[want].slice(1)} reminders are turned off. Turn them on from the Reminders row in any email draft.`
      : rows.length ? `<b>${rows.length} ${want ? what[want] + ' reminder' + (rows.length === 1 ? '' : 's') : 'email reminders'}</b>${want ? '' : `: ${n('post')} post-meeting, ${n('pre')} pre-meeting, ${n('req')} meeting request follow-up${n('req') === 1 ? '' : 's'}`}. Open an FA/Team to draft the email.`
      : `No ${want ? what[want] + ' ' : ''}reminders right now.`,
    items: rows.slice(0, 12).map(({ r, x }) => ({
      title: r.name, sub: [r.firm, r.city && r.state ? `${r.city}, ${r.state}` : null, r.segment ? `Segment ${r.segment}` : null].filter(Boolean).join(' · '),
      pill: [x.kind === 'post' ? 'Post-meeting' : x.kind === 'pre' ? 'Pre-meeting' : 'Follow up', x.kind === 'req' ? 'b' : 'a'],
      body: x.text, tags: r.signals && r.signals[0] ? [`Top signal: ${r.signals[0].type}`] : [],
    })),
    ctas: [{ label: 'Open Territory Analytics', icon: 'handshake', nav: 'l2sales' }],
  };
}

Object.assign(window, { FaEmailLaunchers, FaEmailDraft, feDraft, feRecentEmail, feRem, feReminder, feReminderAnswer, FE_REM_LABELS });
