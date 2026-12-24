// ---------- Programs, Trips, Roster, Research ----------
(function () {
  const HB = window.HB;
  const n = HB.num;
  const TIERC = { A: '#e3264f', B: '#c9d3e2', C: '#4a6286' };
  const LV = ['D1', 'D2', 'NAIA', 'D3']; const LVC = { D1: '#8fb4ea', D2: '#c9d3e2', NAIA: '#e3264f', D3: '#5c7598' };
  const lvBar = (t, W) => { const tot = LV.reduce((a, l) => a + (n(t[l]) || 0), 0) || 1; const s = d3.create('svg').attr('width', '100%').attr('height', 8).attr('viewBox', `0 0 ${W} 8`).attr('preserveAspectRatio', 'none').attr('aria-hidden', 'true'); let x = 0; LV.forEach((l) => { const w = W * (n(t[l]) || 0) / tot; if (w > 0) s.append('rect').attr('x', x).attr('y', 0).attr('width', Math.max(0, w - 1.5)).attr('height', 8).attr('rx', 2).attr('fill', LVC[l]); x += w; }); return s.node(); };

  // ---------- program list ----------
  dash.draw('progList', (el) => {
    const pg = dash.data('progs'); const tm = HB.teams(); if (pg.status !== 'ok' || !tm) { HB.loading(el, 'teams'); return; }
    const f = HB.p(); if (HB.memo(el, [pg.data, f.ptier, el.clientWidth])) return;
    el.replaceChildren();
    const L = pg.data.filter((p) => f.ptier === 'all' || p.tier === f.ptier);
    ['A', 'B', 'C'].forEach((tier) => {
      const T = L.filter((p) => p.tier === tier); if (!T.length) return;
      const h = HB.el('div', 'hb-tierh'); const chip = HB.el('span', 'tier', 'Tier ' + tier); chip.style.setProperty('--q', TIERC[tier]); h.append(chip, HB.el('span', '', tier === 'A' ? 'Core: recruit here every year' : tier === 'B' ? 'Opportunistic: go when a target is there' : 'Skip: too far, too few targets, or a D1 feeder'), HB.el('small', '', String(T.length))); el.append(h);
      const g = HB.el('div', 'hb-pgrid');
      T.forEach((p) => {
        const t = tm.get(p.id) || {}; const c = HB.el('button', 'hb-pcard'); c.type = 'button'; c.style.setProperty('--c1', t.c1 || '#0d3466'); c.addEventListener('click', () => HB.openProg(p.id));
        const hd = HB.el('div', 'hd'); hd.append(HB.tlogo(t, 44)); const nm = HB.el('div', 'nm'); nm.append(HB.el('b', '', p.name), HB.el('small', '', [t.state, p.miles !== null ? p.miles + ' mi' : null].filter(Boolean).join(' · '))); hd.append(nm, HB.el('span', 'grade', String(p.grade))); c.append(hd);
        const st = HB.el('div', 'st'); const kv = (k, v, hot) => { const d = HB.el('div', hot ? 'hot' : ''); d.append(HB.el('b', '', v), HB.el('small', '', k)); st.append(d); };
        kv('Top targets', String(p.top), p.top > 0); kv('Below D1', p.below === null ? '—' : p.below + '%'); kv('Next-level', p.med === null ? '—' : String(p.med)); c.append(st);
        if (n(t.total)) { const b = HB.el('div', 'lv'); b.append(lvBar(t, 200)); c.append(b); }
        if (p.feeder) c.append(HB.el('div', 'flag', 'D1 feeder'));
        g.append(c);
      });
      el.append(g);
    });
    if (!L.length) el.append(HB.el('div', 'hb-empty', 'No programs in this tier.'));
  });

  // ---------- program page ----------
  dash.draw('progPage', (el) => {
    const f = HB.p(); el.replaceChildren(); if (!f.prog) return;
    const tm = HB.teams(), pm = HB.pg(); if (!tm || !pm) { HB.loading(el, 'teams'); return; }
    const t = tm.get(String(f.prog)), p = pm.get(String(f.prog)); if (!t || !p) { el.append(HB.el('div', 'hb-empty', 'That program isn’t in the Great Lakes data.')); return; }
    const back = HB.el('button', 'hb-btn ghost', '← All programs'); back.type = 'button'; back.addEventListener('click', () => dash.setParams({ prog: '' })); el.append(back);
    const hero = HB.el('div', 'hb-phero prog'); hero.style.setProperty('--c1', t.c1 || '#0d3466'); hero.append(HB.tlogo(t, 84));
    const mid = HB.el('div', 'mid'); mid.append(HB.el('div', 'hb-kick', [t.div, t.state].filter(Boolean).join(' · ')), HB.el('h2', 'hb-pname', t.name), HB.el('div', 'hb-pmeta', [t.mascot, t.rec ? '2025-26: ' + t.rec : null, p.miles !== null ? `${p.miles} mi from Howell · about ${HB.drive(p.miles)}` : null].filter(Boolean).join(' · ')));
    hero.append(mid);
    const gb = HB.el('div', 'hb-gradebox'); const chip = HB.el('span', 'tier', 'Tier ' + p.tier); chip.style.setProperty('--q', TIERC[p.tier]); gb.append(HB.el('b', '', String(p.grade)), HB.el('small', '', 'PROGRAM GRADE'), chip); hero.append(gb); el.append(hero);
    const brk = HB.el('div', 'hb-card'); brk.append(HB.el('h3', '', 'Why this grade'));
    [['Sends players below D1', p.gB, 35, p.below === null ? 'no placement history' : `${p.below}% of its transfers went D2, NAIA or D3${p.feeder ? ' (D1 feeder: capped at Tier C)' : ''}`], ['Close to Howell', p.gD, 25, p.miles === null ? 'no location' : `${p.miles} mi; zero at 350+ mi`], ['Its transfers produce', p.gT, 20, p.med === null ? 'no next-level lines yet' : `median four-year OPS+/ERA+ ${p.med} over ${p.outN} transfers (100 = league average); ${p.regPct}% became regulars`], ['Top targets on the roster now', p.gN, 20, `${p.top} top priority, ${p.depth} depth, ${p.long} long shots`]]
      .forEach(([lab, v, mx, why]) => { const row = HB.el('div', 'hb-brk'); const l = HB.el('div', 'l'); l.append(HB.el('b', '', lab), HB.el('small', '', why)); const bar = HB.el('div', 'bar'); const i = HB.el('i'); i.style.width = (100 * v / mx) + '%'; bar.append(i); row.append(l, bar, HB.el('span', 'v', `${v} / ${mx}`)); brk.append(row); });
    el.append(brk);
    // players there now
    const d = dash.data('players'); const sc = HB.sc();
    const pc = HB.el('div', 'hb-card'); pc.append(HB.el('h3', '', 'This year’s roster on file (2027 transfer class)'));
    if (d.status === 'ok' && sc) {
      const L = d.data.filter((r) => r.team === t.id).map((r) => [r, sc.get(String(r.id))]).filter(([, s]) => s).sort((a, b) => (n(b[1].impact) ?? 0) - (n(a[1].impact) ?? 0));
      if (!L.length) pc.append(HB.el('p', 'hb-note', 'No 2027 players on file.'));
      L.forEach(([r, s]) => { const row = HB.prow(r, [r.no ? '#' + r.no : null, r.bt, r.home, r.major, s.status === 'Available' ? s.quad : s.status].filter(Boolean).join(' · '), HB.pair(s)); if (s.status !== 'Available') row.classList.add('dim'); pc.append(row); });
      pc.append(HB.el('p', 'hb-src', 'Players who were freshmen on the 2025-26 roster (sophomores now). Incoming freshmen show up once the school posts its 2026-27 roster.'));
    } else pc.append(HB.el('p', 'hb-note', 'Loading…'));
    el.append(pc);
    // where its players went
    const gx = dash.data('glxfer'), fm = HB.four();
    if (gx.status === 'ok' && fm) {
      const rows = gx.data.filter((x) => x.j === t.id); const wc = HB.el('div', 'hb-card'); wc.append(HB.el('h3', '', `Where its players went, 2017–2027 (${rows.length})`));
      if (n(t.total)) { const lg = HB.el('div', 'hb-legend'); LV.forEach((l) => { const s = HB.el('span'); const i = HB.el('i'); i.style.background = LVC[l]; s.append(i, document.createTextNode(`${l} ${t[l] || 0}`)); lg.append(s); }); wc.append(lg, lvBar(t, 600)); }
      const g = HB.el('div', 'hb-dest');
      d3.rollups(rows, (v) => v.length, (x) => x.f).sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([fid, k]) => { const fo = fm.get(fid); if (!fo) return; const c = HB.el('button', 'd'); c.type = 'button'; c.addEventListener('click', () => HB.openFour(fo.id)); c.append(HB.tlogo(fo, 30), HB.el('span', '', fo.short || fo.name), HB.el('small', '', fo.div), HB.el('b', '', String(k))); g.append(c); });
      wc.append(g); if (!rows.length) wc.append(HB.el('p', 'hb-note', 'No transfers found on four-year rosters in the five states.'));
      el.append(wc);
    }
  });

  // ---------- trips ----------
  const pins = () => HB.map('jucos', 'juco');
  const targets = (t, sc, players) => players.filter((r) => r.team === t.id).map((r) => [r, sc.get(String(r.id))]).filter(([, s]) => s && s.status === 'Available' && s.full && (s.quad === 'Top priority' || s.quad === 'Depth' || s.quad === 'Long shot')).sort((a, b) => b[1].impact - a[1].impact);
  dash.draw('tripPick', (sel) => {
    const tm = HB.teams(); const cur = HB.p().trip || '';
    if (!tm) { sel.replaceChildren(new Option('Loading…', '')); return; }
    if (sel.options.length < 2) { sel.replaceChildren(new Option('Pick a JUCO to build a trip around', ''), ...[...tm.values()].sort((a, b) => String(a.state).localeCompare(String(b.state)) || a.name.localeCompare(b.name)).map((t) => new Option(`${t.name} (${t.state})`, t.id))); sel.onchange = () => dash.setParams({ trip: sel.value }); }
    if (sel.value !== cur) sel.value = cur;
  });
  dash.draw('trip', (el) => {
    const f = HB.p(); const tm = HB.teams(), P = pins(), d = dash.data('players'), sc = HB.sc();
    if (!tm || !P || d.status !== 'ok' || !sc) { HB.loading(el, 'jucos'); return; }
    if (HB.memo(el, [HB.dd('hb'), HB.dd('jucos'), f.trip, f.tripr])) return;
    el.replaceChildren();
    const stop = (t, ts, sub) => { const box = HB.el('div', 'hb-stop'); const hd = HB.el('button', 'hd'); hd.type = 'button'; hd.addEventListener('click', () => HB.openProg(t.id)); hd.append(HB.tlogo(t, 38)); const x = HB.el('div', 'tx'); x.append(HB.el('b', '', t.name), HB.el('small', '', sub)); hd.append(x, HB.el('span', 'cnt', `${ts.filter(([, s]) => s.quad === 'Top priority').length} top · ${ts.length} targets`)); box.append(hd); ts.slice(0, 6).forEach(([r, s]) => box.append(HB.prow(r, [r.no ? '#' + r.no : null, r.bt, s.quad].filter(Boolean).join(' · '), HB.pair(s)))); if (!ts.length) box.append(HB.el('p', 'hb-note', 'No available targets here.')); return box; };
    if (!f.trip) {
      const all = [...tm.values()].map((t) => { const p = P.get(t.name); if (!p) return null; const m = HB.mi(HB.HOW, [+p.lat, +p.lon]); return [t, m, targets(t, sc, d.data)]; }).filter((x) => x && x[2].length);
      const score = (x) => x[2].filter(([, s]) => s.quad === 'Top priority').length * 2 + x[2].length;
      const grid = HB.el('div', 'hb-cols');
      [['Day trips', 'Within 150 miles of Howell, most targets first.', all.filter((x) => x[1] <= 150)], ['Overnights', 'Farther out, most targets first.', all.filter((x) => x[1] > 150)]].forEach(([h, sub, L]) => {
        const c = HB.el('div', 'hb-card'); c.append(HB.el('h3', '', h), HB.el('p', 'hb-note', sub));
        L.sort((a, b) => score(b) - score(a) || a[1] - b[1]).slice(0, 12).forEach(([t, m, ts]) => { const row = HB.el('button', 'hb-prow'); row.type = 'button'; row.addEventListener('click', () => dash.setParams({ trip: t.id })); row.append(HB.tlogo(t, 30)); const x = HB.el('div', 'tx'); x.append(HB.el('b', '', t.name), HB.el('small', '', `${Math.round(m)} mi · about ${HB.drive(m)} · ${ts.slice(0, 3).map(([r]) => r.name).join(', ')}`)); row.append(x, HB.el('span', 'r', `${ts.filter(([, s]) => s.quad === 'Top priority').length} / ${ts.length}`)); c.append(row); });
        if (!L.length) c.append(HB.el('p', 'hb-note', 'None.'));
        grid.append(c);
      });
      el.append(grid); return;
    }
    const home = tm.get(f.trip); const hp = home && P.get(home.name); if (!home || !hp) { el.append(HB.el('div', 'hb-empty', 'No location for that JUCO.')); return; }
    const hll = [+hp.lat, +hp.lon]; const R = +(f.tripr || 60);
    const stops = [...tm.values()].map((t) => { const p = P.get(t.name); if (!p) return null; const ll = [+p.lat, +p.lon]; return { t, ll, d: HB.mi(hll, ll), fh: HB.mi(HB.HOW, ll), ts: targets(t, sc, d.data) }; }).filter((x) => x && x.d <= R && (x.t.id === home.id || x.ts.length)).sort((a, b) => a.d - b.d);
    const loop = stops.reduce((a, s, i) => a + (i ? HB.mi(stops[i - 1].ll, s.ll) : 0), 0) + stops[0].fh + HB.mi(stops[stops.length - 1].ll, HB.HOW);
    const sum = HB.el('div', 'hb-tripsum'); [['Stops', stops.length], ['Targets', stops.reduce((a, s) => a + s.ts.length, 0)], ['Road miles', Math.round(loop * 1.22)], ['Driving', HB.drive(loop)]].forEach(([k, v]) => { const x = HB.el('div'); x.append(HB.el('b', '', String(v)), HB.el('small', '', k)); sum.append(x); }); el.append(sum);
    stops.forEach((s, i) => el.append(stop(s.t, s.ts, i ? `${Math.round(s.d)} mi from ${home.short || home.name} · ${Math.round(s.fh)} mi from Howell` : `${Math.round(s.fh)} mi from Howell · about ${HB.drive(s.fh)} each way`)));
    el.append(HB.el('p', 'hb-src', 'Drive times are straight-line miles × 1.22 at 58 mph. Wisconsin trips go around Lake Michigan and run longer. Check a map before you go.'));
  });

  // ---------- roster & needs ----------
  dash.draw('needsTable', (el) => {
    if (!HB.sc() || dash.data('roster').status === 'loading') { HB.loading(el, 'roster'); return; }
    el.replaceChildren(); const nd = HB.needs();
    const hd = HB.el('div', 'hb-nrow h'); ['Spot', 'Plan', 'Back', 'Pinned', 'Open', 'Pipeline', 'Top priority available'].forEach((x) => hd.append(HB.el('span', '', x))); el.append(hd);
    HB.POS.forEach((p) => {
      const o = nd[p]; const row = HB.el('div', 'hb-nrow' + (o.open > o.pipe ? ' short' : ''));
      row.append(HB.el('b', 'pos', p));
      const inp = document.createElement('input'); inp.type = 'number'; inp.min = '0'; inp.max = '30'; inp.className = 'hb-in num'; inp.value = String(o.target); inp.setAttribute('aria-label', p + ' roster plan');
      inp.addEventListener('change', () => { const v = Math.max(0, Math.min(30, Math.round(+inp.value || 0))); HB.save('data/team/needs/' + p, { target: v }); });
      const c = HB.el('span'); c.append(inp); row.append(c);
      row.append(HB.el('span', '', String(o.ret)), HB.el('span', '', String(o.pinned)), HB.el('b', 'open', String(o.open)), HB.el('span', '', String(o.pipe)));
      const tb = HB.el('button', 'hb-link', `${o.top} →`); tb.type = 'button'; tb.addEventListener('click', () => { dash.setParams({ pos: p, quad: 'Top priority', all: false }); HB.show('board'); HB.top(); }); const c2 = HB.el('span'); c2.append(tb); row.append(c2);
      el.append(row);
    });
    HB.handNote(el, nd);
  });
  dash.draw('rosterList', (el) => {
    const d = dash.data('roster'); if (d.status !== 'ok') { HB.loading(el, 'roster'); return; }
    el.replaceChildren(); const by = d3.groups(d.data.filter((r) => r.returning === 'Yes'), (r) => r.posB);
    HB.POS.forEach((p) => { const g = (by.find((x) => x[0] === p) || [p, []])[1]; const c = HB.el('div', 'hb-rpos'); c.append(HB.el('b', '', `${p} · ${g.length}`)); c.append(HB.el('span', '', g.map((r) => r.name + (r.cls ? ' (' + r.cls + ')' : '')).join(', ') || 'None returning')); el.append(c); });
    const line = (h, L) => { if (!L.length) return; const p = HB.el('p', 'hb-note'); p.append(HB.el('b', '', h + ' '), document.createTextNode(L.join(', ') + '.')); el.append(p); };
    line('Done after this spring:', d.data.filter((r) => r.returning === 'No').map((r) => r.name));
    line('Not counted, missing details:', d.data.filter((r) => r.returning === 'Unknown').map((r) => r.name + (r.note ? ' (' + r.note + ')' : '')));
    line('Please check:', d.data.filter((r) => r.note && r.returning !== 'Unknown').map((r) => `${r.name}, ${r.cls} (${r.note})`));
  });

  // ---------- research: data on file ----------
  dash.draw('inventory', (el) => {
    const d = dash.data('inventory'); if (d.status !== 'ok') { HB.loading(el, 'inventory'); return; }
    el.replaceChildren();
    d.data.forEach((r) => { const vals = Object.entries(r).filter(([k, v]) => k !== 'id' && v !== null && v !== '' && typeof v !== 'object'); if (!vals.length) return; const row = HB.el('div', 'hb-inv'); row.append(HB.el('b', '', String(vals[0][1]))); row.append(HB.el('span', '', vals.slice(1).map(([, v]) => String(v)).join(' · '))); el.append(row); });
  });
})();
