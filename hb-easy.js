// ---------- The easy way in: Find players, Our list, quick log, and one-tap saving ----------
(function () {
  const HB = window.HB, el = HB.el, n = HB.num;
  const btn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const iso = (k) => { const x = new Date(); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const N = HB.nat;

  // ---------- opening a player who is only on the nationwide file ----------
  // he shows on a normal player page right away; the first save puts him on our board for good
  const peeking = (id) => { const k = window.HB_PEEK; return k && String(k.id) === String(id) ? k : null; };
  const keepHim = async (id) => { const k = peeking(id); if (!k) return true; const row = Object.assign({}, k, { off: null, at: new Date().toISOString(), by: await HB.who() }); delete row.peek; delete row.id; const ok = await save0('data/team/added/' + k.id, row); if (ok) window.HB_PEEK = null; return ok; };
  const save0 = HB.save, add0 = HB.add, open0 = HB.open, show0 = HB.show;
  HB.save = async (path, row) => { const m = /^data\/team\/board\/(.+)$/.exec(path); if (m && !(await keepHim(m[1]))) return false; return save0(path, row); };
  HB.add = async (path, row) => { if (row && row.pid && !(await keepHim(row.pid))) return false; return add0(path, row); };
  HB.open = (id) => { if (window.HB_PEEK && !peeking(id)) window.HB_PEEK = null; setTab('over'); open0(id); };
  HB.show = (id) => { if (id === 'nation') { F.set = 'all'; id = 'find'; } if (id !== 'player') { window.HB_PEEK = null; if (HB.p().pid) dash.setParams({ pid: '' }); } show0(id); };
  HB.openNation = (i) => { const r = N.byI(i); if (!r) return; const b = N.onBoard(r); if (b) return HB.open(b); window.HB_PEEK = Object.assign(N.boardRow(r), { peek: 1 }); setTab('over'); open0(r.i); };

  // ---------- save to our list ----------
  const stage = (id) => (HB.board().get(String(id)) || {}).stage || null;
  HB.onList = (id) => { const s = stage(id); return !!s && s !== 'Passed'; };
  // u = a board id, or a nationwide row that isn't on the board yet
  HB.star = (u, cls) => {
    const nat = typeof u === 'object' ? u : null, id = String(nat ? nat.i : u);
    const b = btn('hb-star ' + (cls || ''), '', async (e) => {
      e.stopPropagation(); if (b.disabled) return; const cur = stage(id);
      if (cur && !['Identified', 'Passed'].includes(cur)) { HB.flash(`He’s marked ${HB.SAY[cur]}. Change that under Work him on his page.`); return; }
      b.disabled = true; let ok = true; if (nat && !cur && !(HB.byId() || new Map()).has(id)) ok = await N.addTo(nat);
      if (ok) ok = await HB.setBoard(id, cur === 'Identified' ? { stage: null } : { stage: 'Identified', ni: false }); b.disabled = false; set();
      HB.flash(!ok ? 'That wasn’t saved. Check your connection and try again.' : cur === 'Identified' ? 'Taken off our list.' : 'Saved. He’s on Our list for every coach.');
    });
    const set = () => { const on = HB.onList(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? '★ Saved' : '☆ Save'; }; set(); return b;
  };

  // ---------- quick log ----------
  const KIND = [['Call', 'Called him'], ['Text', 'Texted'], ['DM', 'DM’d'], ['Email', 'Emailed'], ['Saw him play', 'Saw him play'], ['Talked to his coach', 'Talked to his coach'], ['Visit', 'Visit'], ['Note', 'Just a note']];
  const NEXT = [['', 'No reminder'], ['3', 'In 3 days'], ['7', 'In a week'], ['14', 'In 2 weeks'], ['date', 'Pick a day']];
  const dlg = document.getElementById('hb-log');
  HB.log = (pid, kind) => {
    const ix = HB.byId(), r = ix && ix.get(String(pid)); if (!r || !dlg) return; let k = kind || 'Call', nx = '';
    const box = el('form', 'in'); box.method = 'dialog'; const h = el('h3', '', r.name); h.id = 'hb-log-t';
    const chips = (list, get, set, lab) => { const w = el('div', 'hb-chips'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', lab); const bs = list.map(([v, t]) => { const b = btn('hb-chip', t, () => { set(v); paint(); }); b.dataset.v = v; w.append(b); return b; }); const paint = () => bs.forEach((b) => { const on = b.dataset.v === get(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); paint(); return w; };
    const note = el('textarea', 'hb-in'); note.maxLength = 1000; note.placeholder = 'Anything to remember? (optional)'; note.setAttribute('aria-label', 'Note');
    const day = el('input', 'hb-in'); day.type = 'date'; day.min = iso(0); day.setAttribute('aria-label', 'Reminder day'); day.hidden = true;
    const msg = el('p', 'hb-unsaved', 'That wasn’t saved. Check your connection and try again.'); msg.hidden = true;
    const go = btn('hb-btn red', 'Save', async () => {
      if (k === 'Note' && !note.value.trim() && !nx) { note.focus(); return; } if (nx === 'date' && !day.value) { day.focus(); return; }
      go.disabled = true; const who = await HB.who(), now = new Date().toISOString(), txt = note.value.trim(); let ok = true;
      if (k === 'Note') { if (txt) ok = await HB.add('data/team/notes', { pid: String(pid), text: txt, by: who, at: now }); } else ok = await HB.add('data/team/contacts', { pid: String(pid), kind: k, note: txt.slice(0, 300), at: now, by: who });
      const cur = stage(pid), i = HB.STAGES.indexOf(cur), to = k === 'Note' ? null : k === 'Saw him play' ? 'Seen' : k === 'Visit' ? 'Visit' : k === 'Talked to his coach' ? null : 'Contacted', p = {};
      if (to && (i < 0 || cur === 'Passed' || i < HB.STAGES.indexOf(to))) p.stage = to; else if (!cur) p.stage = 'Identified';
      if (nx) p.next = { at: nx === 'date' ? day.value : iso(+nx), what: 'Follow up' }; else if (k !== 'Note') { const old = HB.obj((HB.board().get(String(pid)) || {}).next); if (old && old.at && old.at <= iso(0)) p.next = null; }
      if (ok && Object.keys(p).length) ok = await HB.setBoard(pid, p);
      go.disabled = false; msg.hidden = ok; if (ok) { dlg.close(); HB.flash('Saved' + (p.next ? '. Reminder set for ' + HB.fmtD(p.next.at + 'T12:00:00') : '') + '.'); }
    });
    const row = el('div', 'end'); row.append(btn('hb-btn ghost', 'Cancel', () => dlg.close()), go);
    box.append(h, el('p', 'q', 'What happened?'), chips(KIND, () => k, (v) => { k = v; }, 'What happened'), note, el('p', 'q', 'Remind us to follow up?'), chips(NEXT, () => nx, (v) => { nx = v; day.hidden = v !== 'date'; }, 'Follow up'), day, msg, row);
    box.addEventListener('submit', (e) => e.preventDefault()); dlg.replaceChildren(box); dlg.showModal(); go.focus({ preventScroll: true });
  };
  if (dlg) dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // ---------- one list of everyone: our board plus the rest of the country ----------
  let UC = null;
  const all = () => {
    const P = dash.data('players'), S = HB.sc(), nd = dash.data('nation'); if (P.status !== 'ok' || !S) return null; const nr = nd.status === 'ok' ? nd.data.rows || nd.data : [];
    if (UC && UC.p === P.data && UC.s === S && UC.n === nr) return UC;
    const by = HB.byId(), L = [];
    P.data.forEach((r) => { if (r.peek) return; const s = S.get(String(r.id)); if (s) L.push({ id: String(r.id), r, s, name: r.name, juco: r.juco, home: r.home, pos: HB.spot(r), pos2: HB.pb(r), lab: r.pos || r.role || '—', imp: s.impact, get: s.get, mi: s.miles, est: !!r.est, full: s.full, off: s.status !== 'Available', st: s.status, hit: n(r.PA) > 0, pit: n(r.IP) > 0, kbb: n(r.IP) >= 15 ? n(r.KBB) : null, ops: n(r.PA) >= 50 && n(r.OBP) !== null ? r.OBP + r.SLG : null, hay: norm([r.name, r.juco, r.home, r.hs].join(' ')) }); });
    nr.forEach((r) => { if (N.onBoard(r)) return; const gone = r.ck && r.ck.cm; L.push({ id: r.i, nat: r, name: r.n, juco: r.j, home: r.hm, pos: r.b, lab: r.b === 'P?' ? 'P' : r.b === 'UT' && !r.pos ? 'HIT' : r.b, imp: n(r.im), get: null, mi: n(r.mi), est: true, full: n(r.im) !== null, off: !!gone, st: gone ? 'Committed' : 'Available', hit: !!r.H, pit: !!r.P, kbb: r.P && r.P[0] >= 15 ? r.P[6] : null, ops: r.H && r.H[0] >= 50 ? r.H[2] + r.H[3] : null, away: n(r.mi) !== null && r.mi <= 300 && !['MI', 'OH', 'IN', 'IL', 'WI'].includes(r.s), hay: norm([r.n, r.j, r.hm, r.s, r.hs].join(' ')) }); });
    UC = { p: P.data, s: S, n: nr, L }; return UC;
  };
  const statTxt = (u) => {
    if (u.nat) return u.nat.P && (/HP|P\?/.test(u.pos) || !u.nat.H) ? N.pitTxt(u.nat.P) : u.nat.H ? N.hitTxt(u.nat.H).split(' · ').slice(0, 4).join(' · ') : '';
    const r = u.r, B = HB.obj(r.bat), P = HB.obj(r.pit); const pit = n(r.IP) !== null && (/HP|P\?/.test(u.pos) || n(r.PA) === null || (n(r.fitH) === null && n(r.fitP) !== null));
    if (pit) return [`${r.IP} IP`, n(r.ERA) !== null ? `${(+r.ERA).toFixed(2)} ERA` : null, P && P.SO ? `${P.SO} K, ${P.BB} BB` : null, n(r.KBB) !== null ? `K-BB ${Math.round(r.KBB)}%` : null].filter(Boolean).join(' · ');
    if (n(r.PA) !== null && n(r.AVG) !== null) return `${r.PA} PA · ${HB.s3(r.AVG)}/${HB.s3(r.OBP)}/${HB.s3(r.SLG)}${n(r.HR) !== null ? ` · ${r.HR} HR` : B ? ` · ${B.HR} HR` : ''}`; return 'No 2026 line on file';
  };

  // ---------- Find players ----------
  const SETS = [
    ['best', 'Best fits', 'Good enough to help us and realistic to land: Impact 105+ and Gettable 55+.', (u) => u.r && !u.off && u.full && u.imp >= HB.IMP && u.get >= HB.GET],
    ['need', 'Spots we need', '', (u, nd) => u.r && !u.off && u.full && u.imp >= 100 && u.get >= 40 && nd[u.pos] && nd[u.pos].open > 0],
    ['near', 'Close to home', 'From within 100 miles of Howell, best first.', (u) => !u.off && u.full && u.imp !== null && u.mi !== null && u.mi <= 100],
    ['away', 'Midwest kids far away', 'Home within 300 miles of Howell, but playing at a JUCO outside the Midwest.', (u) => !u.off && u.away && u.imp !== null],
    ['all', 'Everyone', 'Every JUCO freshman from last spring we have stats for, anywhere in the country.', (u) => !u.off]
  ];
  const DEF = { set: 'best', q: '', pos: 'all', dist: 'any', who: 'any', small: false, gone: false, sort: 'imp', k: 40 };
  const F = Object.assign({}, DEF); HB.find = F;
  const SORT = { imp: ['Best player first', (u) => u.imp], get: ['Easiest to get first', (u) => u.get], mi: ['Closest first', (u) => u.mi === null ? null : -u.mi], kbb: ['Best K-BB% first (pitchers)', (u) => u.pit ? u.kbb : null], ops: ['Best OPS first (hitters)', (u) => u.hit ? u.ops : null] };
  const redraw = () => dash.draw('find');
  HB.goFind = (o) => { Object.assign(F, DEF, o || {}); HB.show('find'); redraw(); HB.top(); };
  dash.draw('find', (node) => {
    const U = all(); if (!U) { HB.loading(node, 'players'); return; }
    if (!node.__b) {
      const c = el('div', 'ez-top'), q = el('input', 'hb-in hb-find'); q.type = 'search'; q.placeholder = 'Name, school or hometown'; q.setAttribute('aria-label', 'Find a player by name, school or hometown'); let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { F.q = q.value; F.k = 40; redraw(); }, 160); });
      const seg = (list, key, lab, cls) => { const w = el('div', 'ez-chips ' + (cls || '')); w.setAttribute('role', 'group'); w.setAttribute('aria-label', lab); list.forEach(([v, t2]) => { const b = btn('hb-chip', t2, () => { F[key] = v; F.k = 40; if (key === 'set') { F.q = ''; } redraw(); }); b.dataset.v = v; b.dataset.key = key; w.append(b); }); return w; };
      const sel = (key, lab, list) => { const l = el('label', 'ez-f'), s = el('select', 'dash-select'); list.forEach(([v, t2]) => s.append(new Option(t2, v))); s.dataset.key = key; s.addEventListener('change', () => { F[key] = s.value; F.k = 40; redraw(); }); l.append(el('span', '', lab), s); return l; };
      const chk = (key, lab) => { const l = el('label', 'hb-check'), i = el('input'); i.type = 'checkbox'; i.dataset.key = key; i.addEventListener('change', () => { F[key] = i.checked; F.k = 40; redraw(); }); l.append(i, document.createTextNode(' ' + lab)); return l; };
      const d = el('details', 'ez-more'), sm = el('summary', '', 'More filters'), g = el('div', 'g'); g.append(sel('dist', 'Home', [['any', 'Any distance'], ['60', 'Within 60 miles'], ['100', 'Within 100 miles'], ['150', 'Within 150 miles'], ['250', 'Within 250 miles'], ['400', 'Within 400 miles']]), sel('who', 'Which players', [['any', 'Everybody'], ['board', 'Our scouting board only'], ['nat', 'Rest of the country only'], ['list', 'Our list only']]), sel('sort', 'Order', Object.entries(SORT).map(([k, v]) => [k, v[0]])), chk('small', 'Include players with too few stats to score'), chk('gone', 'Include committed players')); d.append(sm, g);
      c.append(q, seg(SETS.map((s) => [s[0], s[1]]), 'set', 'Ready-made lists', 'sets'), seg([['all', 'All'], ['H', 'Hitters'], ['PP', 'Pitchers'], ['C', 'C'], ['1B', '1B'], ['IF', 'IF'], ['OF', 'OF'], ['RHP', 'RHP'], ['LHP', 'LHP']], 'pos', 'Position', 'pos'), d);
      node.__q = q; node.__d = sm; node.__b = el('div'); node.replaceChildren(c, node.__b);
    }
    const nd = HB.needs(), key = JSON.stringify(F); if (HB.memo(node, [U, HB.dd('board'), HB.dd('needs'), HB.dd('roster'), HB.dd('contacts'), key])) return;
    if (document.activeElement !== node.__q && node.__q.value !== F.q) node.__q.value = F.q; const q = norm(F.q).trim();
    node.querySelectorAll('.ez-chips button').forEach((b) => { const on = F[b.dataset.key] === b.dataset.v && !(b.dataset.key === 'set' && q); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    node.querySelectorAll('.ez-more [data-key]').forEach((s) => { if (s.type === 'checkbox') s.checked = F[s.dataset.key]; else s.value = F[s.dataset.key]; });
    const S = SETS.find((s) => s[0] === F.set), dm = F.dist === 'any' ? null : +F.dist; const words = q.split(/\s+/);
    // typing a name looks through everybody, whatever list is picked
    let L = U.L.filter((u) => (q ? words.every((w) => u.hay.includes(w)) : S[3](u, nd) || (F.gone && u.off && u.imp >= HB.IMP))
      && (F.pos === 'all' || (F.pos === 'H' ? !['RHP', 'LHP', 'P?'].includes(u.pos) : F.pos === 'PP' ? ['RHP', 'LHP', 'P?'].includes(u.pos) || ['RHP', 'LHP', 'P?'].includes(u.pos2) : u.pos === F.pos || u.pos2 === F.pos)) && (dm === null || (u.mi !== null && u.mi <= dm))
      && (F.who === 'any' || (F.who === 'board' ? !!u.r : F.who === 'nat' ? !!u.nat : HB.onList(u.id))) && (q || F.small || u.imp !== null));
    const v = SORT[F.sort][1]; L = L.map((u) => [u, v(u) ?? -1e9]).sort((a, b) => b[1] - a[1] || (b[0].imp || 0) - (a[0].imp || 0) || (b[0].get || 0) - (a[0].get || 0)).map((x) => x[0]);
    const body = node.__b, out = el('div'); const open = HB.POS.filter((p) => nd[p] && nd[p].open > 0).map((p) => `${p} (${nd[p].open})`);
    out.append(el('p', 'ez-say', q ? `Searching all ${U.L.length.toLocaleString()} players for “${F.q.trim()}”.` : F.set === 'need' ? (open.length ? `Our roster plan has open spots at ${open.join(' and ')}. These players fill them, help us (Impact 100+), and are worth a try (Gettable 40+).` : 'Our roster plan has no open spots right now. Change it on the Roster page.') : S[2]));
    const act = []; const chip = (t, o) => act.push(btn('ez-x', t + ' ✕', () => { Object.assign(F, o); if (o.q === '') node.__q.value = ''; F.k = 40; redraw(); }));
    if (q) chip('“' + F.q.trim() + '”', { q: '' }); if (F.pos !== 'all') chip({ H: 'Hitters', PP: 'Pitchers' }[F.pos] || F.pos, { pos: 'all' }); if (dm !== null) chip(`Within ${dm} mi`, { dist: 'any' }); if (F.who !== 'any') chip({ board: 'Our scouting board', nat: 'Rest of the country', list: 'Our list' }[F.who], { who: 'any' }); if (F.sort !== 'imp') chip(SORT[F.sort][0], { sort: 'imp' }); if (F.small) chip('Too few stats too', { small: false }); if (F.gone) chip('Committed too', { gone: false });
    const more = [dm !== null, F.who !== 'any', F.sort !== 'imp', F.small, F.gone].filter(Boolean).length; node.__d.textContent = more ? `More filters (${more} on)` : 'More filters';
    const hd = el('div', 'ez-count'); hd.append(el('b', '', `${L.length.toLocaleString()} player${L.length === 1 ? '' : 's'}`), ...act); if (act.length > 1) hd.append(btn('hb-link', 'Clear all', () => { Object.assign(F, DEF, { set: F.set }); node.__q.value = ''; redraw(); })); out.append(hd);
    const card = el('div', 'hb-card ez-list'); L.slice(0, F.k).forEach((u) => card.append(row(u)));
    if (!L.length) { card.append(el('div', 'hb-empty', q ? 'Nobody by that name, school or town.' : 'Nobody fits all of that.')); if (F.pos !== 'all' || more) card.append(btn('hb-btn', 'Clear the filters', () => { Object.assign(F, DEF, { set: F.set, q: F.q }); redraw(); })); else if (!q) card.append(btn('hb-btn', 'Show everyone', () => { F.set = 'all'; redraw(); })); }
    if (L.length > F.k) card.append(btn('hb-more', `Show 40 more (${(L.length - F.k).toLocaleString()} left)`, () => { F.k += 40; redraw(); })); out.append(card);
    out.append(el('p', 'hb-note', 'Impact is how good he projects at Cleary (100 = average, ≈ = estimated from stats alone). Gettable is how realistic he is to land, out of 100. Open a player from the rest of the country to see his.')); body.replaceChildren(out);
  });
  const score = (u) => { const w = el('span', 'hb-pair'), a = el('span', 'i'); a.append(el('b', '', u.imp === null ? '—' : (u.est ? '≈' : '') + u.imp), el('small', '', 'Impact')); w.append(a); if (u.get !== null && !u.off) { const g = el('span', 'g'); g.append(el('b', '', String(u.get)), el('small', '', 'Gettable')); w.append(g); } return w; };
  const row = (u) => {
    const w = el('div', 'ez-row'), b = btn('hb-prow', '', () => u.nat ? HB.openNation(u.id) : HB.open(u.id)); b.append(HB.logo(u.r || { juco: u.juco }, 34));
    const t = el('div', 'tx'), nm = el('b'); nm.append(el('span', 'hb-pos', u.lab), document.createTextNode(u.name)); const s = stage(u.id); if (u.off) nm.append(el('span', 'hb-onb cm', u.st)); else if (s) nm.append(el('span', 'hb-onb', HB.SAY[s])); if (u.r) { const g = HB.trendTag(u.r); if (g) nm.append(g); }
    t.append(nm, el('small', '', [u.juco, u.mi !== null ? u.mi.toLocaleString() + ' mi away' : null].filter(Boolean).join(' · ')), el('small', 'ln', statTxt(u))); b.append(t, score(u)); w.append(b); if (!u.off) w.append(HB.star(u.nat || u.id)); return w;
  };

  // ---------- Our list ----------
  dash.draw('list', (node) => {
    const ix = HB.byId(), sc = HB.sc(); if (!ix || !sc || dash.data('board').status === 'loading') { HB.loading(node, 'players'); return; }
    if (HB.memo(node, [HB.dd('players'), HB.dd('board'), HB.dd('contacts'), HB.dd('hb')])) return; const ct = HB.contacts(), t0 = iso(0);
    const G = [['now', 'Do today', 'A reminder is due, or nobody has reached him in two weeks.'], ['call', 'Call these next', 'Saved, but nobody has talked to him yet.'], ['talk', 'Talking', 'You’ve been in touch.'], ['close', 'Visit and offer', ''], ['us', 'Committed to us', '']], B = {}; G.forEach((g) => { B[g[0]] = []; }); const off = [];
    HB.board().forEach((b, id) => {
      const r = ix.get(id); if (!r) return; if (b.stage === 'Passed' || b.ni) { off.push([r, b]); return; } const nx = HB.obj(b.next); if (!b.stage && !(nx && nx.at)) return;
      const c = (ct.get(id) || [])[0], d = HB.ago(HB.touch(b, c && c.at)), cm = HB.cm(r, b); const x = [r, b, c, nx, cm];
      if (b.stage === 'Committed') B.us.push(x); else if (cm) off.push([r, b, cm]); else if ((nx && nx.at && nx.at <= t0) || (!(nx && nx.at) && d !== null && d >= HB.COLD)) B.now.push(x); else if (['Visit', 'Offer'].includes(b.stage)) B.close.push(x); else if (b.stage === 'Contacted' || c) B.talk.push(x); else B.call.push(x);
    });
    node.replaceChildren(); const tot = G.reduce((a, g) => a + B[g[0]].length, 0);
    if (!tot) {
      const c = el('div', 'hb-card ez-start'); c.append(el('h3', '', 'Nobody on our list yet')); const ol = el('ol'); [['Find a player', 'Best fits, close to home, or the spots we need.'], ['Tap ☆ Save', 'He lands here for every coach on staff.'], ['Tap Log a call', 'Pick when to follow up, and he comes back to the top on that day.']].forEach(([a, b]) => { const li = el('li'); li.append(el('b', '', a), el('span', '', b)); ol.append(li); }); c.append(ol, btn('hb-btn red', 'Find players', () => HB.goFind())); node.append(c);
      const nx = HB.nextCalls(5) || []; if (nx.length) { const s = el('div', 'hb-card ez-list'); s.append(el('h3', '', 'Good ones to start with')); nx.forEach(([r]) => { const u = (all() || { L: [] }).L.find((x) => x.id === String(r.id)); if (u) s.append(row(u)); }); node.append(s); }
    }
    G.forEach(([k, h, sub]) => { const L = B[k]; if (!L.length) return; L.sort((a, b) => String((a[3] || {}).at || '9').localeCompare(String((b[3] || {}).at || '9')) || ((sc.get(String(b[0].id)) || {}).impact || 0) - ((sc.get(String(a[0].id)) || {}).impact || 0)); const c = el('div', 'hb-card ez-list' + (k === 'now' ? ' hot' : '')); c.append(el('h3', '', `${h} (${L.length})`)); if (sub) c.append(el('p', 'hb-note', sub)); L.forEach((x) => c.append(lrow(x, sc))); node.append(c); });
    if (off.length) { const d = el('details', 'hb-card ez-off'), s = el('summary', '', `Off the list (${off.length})`); d.append(s, el('p', 'hb-note', 'Passed, not interested, or committed somewhere else.')); off.forEach(([r, b, cm]) => d.append(HB.prow(r, cm ? 'Committed to ' + cm.school : b.ni ? 'Not interested' : 'Passed', null))); node.append(d); }
  });
  const lrow = ([r, b, c, nx], sc) => {
    const w = el('div', 'ez-lrow'); const s = sc.get(String(r.id)); const late = nx && nx.at && nx.at <= iso(0);
    const info = [HB.SAY[b.stage] || null, c ? `last: ${c.kind.toLowerCase()} ${HB.fmtD(c.at)}` : 'no contact yet', nx && nx.at ? `${late ? 'due' : 'next'}: ${nx.what || 'follow up'} ${HB.fmtD(nx.at + 'T12:00:00')}` : null].filter(Boolean).join(' · ');
    const p = HB.prow(r, null, HB.pair(s)); p.querySelector('.tx').append(el('small', 'ln' + (late ? ' late' : ''), info)); w.append(p);
    const a = el('div', 'hb-chips'); a.append(btn('hb-chip on', 'Log a call', () => HB.log(r.id, 'Call')), btn('hb-chip', 'Saw him', () => HB.log(r.id, 'Saw him play')), btn('hb-chip', 'Add note', () => HB.log(r.id, 'Note')));
    const m = el('select', 'dash-select'); m.setAttribute('aria-label', 'Where he stands: ' + r.name); HB.STAGES.forEach((x) => m.append(new Option(HB.SAY[x], x))); m.append(new Option('Take him off', '')); m.value = b.stage || 'Identified'; m.addEventListener('change', async () => { m.disabled = true; const ok = await HB.setBoard(r.id, m.value ? { stage: m.value } : { stage: null, next: null }); m.disabled = false; HB.flash(ok ? 'Saved.' : 'That wasn’t saved. Try again.'); }); a.append(m); w.append(a); return w;
  };

  // ---------- player page: tabs on a phone, and buttons that stay in reach ----------
  const setTab = (t) => { const p = document.querySelector('#player .hb-player'); if (!p) return; p.dataset.pt = t; document.querySelectorAll('.ez-tabs button').forEach((b) => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); };
  HB.pTab = setTab; document.querySelectorAll('.ez-tabs button').forEach((b) => b.addEventListener('click', () => { setTab(b.dataset.t); const w = document.querySelector('.ez-tabs'); if (w.getBoundingClientRect().top < 0) w.scrollIntoView({ block: 'start' }); }));
  dash.draw('pBar', (node) => {
    const id = HB.p().pid, ix = HB.byId(), r = id && ix ? ix.get(String(id)) : null; if (!r) { node.replaceChildren(); return; } if (HB.memo(node, [id, HB.dd('board'), r])) return;
    const nat = r.peek ? N.byI(r.id) : null; const cm = HB.cm(r, HB.board().get(String(id))); node.replaceChildren(HB.star(nat || String(id), 'big'), btn('hb-btn red', 'Log a call', () => HB.log(id, 'Call')), btn('hb-btn', 'Add note', () => HB.log(id, 'Note'))); node.classList.toggle('gone', !!cm);
  });
  document.querySelectorAll('[data-log]').forEach((b) => b.addEventListener('click', () => { const id = HB.p().pid; if (id) HB.log(id, b.dataset.log); }));
  // what the nationwide file knows about him that the board file doesn't
  HB.hid('pNation', (node) => {
    const card = node.closest('.hb-card'), id = String(HB.p().pid || ''), r = id ? N.byI(id) || N.byBoard(id) : null; const L = [];
    if (r) { const c = r.ck; if (r.lk) L.push(['Throws', r.lk === 'L' ? 'Probably left. He’s the only pitcher by that name on Prep Baseball, which is right about 8 times in 10 for lefties. Check before you call.' : 'Probably right. He’s the only pitcher by that name on Prep Baseball, which is right about 9 times in 10.']); else if (/HP|P\?/.test(r.b) && !r.th) L.push(['Throws', 'Not on file. Check before you call him.']);
      if (c) { L.push(['Commitment', c.cm ? `${c.cm[0]}, ${HB.fmtD(c.cm[1] + 'T12:00')}` : `None found on ${HB.fmtD(c.d + 'T12:00')}${c.np ? '. He has no Prep Baseball page, so this one is weaker' : ''}. That doesn’t prove he’s available.`, c.cm && c.cm[2]]); if (c.mv) L.push(['Now at', c.mv[0] + ' this year', c.mv[1]]); if (c.pv) L.push(['Before', c.pv + '. Check how many seasons he has left.']); }
      else if (!N.board(id)) L.push(['Commitment', 'Nobody has looked this one up yet. Google him before you call.']); }
    if (card.hidden === !!L.length) card.hidden = !L.length; node.replaceChildren(...L.map(([k, t, u]) => { const p = el('p', 'ez-kv'); p.append(el('span', 'k', k), el('span', '', t)); if (u && /^https:\/\//.test(u)) { const a = el('a', 'hb-ext', 'Source ↗'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; p.append(a); } return p; }));
  });

  // ---------- Today ----------
  document.querySelectorAll('[data-kpi]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.kpi; if (k === 'top') HB.goFind({ set: 'best' }); else if (k === 'open') HB.goFind({ set: 'need' }); else { HB.show('list'); HB.top(); } }));
  document.querySelectorAll('[data-find]').forEach((b) => b.addEventListener('click', () => HB.goFind({ set: b.dataset.find })));
  const seen = () => { try { return localStorage.getItem('jh-hi') === '1'; } catch (e) { return false; } }; const hi = document.getElementById('ez-hi');
  if (hi) { hi.hidden = seen(); hi.querySelector('.x').addEventListener('click', () => { hi.hidden = true; try { localStorage.setItem('jh-hi', '1'); } catch (e) { /* ignore */ } }); }
})();
