// ---------- The rest of the hub: Nationwide, Bounce-backs, Summer ball, 2027 games, NAIA rivals, Library ----------
(function () {
  const HB = window.HB, el = HB.el, n = HB.num;
  const file = (id) => { const d = dash.data(id); return d.status === 'ok' ? d.data : null; };
  const wait = (node, id) => HB.loading(node, id);
  const empty = (d) => !d || !Array.isArray(d) || !d.length;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const town = (s) => String(s || '').replace(/,(?=\S)/, ', ');
  const btn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const ext = (txt, url) => { const a = el('a', 'hb-ext', txt + ' ↗'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const none = (node, txt) => node.replaceChildren(el('div', 'hb-empty', txt || 'No data loaded yet. A coach can add it with “Load new data files” at the bottom of the page.'));
  const f3 = HB.s3;
  const st = {}; // page filters kept while the hub is open
  // cards that start hidden: a hidden card is never drawn, so these run on every data change and show themselves
  HB.hid = (name, fn) => { const run = () => document.querySelectorAll('[data-hid="' + name + '"]').forEach(fn); HIDS[name] = run; dash.onData(run); };
  const HIDS = {};
  const redraw = (name) => HIDS[name] ? HIDS[name]() : dash.draw(name);
  const pick = (key, page, label, opts) => { const s = el('select', 'dash-select'); s.setAttribute('aria-label', label); opts.forEach(([v, t]) => s.append(new Option(t, v))); s.value = st[key]; s.addEventListener('change', () => { st[key] = s.value; st[page + 'N'] = 60; redraw(page); }); return s; };
  const more = (page, shown, total) => btn('hb-more', `Show 60 more (${(total - shown).toLocaleString()} left)`, () => { st[page + 'N'] += 60; redraw(page); });
  const findBox = (key, page, ph) => { const i = el('input', 'hb-in hb-find'); i.type = 'search'; i.placeholder = ph; i.setAttribute('aria-label', ph); i.value = st[key]; let t; i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st[key] = i.value; st[page + 'N'] = 60; redraw(page); }, 160); }); return i; };
  // controls are built once per page so typing doesn't lose its place
  const frame = (node, build) => { if (!node.__body) { const c = el('div'); build(c); node.__body = el('div'); node.replaceChildren(c, node.__body); } return node.__body; };

  // ---------- nationwide ----------
  Object.assign(st, { nq: '', npos: 'all', ndist: 'any', nset: 'all', nsort: 'im', nationN: 60, nopen: '' });
  const GL = ['MI', 'OH', 'IN', 'IL', 'WI'];
  const SETS = [['all', 'Everyone'], ['off', 'Not on the board'], ['lhp', 'Lefties'], ['away', 'Midwest kids far from home'], ['summer', 'Played summer ball']];
  const midwest = (r) => n(r.mi) !== null && r.mi <= 300 && !GL.includes(r.s);
  const added = () => { const d = dash.data('added'); const m = new Map(); if (d.status === 'ok') d.data.forEach((r) => { if (!r.off) m.set(String(r.id), r); }); return m; };
  const onBoard = (r, ad, by) => { const id = r.bd || (ad.has(r.i) ? r.i : null); return id && by && by.has(String(id)) ? String(id) : null; };
  const impOf = (r, by) => { const b = r.bd && by ? by.get(String(r.bd)) : null; const v = b ? n(b.fit) : null; return v !== null ? v : n(r.im); };
  const hitTxt = (H) => `${H[0]} PA · ${f3(H[1])}/${f3(H[2])}/${f3(H[3])} · ${H[4]} HR · ${H[5]} SB · K ${H[6]}% · BB ${H[7]}%`;
  const pitTxt = (P) => `${P[0]} IP · ${P[1] === undefined || P[1] === null ? '—' : P[1].toFixed(2)} ERA · ${P[2]} K, ${P[3]} BB · K-BB ${P[6]}%`;
  const sumTxt = (s) => `${s.lg}${/league/i.test(s.lg) ? '' : ' League'}, ${s.tm}: ` + (s.k === 'h' ? `${s.l[0]} PA, ${s.l[1]}, ${s.l[2]} OPS, ${s.l[3]} HR` : `${s.l[0]} IP, ${s.l[1]} ERA, ${s.l[2]} K, ${s.l[3]} BB`);
  const boardRow = (r) => { const H = r.H, P = r.P, two = H && P; const pitcher = /HP|P\?/.test(r.b); return {
    id: r.i, name: r.n, juco: r.j, home: town(r.hm) || null, miles: n(r.mi), hs: r.hs || null, cls: r.y, src: 'Added from Nationwide', role: two ? 'Two-way' : pitcher ? 'Pitcher' : 'Hitter', pos: r.pos || r.b, posB: r.b === 'P?' ? 'P' : r.b, bt: [r.ba || '?', r.th || '?'].join('/'), jid: r.t || null, team: null, st: r.s,
    PA: H ? H[0] : null, AVG: H ? H[1] : null, OBP: H ? H[2] : null, SLG: H ? H[3] : null, HR: H ? H[4] : null, SB: H ? H[5] : null, K: H ? H[6] : null, BB: H ? H[7] : null, OPSd: H ? H[8] : null, ISO: H ? Math.round(1000 * (H[3] - H[1])) / 1000 : null,
    IP: P ? P[0] : null, ERA: P && P[1] !== undefined ? P[1] : null, pK: P ? P[4] : null, pBB: P ? P[5] : null, KBB: P ? P[6] : null, fitH: n(r.iH), fitP: n(r.iP), fit: n(r.im), sample: n(r.im) === null ? 'Small' : 'OK', est: 1, committed: r.ck && r.ck.cm ? 'Yes' : null, commit: r.ck && r.ck.cm ? r.ck.cm[0] : null, commitLv: r.ck && r.ck.cm ? 'D1' : null, commitSrc: r.ck && r.ck.cm ? r.ck.cm[2] : null, commitAt: r.ck && r.ck.cm ? r.ck.cm[1] : null, commitBy: 'Claude’s lookup', ht: r.ht || null, wt: r.wt || null, pbr: r.pbr ? 'https://www.prepbaseballreport.com' + r.pbr : null }; };
  const addTo = async (r) => HB.save('data/team/added/' + r.i, Object.assign(boardRow(r), { off: null, at: new Date().toISOString(), by: await HB.who() }));

  dash.draw('nation', (node) => {
    const d = file('nation'); if (!d) return wait(node, 'nation'); const R = d.rows || d; if (empty(R)) return none(node);
    const by = HB.byId(), ad = added(); if (!by) return wait(node, 'players');
    const body = frame(node, (c) => {
      const seg = el('div', 'hb-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Which players'); SETS.forEach(([k, t]) => { const b = btn(k === 'all' ? '' : '', t, () => { st.nset = k; st.nationN = 60; redraw('nation'); }); b.dataset.k = k; seg.append(b); }); node.__seg = seg;
      const row = el('div', 'hb-controls'); row.append(findBox('nq', 'nation', 'Name, school, town or state'), pick('npos', 'nation', 'Position', [['all', 'All positions'], ['H', 'All hitters'], ['PP', 'All pitchers'], ['C', 'C'], ['1B', '1B'], ['IF', 'IF'], ['OF', 'OF'], ['RHP', 'RHP'], ['LHP', 'LHP'], ['P?', 'P (hand unknown)']]), pick('ndist', 'nation', 'Hometown distance from Howell', [['any', 'Any hometown'], ['100', 'Home within 100 mi'], ['250', 'Home within 250 mi'], ['400', 'Home within 400 mi']]), pick('nsort', 'nation', 'Sort', [['im', 'Best Impact first'], ['mi', 'Closest home first'], ['kbb', 'Best K-BB% first'], ['ops', 'Best OPS first'], ['ip', 'Most innings first']]));
      const s2 = el('div', 'hb-controls'); s2.append(seg); c.append(s2, row);
    });
    node.__seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === st.nset));
    const q = norm(st.nq).trim(), dm = st.ndist === 'any' ? null : +st.ndist, isP = (r) => /HP|P\?/.test(r.b);
    let L = R.filter((r) => (st.npos === 'all' || (st.npos === 'H' ? !!r.H : st.npos === 'PP' ? !!r.P : r.b === st.npos)) && (dm === null || (n(r.mi) !== null && r.mi <= dm)) && (st.nset === 'all' || (st.nset === 'off' ? !onBoard(r, ad, by) : st.nset === 'lhp' ? r.b === 'LHP' : st.nset === 'away' ? midwest(r) : !!r.su)) && (!q || norm([r.n, r.j, r.hm, r.s, r.hs].join(' ')).includes(q)));
    const big = -1e9, v = { im: (r) => impOf(r, by) ?? big, mi: (r) => n(r.mi) === null ? big : -r.mi, kbb: (r) => r.P && r.P[0] >= 15 ? r.P[6] : big, ops: (r) => r.H && r.H[0] >= 50 ? r.H[2] + r.H[3] : big, ip: (r) => r.P ? r.P[0] : big }[st.nsort];
    const gone = (r) => r.ck && r.ck.cm ? 1 : 0; L = L.map((r) => [r, v(r)]).sort((a, b) => (st.nset === 'away' ? gone(a[0]) - gone(b[0]) : 0) || b[1] - a[1]).map((x) => x[0]);
    const box = el('div', 'hb-card'); box.append(el('h3', '', `${L.length.toLocaleString()} player${L.length === 1 ? '' : 's'}`), el('p', 'hb-note', `2025-26 freshmen from ${(d.teams || 0).toLocaleString()} JUCOs, with 30+ plate appearances or 8+ innings. An Impact with ≈ is an estimate from his stats alone. Commitments have only been looked up for the players marked “Checked”.`));
    L.slice(0, st.nationN).forEach((r) => box.append(nRow(r, by, ad)));
    if (!L.length) box.append(el('div', 'hb-empty', 'Nobody matches those filters.')); if (L.length > st.nationN) box.append(more('nation', st.nationN, L.length));
    body.replaceChildren(box);
  });
  const nRow = (r, by, ad) => {
    const id = onBoard(r, ad, by), open = st.nopen === r.i, w = el('div', 'hb-nrowx' + (open ? ' open' : '')); w.dataset.i = r.i;
    const head = btn('hb-prow', '', () => { st.nopen = open ? '' : r.i; redraw('nation'); }); head.setAttribute('aria-expanded', open ? 'true' : 'false');
    const tx = el('div', 'tx'), b = el('b'); b.append(el('span', 'hb-pos', r.b === 'P?' ? 'P' : r.b === 'UT' && !r.pos ? 'HIT' : r.b), document.createTextNode(r.n)); if (id) b.append(el('span', 'hb-onb', 'On the board')); const ck = r.ck; if (ck && ck.cm) b.append(el('span', 'hb-onb cm', 'Committed: ' + ck.cm[0])); else if (ck) b.append(el('span', 'hb-onb ck', 'Checked'));
    tx.append(b, el('small', '', [r.j + ' (' + r.s + ')', town(r.hm) + (n(r.mi) !== null ? `, ${r.mi.toLocaleString()} mi` : '')].filter((x) => x && x !== '').join(' · ')), el('small', 'ln', r.P && (/HP|P\?/.test(r.b) || !r.H) ? pitTxt(r.P) : r.H ? hitTxt(r.H) : ''));
    const im = impOf(r, by), e = el('span', 'hb-pair'), i = el('span', 'i'); i.append(el('b', '', im === null ? '—' : (r.bd && by.has(String(r.bd)) && n(by.get(String(r.bd)).fit) !== null ? '' : '≈') + im), el('small', '', 'IMP')); e.append(i); head.append(tx, e); w.append(head);
    if (!open) return w;
    const x = el('div', 'hb-nx'); const line = (k, t) => { const p = el('p'); p.append(el('span', 'k', k), document.createTextNode(t)); x.append(p); };
    line('Player', [r.y, r.pos, r.ht, r.wt && r.wt !== '0' ? r.wt + ' lb' : '', r.ba || r.th ? 'B/T ' + (r.ba || '?') + '/' + (r.th || '?') : '', r.hs].filter(Boolean).join(' · '));
    if (r.H) line('Hitting', hitTxt(r.H)); if (r.P) line('Pitching', pitTxt(r.P)); (r.su || []).forEach((s) => line('Summer 2026', sumTxt(s)));
    if (/HP|P\?/.test(r.b) && !r.th) line('Hand', 'Not on file. Check it before you call him.'); else if (r.ts) line('Hand', 'From his Prep Baseball profile.');
    if (r.ck) { const c = r.ck, p = el('p'), t = el('span'); p.append(el('span', 'k', 'Commitment'), t); if (c.cm) t.append(document.createTextNode(`${c.cm[0]}, ${new Date(c.cm[1] + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}. `), ext('Source', c.cm[2])); else t.textContent = `None found on ${HB.fmtD(c.d + 'T12:00')}${c.np ? '. He has no Prep Baseball page, so this one is weaker' : ''}. That doesn’t prove he’s available.`; x.append(p); if (c.mv) { const q = el('p'), u = el('span'); q.append(el('span', 'k', 'Now at'), u); u.append(document.createTextNode(c.mv[0] + ' this year. '), ext('Source', c.mv[1])); x.append(q); } if (c.pv) line('Before', c.pv + '. That was his college or commitment before this JUCO, so check how many seasons he has left.'); if (c.hc && c.hc < 2025) line('High school', 'Class of ' + c.hc + '.'); }
    const a = el('div', 'hb-chips'); const msg = el('p', 'hb-unsaved', 'That wasn’t saved. Check your connection and try again.'); msg.hidden = true;
    if (id) { a.append(btn('hb-btn red', 'Open his page', () => HB.open(id))); if (!r.bd) a.append(btn('hb-btn', 'Take off the board', (ev) => HB.tap(ev.currentTarget, async () => { const row = Object.assign({}, ad.get(r.i), { off: 1, at: new Date().toISOString(), by: await HB.who() }); delete row.id; msg.hidden = await HB.save('data/team/added/' + r.i, row); }))); }
    else a.append(btn('hb-btn red', 'Add to the board', (ev) => HB.tap(ev.currentTarget, async () => { msg.hidden = await addTo(r); })));
    if (r.pbr) a.append(ext('Prep Baseball', 'https://www.prepbaseballreport.com' + r.pbr)); a.append(ext('Baseball Cube', 'https://www.thebaseballcube.com/content/player/' + r.i.slice(1) + '/'));
    x.append(a, msg); w.append(x); return w;
  };
  HB.openNation = (i) => { const d = file('nation'); const r = d && (d.rows || d).find((x) => x.i === i); if (!r) return; Object.assign(st, { nset: 'all', npos: 'all', ndist: 'any', nq: r.n, nopen: i, nationN: 60 }); HB.show('nation'); document.querySelectorAll('#nation .hb-find').forEach((b) => { b.value = r.n; }); document.querySelectorAll('#nation select').forEach((s) => { if (s.options[0].value !== 'im') s.selectedIndex = 0; }); redraw('nation'); HB.top(); };
  HB.nationHits = (q) => { const d = dash.data('nation'); if (d.status !== 'ok') return []; const R = d.data.rows || d.data, by = HB.byId(), ad = added(); return R.filter((r) => norm(r.n).includes(norm(q)) && !onBoard(r, ad, by)); };

  // ---------- bounce-backs ----------
  dash.draw('bounce', (node) => {
    const d = file('bounce'); if (!d) return wait(node, 'bounce'); const R = d.rows || d; if (empty(R)) return none(node); node.replaceChildren();
    [['Start here', 'Midwest ties, or a lefty, at a level where he isn’t playing.', R.filter((r) => r.top)], ['The rest who could have a 2027-28 season left', 'Farther away, or harder to pry loose.', R.filter((r) => !r.top)]].forEach(([h, sub, L]) => {
      const c = el('div', 'hb-card'); c.append(el('h3', '', h), el('p', 'hb-note', sub));
      L.forEach((r) => { const w = el('div', 'hb-bb'); const t = el('b'); t.append(el('span', 'hb-pos', r.pos), document.createTextNode(r.n)); const g = el('div', 'g'); [['At JUCO', `${r.ju}: ${r.jl}`], ['2026', `${r.to}: ${r.u}`], ['Eligibility', r.note]].forEach(([k, v]) => { const p = el('p'); p.append(el('span', 'k', k), document.createTextNode(v)); g.append(p); }); w.append(t, el('small', '', town(r.hm) + (n(r.mi) !== null ? ` · ${r.mi.toLocaleString()} mi from Howell` : '')), g, ext('School page', r.url)); c.append(w); });
      node.append(c);
    });
  });

  // ---------- summer ball ----------
  Object.assign(st, { sq: '', sk: 'p', sset: 'all', summerN: 60 });
  dash.draw('summer', (node) => {
    const d = file('summer'); if (!d) return wait(node, 'summer'); const R = d.rows || d; if (empty(R)) return none(node); const by = HB.byId(); if (!by) return wait(node, 'players');
    const body = frame(node, (c) => { const row = el('div', 'hb-controls'); row.append(findBox('sq', 'summer', 'Name, school, team or league'), pick('sk', 'summer', 'Pitchers or hitters', [['p', 'Pitchers'], ['h', 'Hitters']]), pick('sset', 'summer', 'Which players', [['all', 'All JUCO players'], ['bd', 'On our board'], ['L', 'Lefty arms'], ['250', 'Home within 250 mi']])); c.append(row); });
    const q = norm(st.sq).trim(); const val = (r) => r.k === 'p' ? (+r.l[0] >= 10 ? 3 * (r.l[2] - r.l[3]) / +r.l[0] : -50 + +r.l[0] / 10) : (r.l[0] >= 40 ? +String(r.l[2]) : -5 + r.l[0] / 100);
    const L = R.filter((r) => r.k === st.sk && (st.sset === 'all' || (st.sset === 'bd' ? r.bd && by.has(String(r.bd)) : st.sset === 'L' ? r.k === 'p' && r.th === 'L' : n(r.mi) !== null && r.mi <= 250)) && (!q || norm([r.n, r.sc, r.tm, r.lg, r.hm].join(' ')).includes(q))).map((r) => [r, val(r)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const box = el('div', 'hb-card'); box.append(el('h3', '', `${L.length.toLocaleString()} ${st.sk === 'p' ? 'pitchers' : 'hitters'}`), el('p', 'hb-note', st.sk === 'p' ? 'Best strikeouts minus walks per inning first, among pitchers with 10+ innings.' : 'Best OPS first, among hitters with 40+ plate appearances.'));
    L.slice(0, st.summerN).forEach((r) => {
      const bd = r.bd && by.has(String(r.bd)) ? String(r.bd) : null, go = bd ? () => HB.open(bd) : r.nt ? () => HB.openNation(r.nt) : null; const w = go ? btn('hb-prow', '', go) : el('div', 'hb-prow still');
      const t = el('div', 'tx'), b = el('b'); b.append(el('span', 'hb-pos', r.pos || (r.k === 'p' ? 'P' : '—')), document.createTextNode(r.n)); if (bd) b.append(el('span', 'hb-onb', 'On the board')); t.append(b, el('small', '', [r.sc, town(r.hm)].filter(Boolean).join(' · ')), el('small', 'ln', sumTxt(r))); w.append(t);
      const im = bd ? n(by.get(bd).fit) : null; if (im !== null) { const e = el('span', 'hb-pair'), i = el('span', 'i'); i.append(el('b', '', String(im)), el('small', '', 'IMP')); e.append(i); w.append(e); } box.append(w);
    });
    if (!L.length) box.append(el('div', 'hb-empty', 'Nobody matches those filters.')); if (L.length > st.summerN) box.append(more('summer', st.summerN, L.length)); body.replaceChildren(box);
  });
  HB.hid('pSummer', (node) => {
    const card = node.closest('.hb-card'), id = String(HB.p().pid || ''); const show = (on) => { if (card.hidden === on) card.hidden = !on; };
    const d = dash.data('summer'); if (!id || d.status !== 'ok') return show(false); const L = (d.data.rows || d.data).filter((r) => String(r.bd || '') === id || r.nt === id); show(!!L.length);
    node.replaceChildren(...L.map((r) => el('p', '', sumTxt(r))));
  });

  // ---------- 2027 games ----------
  const today = () => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const plus = (iso, k) => { const x = new Date(iso + 'T12:00'); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const day = (iso) => new Date(iso + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  // one line per matchup per day (doubleheaders together), with where it is and who's worth seeing
  let GC = null;
  const games = () => {
    const d = file('games'), tm = HB.teams(), P = HB.map('jucos', 'juco'), pl = file('players'), sc = HB.sc(); if (!d || !tm || !P || !pl || !sc) return null; if (GC && GC.d === d && GC.sc === sc) return GC.L;
    const tg = new Map(); pl.forEach((r) => { if (!r.team) return; const s = sc.get(String(r.id)); if (!s || s.status !== 'Available' || !s.full || !['Top priority', 'Depth', 'Long shot'].includes(s.quad)) return; (tg.get(r.team) || tg.set(r.team, []).get(r.team)).push([r, s]); });
    const m = new Map(); (d.rows || d).forEach((g) => { const k = [g.d, g.a || g.an, g.h || g.hn].join('|'); const x = m.get(k); if (x) { x.k++; return; }
      const t = g.h ? tm.get(g.h) : null, ll = !g.n && t ? P.get(t.name) : null; const T = [...(tg.get(g.a) || []), ...(tg.get(g.h) || [])].sort((p, q) => q[1].impact - p[1].impact); m.set(k, Object.assign({ k: 1, mi: ll ? Math.round(HB.mi(HB.HOW, [+ll.lat, +ll.lon])) : null, T, top: T.filter(([, s]) => s.quad === 'Top priority') }, g)); });
    GC = { d, sc, L: [...m.values()] }; return GC.L;
  };
  const gRow = (g, f) => {
    const tm = HB.teams(), w = el('div', 'hb-game'), hd = el('div', 'hd'); const side = (id, nm) => { const t = id && tm.get(id); const s = t ? btn('sd', '', () => HB.openProg(id)) : el('span', 'sd'); s.append(HB.tlogo(t || { short: nm }, 26), el('b', '', t ? t.short || t.name : nm)); return s; };
    hd.append(side(g.a, g.an), el('span', 'at', g.n ? 'vs' : 'at'), side(g.h, g.hn)); w.append(hd);
    const t = !g.t || /TB[AD]/i.test(g.t) ? 'time not set' : g.t + ' ' + g.tz; w.append(el('small', '', [f ? HB.fmtD(g.d + 'T12:00') : null, t, g.k > 1 ? g.k + ' games' : null, g.n ? 'neutral site' + (g.v ? ': ' + g.v : '') : null, g.mi !== null ? `${g.mi} mi from Howell` : null].filter(Boolean).join(' · ')));
    if (g.T.length) { const c = el('div', 'hb-chips'); g.T.slice(0, 5).forEach(([r, s]) => { const b = btn('hb-chip sm' + (s.quad === 'Top priority' ? ' top' : ''), r.name + ' ' + s.impact, () => HB.open(r.id)); c.append(b); }); if (g.T.length > 5) c.append(el('span', 'hb-note', `+${g.T.length - 5} more`)); w.append(c); } return w;
  };
  Object.assign(st, { gw: 'next', gd: '150', gt: 'all', gamesN: 60, gtop: false });
  dash.draw('games', (node) => {
    const L0 = games(); if (!L0) { const d = dash.data('games'); if (d.status === 'ok' && empty(d.data.rows || d.data)) return none(node); return wait(node, 'games'); }
    const tm = HB.teams(), d = file('games'); const body = frame(node, (c) => {
      const row = el('div', 'hb-controls'); const T = (d.full || []).map((id) => tm.get(id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
      row.append(pick('gw', 'games', 'When', [['next', 'Next 60 games up'], ['7', 'Next 7 days'], ['30', 'Next 30 days'], ['02', 'February'], ['03', 'March'], ['04', 'April'], ['05', 'May'], ['all', 'Whole season']]), pick('gd', 'games', 'Distance from Howell', [['60', 'Within 60 mi'], ['100', 'Within 100 mi'], ['150', 'Within 150 mi'], ['250', 'Within 250 mi'], ['any', 'Any distance']]), pick('gt', 'games', 'JUCO', [['all', 'Every JUCO'], ...T.map((t) => [t.id, t.name])]));
      const lab = el('label', 'hb-check'), i = el('input'); i.type = 'checkbox'; i.checked = st.gtop; i.addEventListener('change', () => { st.gtop = i.checked; redraw('games'); }); lab.append(i, document.createTextNode(' Only with a top-priority player')); row.append(lab); c.append(row);
    });
    const now = today(), end = /^\d+$/.test(st.gw) && +st.gw > 5 ? plus(now, +st.gw) : null;
    const L = L0.filter((g) => g.d >= now && (!end || g.d <= end) && (!/^0\d$/.test(st.gw) || g.d.slice(5, 7) === st.gw) && (st.gt === 'all' || g.a === st.gt || g.h === st.gt) && (st.gd === 'any' || (g.mi !== null && g.mi <= +st.gd)) && (!st.gtop || g.top.length));
    const box = el('div', 'hb-card'); box.append(el('h3', '', L.length ? `${L.length} matchup${L.length === 1 ? '' : 's'}` : 'No games match')); let last = '';
    L.slice(0, st.gamesN).forEach((g) => { if (g.d !== last) { last = g.d; box.append(el('div', 'hb-gday', day(g.d))); } box.append(gRow(g)); });
    if (!L.length) box.append(el('p', 'hb-note', 'Try a longer time or a bigger distance. The first games are in late January and February, mostly down south.')); if (L.length > st.gamesN) box.append(more('games', st.gamesN, L.length));
    box.append(el('p', 'hb-src', `Full schedules on file for ${(d.full || []).length} JUCOs: all of Michigan’s conference, Region 24, and Tri-C. Other Ohio, Illinois and Wisconsin schools show up only when they play one of those. Read Dec 25, 2026. Games move, so check the school’s page before you drive.`)); body.replaceChildren(box);
  });
  HB.hid('progGames', (node) => {
    const id = HB.p().prog, card = node.closest('.hb-card'); if (!id) return; const L0 = games(); if (!L0) return; const L = L0.filter((g) => (g.a === id || g.h === id) && g.d >= today()); if (card.hidden === !!L.length) card.hidden = !L.length; const show = HB._pg === id ? L.length : 8;
    node.replaceChildren(...L.slice(0, show).map((g) => gRow(Object.assign({}, g, { T: [] }), true))); if (L.length > show) node.append(btn('hb-link', `See all ${L.length} →`, () => { HB._pg = id; redraw('progGames'); }));
  });
  HB.hid('todayGames', (node) => {
    const card = node.closest('.hb-card'); const L0 = games(); if (!L0) return; const now = today(), L = L0.filter((g) => g.d >= now && g.d <= plus(now, 7) && g.mi !== null && g.mi <= 150).sort((a, b) => b.top.length - a.top.length || a.d.localeCompare(b.d) || a.mi - b.mi).slice(0, 6); if (card.hidden === !!L.length) card.hidden = !L.length; node.replaceChildren(...L.map((g) => gRow(g, true)));
  });

  // ---------- NAIA rivals ----------
  Object.assign(st, { rc: 'WHAC', rp: 'all', ropen: '' });
  const PO = ['LHP', 'RHP', 'P?', 'C', '1B', 'IF', 'OF', 'UT'];
  dash.draw('rivals', (node) => {
    const d = file('rivals'); if (!d) return wait(node, 'rivals'); const R = d.rows || d; if (empty(R)) return none(node);
    const body = frame(node, (c) => { const row = el('div', 'hb-controls'); row.append(pick('rc', 'rivals', 'Conference', [['WHAC', 'WHAC'], ['Crossroads', 'Crossroads League'], ['CCAC', 'CCAC (Chicago area)'], ['River States', 'River States'], ['all', 'All four conferences']]), pick('rp', 'rivals', 'Position', [['all', 'All positions'], ['LHP', 'LHP'], ['RHP', 'RHP'], ['C', 'C'], ['1B', '1B'], ['IF', 'IF'], ['OF', 'OF']])); c.append(row); });
    // player = [name, 'p' or 'h', position, class, when he's gone, line, status]
    const T = R.filter((r) => !r.closed && (st.rc === 'all' || r.conf === st.rc)).map((r) => { const ps = r.players.filter((p) => st.rp === 'all' || p[2] === st.rp), g = ps.filter((p) => p[4] === 'after27'), ip = r.players.filter((p) => p[1] === 'p'), sum = (L) => L.reduce((a, p) => a + p[5][0], 0); return { r, ps, g, now: ps.filter((p) => p[4] === 'now'), pct: Math.round(100 * sum(ip.filter((p) => p[4] === 'after27')) / (sum(ip) || 1)) }; }).sort((a, b) => b.g.length - a.g.length || a.r.team.localeCompare(b.r.team));
    const tot = {}; T.forEach((t) => { if (t.r.team !== 'Cleary') t.g.forEach((p) => { tot[p[2]] = (tot[p[2]] || 0) + 1; }); });
    const s = el('div', 'hb-card'); s.append(el('h3', '', 'Who else will be shopping'), el('p', 'hb-note', `Regulars who finish after spring 2027 at the ${T.filter((t) => t.r.team !== 'Cleary').length} other teams, by position. More openings means more schools after the same JUCO players.`)); const k = el('div', 'hb-tripsum'); PO.filter((p) => tot[p]).forEach((p) => { const x = el('div'); x.append(el('b', '', String(tot[p])), el('small', '', p === 'P?' ? 'P, hand unknown' : p)); k.append(x); }); s.append(k);
    const box = el('div', 'hb-card'); box.append(el('h3', '', 'Team by team'));
    T.forEach((t) => {
      const op = st.ropen === t.r.team, w = el('div', 'hb-nrowx' + (op ? ' open' : '')); const c = {}; t.g.forEach((p) => { c[p[2]] = (c[p[2]] || 0) + 1; }); const h = btn('hb-prow', '', () => { st.ropen = op ? '' : t.r.team; redraw('rivals'); }); h.setAttribute('aria-expanded', op ? 'true' : 'false');
      const x = el('div', 'tx'); x.append(el('b', '', t.r.team + (t.r.team === 'Cleary' ? ' ★' : '')), el('small', '', PO.filter((p) => c[p]).map((p) => `${c[p]} ${p === 'P?' ? 'P' : p}`).join(', ') || 'none on file'), el('small', 'ln', `Those pitchers threw ${t.pct}% of its 2026 innings`)); const e = el('span', 'hb-pair'), i = el('span', 'i'); i.append(el('b', '', String(t.g.length)), el('small', '', 'LEAVING')); e.append(i); h.append(x, e); w.append(h);
      if (op) { const z = el('div', 'hb-nx'); const ln = (p) => p[1] === 'p' ? `${p[5][0]} IP, ${p[5][1].toFixed(2)} ERA, ${p[5][2]} K, ${p[5][3]} BB` : `${p[5][0]} PA, ${f3(p[5][1])}/${f3(p[5][2])}/${f3(p[5][3])}, ${p[5][4]} HR`; [['Done after 2027', t.g], ['Already gone before 2027', t.now]].forEach(([lab, L]) => { if (!L.length) return; z.append(el('p', 'k', lab)); L.slice().sort((a, b) => PO.indexOf(a[2]) - PO.indexOf(b[2]) || b[5][0] - a[5][0]).forEach((p) => { const y = el('p'); y.append(el('span', 'hb-pos', p[2] === 'P?' ? 'P' : p[2]), document.createTextNode(` ${p[0]}: ${ln(p)}`)); z.append(y); }); }); w.append(z); }
      box.append(w);
    });
    box.append(el('p', 'hb-src', 'Players with 10+ innings or 40+ plate appearances in 2026. “Done after 2027” means he was listed as a junior in 2026, so redshirts can be off by a year. WHAC players were also checked against posted 2027 rosters on Dec 4, 2026. Fall 2026 newcomers aren’t counted. Lourdes and Siena Heights are left out because they aren’t in the WHAC for 2027.')); body.replaceChildren(s, box);
  });

  // ---------- library ----------
  dash.draw('library', (node) => {
    const d = file('library'); if (!d) return wait(node, 'library'); if (!d.groups) return none(node); node.replaceChildren();
    d.groups.forEach((g) => { node.append(el('h2', 'hb-libh', g.t)); const w = el('div', 'hb-lib'); g.items.forEach((x) => { const c = el(x.go ? 'button' : 'a', 'hb-libc'); if (x.go) { c.type = 'button'; c.addEventListener('click', () => { HB.show(x.go); HB.top(); }); } else { c.href = x.url; c.target = '_blank'; c.rel = 'noopener'; } c.append(el('b', '', x.n), el('span', '', x.what)); if (x.tag) c.append(el('small', '', x.tag)); w.append(c); }); node.append(w); });
    const c = el('div', 'hb-card'); c.append(el('h3', '', 'What’s in the database')); (d.data || []).forEach((r) => { const row = el('div', 'hb-dbr'); row.append(el('b', 'v', r.c.toLocaleString()), el('span', 'l', r.n), el('small', '', r.note)); c.append(row); }); if (d.gaps) { c.append(el('h3', 'mt', 'What’s still missing')); d.gaps.forEach((t) => c.append(el('p', 'hb-gap', t))); } node.append(c);
  });
})();
