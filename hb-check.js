// ---------- Commitment check: a reminder on top, and a one-at-a-time run-through ----------
(function () {
  const HB = window.HB;
  const DAY = 864e5, WEEK = 7, MONTH = 30;
  const FULL = '2026-12-22T23:00:00Z'; // every Great Lakes freshman was searched that day
  const HI = 105; // Impact line for being on the check list
  let queue = null, pos = 0, done = 0, found = 0, later = false, form = false;

  // who is on the list, when he was last checked, and whether he's due.
  // Pipeline and top-priority players: every 7 days. Everyone else at Impact 105+: every 30.
  HB.checkList = () => {
    const d = dash.data('players'), sc = HB.sc(), bd = dash.data('board'); if (d.status !== 'ok' || !sc || bd.status !== 'ok') return null;
    const bm = HB.board(), now = Date.now();
    return d.data.map((r) => {
      const s = sc.get(String(r.id)), b = bm.get(String(r.id)) || {}; if (!s || s.status !== 'Available') return null;
      const staged = !!b.stage && b.stage !== 'Passed'; if (!staged && (s.impact === null || s.impact < HI)) return null;
      const c = HB.obj(b.chk); const last = [c && c.at, r.gid ? FULL : null].filter(Boolean).sort().pop() || null;
      const first = staged || s.quad === 'Top priority', every = first ? WEEK : MONTH;
      return { r, s, first, staged, last, by: c && c.at === last ? c.by : null, due: !last || now - new Date(last).getTime() >= every * DAY, next: last ? new Date(last).getTime() + every * DAY : now };
    }).filter(Boolean).sort((a, b) => (b.staged - a.staged) || (b.first - a.first) || ((b.s.impact ?? 0) - (a.s.impact ?? 0)));
  };
  const start = () => { queue = (HB.checkList() || []).filter((x) => x.due).map((x) => String(x.r.id)); pos = 0; done = 0; found = 0; form = false; HB.show('check'); scrollTo(0, 0); paint(); bar(); };
  HB.startCheck = start;

  const btn = (cls, txt, fn) => { const b = HB.el('button', cls, txt); b.type = 'button'; b.addEventListener('click', () => fn(b)); return b; };
  const link = (txt, href) => { const a = document.createElement('a'); a.className = 'hb-btn ck-link'; a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = txt; return a; };
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  function bar() {
    const el = document.getElementById('ck-bar'); if (!el) return; const L = HB.checkList(); const sec = document.getElementById('check');
    const due = L ? L.filter((x) => x.due) : []; const show = due.length > 0 && !later && sec && sec.hidden;
    const key = show + '|' + due.length; if (el.dataset.k === key) return; el.dataset.k = key;
    el.hidden = !show; el.replaceChildren(); if (!show) return;
    const top = due.filter((x) => x.first).length; const t = HB.el('div', 'tx');
    t.append(HB.el('b', '', `${pl(due.length, 'player')} due for a commitment check`), HB.el('small', '', top ? `${top} of them top priority or on the pipeline` : 'None are top priority. Do a few when you have time.'));
    el.append(t, btn('hb-btn red', 'Check now', start), btn('hb-btn ghost', 'Not now', () => { later = true; bar(); }));
  }

  function finish(el) {
    const L = HB.checkList() || []; const left = L.filter((x) => x.due).length;
    const c = HB.el('div', 'hb-card'); c.append(HB.el('h3', '', left ? 'Good stopping point' : 'All caught up'));
    if (done) c.append(HB.el('p', 'ck-sum', `You checked ${pl(done, 'player')} and marked ${found} committed.`));
    if (left) c.append(HB.el('p', 'hb-note', `${pl(left, 'player')} still due, including any you skipped.`), btn('hb-btn red', 'Keep going', start));
    else if (L.length) { const n = L.reduce((a, x) => Math.min(a, x.next), Infinity); c.append(HB.el('p', 'hb-note', `Next check is due ${HB.fmtD(n)}. You’ll see a reminder at the top.`)); }
    c.append(btn('hb-btn ghost', 'Back to Today', () => HB.show('today'))); el.append(c);
  }

  function paint() {
    const el = document.getElementById('ck-body'); if (!el || !queue) return; el.replaceChildren();
    if (pos >= queue.length) { finish(el); return; }
    const id = queue[pos], r = HB.byId() && HB.byId().get(id), s = r && HB.row(r); if (!r || !s) { pos++; paint(); return; }
    const x = (HB.checkList() || []).find((q) => String(q.r.id) === id);
    const c = HB.el('div', 'hb-card ck-card');
    c.append(HB.el('div', 'ck-count', `${pos + 1} of ${queue.length}`));
    c.append(HB.prow(r, [r.hs, r.home].filter(Boolean).join(', ') || null, HB.pair(s)));
    c.append(HB.el('p', 'hb-note', x && x.last ? `Last checked ${HB.fmtD(x.last)}${x.by ? ' by ' + x.by : ''}` : 'No check on record yet'));
    const q = encodeURIComponent(`"${r.name}" "${r.juco}" baseball committed`); const lk = HB.el('div', 'ck-row');
    if (/^https:\/\//.test(r.pbr || '')) lk.append(link('Open his PBR page ↗', r.pbr)); lk.append(link('Google him ↗', 'https://www.google.com/search?q=' + q)); c.append(lk);
    const move = () => { done++; pos++; form = false; paint(); scrollTo(0, 0); };
    const msg = HB.el('p', 'ck-msg'); msg.setAttribute('role', 'status');
    const act = HB.el('div', 'ck-row');
    if (!form) {
      act.append(btn('hb-btn red', 'Still available', (b) => HB.tap(b, async () => { const at = new Date().toISOString(); if (await HB.setBoard(id, { chk: { at, by: await HB.who() } })) move(); else msg.textContent = 'That wasn’t saved. Try again.'; })),
        btn('hb-btn', 'He committed', () => { form = true; paint(); const f = document.getElementById('ck-school'); if (f) f.focus(); }),
        btn('hb-btn ghost', 'Skip', () => { pos++; paint(); }));
      c.append(act);
    } else {
      const f = HB.el('form', 'ck-form'); const sc = document.createElement('input'); sc.id = 'ck-school'; sc.className = 'hb-in'; sc.placeholder = 'Four-year school'; sc.required = true; sc.maxLength = 60; sc.setAttribute('aria-label', 'Four-year school');
      const lv = document.createElement('select'); lv.className = 'dash-select'; lv.setAttribute('aria-label', 'Level'); ['D1', 'D2', 'NAIA', 'D3'].forEach((v) => lv.append(new Option(v, v)));
      const go = HB.el('button', 'hb-btn red', 'Save commitment'); go.type = 'submit';
      f.append(sc, lv, go, btn('hb-btn ghost', 'Back', () => { form = false; paint(); }));
      f.addEventListener('submit', async (e) => { e.preventDefault(); const school = sc.value.trim(); if (!school) return; go.disabled = true; const at = new Date().toISOString(), by = await HB.who(); const ok = await HB.setBoard(id, { noCmt: false, cmt: { school, lv: lv.value, at }, chk: { at, by } }); go.disabled = false; if (ok) { found++; move(); } else msg.textContent = 'That wasn’t saved. Try again.'; });
      c.append(f);
    }
    c.append(msg); el.append(c);
  }

  dash.onData(() => { bar(); if (document.getElementById('check') && !document.getElementById('check').hidden && !queue && HB.checkList()) start(); });
  const show0 = HB.show; HB.show = (id) => { show0(id); if (id === 'check') { HB.prev = 'check'; if (queue) paint(); else if (HB.checkList()) { start(); return; } } else if (id !== 'player') queue = null; bar(); };
  document.querySelectorAll('[data-startcheck]').forEach((b) => b.addEventListener('click', start));
  dash.draw('ckLine', (el) => { const L = HB.checkList(); if (!L) { el.textContent = ''; return; } const due = L.filter((x) => x.due).length; const n = L.reduce((a, x) => Math.min(a, x.next), Infinity); el.textContent = due ? `${due} of ${L.length} players on the check list are due.` : `All ${L.length} players on the check list are up to date. Next one due ${HB.fmtD(n)}.`; });
})();
