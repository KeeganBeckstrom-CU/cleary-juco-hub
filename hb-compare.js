// ---------- Compare 2-4 players, spring trends, measurables ----------
(function () {
  const HB = window.HB;
  const n = HB.num;
  const LS = 'jh-compare';
  const read = () => { try { const v = JSON.parse(localStorage.getItem(LS)); return Array.isArray(v) ? v.slice(0, 4) : []; } catch (e) { return []; } };
  let sel = read();
  const keep = () => { try { localStorage.setItem(LS, JSON.stringify(sel)); } catch (e) { /* ignore */ } };
  HB.cmpHas = (id) => sel.includes(String(id));
  HB.cmpToggle = (id) => { const k = String(id); if (sel.includes(k)) sel = sel.filter((x) => x !== k); else { if (sel.length >= 4) { HB.flash('You can compare up to 4. Remove one first.'); return false; } sel = sel.concat(k); } keep(); tray(); dash.draw('compare'); return true; };
  let ft; HB.flash = (t) => { const e = document.getElementById('hb-flash'); if (!e) return; e.textContent = t; e.hidden = false; clearTimeout(ft); ft = setTimeout(() => { e.hidden = true; }, 3500); };
  // the "Compare" tray that follows you while you pick
  const tray = () => {
    const t = document.getElementById('hb-tray'); if (!t) return; const ix = HB.byId(); const on = !document.getElementById('compare').hidden;
    t.hidden = !sel.length || on || !ix; document.body.classList.toggle('tray', !t.hidden); if (t.hidden) return;
    t.replaceChildren(); const nm = HB.el('div', 'who'); sel.forEach((id) => { const r = ix.get(id); if (!r) return; const b = HB.el('button', '', r.name + ' ✕'); b.type = 'button'; b.setAttribute('aria-label', 'Remove ' + r.name + ' from compare'); b.addEventListener('click', () => HB.cmpToggle(id)); nm.append(b); });
    const go = HB.el('button', 'hb-btn red', sel.length < 2 ? 'Pick one more' : `Compare ${sel.length}`); go.type = 'button'; go.disabled = sel.length < 2; go.addEventListener('click', () => { if (HB.p().pid) dash.setParams({ pid: '' }); HB.show('compare'); scrollTo(0, 0); }); t.append(nm, go);
  };
  HB.tray = tray; dash.onData(tray);
  // a button for cards and rows
  HB.cmpBtn = (r, cls) => { const b = HB.el('button', cls || 'hb-chip sm'); b.type = 'button'; const set = () => { const on = HB.cmpHas(r.id); b.textContent = on ? 'Comparing ✓' : 'Compare +'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }; set(); b.addEventListener('click', (e) => { e.stopPropagation(); HB.cmpToggle(r.id); set(); }); return b; };

  // ---------- this spring ----------
  const season = () => { const d = dash.data('season'); if (d.status !== 'ok' || !Array.isArray(d.data) || !d.data.length) return null; const c = HB._c.sn; if (c && c.d === d.data) return c.m; const m = new Map(); d.data.forEach((x) => m.set(String(x.gid), x)); HB._c.sn = { d: d.data, m }; return m; };
  HB.season = (r) => { const m = r && r.gid ? season() : null; return m ? m.get(String(r.gid)) || null : null; };
  HB.seasonOn = () => !!season();
  // these two cards stay hidden until there are spring numbers to show
  dash.onData(() => { const on = HB.seasonOn(); const t = document.getElementById('today-rise'), p = document.getElementById('p-spring'); if (t && t.hidden === on) t.hidden = !on; if (p) { const ix = HB.byId(), id = HB.p().pid; const r = on && id && ix ? ix.get(String(id)) : null; const h = !(r && HB.season(r)); if (p.hidden !== h) p.hidden = h; } });
  const kbb = (p) => { if (!p) return null; const bf = n(p.BF) || (n(p.outs) !== null ? p.outs + (n(p.H) || 0) + (n(p.BB) || 0) + (n(p.HBP) || 0) : null); return bf ? 100 * ((n(p.SO) || 0) - (n(p.BB) || 0)) / bf : null; };
  // up or down on last year: OPS by .080+ (30+ PA) or K-BB% by 5+ points (10+ IP)
  HB.trend = (r) => {
    const s = HB.season(r); if (!s) return null; const B = HB.obj(r.bat), P = HB.obj(r.pit); const out = [];
    if (s.h && B && (n(s.h.PA) || 0) >= 30 && (n(B.PA) || 0) >= 30) { const now = n(s.h.OBP) + n(s.h.SLG), was = n(B.OBP) + n(B.SLG); const d = now - was; out.push({ k: 'h', z: d / 0.08, now, was, txt: `OPS ${HB.s3(now)}, ${Math.abs(d) < 0.005 ? 'same as' : (d > 0 ? 'up ' : 'down ') + HB.s3(Math.abs(d)) + ' from'} last year` }); }
    if (s.p && P && (n(s.p.outs) || 0) >= 30 && (n(P.outs) || 0) >= 30) { const now = kbb(s.p), was = kbb(P); if (now !== null && was !== null) { const d = now - was; out.push({ k: 'p', z: d / 5, now, was, txt: `K-BB ${now.toFixed(0)}%, ${Math.abs(d) < 0.5 ? 'same as' : (d > 0 ? 'up ' : 'down ') + Math.abs(d).toFixed(0) + ' points from'} last year` }); } }
    if (!out.length) return null; const t = out.sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0]; t.dir = t.z >= 1 ? 1 : t.z <= -1 ? -1 : 0; t.asOf = s.asOf; return t;
  };
  HB.trendTag = (r) => { const t = HB.trend(r); if (!t || !t.dir) return null; const e = HB.el('span', 'hb-trend ' + (t.dir > 0 ? 'up' : 'dn'), t.dir > 0 ? '▲ Rising' : '▼ Falling'); e.title = t.txt; return e; };
  dash.draw('todayRise', (el) => {
    if (!HB.seasonOn()) return; el.replaceChildren(); const ix = HB.byId(), sc = HB.sc(); if (!ix || !sc) return;
    const L = []; ix.forEach((r) => { const s = sc.get(String(r.id)); if (!s || s.status !== 'Available') return; const t = HB.trend(r); if (t && t.dir) L.push([r, s, t]); });
    const show = (lab, A) => { el.append(HB.el('div', 'hb-sub', lab)); if (!A.length) el.append(HB.el('p', 'hb-note', 'Nobody yet.')); A.slice(0, 5).forEach(([r, s, t]) => el.append(HB.prow(r, t.txt, HB.trendTag(r)))); };
    show('Rising', L.filter((x) => x[2].dir > 0).sort((a, b) => b[2].z - a[2].z)); show('Falling, top targets only', L.filter((x) => x[2].dir < 0 && x[1].impact >= HB.IMP).sort((a, b) => a[2].z - b[2].z));
    const a = L[0] && L[0][2].asOf; if (a) el.append(HB.el('p', 'hb-src', 'Stats through ' + HB.fmtD(a + 'T12:00:00') + '. Rising or falling = OPS .080 or K-BB 5 points different from last year, with 30 PA or 10 IP.'));
  });
  dash.draw('pSpring', (el) => {
    const ix = HB.byId(); const r = ix && ix.get(String(HB.p().pid || '')); const s = r && HB.season(r); if (!s) return; el.replaceChildren();
    const t = HB.trend(r); if (t) { const p = HB.el('p', 'hb-tr'); const g = HB.trendTag(r); if (g) p.append(g, document.createTextNode(' ')); p.append(document.createTextNode(t.txt + '.')); el.append(p); }
    const line = (lab, cols) => { const w = HB.el('div', 'hb-line'); w.append(HB.el('div', 'hb-sub', lab)); const c = HB.el('div', 'cells'); cols.forEach(([k, v]) => { if (v === null || v === undefined || v === '') return; const x = HB.el('div', 'cell'); x.append(HB.el('small', '', k), HB.el('b', '', String(v))); c.append(x); }); w.append(c); el.append(w); };
    const h = s.h, p = s.p; if (h) line('Hitting', [['G', h.G], ['PA', h.PA], ['AVG', HB.s3(h.BA)], ['OBP', HB.s3(h.OBP)], ['SLG', HB.s3(h.SLG)], ['HR', h.HR], ['BB', h.BB], ['K', h.SO], ['SB', h.SB]]);
    if (p) line('Pitching', [['G', p.G], ['IP', p.IP], ['ERA', p.ERA], ['K', p.SO], ['BB', p.BB], ['HR', p.HR], ['K-BB%', kbb(p) === null ? null : kbb(p).toFixed(1)]]);
    el.append(HB.el('p', 'hb-src', `Through ${HB.fmtD(s.asOf + 'T12:00:00')}, The Baseball Cube. Impact still runs on his full 2025-26 season.`));
  });

  // ---------- measurables ----------
  const mdy = (s) => s ? d3.timeFormat('%b %Y')(new Date(s + 'T12:00:00')) : '';
  HB.tools = (r) => HB.obj(r.tools);
  dash.draw('pTools', (el) => {
    const ix = HB.byId(); const r = ix && ix.get(String(HB.p().pid || '')); el.replaceChildren(); if (!r) return; const T = HB.tools(r) || {};
    const get = (k, alt) => T[k] ? T[k] : (n(alt) !== null ? [alt, null] : null);
    const L = [['Fastball', get('FB', r.FB), 'mph'], ['Exit velo, max', get('EV', r.EVmax), 'mph'], ['Exit velo, avg', get('EVa', r.EVavg), 'mph'], ['60-yard', get('s60', r.sixty), 's'], ['Max distance', get('dist', r.dist), 'ft'], ['Infield velo', T.inf, 'mph'], ['Outfield velo', T.of, 'mph'], ['Catcher velo', T.cv, 'mph'], ['Pop time', T.pop, 's'], ['Fastball spin', get('spin', r.spin), 'rpm']].filter((x) => x[1]);
    if (T.ht || T.wt) el.append(HB.el('p', 'hb-body', [T.ht, T.wt ? T.wt + ' lb' : null, T.team ? 'Travel: ' + T.team : null].filter(Boolean).join(' · ')));
    if (!L.length) { el.append(HB.el('p', 'hb-note', T.src ? 'His PBR profile has no measured numbers.' : 'No measured numbers found. Add them to a note when you see him.')); }
    else { const c = HB.el('div', 'hb-tools'); L.forEach(([k, v, u]) => { const d = HB.el('div', 't'); const b = HB.el('b', '', String(v[0])); b.append(HB.el('i', '', ' ' + u)); d.append(HB.el('small', '', k), b, HB.el('span', '', v[1] ? mdy(v[1]) : '')); c.append(d); }); el.append(c);
      const old = L.some((x) => x[1][1] && x[1][1] < '2025-08-01');
      el.append(HB.el('p', 'hb-src', 'Prep Baseball Report.' + (old ? ' Numbers from before August 2025 are from high school. They’re shown for reference and don’t change his Impact.' : ' Measured since he got to college, so they count in his Impact.'))); }
  });

  // ---------- compare page ----------
  dash.draw('compare', (el) => {
    const ix = HB.byId(), sc = HB.sc(); if (!ix || !sc) { HB.loading(el, 'players'); return; } el.replaceChildren(); const bm = HB.board();
    const R = sel.map((id) => ix.get(id)).filter(Boolean);
    if (R.length < 2) { const box = HB.el('div', 'hb-card'); box.append(HB.el('h3', '', 'Pick 2 to 4 players'), HB.el('p', 'hb-note', 'Tap “Compare +” on a player’s page, on Today or on the Board, or start from a position below.')); const w = HB.el('div', 'hb-chips'); HB.POS.forEach((p) => { const b = HB.el('button', 'hb-chip', 'Top 3 ' + p); b.type = 'button'; b.addEventListener('click', () => { const L = []; ix.forEach((r) => { const s = sc.get(String(r.id)); if (s && s.status === 'Available' && s.full && s.impact !== null && HB.pb(r) === p && s.get >= HB.GET) L.push([r, s]); }); sel = L.sort((a, b2) => b2[1].impact - a[1].impact).slice(0, 3).map((x) => String(x[0].id)); keep(); dash.draw('compare'); }); w.append(b); }); box.append(w); el.append(box); return; }
    const S = R.map((r) => sc.get(String(r.id)) || {}); const T = R.map((r) => HB.tools(r) || {}); const B = R.map((r) => HB.obj(r.bat)), P = R.map((r) => HB.obj(r.pit)); const L = R.map((r) => HB.obj(r.lvl) || {});
    const tb = document.createElement('table'); tb.className = 'hb-cmp'; const cap = document.createElement('caption'); cap.className = 'sr'; cap.textContent = 'Side-by-side comparison of ' + R.map((r) => r.name).join(', '); tb.append(cap);
    const th = document.createElement('thead'), hr = document.createElement('tr'); hr.append(document.createElement('td'));
    R.forEach((r) => { const c = document.createElement('th'); c.scope = 'col'; const w = HB.el('div', 'h'); const o = HB.el('button', 'nm'); o.type = 'button'; o.append(HB.logo(r, 40)); const x = HB.el('span'); x.append(HB.el('b', '', r.name), HB.el('small', '', (r.pos || r.role || '') + ' · ' + (r.j27 || r.juco || ''))); o.append(x); o.addEventListener('click', () => HB.open(r.id)); const d = HB.el('button', 'hb-chip sm', 'Remove'); d.type = 'button'; d.addEventListener('click', () => HB.cmpToggle(r.id)); w.append(o, d); c.append(w); hr.append(c); }); th.append(hr); tb.append(th);
    const body = document.createElement('tbody');
    const sec = (t) => { const tr = document.createElement('tr'); tr.className = 'sec'; const c = document.createElement('th'); c.colSpan = R.length + 1; c.scope = 'colgroup'; c.textContent = t; tr.append(c); body.append(tr); };
    // best = 'hi' or 'lo'; the best value gets a mark as well as color
    const row = (lab, vals, best, fmt) => { if (vals.every((v) => v === null || v === undefined || v === '')) return; const tr = document.createElement('tr'); const h = document.createElement('th'); h.scope = 'row'; h.textContent = lab; tr.append(h); const nums = vals.map(n); const ok = nums.filter((v) => v !== null); const top = best && ok.length > 1 && new Set(ok).size > 1 ? (best === 'hi' ? Math.max(...ok) : Math.min(...ok)) : null; vals.forEach((v, i) => { const c = document.createElement('td'); const e = v === null || v === undefined || v === ''; c.textContent = e ? '—' : fmt ? fmt(v) : String(v); if (!e && top !== null && nums[i] === top) { c.className = 'best'; c.append(HB.el('span', 'sr', ' (best)')); } tr.append(c); }); body.append(tr); };
    sec('Fit'); row('Impact', S.map((s) => s.impact), 'hi'); row('Gettable', S.map((s) => s.get), 'hi'); row('Miles from Howell', S.map((s) => s.miles), 'lo'); row('Status', R.map((r, i) => { const c = HB.cm(r, bm.get(String(r.id))); return c ? 'Committed: ' + c.school : (bm.get(String(r.id)) || {}).stage || S[i].quad; })); row('This spring', R.map((r) => { const t = HB.trend(r); return t ? t.txt : null; }));
    row('Bats/throws', R.map((r) => r.bt)); row('Height, weight', T.map((t) => [t.ht, t.wt ? t.wt + ' lb' : null].filter(Boolean).join(', ') || null)); row('Hometown', R.map((r) => r.home)); row('Major', R.map((r) => (bm.get(String(r.id)) || {}).major || r.major));
    if (B.some(Boolean) || R.some((r) => n(r.PA) !== null)) { sec('Hitting, 2025-26'); const g = (k, f) => R.map((r, i) => B[i] ? B[i][k] : (f ? r[f] : null)); row('PA', g('PA', 'PA')); row('AVG', g('BA', 'AVG'), 'hi', HB.s3); row('OBP', g('OBP', 'OBP'), 'hi', HB.s3); row('SLG', g('SLG', 'SLG'), 'hi', HB.s3); row('HR', g('HR', 'HR'), 'hi'); row('SB', g('SB', 'SB'), 'hi'); row('K%', R.map((r, i) => B[i] && B[i].PA ? 100 * B[i].SO / B[i].PA : n(r.K)), 'lo', (v) => (+v).toFixed(1)); row('BB%', R.map((r, i) => B[i] && B[i].PA ? 100 * B[i].BB / B[i].PA : n(r.BB)), 'hi', (v) => (+v).toFixed(1)); row('Projected OPS+ at NAIA', L.map((l) => l.h && l.h.NAIA ? l.h.NAIA[1] : null), 'hi'); }
    if (P.some(Boolean) || R.some((r) => n(r.IP) !== null)) { sec('Pitching, 2025-26'); const g = (k, f) => R.map((r, i) => P[i] ? P[i][k] : (f ? r[f] : null)); row('IP', g('IP', 'IP')); row('ERA', g('ERA', 'ERA'), 'lo'); row('WHIP', g('WHIP'), 'lo'); row('K/9', g('K9'), 'hi'); row('BB/9', g('BB9'), 'lo'); row('K-BB%', R.map((r) => r.KBB), 'hi'); row('Opponent AVG', g('BAA'), 'lo', HB.s3); row('Projected FIP+ at NAIA', L.map((l) => l.p && l.p.NAIA ? l.p.NAIA[1] : null), 'hi'); }
    const tv = (k, f) => R.map((r, i) => T[i][k] ? T[i][k][0] : (f ? n(r[f]) : null)); if (['FB', 'EV', 's60', 'inf', 'of', 'pop'].some((k) => tv(k, { FB: 'FB', EV: 'EVmax', s60: 'sixty' }[k]).some((v) => v !== null && v !== undefined))) { sec('Measured (PBR)'); row('Fastball', tv('FB', 'FB'), 'hi'); row('Exit velo, max', tv('EV', 'EVmax'), 'hi'); row('60-yard', tv('s60', 'sixty'), 'lo'); row('Infield velo', tv('inf'), 'hi'); row('Outfield velo', tv('of'), 'hi'); row('Pop time', tv('pop'), 'lo'); row('Measured', T.map((t) => { const ds = ['FB', 'EV', 's60', 'inf', 'of', 'pop'].map((k) => t[k] && t[k][1]).filter(Boolean).sort(); return ds.length ? mdy(ds[ds.length - 1]) : null; })); }
    tb.append(body); const w = HB.el('div', 'hb-cmpw'); w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', 'Comparison table'); w.append(tb); el.append(w);
    const a = HB.el('div', 'hb-chips'); a.style.marginTop = '14px'; const cl = HB.el('button', 'hb-btn', 'Clear all'); cl.type = 'button'; cl.addEventListener('click', () => { sel = []; keep(); tray(); dash.draw('compare'); }); a.append(cl); el.append(a, HB.el('p', 'hb-note', '★ = best of the group. A dash means nothing on file.'));
  });
})();
