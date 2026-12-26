// ---------- Four-year schools, evals, commitments, road mode, coaches, back-test ----------
(function () {
  const HB = window.HB;
  const n = HB.num;
  const LV = ['D1', 'D2', 'NAIA', 'D3']; const LVC = { D1: '#8fb4ea', D2: '#c9d3e2', NAIA: '#e3264f', D3: '#5c7598' };
  const RIVAL = (f) => f && f.id !== 'cleary' && (f.div === 'NAIA' || f.div === 'D2') && ['MI', 'OH', 'IN'].includes(f.state);
  HB.openFour = (id) => { dash.setParams({ fsch: String(id), pid: '' }); HB.show('fouryears'); HB.top(); };
  const gx = () => { const d = dash.data('glxfer'); if (d.status !== 'ok') return null; const c = HB._c.gx; if (c && c.d === d.data) return c.m; const byF = new Map(), byJ = new Map(); d.data.forEach((r) => { (byF.get(r.f) || byF.set(r.f, []).get(r.f)).push(r); (byJ.get(r.j) || byJ.set(r.j, []).get(r.j)).push(r); }); const m = { byF, byJ, rows: d.data }; HB._c.gx = { d: d.data, m }; return m; };
  HB.gx = gx;

  // ---------- four-year list ----------
  dash.draw('fourList', (el) => {
    const g = gx(), fm = HB.four(); if (!g || !fm) { HB.loading(el, 'four'); return; }
    const f = HB.p(); if (HB.memo(el, [g, fm, HB.dd('fourlogos'), f.flv, f.fst2, el.clientWidth])) return;
    el.replaceChildren();
    let L = [...fm.values()].filter((s) => (f.flv === 'all' || s.div === f.flv) && (f.fst2 === 'all' || s.state === f.fst2)).map((s) => { const rs = g.byF.get(s.id) || []; return [s, rs.length, rs.filter((r) => +r.yr >= HB.RIVYR).length]; });
    L.sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name));
    const grid = HB.el('div', 'hb-pgrid');
    L.forEach(([s, k, k3]) => {
      const c = HB.el('button', 'hb-pcard'); c.type = 'button'; c.style.setProperty('--c1', s.c1 || '#0d3466'); c.addEventListener('click', () => HB.openFour(s.id));
      const hd = HB.el('div', 'hd'); hd.append(HB.tlogo(s, 44)); const nm = HB.el('div', 'nm'); nm.append(HB.el('b', '', s.name + (s.id === 'cleary' ? ' ★' : '')), HB.el('small', '', [s.div, s.conf, s.state].filter(Boolean).join(' · '))); hd.append(nm, HB.el('span', 'grade', String(k))); c.append(hd);
      const st = HB.el('div', 'st'); const kv = (lab, v, hot) => { const d = HB.el('div', hot ? 'hot' : ''); d.append(HB.el('b', '', v), HB.el('small', '', lab)); st.append(d); };
      kv('JUCO adds', String(k)); kv('Since ' + HB.RIVYR, String(k3), k3 >= 3); kv('JUCOs used', String(new Set((g.byF.get(s.id) || []).map((r) => r.j)).size)); c.append(st);
      if (RIVAL(s)) c.append(HB.el('div', 'flag', 'Cleary rival'));
      grid.append(c);
    });
    el.append(grid);
    if (!L.length) el.append(HB.el('div', 'hb-empty', 'No schools match.'));
  });

  // ---------- four-year page ----------
  dash.draw('fourPage', (el) => {
    const f = HB.p(); el.replaceChildren(); if (!f.fsch) return;
    const g = gx(), fm = HB.four(), tm = HB.teams(); if (!g || !fm || !tm) { HB.loading(el, 'glxfer'); return; }
    const s = fm.get(String(f.fsch)); if (!s) { el.append(HB.el('div', 'hb-empty', 'That school isn’t in the data.')); return; }
    const back = HB.el('button', 'hb-btn ghost', '← All four-year schools'); back.type = 'button'; back.addEventListener('click', () => dash.setParams({ fsch: '' })); el.append(back);
    const rows = (g.byF.get(s.id) || []).slice().sort((a, b) => b.yr - a.yr || String(a.n).localeCompare(String(b.n)));
    const hero = HB.el('div', 'hb-phero prog'); hero.style.setProperty('--c1', s.c1 || '#0d3466'); hero.append(HB.tlogo(s, 84));
    const mid = HB.el('div', 'mid'); mid.append(HB.el('div', 'hb-kick', [s.div, s.conf, s.state].filter(Boolean).join(' · ')), HB.el('h2', 'hb-pname', s.name), HB.el('div', 'hb-pmeta', [s.mascot, RIVAL(s) ? 'Competes with Cleary for the same JUCO players' : null].filter(Boolean).join(' · ')));
    hero.append(mid);
    const gb = HB.el('div', 'hb-gradebox'); gb.append(HB.el('b', '', String(rows.length)), HB.el('small', '', 'JUCO ADDS 2017–2027')); hero.append(gb); el.append(hero);
    if (!rows.length) { el.append(HB.el('p', 'hb-note', 'No Great Lakes JUCO transfers found on its rosters.')); return; }
    // by year
    const yc = HB.el('div', 'hb-card'); yc.append(HB.el('h3', '', 'What it brings in, year by year'));
    const years = []; for (let y = 2027; y >= 2017; y--) years.push(y);
    years.forEach((y) => {
      const ys = rows.filter((r) => +r.yr === y); const row = HB.el('div', 'hb-yr');
      row.append(HB.el('b', 'y', String(y)), HB.el('span', 'k', String(ys.length)));
      const lg = HB.el('div', 'lg'); d3.rollups(ys, (v) => v.length, (r) => r.j).sort((a, b) => b[1] - a[1]).forEach(([j, k]) => { const t = tm.get(j); const ch = HB.el('button', 'hb-jchip'); ch.type = 'button'; ch.title = (t ? t.name : j) + ': ' + k; ch.addEventListener('click', () => HB.openProg(j)); ch.append(HB.tlogo(t || { short: j }, 22)); if (k > 1) ch.append(HB.el('small', '', '×' + k)); lg.append(ch); });
      if (!ys.length) lg.append(HB.el('small', 'hb-note', 'none found'));
      row.append(lg); yc.append(row);
    });
    el.append(yc);
    // sources ranked
    const sc = HB.el('div', 'hb-card'); sc.append(HB.el('h3', '', 'Where it gets JUCO players'));
    const g2 = HB.el('div', 'hb-dest');
    d3.rollups(rows, (v) => [v.length, d3.max(v, (r) => +r.yr)], (r) => r.j).sort((a, b) => b[1][0] - a[1][0]).forEach(([j, [k, last]]) => { const t = tm.get(j); const c = HB.el('button', 'd'); c.type = 'button'; c.addEventListener('click', () => HB.openProg(j)); c.append(HB.tlogo(t || { short: j }, 30), HB.el('span', '', t ? t.name : j), HB.el('small', '', 'last ' + last), HB.el('b', '', String(k))); g2.append(c); });
    sc.append(g2); el.append(sc);
    // players + how they did
    const oc = dash.data('outcomes'); const om = new Map(); if (oc.status === 'ok') oc.data.forEach((o) => { if (o.f === s.id) om.set(String(o.n).toLowerCase(), o); });
    const pc = HB.el('div', 'hb-card'); pc.append(HB.el('h3', '', `Every JUCO add (${rows.length})`));
    const hd = HB.el('div', 'hb-xrow h'); ['Year', 'Player', 'From', 'How he did there'].forEach((x) => hd.append(HB.el('span', '', x))); pc.append(hd);
    rows.forEach((r) => {
      const t = tm.get(r.j); const o = om.get(String(r.n).toLowerCase()); const row = HB.el('div', 'hb-xrow');
      const from = HB.el('span', 'from'); from.append(HB.tlogo(t || { short: r.j }, 22), document.createTextNode(' ' + (t ? t.short || t.name : r.j)));
      let how = '—';
      if (o) how = o.k === 'h' ? (o.fpa ? `${o.fpa} PA · OPS+ ${Math.round(o.fopsp)}${o.reg ? ' · regular' : ''}` : 'no four-year line') : (o.fip ? `${o.fip} IP · ERA+ ${Math.round(o.ferap)}${o.reg ? ' · regular' : ''}` : 'no four-year line');
      row.append(HB.el('span', 'y', String(r.yr)), HB.el('b', '', r.n), from, HB.el('span', 'how' + (o && ((o.k === 'h' && o.fopsp >= 100) || (o.k === 'p' && o.ferap >= 100)) ? ' up' : ''), how));
      pc.append(row);
    });
    pc.append(HB.el('p', 'hb-src', 'From the Previous School field on its rosters, 2017–2027, plus The Baseball Cube (Great Lakes JUCO Stats). Year = his first season on the roster. OPS+/ERA+: 100 = conference average.'));
    el.append(pc);
  });

  // ---------- evals ----------
  const EV = [['hit', 'Hit'], ['pow', 'Power'], ['run', 'Run'], ['arm', 'Arm'], ['fld', 'Field'], ['fb', 'FB'], ['brk', 'Breaking'], ['chg', 'Change'], ['cmd', 'Command'], ['mk', 'Makeup'], ['ovr', 'Overall']];
  dash.draw('pEval', (el) => {
    el.replaceChildren(); const id = HB.p().pid; if (!id) return;
    const d = dash.data('evals'); if (d.status !== 'ok') { el.append(HB.el('p', 'hb-note', d.status === 'loading' ? 'Loading…' : 'Evaluations didn’t load.')); return; }
    const L = d.data.filter((e) => String(e.pid) === String(id)).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!L.length) { el.append(HB.el('p', 'hb-note', 'No in-person evaluations yet. Grade him here after you see him.')); return; }
    const avg = HB.el('div', 'hb-evavg');
    EV.forEach(([k, lab]) => { const v = L.map((e) => n(e[k])).filter((x) => x !== null); if (!v.length) return; const m = Math.round(d3.mean(v) / 5) * 5; const c = HB.el('div', 'c' + (k === 'ovr' ? ' ovr' : '')); c.append(HB.el('small', '', lab), HB.el('b', '', String(m))); if (v.length > 1) c.append(HB.el('span', '', v.length + ' looks')); avg.append(c); });
    el.append(avg);
    L.slice(0, 10).forEach((e) => { const row = HB.el('div', 'hb-log'); row.append(HB.el('span', 'd', HB.fmtD(e.at)), HB.el('b', '', 'OVR ' + (e.ovr || '—')), HB.el('span', 'x', [EV.filter(([k]) => k !== 'ovr' && e[k]).map(([k, lab]) => lab + ' ' + e[k]).join(' · '), e.note].filter(Boolean).join(' — ')), HB.el('small', '', e.by || 'Coach')); el.append(row); });
  });
  document.querySelectorAll('#ev-save').forEach((b) => b.addEventListener('click', async () => {
    const id = HB.p().pid; if (!id) return; const row = { pid: String(id), at: new Date().toISOString() }; let any = false;
    EV.forEach(([k]) => { const s = document.querySelector('#ev-' + k); if (s && s.value) { row[k] = +s.value; any = true; } });
    const nt = document.querySelector('#ev-note'); if (nt && nt.value.trim()) { row.note = nt.value.trim().slice(0, 400); any = true; }
    if (!any) return; b.disabled = true; row.by = await HB.who();
    const ok = await HB.add('data/team/evals', row); b.disabled = false;
    if (ok) { EV.forEach(([k]) => document.querySelectorAll('#ev-' + k).forEach((s) => { s.value = ''; })); document.querySelectorAll('#ev-note').forEach((x) => { x.value = ''; }); }
  }));

  // ---------- commitments ----------
  dash.draw('todayCmt', (el) => {
    const ix = HB.byId(), sc = HB.sc(); if (!ix || !sc) { HB.loading(el, 'players'); return; }
    el.replaceChildren(); const L = [];
    const bm = HB.board(); ix.forEach((r) => { const c = HB.cm(r, bm.get(String(r.id))); if (c) L.push([r, c.school + (c.lv ? ' (' + c.lv + ')' : ''), c.at, c.by]); });
    L.sort((a, b) => String(b[2] || '').localeCompare(String(a[2] || '')) || ((sc.get(String(b[0].id)) || {}).impact || 0) - ((sc.get(String(a[0].id)) || {}).impact || 0));
    const wk = L.filter((x) => x[2] && HB.ago(x[2]) <= 7).length;
    el.append(HB.el('p', 'hb-note', `${L.length} committed so far · ${wk} marked in the last 7 days. Found on four-year rosters and PBR, or marked from a player page.`));
    L.slice(0, HB._allCmt ? 500 : 12).forEach(([r, w, at]) => el.append(HB.prow(r, w, at ? HB.fmtD(at) : 'PBR')));
    if (L.length > 12) { const b = HB.el('button', 'hb-link', HB._allCmt ? 'Show fewer' : `See all ${L.length} →`); b.type = 'button'; b.addEventListener('click', () => { HB._allCmt = !HB._allCmt; dash.draw('todayCmt'); }); el.append(b); }
  });

  // ---------- road mode ----------
  HB._road = new Set(); // buttons already tapped this visit, so a redraw can't log the same thing twice
  dash.draw('roadPick', (sel) => {
    const tm = HB.teams(); const cur = HB.p().road || '';
    if (!tm) { sel.replaceChildren(new Option('Loading…', '')); return; }
    if (sel.options.length < 2) { sel.replaceChildren(new Option('Where are you today?', ''), ...[...tm.values()].sort((a, b) => a.name.localeCompare(b.name)).map((t) => new Option(t.name, t.id))); sel.onchange = () => dash.setParams({ road: sel.value }); }
    if (sel.value !== cur) sel.value = cur;
  });
  dash.draw('road', (el) => {
    const f = HB.p(); el.replaceChildren(); const d = dash.data('players'), sc = HB.sc(), tm = HB.teams();
    if (d.status !== 'ok' || !sc || !tm) { HB.loading(el, 'players'); return; }
    if (!f.road) { el.append(HB.el('p', 'hb-note', 'Pick the JUCO you’re at. You’ll get his targets with one-tap buttons to log what you saw.')); return; }
    const t = tm.get(f.road); const L = d.data.filter((r) => r.team === f.road).map((r) => [r, sc.get(String(r.id))]).filter(([, s]) => s).sort((a, b) => ({ 'Top priority': 0, 'Long shot': 1, 'Depth': 2, 'Pass': 3, 'Off': 4 }[a[1].quad] - { 'Top priority': 0, 'Long shot': 1, 'Depth': 2, 'Pass': 3, 'Off': 4 }[b[1].quad]) || (b[1].impact || 0) - (a[1].impact || 0));
    const hd = HB.el('div', 'hb-roadh'); hd.append(HB.tlogo(t, 48)); const x = HB.el('div'); x.append(HB.el('b', '', t ? t.name : f.road), HB.el('small', '', `${L.length} players on file · ${L.filter(([, s]) => s.quad === 'Top priority').length} top priority`)); hd.append(x); el.append(hd);
    const cs = dash.data('coaches'); if (cs.status === 'ok') { const C = cs.data.filter((c) => c.team === f.road); if (C.length) el.append(HB.el('p', 'hb-note', 'Coaches: ' + C.map((c) => c.name + (c.title ? ' (' + c.title + ')' : '') + (c.phone ? ' ' + c.phone : '')).join(' · '))); }
    L.forEach(([r, s]) => {
      const c = HB.el('div', 'hb-rcard'); const top = HB.el('button', 'top'); top.type = 'button'; top.addEventListener('click', () => HB.open(r.id));
      const nb = HB.el('div', 'tx'); const b = HB.el('b'); b.append(HB.el('span', 'hb-pos', r.pos || r.role || '—'), document.createTextNode((r.no ? '#' + r.no + ' ' : '') + r.name)); nb.append(b, HB.el('small', '', [r.bt, r.cls, s.quad].filter(Boolean).join(' · '))); top.append(nb, HB.pair(s)); c.append(top);
      const acts = HB.el('div', 'acts');
      [['Saw him play', 'Saw him play'], ['Talked to coach', 'Talked to his coach'], ['Talked to him', 'Call']].forEach(([lab, kind]) => { const btn = HB.el('button', 'hb-chip sm', lab); btn.type = 'button'; const dk = r.id + '|' + kind; if (HB._road.has(dk)) { btn.disabled = true; btn.textContent = lab + ' ✓'; } btn.addEventListener('click', async () => { if (btn.disabled) return; btn.disabled = true; HB._road.add(dk); const ok = await HB.add('data/team/contacts', { pid: String(r.id), kind, note: 'Logged on the road at ' + (t ? t.name : ''), at: new Date().toISOString(), by: await HB.who() }); btn.textContent = ok ? lab + ' ✓' : 'Not saved, tap to retry'; if (!ok) { HB._road.delete(dk); btn.disabled = false; } }); acts.append(btn); });
      const ev = HB.el('button', 'hb-chip sm on', 'Grade him'); ev.type = 'button'; ev.addEventListener('click', () => { HB.open(r.id); HB.pTab('work'); setTimeout(() => document.querySelectorAll('#p-eval').forEach((x) => x.scrollIntoView({ block: 'start' })), 150); }); acts.append(ev);
      acts.append(HB.star(String(r.id), 'sm')); c.append(acts); el.append(c);
    });
  });

  // ---------- coaches on the program page ----------
  dash.draw('progCoaches', (el) => {
    el.replaceChildren(); const id = HB.p().prog; if (!id) return; const d = dash.data('coaches');
    if (d.status !== 'ok') { el.append(HB.el('p', 'hb-note', d.status === 'loading' ? 'Loading…' : 'Coaches didn’t load.')); return; }
    const L = d.data.filter((c) => c.team === id);
    if (!L.length) el.append(HB.el('p', 'hb-note', 'No coaches on file yet. Add the staff below.'));
    L.forEach((c) => { const row = HB.el('div', 'hb-coach'); const a = HB.el('div'); a.append(HB.el('b', '', c.name), HB.el('small', '', c.title || '')); row.append(a); const b = HB.el('div', 'ct');
      if (c.email && /^[^@\s]+@[^@\s]+$/.test(c.email)) { const m = document.createElement('a'); m.href = 'mailto:' + c.email; m.textContent = c.email; b.append(m); }
      if (c.phone) { const p = document.createElement('a'); p.href = 'tel:' + String(c.phone).replace(/[^0-9+]/g, ''); p.textContent = c.phone; b.append(p); }
      row.append(b); el.append(row); });
  });
  document.querySelectorAll('#co-add').forEach((b) => b.addEventListener('click', async () => {
    const id = HB.p().prog; const v = (s) => { const e = document.querySelector(s); return e ? String(e.value || '').trim() : ''; }; const name = v('#co-name'); if (!id || !name) return;
    b.disabled = true; const ok = await HB.add('data/team/coaches', { team: id, name: name.slice(0, 60), title: v('#co-title').slice(0, 60), email: v('#co-email').slice(0, 80), phone: v('#co-phone').slice(0, 30), src: 'Staff entry', at: new Date().toISOString(), by: await HB.who() });
    b.disabled = false; if (ok) ['#co-name', '#co-title', '#co-email', '#co-phone'].forEach((s) => document.querySelectorAll(s).forEach((e) => { e.value = ''; }));
  }));
  dash.draw('progRivals', (el) => {
    el.replaceChildren(); const id = HB.p().prog; const g = gx(), fm = HB.four(); if (!id || !g || !fm) return;
    const rows = (g.byJ.get(id) || []).filter((r) => +r.yr >= HB.RIVYR);
    const R = d3.rollups(rows, (v) => v.length, (r) => r.f).map(([f, k]) => [fm.get(f), k]).filter(([s]) => s).sort((a, b) => b[1] - a[1]);
    if (!R.length) { el.append(HB.el('p', 'hb-note', `No four-year school in the five states has taken players from here since ${HB.RIVYR}.`)); return; }
    const g2 = HB.el('div', 'hb-dest');
    R.slice(0, 12).forEach(([s, k]) => { const c = HB.el('button', 'd' + (RIVAL(s) ? ' riv' : '') + (s.id === 'cleary' ? ' us' : '')); c.type = 'button'; c.addEventListener('click', () => HB.openFour(s.id)); c.append(HB.tlogo(s, 30), HB.el('span', '', s.short || s.name), HB.el('small', '', s.div + (RIVAL(s) ? ' · rival' : '')), HB.el('b', '', String(k))); g2.append(c); });
    el.append(g2);
  });

  // ---------- back-test ----------
  dash.draw('backtest', (el) => {
    const d = dash.data('backtest'); if (d.status !== 'ok') { HB.loading(el, 'backtest'); return; }
    el.replaceChildren(); d.data.forEach((r) => { const row = HB.el('div', 'hb-inv'); row.append(HB.el('b', '', r.label), HB.el('span', '', String(r.value))); el.append(row); });
  });
})();
