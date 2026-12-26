// ---------- Today ----------
(function () {
  const HB = window.HB;
  const n = HB.num;
  const stat = (field) => (el) => { const d = dash.data('hbStats'); el.classList.remove('dash-skeleton'); if (d.status !== 'ok' || !d.data || !d.data[0]) { el.textContent = '—'; return; } el.textContent = d3.format(',')(d.data[0][field]); };
  dash.draw('kTop', stat('top')); dash.draw('kPipe', stat('pipe')); dash.draw('kCold', stat('cold')); dash.draw('kOpen', stat('open'));

  const prow = (r, sub, right, cls) => {
    const row = HB.el('button', 'hb-prow' + (cls ? ' ' + cls : '')); row.type = 'button'; row.addEventListener('click', () => HB.open(r.id));
    row.append(HB.logo(r, 30)); const m = HB.el('div', 'tx'); const nb = HB.el('b'); nb.append(HB.el('span', 'hb-pos', r.pos || r.role || '—'), document.createTextNode(r.name)); m.append(nb, HB.el('small', '', [r.juco, sub].filter(Boolean).join(' · ')));
    row.append(m); if (right !== undefined && right !== null) row.append(right instanceof Node ? right : HB.el('span', 'r', right));
    return row;
  };
  HB.prow = prow;
  HB.pair = (s) => { const w = HB.el('span', 'hb-pair'); if (!s) { w.textContent = '—'; return w; } const a = HB.el('span', 'i'); a.append(HB.el('b', '', s.impact === null ? '—' : String(s.impact)), HB.el('small', '', 'Impact')); const b = HB.el('span', 'g'); b.append(HB.el('b', '', String(s.get)), HB.el('small', '', 'Gettable')); w.append(a, b); return w; };

  // who to call next: top-priority players nobody has started on, best score first, leaning to open spots, two per position at most
  const SK = 'jh-skip'; const skips = () => { try { const o = JSON.parse(localStorage.getItem(SK)) || {}; const c = Date.now() - 7 * 864e5; Object.keys(o).forEach((k) => { if (o[k] < c) delete o[k]; }); return o; } catch (e) { return {}; } };
  // a two-way player whose bat drives his Impact counts at his field position
  const spot = (r) => { const p = HB.pb(r); if (!['RHP', 'LHP', 'P?'].includes(p) || n(r.fitH) === null || (n(r.fitP) !== null && r.fitP >= r.fitH)) return p; const t = String(r.pos || '').toUpperCase(); return /1B/.test(t) ? '1B' : /OF|LF|CF|RF/.test(t) ? 'OF' : /INF|IF|SS|2B|3B|UT/.test(t) ? 'IF' : /(^|[^A-Z])C([^A-Z]|$)/.test(t) ? 'C' : p; };
  HB.spot = spot;
  const why = (r, s, nd) => {
    const p = spot(r), pit = ['RHP', 'LHP', 'P?'].includes(p); const B = HB.obj(r.bat), P = HB.obj(r.pit); const bits = [];
    if (pit && n(r.KBB) !== null && r.KBB >= 15) bits.push(`Misses bats (${Math.round(r.KBB)}% K-BB${P && P.SO ? ', ' + P.SO + ' K in ' + P.IP + ' IP' : ''})`); else if (pit && P) bits.push(`${P.ERA} ERA in ${P.IP} IP`);
    else if (B) bits.push(`Hit ${HB.s3(B.BA)}/${HB.s3(B.OBP)}/${HB.s3(B.SLG)}${B.HR >= 5 ? ' with ' + B.HR + ' HR' : B.SB >= 15 ? ' with ' + B.SB + ' SB' : ''}`);
    if (s.miles !== null) bits.push(`${s.miles} miles away`); const o = nd[p]; if (o && o.open > 0) bits.push(`${o.open} open ${p} spot${o.open === 1 ? '' : 's'}`); return bits.join('. ') + '.';
  };
  HB.nextCalls = (k) => {
    const d = dash.data('players'), sc = HB.sc(); if (d.status !== 'ok' || !sc) return null; const bm = HB.board(), nd = HB.needs(), ct = HB.contacts(), sk = skips();
    const L = d.data.map((r) => [r, sc.get(String(r.id))]).filter(([r, s]) => { if (!s || s.quad !== 'Top priority' || !s.full || sk[r.id]) return false; const b = bm.get(String(r.id)) || {}; return (!b.stage || b.stage === 'Identified') && !b.ni && !HB.obj(b.next) && !ct.has(String(r.id)); })
      .map(([r, s]) => [r, s, ((bm.get(String(r.id)) || {}).stage ? 1000 : 0) + s.impact + s.get / 2 + 4 * Math.min(3, (nd[spot(r)] || {}).open || 0)]).sort((a, b) => b[2] - a[2]);
    const out = [], per = {}; L.forEach((x) => { const p = spot(x[0]); if (out.length < k && (per[p] || 0) < 2) { per[p] = (per[p] || 0) + 1; out.push(x); } }); return out.map(([r, s]) => [r, s, why(r, s, nd)]);
  };
  dash.draw('todayDo', (el) => {
    const ix = HB.byId(); if (!ix || !HB.sc()) { HB.loading(el, 'players'); return; }
    if (HB.memo(el, [HB.dd('players'), HB.dd('board'), HB.dd('contacts'), HB.dd('hb'), HB.dd('roster'), HB.dd('needs'), HB.dd('coaches'), HB._skv || 0])) return;
    el.replaceChildren();
    const today = new Date(); today.setHours(23, 59, 59);
    const steps = []; HB.board().forEach((b, id) => { const nx = HB.obj(b.next); if (nx && nx.at && !b.ni) { const r = ix.get(id); if (r) steps.push([r, nx]); } });
    steps.sort((a, b) => String(a[1].at).localeCompare(String(b[1].at)));
    const ct = HB.contacts();
    const cold = []; HB.board().forEach((b, id) => { if (b.stage && !['Committed', 'Passed'].includes(b.stage) && !b.ni) { const r = ix.get(id); if (!r) return; const c = (ct.get(id) || [])[0]; const d = HB.ago(HB.touch(b, c && c.at)); if (d === null || d >= HB.COLD) cold.push([r, b, d]); } });
    cold.sort((a, b) => (b[2] ?? 999) - (a[2] ?? 999));
    if (steps.length || cold.length) el.append(HB.el('div', 'hb-sub', 'Follow up today'));
    steps.slice(0, 8).forEach(([r, nx]) => { const due = new Date(nx.at + 'T12:00:00'); const late = due < today; el.append(prow(r, nx.what || 'Follow up', (late ? 'Overdue · ' : 'Due ') + HB.fmtD(due), late ? 'late' : '')); });
    cold.slice(0, 8).forEach(([r, b, d]) => el.append(prow(r, (HB.SAY[b.stage] || b.stage) + ' · nobody has reached him lately', d === null ? 'No contact' : d + ' days', 'late')));
    const N = HB.nextCalls(5); if (!N) return;
    el.append(HB.el('div', 'hb-sub', N.length > 1 ? `Your next ${N.length} calls` : 'Your next call'));
    if (!N.length) { el.append(HB.el('p', 'hb-note', 'You’ve started on or skipped every best fit this week. Find more under Find players.')); return; }
    const cs = dash.data('coaches');
    N.forEach(([r, s, txt]) => {
      const c = HB.el('div', 'hb-call'); c.append(prow(r, null, HB.pair(s)), HB.el('p', 'y', txt));
      const C = cs.status === 'ok' ? cs.data.find((x) => x.team === r.team && x.phone) : null; const a = HB.el('div', 'hb-chips');
      const go = HB.el('button', 'hb-chip on', 'Log a call'); go.type = 'button'; go.addEventListener('click', () => HB.log(r.id, 'Call'));
      const no = HB.el('button', 'hb-chip', 'Not this week'); no.type = 'button'; no.addEventListener('click', () => { const o = skips(); o[r.id] = Date.now(); try { localStorage.setItem(SK, JSON.stringify(o)); } catch (e) { /* ignore */ } HB._skv = (HB._skv || 0) + 1; dash.draw('todayDo'); });
      a.append(go, HB.star(String(r.id)), no); if (C) { const t = document.createElement('a'); t.className = 'hb-lbtn'; t.href = 'tel:' + String(C.phone).replace(/[^0-9+]/g, ''); t.textContent = 'Call his coach, ' + C.name; a.append(t); }
      c.append(a); el.append(c);
    });
  });

  HB.needs = () => {
    const rs = dash.data('roster'), nd = dash.data('needs');
    const out = { 'P?': { pos: 'P?', target: 0, ret: 0, pinned: 0, pipe: 0, top: 0, open: 0 } }; HB.POS.forEach((p) => { out[p] = { pos: p, target: HB.PLAN[p], ret: 0, pinned: 0, pipe: 0, top: 0 }; });
    if (nd.status === 'ok') nd.data.forEach((r) => { if (out[r.id] && n(r.target) !== null) out[r.id].target = +r.target; });
    if (rs.status === 'ok') rs.data.forEach((r) => { if (r.returning === 'Yes' && out[r.posB]) out[r.posB].ret += 1; });
    const ix = HB.byId(), sc = HB.sc();
    HB.board().forEach((b, id) => { if (b.pin && out[b.pin]) out[b.pin].pinned += 1; const r = ix && ix.get(id); if (r && b.stage && !['Committed', 'Passed'].includes(b.stage) && !b.ni) { const p = HB.pb(r); if (out[p]) out[p].pipe += 1; } });
    if (ix && sc) ix.forEach((r) => { const s = sc.get(String(r.id)); if (s && s.quad === 'Top priority' && s.full) { const p = HB.pb(r); if (out[p]) out[p].top += 1; } });
    HB.POS.forEach((p) => { const o = out[p]; o.open = Math.max(0, o.target - o.ret - o.pinned); });
    return out;
  };
  // pitchers whose throwing hand isn't on file are counted apart, never as right-handers
  HB.handNote = (el, nd) => { const u = nd['P?']; if (u && (u.top || u.pipe)) el.append(HB.el('p', 'hb-note', `Not counted above: ${u.top} best-fit pitcher${u.top === 1 ? '' : 's'}${u.pipe ? ` and ${u.pipe} on our list` : ''} with no throwing hand on file.`)); };
  dash.draw('todayNeeds', (el) => {
    if (dash.data('roster').status === 'loading' || !HB.sc()) { HB.loading(el, 'roster'); return; }
    el.replaceChildren(); const nd = HB.needs();
    HB.POS.forEach((p) => {
      const o = nd[p]; const row = HB.el('div', 'hb-need' + (o.open > 0 && o.pipe < o.open ? ' short' : ''));
      row.append(HB.el('b', 'pos', p));
      const bar = HB.el('div', 'bar'); const mx = Math.max(1, o.open, o.pipe);
      const a = HB.el('i', 'open'); a.style.width = (100 * o.open / mx) + '%'; const b = HB.el('i', 'pipe'); b.style.width = (100 * Math.min(o.pipe, mx) / mx) + '%'; bar.append(a, b); row.append(bar);
      row.append(HB.el('span', 'v', o.open ? `${o.open} open · ${o.pipe} on our list · ${o.top} best fits out there` : `Full · ${o.top} best fits out there`));
      el.append(row);
    });
    HB.handNote(el, nd);
  });

  dash.draw('todayFeed', (el) => {
    const ix = HB.byId(); if (!ix) { HB.loading(el, 'players'); return; }
    el.replaceChildren(); const ev = [];
    HB.board().forEach((b, id) => HB.arr(b.moves).forEach((m) => ev.push({ at: m.at, pid: id, what: m.s ? 'Now: ' + (HB.SAY[m.s] || m.s) : 'Taken off our list', by: m.by || b.by })));
    HB.contacts().forEach((cs) => cs.forEach((c) => ev.push({ at: c.at, pid: c.pid, what: c.kind + (c.note ? ': ' + c.note : ''), by: c.by })));
    const nt = dash.data('notes'); if (nt.status === 'ok') nt.data.forEach((x) => ev.push({ at: x.at, pid: x.pid, what: 'Note: ' + String(x.text).slice(0, 80), by: x.by }));
    ev.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!ev.length) { el.append(HB.el('p', 'hb-note', 'No staff activity yet. Saves, calls and notes show up here.')); return; }
    ev.slice(0, 12).forEach((e) => { const r = ix.get(String(e.pid)); if (r) el.append(prow(r, e.what, HB.fmtD(e.at) + (e.by ? ' · ' + e.by : ''))); });
  });
})();
