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
  HB.pair = (s) => { const w = HB.el('span', 'hb-pair'); if (!s) { w.textContent = '—'; return w; } const a = HB.el('span', 'i'); a.append(HB.el('b', '', s.impact === null ? '—' : String(s.impact)), HB.el('small', '', 'IMP')); const b = HB.el('span', 'g'); b.append(HB.el('b', '', String(s.get)), HB.el('small', '', 'GET')); w.append(a, b); return w; };

  dash.draw('todayDo', (el) => {
    const ix = HB.byId(); if (!ix) { HB.loading(el, 'players'); return; }
    if (HB.memo(el, [HB.dd('players'), HB.dd('board'), HB.dd('contacts')])) return;
    el.replaceChildren();
    const today = new Date(); today.setHours(23, 59, 59);
    const steps = []; HB.board().forEach((b, id) => { const nx = HB.obj(b.next); if (nx && nx.at && !b.ni) { const r = ix.get(id); if (r) steps.push([r, nx]); } });
    steps.sort((a, b) => String(a[1].at).localeCompare(String(b[1].at)));
    const ct = HB.contacts();
    const cold = []; HB.board().forEach((b, id) => { if (b.stage && !['Committed', 'Passed'].includes(b.stage) && !b.ni) { const r = ix.get(id); if (!r) return; const c = (ct.get(id) || [])[0]; const d = HB.ago(HB.touch(b, c && c.at)); if (d === null || d >= HB.COLD) cold.push([r, b, d]); } });
    cold.sort((a, b) => (b[2] ?? 999) - (a[2] ?? 999));
    if (!steps.length && !cold.length) { el.append(HB.el('p', 'hb-note', 'Nothing due. Open a player, set a stage and a next step, and it shows up here.')); return; }
    steps.slice(0, 8).forEach(([r, nx]) => { const due = new Date(nx.at + 'T12:00:00'); const late = due < today; el.append(prow(r, nx.what || 'Follow up', (late ? 'Overdue · ' : 'Due ') + HB.fmtD(due), late ? 'late' : '')); });
    cold.slice(0, 8).forEach(([r, b, d]) => el.append(prow(r, b.stage + ' · going cold', d === null ? 'No contact' : d + ' days', 'late')));
  });

  dash.draw('todayTop', (el) => {
    const d = dash.data('players'); const sc = HB.sc(); if (d.status !== 'ok' || !sc) { HB.loading(el, 'players'); return; }
    if (HB.memo(el, [d.data, HB.dd('hb'), HB.dd('board')])) return;
    el.replaceChildren(); const bm = HB.board();
    const L = d.data.map((r) => [r, sc.get(String(r.id))]).filter(([r, s]) => s && s.quad === 'Top priority' && s.full && !(bm.get(String(r.id)) || {}).stage)
      .sort((a, b) => (b[1].impact + b[1].get / 2) - (a[1].impact + a[1].get / 2));
    if (!L.length) { el.append(HB.el('p', 'hb-note', 'Every top-priority player is already on the pipeline.')); return; }
    L.slice(0, 10).forEach(([r, s]) => el.append(prow(r, s.miles !== null ? s.miles + ' mi' : null, HB.pair(s))));
    if (L.length > 10) { const b = HB.el('button', 'hb-link', `See all ${L.length} on the Board →`); b.type = 'button'; b.addEventListener('click', () => { dash.setParams({ quad: 'Top priority' }); HB.show('board'); }); el.append(b); }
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
  HB.handNote = (el, nd) => { const u = nd['P?']; if (u && (u.top || u.pipe)) el.append(HB.el('p', 'hb-note', `Not counted above: ${u.top} top-priority pitcher${u.top === 1 ? '' : 's'}${u.pipe ? ` and ${u.pipe} on the pipeline` : ''} with no throwing hand on file.`)); };
  dash.draw('todayNeeds', (el) => {
    if (dash.data('roster').status === 'loading' || !HB.sc()) { HB.loading(el, 'roster'); return; }
    el.replaceChildren(); const nd = HB.needs();
    HB.POS.forEach((p) => {
      const o = nd[p]; const row = HB.el('div', 'hb-need' + (o.open > 0 && o.pipe < o.open ? ' short' : ''));
      row.append(HB.el('b', 'pos', p));
      const bar = HB.el('div', 'bar'); const mx = Math.max(1, o.open, o.pipe);
      const a = HB.el('i', 'open'); a.style.width = (100 * o.open / mx) + '%'; const b = HB.el('i', 'pipe'); b.style.width = (100 * Math.min(o.pipe, mx) / mx) + '%'; bar.append(a, b); row.append(bar);
      row.append(HB.el('span', 'v', o.open ? `${o.open} open · ${o.pipe} on pipeline · ${o.top} top-priority available` : `Full · ${o.top} top-priority available`));
      el.append(row);
    });
    HB.handNote(el, nd);
  });

  dash.draw('todayFeed', (el) => {
    const ix = HB.byId(); if (!ix) { HB.loading(el, 'players'); return; }
    el.replaceChildren(); const ev = [];
    HB.board().forEach((b, id) => HB.arr(b.moves).forEach((m) => ev.push({ at: m.at, pid: id, what: m.s ? 'Moved to ' + m.s : 'Taken off the pipeline', by: m.by || b.by })));
    HB.contacts().forEach((cs) => cs.forEach((c) => ev.push({ at: c.at, pid: c.pid, what: c.kind + (c.note ? ': ' + c.note : ''), by: c.by })));
    const nt = dash.data('notes'); if (nt.status === 'ok') nt.data.forEach((x) => ev.push({ at: x.at, pid: x.pid, what: 'Note: ' + String(x.text).slice(0, 80), by: x.by }));
    ev.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!ev.length) { el.append(HB.el('p', 'hb-note', 'No staff activity yet. Stage moves, contacts and notes show up here.')); return; }
    ev.slice(0, 12).forEach((e) => { const r = ix.get(String(e.pid)); if (r) el.append(prow(r, e.what, HB.fmtD(e.at) + (e.by ? ' · ' + e.by : ''))); });
  });
})();
