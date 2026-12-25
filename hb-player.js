// ---------- Player page ----------
(function () {
  const HB = window.HB;
  const n = HB.num; const f1 = d3.format('.1f');
  const cur = () => { const id = HB.p().pid; if (!id) return null; const ix = HB.byId(); return ix ? ix.get(String(id)) || null : null; };
  const side = (r) => { const w = HB.obj(r.why) || {}; if (w.h && w.p) return n(r.fit) === n(r.fitP) ? 'p' : 'h'; return w.h ? 'h' : (w.p ? 'p' : null); };
  const PROFILE = ['pHead', 'pGet', 'pWhy', 'pProj', 'pComps', 'pStats', 'pStage', 'pLog'];

  dash.draw('pHead', (el) => {
    const r = cur(); el.replaceChildren();
    if (!r) { if (HB.p().pid) HB.loading(el, 'players'); return; }
    const s = HB.row(r); const tm = HB.teams(); const t = r.team && tm ? tm.get(String(r.team)) : null;
    const hero = HB.el('div', 'hb-phero'); if (t) { hero.style.setProperty('--c1', t.c1 || '#0d3466'); }
    const lg = HB.logo(r, 76); if (t) { lg.classList.add('click'); lg.title = 'Open ' + r.juco; lg.addEventListener('click', () => HB.openProg(t.id)); } hero.append(lg);
    const mid = HB.el('div', 'mid');
    const kk = HB.el('div', 'hb-kick'); kk.append(HB.el('span', 'hb-pos', r.pos || r.role || '—'), document.createTextNode(' ' + (r.juco || '')));
    mid.append(kk, HB.el('h2', 'hb-pname', r.name));
    if (r.j27) { const mv = r.j27 !== r.juco; const n = HB.el('a', 'hb-j27' + (mv ? ' mv' : ''), mv ? 'Now at ' + r.j27 + ' (2026-27 roster) ↗' : 'Back for 2026-27 ↗'); if (/^https:\/\//.test(r.j27u || '')) { n.href = r.j27u; n.target = '_blank'; n.rel = 'noopener'; } mid.append(n); }
    const mjr = (HB.board().get(String(r.id)) || {}).major || r.major;
    const meta = [r.no ? '#' + r.no : null, r.bt ? 'B/T ' + r.bt : null, r.cls, r.home ? 'From ' + r.home : null, s && s.miles !== null ? s.miles + ' mi from Howell' + (s.from === 'high school' ? ' (by his high school)' : '') : null, r.hs ? (/\bHS$|High School$/i.test(r.hs) ? r.hs : r.hs + ' HS') : null, mjr ? 'Major: ' + mjr : null].filter(Boolean);
    mid.append(HB.el('div', 'hb-pmeta', meta.join(' · ')));
    const links = HB.el('div', 'hb-links');
    const lk = (href, txt, cls) => { if (!/^https:\/\//.test(href)) return; const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.className = 'hb-lbtn' + (cls ? ' ' + cls : ''); a.textContent = txt; links.append(a); };
    const q = (s) => encodeURIComponent(s);
    const nm = '"' + r.name + '"';
    links.append(HB.cmpBtn(r, 'hb-lbtn cmp'));
    lk('https://www.google.com/search?q=' + q(nm + ' ' + (r.j27 || r.juco || '') + ' baseball'), 'Google him ↗', 'g');
    if (r.xh) lk('https://x.com/' + q(r.xh), 'X @' + r.xh, 'on'); else lk('https://x.com/search?q=' + q(nm + ' baseball') + '&f=user', 'Find on X ↗');
    if (r.ig) lk('https://instagram.com/' + q(r.ig), 'Instagram @' + r.ig, 'on'); else lk('https://www.google.com/search?q=' + q('site:instagram.com ' + nm + ' baseball'), 'Find on Instagram ↗');
    lk('https://www.google.com/search?q=' + q(nm + ' ' + (r.juco || '') + ' site:hudl.com OR site:youtube.com'), 'Video ↗');
    if (r.pbr) lk(String(r.pbr), 'PBR profile ↗', 'on');
    mid.append(links);
    hero.append(mid);
    const sc = HB.el('div', 'hb-dials');
    const dial = (lab, v, lo, hi, col) => { const d = HB.el('div', 'hb-dial'); const S = 92, R = 38, C = 2 * Math.PI * R; const pct = v === null ? 0 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
      const svg = d3.create('svg').attr('viewBox', `0 0 ${S} ${S}`).attr('width', S).attr('height', S).attr('role', 'img').attr('aria-label', `${lab} ${v ?? 'not available'}`);
      svg.append('circle').attr('cx', S / 2).attr('cy', S / 2).attr('r', R).attr('fill', 'none').attr('stroke', 'rgba(255,255,255,.08)').attr('stroke-width', 7);
      svg.append('circle').attr('cx', S / 2).attr('cy', S / 2).attr('r', R).attr('fill', 'none').attr('stroke', col).attr('stroke-width', 7).attr('stroke-linecap', 'round').attr('stroke-dasharray', `${C * pct} ${C}`).attr('transform', `rotate(-90 ${S / 2} ${S / 2})`);
      svg.append('text').attr('x', S / 2).attr('y', S / 2 + 9).attr('text-anchor', 'middle').attr('class', 'hb-dialv').text(v === null ? '—' : v);
      d.append(svg.node(), HB.el('small', '', lab)); return d; };
    sc.append(dial('IMPACT', s ? s.impact : null, 80, 140, '#e3264f'), dial('GETTABLE', s ? s.get : null, 0, 100, '#c9d3e2'));
    hero.append(sc); el.append(hero);
    if (s) {
      const q = HB.el('div', 'hb-quadline'); q.append(HB.el('span', 'hb-qchip', s.status === 'Available' ? s.quad : s.status)); q.firstChild.style.setProperty('--q', HB.QUAD[s.status === 'Available' ? s.quad : 'Off']);
      const w = HB.obj(r.why) || {}; const sd = side(r); let txt = '';
      if (sd && w[sd]) { const ups = w[sd].filter((x) => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0].replace(/ \(.*\)/, '')); const dn = w[sd].filter((x) => x[1] <= -2).sort((a, b) => a[1] - b[1]).slice(0, 1).map((x) => x[0].replace(/ \(.*\)/, ''));
        txt = (ups.length ? `Impact is driven by ${HB.lc(ups.join(' and '))}` : 'Impact sits near the average NAIA transfer') + (dn.length ? `, held back by ${HB.lc(dn[0])}. ` : '. '); }
      const parts = [['land', s.gLand], ['distance', s.gDist], ['his JUCO’s placement', s.gProg], ['your relationship', s.gRel]].sort((a, b) => b[1] - a[1]);
      txt += s.status === 'Committed' ? 'He has committed, so he is off the board.' : `Gettable leans most on ${parts[0][0] === 'land' ? 'his chance to land below D1' : parts[0][0]}.`;
      if (r.sample && r.sample !== 'OK') txt += ' Small sample: treat the numbers loosely.';
      q.append(HB.el('span', 'tx', txt)); el.append(q);
    }
  });

  dash.draw('pGet', (el) => {
    const r = cur(); el.replaceChildren(); if (!r) return; const s = HB.row(r); if (!s) { HB.loading(el, 'hb'); return; }
    const rows = [['Closeness to Howell', s.gDist, 35, s.miles === null ? 'no location on file' : `${s.miles} mi from Howell (${s.from === 'JUCO' ? 'his JUCO' : s.from === 'high school' ? 'his high school' : 'his hometown'}); zero at ${HB.FAR}+ mi`],
      ['Chance he lands below D1', s.gLand, 30, n(r.land) === null ? 'no model estimate, counted as 50%' : `${s.status === 'Committed' ? 0 : r.land}% of past JUCO players with lines like his went D2, NAIA or D3`],
      ['His JUCO’s placement', s.gProg, 25, (s.below === null ? 'fewer than 5 transfers on file, counted as 50%' : `${s.below}% of his JUCO’s transfers went below D1`) + (s.cuFrom ? ` · Cleary has landed ${s.cuFrom} from here` : '')],
      ['Your relationship', s.gRel, 10, s.contacts ? `${s.contacts} contact${s.contacts === 1 ? '' : 's'} logged` : 'no contacts logged yet']];
    rows.forEach(([lab, v, mx, why]) => { const row = HB.el('div', 'hb-brk'); const l = HB.el('div', 'l'); l.append(HB.el('b', '', lab), HB.el('small', '', why)); const bar = HB.el('div', 'bar'); const i = HB.el('i'); i.style.width = (100 * v / mx) + '%'; bar.append(i); row.append(l, bar, HB.el('span', 'v', `${v} / ${mx}`)); el.append(row); });
    const adj = (lab, v, why, good) => { const row = HB.el('div', 'hb-brk'); const l = HB.el('div', 'l'); l.append(HB.el('b', '', lab), HB.el('small', '', why)); row.append(l, HB.el('span', ''), HB.el('span', 'v ' + (good ? 'up' : 'dn'), (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v))); el.append(row); };
    adj('Academic fit', s.gAcad || 0, s.acad ? `Major: ${(HB.board().get(String(r.id)) || {}).major || r.major} → ${s.acad}` : 'no major on file. Ask him, then add it under Work him.', (s.gAcad || 0) > 0);
    adj('Rival pressure', s.gRiv || 0, s.rivals ? `Took 2+ from his JUCO since ${HB.RIVYR}: ${s.rivals}` : 'no Cleary rival has worked his JUCO hard lately', !(s.gRiv < 0));
  });

  dash.draw('pWhy', (el) => {
    const r = cur(); el.replaceChildren(); if (!r) return;
    const w = HB.obj(r.why) || {}; const sides = [['h', 'Hitting', r.fitH], ['p', 'Pitching', r.fitP]].filter(([k]) => w[k] && (r.role === 'Two-way' || (k === 'h') === (r.role !== 'Pitcher')));
    if (!sides.length) { el.append(HB.el('p', 'hb-note', r.est && n(r.fit) !== null ? 'He was added from Nationwide, so this Impact is an estimate from his 2025-26 stats alone. It’s usually within a few points of the full score.' : 'No Impact yet: he needs a JUCO stat line with enough at-bats or innings.')); return; }
    const mx = Math.max(8, ...sides.flatMap(([k]) => w[k].map((x) => Math.abs(x[1]))));
    sides.forEach(([k, lab, fit]) => {
      if (sides.length > 1) el.append(HB.el('div', 'hb-sub', `${lab} · ${fit}`));
      w[k].forEach(([l, v]) => { const row = HB.el('div', 'hb-why'); row.append(HB.el('span', 'l', l)); const bar = HB.el('div', 'bar'); bar.append(HB.el('i', 'mid')); const b = HB.el('i', 'f ' + (v >= 0 ? 'up' : 'dn')); b.style.width = Math.min(50, 50 * Math.abs(v) / mx) + '%'; b.style[v >= 0 ? 'left' : 'right'] = '50%'; bar.append(b); row.append(bar, HB.el('span', 'v ' + (v >= 0 ? 'up' : 'dn'), (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1))); el.append(row); });
    });
  });

  dash.draw('pProj', (el) => {
    const r = cur(); el.replaceChildren(); if (!r) return;
    const L = HB.obj(r.lvl) || {}; const sides = [['h', 'OPS+'], ['p', 'FIP+']].filter(([k]) => L[k]);
    if (!sides.length) { el.append(HB.el('p', 'hb-note', 'No projection without a stat line.')); return; }
    sides.forEach(([k, stat]) => {
      const box = HB.el('div', 'hb-proj');
      ['D1', 'D2', 'NAIA', 'D3'].forEach((lv) => { const v = L[k][lv]; if (!v) return; const c = HB.el('div', 'c' + (lv === 'NAIA' ? ' us' : '')); c.append(HB.el('small', '', lv === 'NAIA' ? 'NAIA · Cleary' : lv), HB.el('b', '', String(v[1])), HB.el('span', '', `${stat} · ${v[0]}–${v[2]}`), HB.el('span', 'p', `${v[3]}% chance above avg`)); box.append(c); });
      el.append(box);
    });
  });

  dash.draw('pComps', (el) => {
    const r = cur(); el.replaceChildren(); if (!r) return;
    const fm = HB.four();
    const show = (list, k) => HB.arr(list).forEach((c) => {
      const row = HB.el('div', 'hb-comp'); let fo = null; if (fm) fm.forEach((x) => { if (!fo && (x.name === c.to || x.short === c.to)) fo = x; });
      row.append(HB.tlogo(fo || { short: c.to }, 26)); const t = HB.el('div', 'tx'); t.append(HB.el('b', '', c.name), HB.el('small', '', `${c.juco} → ${c.to} · ${c.lv} · ${c.yr}`)); row.append(t);
      row.append(HB.el('span', 'j', k === 'h' ? `JUCO OPS+ ${c.j ?? '—'}` : `JUCO K-BB ${c.j ?? '—'}%`));
      row.append(HB.el('span', 'f' + ((c.f ?? 0) >= 100 ? ' up' : ''), `4-yr ${k === 'h' ? 'OPS+' : 'FIP+'} ${c.f ?? '—'}`)); el.append(row);
    });
    if (r.role !== 'Pitcher') show(r.compsH, 'h'); if (r.role !== 'Hitter') show(r.compsP, 'p');
    if (!el.childNodes.length) el.append(HB.el('p', 'hb-note', 'No comps without a stat line.'));
  });

  dash.draw('pStats', (el) => {
    const r = cur(); el.replaceChildren(); if (!r) return;
    const B = HB.obj(r.bat), P = HB.obj(r.pit);
    const line = (lab, cols) => { const w = HB.el('div', 'hb-line'); w.append(HB.el('div', 'hb-sub', lab)); const t = HB.el('div', 'cells'); cols.forEach(([k, v]) => { if (v === null || v === undefined || v === '') return; const c = HB.el('div', 'cell'); c.append(HB.el('small', '', k), HB.el('b', '', String(v))); t.append(c); }); w.append(t); return w; };
    if (B) el.append(line('Hitting', [['G', B.G], ['PA', B.PA], ['AVG', HB.s3(B.BA)], ['OBP', HB.s3(B.OBP)], ['SLG', HB.s3(B.SLG)], ['HR', B.HR], ['2B', B.D], ['RBI', B.RBI], ['BB', B.BB], ['K', B.SO], ['SB', B.SB], ['OPS+ D1', r.OPSd]]));
    else if (n(r.PA) !== null) el.append(line('Hitting', [['PA', r.PA], ['AVG', HB.s3(r.AVG)], ['OBP', HB.s3(r.OBP)], ['SLG', HB.s3(r.SLG)], ['HR', r.HR], ['SB', r.SB], ['K%', r.K], ['BB%', r.BB], ['OPS+ D1', r.OPSd]]));
    if (P) el.append(line('Pitching', [['G', P.G], ['GS', P.GS], ['IP', P.IP], ['ERA', P.ERA], ['WHIP', P.WHIP], ['K', P.SO], ['BB', P.BB], ['K/9', P.K9], ['BB/9', P.BB9], ['BAA', HB.s3(P.BAA)], ['K-BB%', r.KBB]]));
    else if (n(r.IP) !== null) el.append(line('Pitching', [['IP', r.IP], ['ERA', r.ERA], ['K%', r.pK], ['BB%', r.pBB], ['K-BB%', r.KBB]]));
    if (!el.childNodes.length) el.append(HB.el('p', 'hb-note', 'No stats on file.'));
    el.append(HB.el('p', 'hb-src', r.src === 'PBR board' ? 'Stats: The Baseball Cube team pages (2026).' : 'Stats: his school’s 2025-26 stats page (Great Lakes JUCO Stats).'));
  });

  dash.draw('pStage', (el) => {
    el.replaceChildren(); const id = HB.p().pid; if (!id) return; const b = HB.board().get(String(id)) || {};
    const w = HB.el('div', 'hb-chips');
    HB.STAGES.forEach((st) => { const c = HB.el('button', 'hb-chip' + (b.stage === st ? ' on' : ''), st); c.type = 'button'; c.addEventListener('click', () => HB.tap(c, () => HB.setBoard(id, { stage: b.stage === st ? null : st }))); w.append(c); });
    el.append(w);
    const row = HB.el('div', 'hb-chips'); row.append(HB.el('span', 'hb-lab', 'Depth chart'));
    HB.POS.forEach((p) => { const c = HB.el('button', 'hb-chip sm' + (b.pin === p ? ' on' : ''), p); c.type = 'button'; c.addEventListener('click', () => HB.tap(c, () => HB.setBoard(id, { pin: b.pin === p ? null : p }))); row.append(c); });
    const ni = HB.el('button', 'hb-chip sm' + (b.ni ? ' bad' : ''), b.ni ? 'Not interested ✕' : 'Not interested'); ni.type = 'button'; ni.addEventListener('click', () => HB.tap(ni, () => HB.setBoard(id, b.ni ? { ni: false } : { ni: true, niAt: new Date().toISOString() }))); row.append(ni);
    el.append(row);
    const ix = HB.byId(); const cm = HB.cm(ix && ix.get(String(id)), b);
    if (cm) { const c = HB.el('div', 'hb-chips'); c.append(HB.el('span', 'hb-qchip', `Committed: ${cm.school}${cm.lv ? ' (' + cm.lv + ')' : ''}`)); if (/^https:\/\//.test(cm.src || '')) { const sl = document.createElement('a'); sl.className = 'hb-lbtn'; sl.href = cm.src; sl.target = '_blank'; sl.rel = 'noopener'; sl.textContent = 'Source ↗'; c.append(sl); } const x = HB.el('button', 'hb-chip sm', cm.staff ? 'Remove' : 'Wrong player? Remove'); x.type = 'button'; x.addEventListener('click', () => HB.tap(x, () => HB.setBoard(id, cm.staff ? { cmt: null, noCmt: true } : { noCmt: true }))); c.append(x); el.append(c); }
    const nx = HB.obj(b.next); if (nx && nx.at) { const c = HB.el('div', 'hb-chips'); const late = new Date(nx.at + 'T23:59:59') < new Date(); c.append(HB.el('span', 'hb-qchip' + (late ? ' late' : ''), `Next: ${nx.what || 'follow up'} · ${HB.fmtD(nx.at + 'T12:00:00')}`)); const x = HB.el('button', 'hb-chip sm', 'Done'); x.type = 'button'; x.addEventListener('click', () => HB.setBoard(id, { next: null })); c.append(x); el.append(c); }
    if (b.at) el.append(HB.el('p', 'hb-note', `Last change ${HB.fmtD(b.at)}${b.by ? ' by ' + b.by : ''}`));
  });

  dash.draw('pLog', (el) => {
    el.replaceChildren(); const id = HB.p().pid; if (!id) return;
    const ev = (HB.contacts().get(String(id)) || []).map((c) => ({ at: c.at, t: c.kind, x: c.note, by: c.by }));
    const nt = dash.data('notes'); if (nt.status === 'ok') nt.data.filter((x) => String(x.pid) === String(id)).forEach((x) => ev.push({ at: x.at, t: 'Note', x: x.text, by: x.by }));
    ev.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!ev.length) { el.append(HB.el('p', 'hb-note', 'Nothing logged yet.')); return; }
    ev.slice(0, 30).forEach((e) => { const row = HB.el('div', 'hb-log'); row.append(HB.el('span', 'd', HB.fmtD(e.at)), HB.el('b', '', e.t)); const x = HB.el('span', 'x', e.x || ''); row.append(x, HB.el('small', '', e.by || 'Coach')); el.append(row); });
  });

  // forms on the profile
  const val = (sel) => { const e = document.querySelector(sel); return e ? String(e.value || '').trim() : ''; };
  const clear = (sel) => document.querySelectorAll(sel).forEach((e) => { e.value = ''; });
  document.querySelectorAll('#ct-add').forEach((b) => b.addEventListener('click', async () => {
    const id = HB.p().pid; if (!id) return; const dt = val('#ct-date');
    b.disabled = true; const ok = await HB.add('data/team/contacts', { pid: String(id), kind: val('#ct-kind') || 'Call', note: val('#ct-note').slice(0, 300), at: dt ? new Date(dt + 'T12:00:00').toISOString() : new Date().toISOString(), by: await HB.who() });
    b.disabled = false; if (ok) clear('#ct-note');
  }));
  document.querySelectorAll('#nx-save').forEach((b) => b.addEventListener('click', () => { const id = HB.p().pid; const at = val('#nx-date'); if (!id || !at) return; HB.setBoard(id, { next: { at, what: val('#nx-what').slice(0, 80) } }); clear('#nx-what'); }));
  document.querySelectorAll('#note-add').forEach((b) => b.addEventListener('click', async () => { const id = HB.p().pid; const text = val('#note-text'); if (!id || !text) return; b.disabled = true; const ok = await HB.add('data/team/notes', { pid: String(id), text: text.slice(0, 1000), by: await HB.who(), at: new Date().toISOString() }); b.disabled = false; if (ok) clear('#note-text'); }));
  document.querySelectorAll('#mj-save').forEach((b) => b.addEventListener('click', () => { const id = HB.p().pid; const v = val('#mj-what').slice(0, 60); if (!id || !v) return; HB.setBoard(id, { major: v }); clear('#mj-what'); }));
  // the floating button steps aside once the work card is on screen
  if ('IntersectionObserver' in window) { const w = document.getElementById('p-work'), j = document.getElementById('jump-work'); if (w && j) new IntersectionObserver((e) => { j.hidden = e[0].isIntersecting; }).observe(w); }
  document.querySelectorAll('#jump-work').forEach((b) => b.addEventListener('click', () => { const w = document.getElementById('p-work'); if (w) { w.scrollIntoView({ block: 'start' }); const f = document.getElementById('ct-kind'); if (f) f.focus({ preventScroll: true }); } }));
  document.querySelectorAll('#cmt-save').forEach((b) => b.addEventListener('click', () => { const id = HB.p().pid; const school = val('#cmt-school').slice(0, 60); if (!id || !school) return; HB.setBoard(id, { noCmt: false, cmt: { school, lv: val('#cmt-lv') || 'D1', at: new Date().toISOString() } }); clear('#cmt-school'); }));
})();
