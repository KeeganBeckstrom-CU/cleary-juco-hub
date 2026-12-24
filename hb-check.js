// ---------- Commitment review: Claude's weekly check finds them, a coach confirms them ----------
// The check runs in the cloud and makes finds.json, which a coach loads from the reminder bar or the footer:
// { made, batches: [{ id, at, ids }], missed: [ids], finds: [{ ids, name, juco, school, lv, date, src, note }] }
(function () {
  const HB = window.HB;
  const DAY = 864e5, LATE = 8, HI = 105, START = '2026-12-25T12:00:00Z'; // before any file, the reminder waits from here
  let skip = new Set(), done = { yes: 0, no: 0 }, later = false, key = '';

  HB.finds = () => { const d = dash.data('finds'); if (d.status !== 'ok') return null; const f = d.data; return f && !Array.isArray(f) && Array.isArray(f.finds) ? f : { none: true, finds: [], batches: [], missed: [] }; };
  // finds still waiting: he isn't marked committed, and nobody has already said this school is wrong for him
  const waiting = () => {
    const f = HB.finds(), ix = HB.byId(); if (!f || !ix || dash.data('board').status !== 'ok') return null; const bm = HB.board();
    return f.finds.map((x) => { const ids = HB.arr(x.ids).map(String).filter((i) => ix.has(i)); return ids.length && x.school ? Object.assign({}, x, { ids }) : null; }).filter(Boolean)
      .filter((x) => !x.ids.some((i) => { const b = bm.get(i) || {}; return HB.cm(ix.get(i), b) || HB.arr(b.fno).includes(x.school); }));
  };
  // available Impact 105+ or pipeline players the weekly list doesn't have (only known once all three groups are in the file)
  const missing = () => {
    const f = HB.finds(), d = dash.data('players'), sc = HB.sc(); if (!f || f.none || f.batches.length < 3 || d.status !== 'ok' || !sc) return []; const has = new Set(f.batches.flatMap((b) => HB.arr(b.ids).map(String))), bm = HB.board();
    return d.data.filter((r) => { const s = sc.get(String(r.id)), b = bm.get(String(r.id)) || {}; return s && s.status === 'Available' && ((b.stage && b.stage !== 'Passed') || (s.impact !== null && s.impact >= HI)) && !has.has(String(r.id)); });
  };
  const btn = (cls, txt, fn) => { const b = HB.el('button', cls, txt); b.type = 'button'; b.addEventListener('click', () => fn(b)); return b; };
  const loader = (txt) => { const l = HB.el('label', 'hb-btn red', txt); l.htmlFor = 'up'; return l; };
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const open = () => { skip = new Set(); done = { yes: 0, no: 0 }; HB.show('check'); scrollTo(0, 0); paint(); };

  function bar() {
    const el = document.getElementById('ck-bar'), sec = document.getElementById('check'); if (!el || !sec) return; const f = HB.finds(), W = waiting();
    const n = W ? W.length : 0, late = f && W && Date.now() - new Date(f.made || START).getTime() > LATE * DAY;
    const mode = !W || later || !sec.hidden ? '' : n ? 'review' : late ? 'late' : ''; const k = mode + n; if (el.dataset.k === k) return; el.dataset.k = k;
    el.hidden = !mode; el.replaceChildren(); if (!mode) return; const t = HB.el('div', 'tx');
    if (mode === 'review') { t.append(HB.el('b', '', `${pl(n, 'commitment')} to review`), HB.el('small', '', `Claude’s weekly check, ${HB.fmtD(f.made)}`)); el.append(t, btn('hb-btn red', 'Review', open)); }
    else { t.append(HB.el('b', '', 'Time to load this week’s commitment check'), HB.el('small', '', f.made ? `Last one is from ${HB.fmtD(f.made)}. Claude sends a new file every Friday.` : 'Claude sends a file named finds.json every Friday.')); const nt = HB.el('small'); nt.id = 'ck-note'; nt.setAttribute('role', 'status'); t.append(nt); el.append(t, loader('Load file')); }
    el.append(btn('hb-btn ghost', 'Not now', () => { later = true; bar(); }));
  }

  function card(x, i, n) {
    const r = HB.byId().get(x.ids[0]); const c = HB.el('div', 'hb-card ck-card');
    c.append(HB.el('div', 'ck-count', n > 1 ? `${i} of ${n}` : 'Last one'), HB.prow(r, [r.hs, r.home].filter(Boolean).join(', ') || null, HB.pair(HB.row(r))));
    const p = HB.el('p', 'ck-sum'); p.append('Committed to ', HB.el('b', '', x.school), x.date ? ` on ${HB.fmtD(x.date + 'T12:00:00')}` : ''); c.append(p);
    if (x.note) c.append(HB.el('p', 'hb-note', x.note));
    const lk = HB.el('div', 'ck-row'); const lv = document.createElement('select'); lv.className = 'dash-select'; lv.setAttribute('aria-label', 'Level'); [['', 'Level?'], ['D1', 'D1'], ['D2', 'D2'], ['NAIA', 'NAIA'], ['D3', 'D3']].forEach(([v, t]) => lv.append(new Option(t, v))); lv.value = ['D1', 'D2', 'NAIA', 'D3'].includes(x.lv) ? x.lv : '';
    if (/^https:\/\//.test(x.src || '')) { const a = document.createElement('a'); a.className = 'hb-btn ck-link'; a.href = x.src; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'See the source ↗'; lk.append(a); } lk.append(lv); c.append(lk);
    const msg = HB.el('p', 'ck-msg'); msg.setAttribute('role', 'status'); const act = HB.el('div', 'ck-row');
    const all = async (fn) => { for (const id of x.ids) if (!(await HB.setBoard(id, fn(HB.board().get(id) || {})))) return false; return true; };
    const run = (b, fn, k) => HB.tap(b, async () => { if (await all(fn)) { done[k]++; paint(); scrollTo(0, 0); } else msg.textContent = 'That wasn’t saved. Try again.'; });
    act.append(btn('hb-btn red', 'Confirm', (b) => { const at = new Date().toISOString(); run(b, () => ({ noCmt: false, cmt: { school: x.school, lv: lv.value, at, src: x.src || '' } }), 'yes'); }),
      btn('hb-btn', 'Wrong player', (b) => run(b, (o) => ({ fno: [...new Set([...HB.arr(o.fno), x.school])] }), 'no')),
      btn('hb-btn ghost', 'Later', () => { skip.add(x.ids[0]); paint(); }));
    c.append(act, msg); return c;
  }

  function paint() {
    const el = document.getElementById('ck-body'); if (!el) return; const f = HB.finds(), W = waiting(); if (!W) { HB.loading(el, 'finds'); return; }
    el.replaceChildren(); const Q = W.filter((x) => !skip.has(x.ids[0]));
    if (Q.length) el.append(card(Q[0], W.length - Q.length + 1, W.length));
    else {
      const c = HB.el('div', 'hb-card'); c.append(HB.el('h3', '', f.none ? 'No check loaded yet' : W.length ? 'Saved for later' : 'All caught up'));
      if (done.yes || done.no) c.append(HB.el('p', 'ck-sum', `${done.yes} confirmed, ${done.no} marked wrong player.`));
      if (W.length) c.append(HB.el('p', 'hb-note', `${pl(W.length, 'commitment')} still waiting for you.`)); if (f.none) c.append(HB.el('p', 'hb-note', 'Claude sends a file named finds.json every Friday. Load it here.'));
      const a = HB.el('div', 'ck-row'); if (f.none) a.append(loader('Load file')); a.append(btn('hb-btn', 'Back to Today', () => HB.show('today'))); c.append(a); el.append(c);
    }
    if (f.none) return; const ix = HB.byId(), c = HB.el('div', 'hb-card'); c.append(HB.el('h3', '', 'What was checked'));
    c.append(HB.el('p', 'hb-note', f.batches.map((b) => `${HB.arr(b.ids).length} players on ${HB.fmtD(b.at)}`).join(', ') + '.' + (f.batches.length < 3 ? ' The first full check of everyone comes with the next file.' : '')));
    const nm = (L) => L.map((r) => `${r.name} (${r.juco})`).join(', '); const ms = HB.arr(f.missed).map((i) => ix.get(String(i))).filter(Boolean); if (ms.length) c.append(HB.el('p', 'hb-note', `Couldn’t be checked this week: ${nm(ms)}.`));
    const M = missing(); if (M.length) { c.append(HB.el('p', 'hb-note', `Not on the weekly list yet: ${nm(M.slice(0, 12))}${M.length > 12 ? ` and ${M.length - 12} more` : ''}. Copy them and send them to Claude to add.`)); c.append(btn('hb-btn', 'Copy list', async (b) => { try { await navigator.clipboard.writeText('Add these players to the weekly commitment check:\n' + M.map((r) => [r.id, r.name, r.juco, r.pbr || ''].join(' | ')).join('\n')); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Couldn’t copy'; } })); }
    el.append(c);
  }

  dash.onData(() => { bar(); const s = document.getElementById('check'), f = dash.data('finds'); if (s && !s.hidden) { const k = f.status + (f.data && f.data.made) + dash.data('board').status + dash.data('players').status; if (k !== key) { key = k; paint(); } } });
  const show0 = HB.show; HB.show = (id) => { show0(id); if (id === 'check') { HB.prev = 'check'; paint(); } bar(); };
  document.querySelectorAll('[data-startcheck]').forEach((b) => b.addEventListener('click', open));
  dash.draw('ckLine', (el) => { const f = HB.finds(), W = waiting(); if (!W) { el.textContent = ''; return; } el.textContent = f.none ? 'No weekly check loaded yet.' : `Last check ${HB.fmtD(f.made)}: ${pl(f.finds.length, 'commitment')} found, ${W.length} to review.`; });
})();
