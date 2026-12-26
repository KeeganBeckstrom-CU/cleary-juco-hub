// ---------- Cleary JUCO Home Base: shared helpers, scores, navigation ----------
// Fixed references chosen for the home base (not data):
window.HB = {
  IMP: 105,   // Impact at or above this = would help Cleary (Follow line of the Fit model)
  GET: 55,    // Gettable at or above this = realistic to land
  W: { land: 0.30, dist: 0.35, prog: 0.25, rel: 0.10 }, // Gettable weights (back-tested)
  FAR: 400,   // miles at which the distance part of Gettable reaches zero
  COLD: 14,   // days without contact before a pipeline player is going cold
  HOW: [42.6073, -83.9294], // Cleary University, Howell MI
  STAGES: ['Identified', 'Seen', 'Contacted', 'Visit', 'Offer', 'Committed', 'Passed'],
  // how a stage reads on screen (the saved values stay the same)
  SAY: { Identified: 'On our list', Seen: 'Seen him', Contacted: 'Talking', Visit: 'Visit', Offer: 'Offer', Committed: 'Committed to us', Passed: 'Passed' },
  POS: ['C', '1B', 'IF', 'OF', 'RHP', 'LHP'],
  PLAN: { C: 4, '1B': 3, IF: 8, OF: 8, RHP: 15, LHP: 6 },
  KINDS: ['Call', 'Text', 'Email', 'DM', 'Visit', 'Saw him play', 'Talked to his coach'],
  QUAD: { 'Top priority': '#e3264f', 'Long shot': '#8fb4ea', 'Depth': '#c9d3e2', 'Pass': '#4a6286', 'Off': '#2c4469' },
  DEF: { pid: '', quad: 'Top priority', role: 'all', pos: 'all', dist: 'any', need: false, full: true, all: false, prog: '', ptier: 'all', trip: '', tripr: '60', k: '', flv: 'NAIA', fst2: 'all', fsch: '', road: '' }
};
(function () {
  const HB = window.HB;
  HB.p = () => { const p = dash.params() || {}; const o = {}; for (const k in HB.DEF) o[k] = (p[k] === undefined || p[k] === null) ? HB.DEF[k] : p[k]; return o; };
  HB.num = (v) => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;
  HB.obj = (v) => { if (!v) return null; if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return null; } } return v; };
  HB.arr = (v) => { const o = HB.obj(v); return Array.isArray(o) ? o : []; };
  HB.el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = String(txt); return e; };
  HB.pb = (r) => { const b = r.posB; if (b === 'MIF' || b === '3B' || b === 'SS' || b === '2B') return 'IF'; if (b === 'P' || b === 'RHP' || b === 'LHP') { const pos = String(r.pos || '').toUpperCase(), bt = String(r.bt || '').toUpperCase(); if (/LHP/.test(pos)) return 'LHP'; if (/RHP/.test(pos)) return 'RHP'; if (/\/L$/.test(bt)) return 'LHP'; if (/\/R$/.test(bt)) return 'RHP'; return /(^|[^A-Z])P([^A-Z]|$)/.test(pos) ? 'P?' : b === 'LHP' ? 'LHP' : 'RHP'; } return b || 'UT'; };
  // season now under way or next (Aug on counts as next spring) and the first year of the "last three seasons"
  HB.SEASON = new Date().getFullYear() + (new Date().getMonth() >= 7 ? 1 : 0);
  HB.RIVYR = HB.SEASON - 2;
  // last touch with a player: his latest contact or latest stage move, whichever is newer
  HB.touch = (b, last) => { const mv = HB.arr(b.moves).map((m) => String(m.at || '')).sort(); const t = [last ? String(last) : '', mv.length ? mv[mv.length - 1] : (b.at || '')].sort(); return t[1] || null; };
  // lowercase words but keep stat names (K-BB%, OPS+) as written
  HB.lc = (s) => String(s).replace(/\b[A-Z][a-z]+/g, (m) => m.toLowerCase());
  HB.mi = (a, b) => { const R = 3958.8, r = Math.PI / 180; const dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  HB.drive = (m) => { const h = m * 1.22 / 58; return h < 1 ? Math.round(h * 60) + ' min' : Math.floor(h) + ' h ' + String(Math.round((h % 1) * 60)).padStart(2, '0') + ' m'; };
  HB.fmtD = (s) => s ? d3.timeFormat('%b %-d')(new Date(s)) : '';
  HB.ago = (s) => s ? Math.floor((Date.now() - new Date(s).getTime()) / 864e5) : null;
  HB.s3 = (v) => HB.num(v) === null ? '—' : d3.format('.3f')(v).replace(/^0(?=\.)/, '');
  // cached lookups
  HB._c = {};
  HB.map = (id, key) => { const d = dash.data(id); if (d.status !== 'ok' || !Array.isArray(d.data)) return null; const c = HB._c[id + (key || '')]; if (c && c.d === d.data) return c.m; const m = new Map(); d.data.forEach((r) => m.set(String(r[key || 'id']), r)); HB._c[id + (key || '')] = { d: d.data, m }; return m; };
  HB.byId = () => HB.map('players');
  HB.sc = () => HB.map('hb');
  HB.teams = () => HB.map('teams');
  HB.teamByName = () => HB.map('teams', 'name');
  HB.four = () => HB.map('four');
  HB.board = () => HB.map('board') || new Map();
  HB.pg = () => HB.map('progs');
  HB.contacts = () => {
    const d = dash.data('contacts'); if (d.status !== 'ok') return new Map();
    const c = HB._c.ct; if (c && c.d === d.data) return c.m;
    const m = new Map(); d.data.slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).forEach((x) => { const k = String(x.pid); if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    HB._c.ct = { d: d.data, m }; return m;
  };
  HB.dd = (id) => { const d = dash.data(id); return d.status === 'ok' ? d.data : d.status; };
  HB._m = new WeakMap();
  HB.memo = (el, deps) => { const prev = HB._m.get(el); HB._m.set(el, deps); return !!prev && el.childNodes.length > 0 && prev.length === deps.length && prev.every((v, i) => v === deps[i]); };
  HB.loading = (el, id) => { const d = dash.data(id); el.replaceChildren(HB.el('div', 'hb-empty', d.status === 'error' ? 'This data didn’t load.' : 'Loading…')); };

  // logos: Great Lakes team logos, then the nationwide logo set, then a monogram in team colors
  const isImg = (s) => typeof s === 'string' && (s.startsWith('data:') || s.startsWith('/_blob/') || s.startsWith('https://'));
  HB.tlogo = (t, size) => {
    const s = size || 32; const w = HB.el('span', 'hb-logo'); w.style.width = w.style.height = s + 'px';
    const mono = () => { w.replaceChildren(); w.classList.add('mono'); w.style.background = (t && t.c1) || '#0d3466'; w.style.fontSize = Math.max(8, s * 0.3) + 'px'; w.textContent = ((t && (t.short || t.name)) || '?').replace(/[^A-Za-z ]/g, '').split(/\s+/).map((x) => x[0] || '').join('').slice(0, 3).toUpperCase() || '?'; };
    if (t && t.id && t.div && !(t.logo && String(t.logo).startsWith('data:'))) { const fl = dash.data('fourlogos'); if (fl.status === 'ok' && fl.data && !Array.isArray(fl.data)) { const u = fl.data[t.id]; if (u) t = Object.assign({}, t, { logo: u }); } }
    if (t && isImg(t.logo)) { const i = document.createElement('img'); i.src = t.logo; i.alt = ''; i.loading = 'lazy'; i.addEventListener('error', mono); w.append(i); return w; }
    w.classList.add('mono'); w.style.background = (t && t.c1) || '#0d3466'; w.style.fontSize = Math.max(8, s * 0.3) + 'px';
    w.textContent = ((t && (t.short || t.name)) || '?').replace(/[^A-Za-z ]/g, '').split(/\s+/).map((x) => x[0] || '').join('').slice(0, 3).toUpperCase() || '?';
    return w;
  };
  HB.logo = (r, size) => {
    const tm = HB.teams(); let t = r && r.team && tm ? tm.get(String(r.team)) : null;
    if (!t && r && r.juco) { const bn = HB.teamByName(); t = bn ? bn.get(r.juco) || bn.get((window.CU_ALIAS || {})[r.juco]) : null; }
    if (t && isImg(t.logo)) return HB.tlogo(t, size);
    const u = r && window.CU_LOGO ? window.CU_LOGO[r.juco] : null;
    if (isImg(u)) return HB.tlogo({ logo: u }, size);
    return HB.tlogo(t || { short: r ? r.juco : '?' }, size);
  };

  // a player's commitment: what the staff marked, else what a roster or PBR check found
  HB.cm = (r, b) => { if (b && b.cmt && b.cmt.school) return Object.assign({ staff: true }, b.cmt); if (r && r.committed === 'Yes' && !(b && b.noCmt)) return { school: r.commit || 'a four-year school', lv: r.commitLv || '', src: r.commitSrc || r.pbr || '', at: r.commitAt || null, by: r.commitBy || 'PBR' }; return null; };

  // saving (editors write shared rows)
  HB.who = async () => { try { const u = await claude.use('user'); let n = null; try { n = u.name ? await u.name() : null; } catch (e) { n = null; } return (typeof n === 'string' && n) ? n : 'Coach'; } catch (e) { return 'Coach'; } };
  const warn = (ok) => document.querySelectorAll('.hb-unsaved').forEach((p) => { p.hidden = ok; });
  HB.save = async (path, row) => { let ok = true; try { const db = await claude.use('db'); await db.doc(path).set(row); } catch (e) { ok = false; } warn(ok); return ok; };
  HB.add = async (path, row) => { let ok = true; try { const db = await claude.use('db'); await db.collection(path).add(row); } catch (e) { ok = false; } warn(ok); return ok; };
  HB._busy = new Set();
  HB.setBoard = async (pid, patch) => {
    const key = String(pid); if (HB._busy.has(key)) return false; HB._busy.add(key);
    try { return await HB._setBoard(key, patch); } finally { HB._busy.delete(key); }
  };
  // run a save from a button: every button beside it is locked until the save lands
  HB.tap = async (btn, fn) => { const box = btn.closest('.hb-chips') ? btn.closest('.hb-chips').parentNode : btn.parentNode; const bs = [...box.querySelectorAll('button')]; if (btn.disabled) return false; bs.forEach((x) => { x.disabled = true; }); try { return await fn(); } finally { bs.forEach((x) => { x.disabled = false; }); } };
  HB._setBoard = async (pid, patch) => {
    const cur = HB.board().get(String(pid)) || {}; const row = {};
    for (const k in cur) if (k !== 'id' && cur[k] !== undefined) row[k] = cur[k];
    Object.assign(row, patch); const now = new Date().toISOString(); row.at = now; row.by = await HB.who();
    if (patch.stage !== undefined && patch.stage !== cur.stage) { const mv = HB.arr(cur.moves).slice(-40); mv.push({ s: patch.stage, at: now, by: row.by }); row.moves = mv; }
    if (!row.lists) row.lists = [];
    return HB.save('data/team/board/' + pid, row);
  };

  // navigation
  HB.GROUPS = { today: ['today'], players: ['find', 'board', 'compare', 'bounce', 'summer'], mylist: ['list'], schools: ['programs', 'fouryears', 'rivals'], road: ['games', 'road', 'trips'], roster: ['roster'], library: ['library', 'research'] };
  HB.TABS = Object.values(HB.GROUPS).flat();
  HB.LAST = {}; // the page last used in each group
  HB.prev = 'find';
  HB.show = (id) => {
    document.querySelectorAll('#hb section.hb-sec').forEach((s) => { s.hidden = s.id !== id; });
    const grp = Object.keys(HB.GROUPS).find((g) => HB.GROUPS[g].includes(id)); if (grp) HB.LAST[grp] = id;
    document.querySelectorAll('.hb-grp').forEach((b) => { const on = b.dataset.grp === grp; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    document.querySelectorAll('.hb-nav2').forEach((w) => { w.hidden = w.dataset.sub !== grp || HB.GROUPS[grp].length < 2; });
    document.querySelectorAll('.hb-tab').forEach((b) => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const at = document.querySelector('.hb-nav2:not([hidden]) .hb-tab.on'); if (at) { const w = at.parentNode; w.scrollLeft = at.offsetLeft - w.offsetLeft - 60; }
    document.querySelectorAll('.hb-bot [data-go]').forEach((b) => { const k = b.dataset.go; const on = k === id || (k === 'more' && !['today', 'find', 'list', 'games', 'player'].includes(id)); b.classList.toggle('on', on); if (k !== 'more') { if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } });
    const sh = document.getElementById('hb-sheet'); if (sh) sh.hidden = true; document.body.classList.toggle('on-player', id === 'player'); document.body.classList.toggle('on-find', id === 'find');
    if (HB.TABS.includes(id)) dash.setLink(id); if (HB.tray) HB.tray();
  };
  HB.top = () => setTimeout(() => { const s = [...document.querySelectorAll('#hb section.hb-sec')].find((x) => !x.hidden); if (s && s.getBoundingClientRect().top < 0) s.scrollIntoView({ block: 'start' }); }, 40);
  HB.open = (id) => { const on = document.querySelector('#hb section.hb-sec:not([hidden])'); if (on && HB.TABS.includes(on.id)) HB.prev = on.id; dash.setParams({ pid: String(id) }); HB.show('player'); HB.top(); };
  HB.openProg = (id) => { dash.setParams({ prog: String(id), pid: '' }); HB.show('programs'); HB.top(); };
  // quick read of a player's two scores
  HB.row = (r) => { const s = HB.sc(); return s ? s.get(String(r.id)) || null : null; };
})();

// ---------- scores ----------
dash.calc('hb', {
  title: 'Impact and Gettable for every 2027 JUCO target',
  description: 'Impact = Cleary Fit (projected NAIA performance, 100 = average NAIA JUCO transfer). Gettable (0-100) = 30% chance he lands below D1 + 35% closeness to Howell (zero at 400 mi) + 25% share of his JUCO’s transfers who went below D1 + 10% staff relationship, then +4 if his major is a Cleary program (+2 close) and -2 for each Cleary rival (Michigan/Ohio/Indiana NAIA or D2) that took 2+ players from his JUCO in the last three seasons (up to -6). Weights set by back-testing 1,220 past Great Lakes JUCO transfers. Committed players score 0. Top priority = Impact 105+ and Gettable 55+.',
  inputs: ['players', 'board', 'contacts', 'teams', 'jucos', 'programs', 'glxfer', 'four'],
  fn: (players, board, contacts, teams, jucos, programs, glxfer, four) => {
    const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;
    const W = { land: 0.30, dist: 0.35, prog: 0.25, rel: 0.10 }, FAR = 400, IMP = 105, GET = 55;
    const fm = new Map((four || []).map((f) => [String(f.id), f]));
    const RIV = (f) => f && f.id !== 'cleary' && (f.div === 'NAIA' || f.div === 'D2') && ['MI', 'OH', 'IN'].includes(f.state);
    const RIVYR = new Date().getFullYear() + (new Date().getMonth() >= 7 ? 1 : 0) - 2;
    const rivBy = new Map(); const cuBy = new Map();
    (glxfer || []).forEach((x) => { const f = fm.get(String(x.f)); if (x.f === 'cleary') cuBy.set(x.j, (cuBy.get(x.j) || 0) + 1); if (!RIV(f) || +x.yr < RIVYR) return; const m = rivBy.get(x.j) || rivBy.set(x.j, new Map()).get(x.j); m.set(f.short || f.name, (m.get(f.short || f.name) || 0) + 1); });
    const ACAD = [[/account/i, 'Accounting', 1], [/market|advertis/i, 'Digital Marketing', 1], [/financ|econ|bank/i, 'Finance', 1], [/sport|recreation/i, 'Sports Promotion & Mgmt', 1], [/business|manage|admin|entrepren/i, 'Management', 1], [/cyber|comput|information tech|\bit\b|network|software|program/i, 'IT / Cybersecurity', 1], [/data|analytic|statistic|math/i, 'Data Mgmt & Analytics', 1], [/human res|\bhr\b/i, 'Human Resources', 1], [/supply|logistic/i, 'Supply Chain', 1], [/communicat|media|journal|public rel/i, 'Business Communications', 1], [/health|medical admin/i, 'Healthcare Mgmt', 0.5], [/criminal|law enf|police|fire|emergency|first resp/i, 'First Responder programs', 0.5], [/psych|kinesi|exercise|physical ed|leadership/i, 'Org. Leadership / Sports Mgmt', 0.5], [/general|liberal|transfer|undecided|undeclared|associate in arts|associate of arts/i, 'Open (any program)', 0.5]];
    const H = [42.6073, -83.9294];
    const mi = (a, b) => { const R = 3958.8, r = Math.PI / 180; const dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
    const bm = new Map((board || []).map((b) => [String(b.id), b]));
    const ct = new Map(); (contacts || []).forEach((c) => { const k = String(c.pid); ct.set(k, (ct.get(k) || 0) + 1); });
    const tm = new Map((teams || []).map((t) => [String(t.id), t]));
    const pg = new Map((programs || []).map((p) => [String(p.id), p]));
    const pin = new Map((jucos || []).map((p) => [p.juco, [+p.lat, +p.lon]]));
    return (players || []).map((r) => {
      const b = bm.get(String(r.id)) || {};
      const cmt = (r.committed === 'Yes' && !b.noCmt) || !!(b.cmt && b.cmt.school);
      const status = cmt ? 'Committed' : (b.ni ? 'Not interested' : 'Available');
      const impact = num(r.fit);
      let miles = num(r.miles), from = r.milesBy === 'hs' ? 'high school' : 'hometown';
      if (miles === null) { const ll = pin.get(r.juco); if (ll) { miles = Math.round(mi(H, ll)); from = 'JUCO'; } }
      const t = tm.get(String(r.team)); const p = pg.get(String(r.jid));
      const below = t && num(t.below) !== null ? +t.below : (p && num(p.belowD1) !== null && num(p.total) >= 5 ? +p.belowD1 : null);
      const n = ct.get(String(r.id)) || 0;
      const land = cmt ? 0 : num(r.land);
      const sLand = land === null ? 0.5 : land / 100;
      const sDist = miles === null ? 0.4 : Math.max(0, 1 - miles / FAR);
      const sProg = below === null ? 0.5 : below / 100;
      const sRel = ['Visit', 'Offer'].includes(b.stage) || n >= 2 ? 1 : n === 1 ? 0.6 : (b.stage && b.stage !== 'Identified' ? 0.3 : 0);
      const gLand = Math.round(100 * W.land * sLand), gDist = Math.round(100 * W.dist * sDist), gProg = Math.round(100 * W.prog * sProg), gRel = Math.round(100 * W.rel * sRel);
      let acad = null, gAcad = 0; const mj = String(b.major || r.major || '').replace(/\(\s*planned\s*\)/ig, '').trim();
      if (mj && !/^(na|n\/a|none|tbd)$/i.test(mj)) { const hit = ACAD.find(([re]) => re.test(mj)); acad = hit ? (hit[2] === 1 ? 'Match: ' : 'Close: ') + hit[1] : 'No Cleary program'; gAcad = hit ? Math.round(4 * hit[2]) : 0; }
      const rv = r.team ? rivBy.get(r.team) : null; const rivals = rv ? [...rv.entries()].filter(([, k]) => k >= 2).sort((a, b) => b[1] - a[1]) : [];
      const gRiv = -Math.min(6, 2 * rivals.length);
      const get = cmt ? 0 : Math.max(0, Math.min(100, gLand + gDist + gProg + gRel + gAcad + gRiv));
      const quad = status !== 'Available' || impact === null ? 'Off' : (impact >= IMP && get >= GET ? 'Top priority' : impact >= IMP ? 'Long shot' : get >= GET ? 'Depth' : 'Pass');
      return { id: String(r.id), impact, get, quad, status, miles, from, below, contacts: n, gLand, gDist, gProg, gRel, gAcad, gRiv, acad, rivals: rivals.map(([s, k]) => s + ' ' + k).join(', '), cuFrom: r.team ? (cuBy.get(r.team) || 0) : 0, full: r.sample === 'OK' };
    });
  }
});
dash.calc('hbStats', {
  title: 'Home base headline numbers',
  description: 'Top priority = available, full-sample players with Impact 105+ and Gettable 55+. Pipeline = players the staff has given a stage other than Committed or Passed. Going cold = pipeline players with 14+ days since their last logged contact or stage move, whichever is newer. Open spots = roster plan minus returners minus players pinned to the depth chart.',
  inputs: ['hb', 'board', 'contacts', 'roster', 'needs'],
  fn: (hb, board, contacts, roster, needs) => {
    const PLAN = { C: 4, '1B': 3, IF: 8, OF: 8, RHP: 15, LHP: 6 };
    const top = (hb || []).filter((r) => r.quad === 'Top priority' && r.full).length;
    const last = new Map(); (contacts || []).forEach((c) => { const k = String(c.pid); if (!last.has(k) || String(c.at) > last.get(k)) last.set(k, String(c.at)); });
    const live = (board || []).filter((b) => b.stage && !['Committed', 'Passed'].includes(b.stage) && !b.ni);
    const cold = live.filter((b) => { let mv = b.moves; if (typeof mv === 'string') { try { mv = JSON.parse(mv); } catch (e) { mv = []; } } const ms = (Array.isArray(mv) ? mv : []).map((m) => String(m.at || '')).sort(); const t = [last.get(String(b.id)) || '', ms.length ? ms[ms.length - 1] : (b.at || '')].sort()[1]; return !t || Math.floor((Date.now() - new Date(t).getTime()) / 864e5) >= 14; }).length;
    const tgt = Object.assign({}, PLAN); (needs || []).forEach((r) => { if (tgt[r.id] !== undefined && r.target !== null && r.target !== '' && !isNaN(+r.target)) tgt[r.id] = +r.target; });
    const ret = {}; (roster || []).forEach((r) => { if (r.returning === 'Yes') ret[r.posB] = (ret[r.posB] || 0) + 1; });
    const pin = {}; (board || []).forEach((b) => { if (b.pin) pin[b.pin] = (pin[b.pin] || 0) + 1; });
    const open = Object.keys(tgt).reduce((a, k) => a + Math.max(0, tgt[k] - (ret[k] || 0) - (pin[k] || 0)), 0);
    return [{ top, pipe: live.length, cold, open }];
  }
});
dash.calc('progs', {
  title: 'JUCO program grades (Great Lakes)',
  description: 'Grade 0-100 = 35% share of its transfers who went below D1 + 25% closeness to Howell (zero at 350 mi) + 20% how its transfers hit/pitched at the next level (median four-year OPS+/ERA+, 70 = 0, 130 = full) + 20% Top-priority targets on its roster now (3+ = full). Tier A 55+, B 40-54, C under 40; a JUCO sending 60%+ of its transfers to D1 is C (D1 feeder).',
  inputs: ['teams', 'outcomes', 'jucos', 'hb', 'players'],
  fn: (teams, outcomes, jucos, hb, players) => {
    const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;
    const H = [42.6073, -83.9294];
    const mi = (a, b) => { const R = 3958.8, r = Math.PI / 180; const dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
    const pin = new Map((jucos || []).map((p) => [p.juco, [+p.lat, +p.lon]]));
    const sc = new Map((hb || []).map((s) => [s.id, s]));
    const byT = new Map(); (players || []).forEach((p) => { if (!p.team) return; const s = sc.get(String(p.id)); if (!s) return; const a = byT.get(p.team) || byT.set(p.team, { top: 0, depth: 0, long: 0 }).get(p.team); if (s.quad === 'Top priority' && s.full) a.top++; else if (s.quad === 'Depth' && s.full) a.depth++; else if (s.quad === 'Long shot' && s.full) a.long++; });
    const oc = new Map(); (outcomes || []).forEach((o) => { if (o.s2) return; const v = o.k === 'h' ? (num(o.fpa) >= 30 ? num(o.fopsp) : null) : (num(o.fip) >= 10 ? num(o.ferap) : null); const a = oc.get(o.j) || oc.set(o.j, { v: [], reg: 0, n: 0 }).get(o.j); a.n++; if (o.reg) a.reg++; if (v !== null) a.v.push(v); });
    return (teams || []).map((t) => {
      const ll = pin.get(t.name); const miles = ll ? Math.round(mi(H, ll)) : null;
      const below = num(t.below); const o = oc.get(t.id) || { v: [], reg: 0, n: 0 };
      const v = o.v.slice().sort((a, b) => a - b); const med = v.length ? v[Math.floor(v.length / 2)] : null;
      const c = byT.get(t.id) || { top: 0, depth: 0, long: 0 };
      const sB = below === null ? 0.5 : below / 100, sD = miles === null ? 0.4 : Math.max(0, 1 - miles / 350), sT = med === null ? 0.5 : Math.min(1, Math.max(0, (med - 70) / 60)), sN = Math.min(1, c.top / 3);
      const grade = Math.round(100 * (0.35 * sB + 0.25 * sD + 0.20 * sT + 0.20 * sN));
      const feeder = below !== null && below < 40 && (num(t.total) || 0) >= 5;
      const tier = feeder ? 'C' : grade >= 55 ? 'A' : grade >= 40 ? 'B' : 'C';
      return { id: t.id, name: t.name, grade, tier, feeder, below, miles, med, regPct: o.n ? Math.round(100 * o.reg / o.n) : null, outN: o.n, top: c.top, depth: c.depth, long: c.long, gB: Math.round(35 * sB), gD: Math.round(25 * sD), gT: Math.round(20 * sT), gN: Math.round(20 * sN) };
    }).sort((a, b) => b.grade - a.grade);
  }
});

// ---------- listeners: tabs, search, sync ----------
(function () {
  const HB = window.HB;
  document.querySelectorAll('.hb-tab').forEach((b) => b.addEventListener('click', () => { if (HB.p().pid) dash.setParams({ pid: '' }); HB.show(b.dataset.tab); HB.top(); }));
  document.querySelectorAll('.hb-grp').forEach((b) => b.addEventListener('click', () => { if (HB.p().pid) dash.setParams({ pid: '' }); HB.show(HB.LAST[b.dataset.grp] || HB.GROUPS[b.dataset.grp][0]); HB.top(); }));
  document.querySelectorAll('.hb-back').forEach((b) => b.addEventListener('click', () => { dash.setParams({ pid: '' }); HB.show(HB.prev || 'find'); HB.top(); }));
  // phone bar and its "More" sheet
  document.querySelectorAll('.hb-bot [data-go], #hb-sheet [data-go]').forEach((b) => b.addEventListener('click', () => { const sh = document.getElementById('hb-sheet'); if (b.dataset.go === 'more') { sh.hidden = !sh.hidden; b.setAttribute('aria-expanded', sh.hidden ? 'false' : 'true'); if (!sh.hidden) sh.querySelector('button').focus(); return; } if (HB.p().pid) dash.setParams({ pid: '' }); HB.show(b.dataset.go); scrollTo(0, 0); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const sh = document.getElementById('hb-sheet'); if (sh && !sh.hidden) { sh.hidden = true; const m = document.querySelector('.hb-bot [data-go=more]'); if (m) { m.setAttribute('aria-expanded', 'false'); m.focus(); } } } });
  const h = (location.hash || '').replace('#', '');
  if (HB.TABS.includes(h)) HB.show(h);
  // filters held in params
  document.querySelectorAll('[data-quad]').forEach((b) => b.addEventListener('click', () => dash.setParams({ quad: b.dataset.quad, all: false })));
  document.querySelectorAll('select[data-param]').forEach((s) => s.addEventListener('change', () => dash.setParams({ [s.dataset.param]: s.value, all: false })));
  document.querySelectorAll('input[type=checkbox][data-param]').forEach((c) => c.addEventListener('change', () => dash.setParams({ [c.dataset.param]: c.checked })));
  document.querySelectorAll('[data-ptier]').forEach((b) => b.addEventListener('click', () => dash.setParams({ ptier: b.dataset.ptier, prog: '' })));
  document.querySelectorAll('.hb-more').forEach((b) => b.addEventListener('click', () => dash.setParams({ all: true })));
  document.querySelectorAll('[data-flv]').forEach((b) => b.addEventListener('click', () => dash.setParams({ flv: b.dataset.flv, fsch: '' })));
  const sync = () => {
    const f = HB.p();
    document.querySelectorAll('[data-quad]').forEach((b) => b.classList.toggle('on', b.dataset.quad === f.quad));
    document.querySelectorAll('[data-ptier]').forEach((b) => b.classList.toggle('on', b.dataset.ptier === f.ptier));
    document.querySelectorAll('select[data-param]').forEach((s) => { const v = String(f[s.dataset.param]); if (s.value !== v && [...s.options].some((o) => o.value === v)) s.value = v; });
    document.querySelectorAll('input[type=checkbox][data-param]').forEach((c) => { c.checked = !!f[c.dataset.param]; });
    document.querySelectorAll('.hb-more').forEach((b) => { b.hidden = !!f.all; });
    document.querySelectorAll('.hb-proglist').forEach((x) => { x.hidden = !!f.prog; });
    document.querySelectorAll('.hb-progpage').forEach((x) => { x.hidden = !f.prog; });
    document.querySelectorAll('.hb-fourlist').forEach((x) => { x.hidden = !!f.fsch; });
    document.querySelectorAll('.hb-fourpage').forEach((x) => { x.hidden = !f.fsch; });
    document.querySelectorAll('[data-flv]').forEach((b) => b.classList.toggle('on', b.dataset.flv === f.flv));
    if (f.pid) document.querySelectorAll('#player').forEach((p) => { if (p.hidden) HB.show('player'); });
  };
  dash.onData(sync);
  // search players and JUCOs
  let t;
  const box = (on) => document.querySelectorAll('.hb-sres').forEach((b) => { b.hidden = !on; });
  document.querySelectorAll('#hb-q').forEach((i) => {
    i.addEventListener('input', () => { clearTimeout(t); const v = i.value.trim(); box(!!v); t = setTimeout(() => dash.setParams({ k: v }), 140); });
    i.addEventListener('focus', () => { if (i.value.trim()) box(true); });
    i.addEventListener('keydown', (e) => { if (e.key === 'Escape') { i.value = ''; box(false); dash.setParams({ k: '' }); i.blur(); } if (e.key === 'Enter') { const f = document.querySelector('.hb-sres .hb-srow'); if (f) f.click(); } });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest || !e.target.closest('.hb-search')) box(false); });
  HB.clearSearch = () => { document.querySelectorAll('#hb-q').forEach((i) => { i.value = ''; }); box(false); dash.setParams({ k: '' }); };
})();

// ---------- drawings used on every page ----------
(function () {
  const HB = window.HB;
  dash.draw('clearyLogo', (el) => {
    if (el.querySelector('img')) return;
    const w = HB.el('span', 'hb-cu'); const i = document.createElement('img'); i.src = 'img/cu.png'; i.alt = 'Cleary University'; w.append(i);
    el.replaceChildren(w);
  });
  dash.draw('searchRes', (el) => {
    const q = String(HB.p().k || '').toLowerCase(); el.replaceChildren(); if (!q) return;
    const d = dash.data('players'); const tm = HB.teams();
    const hits = [];
    if (d.status === 'ok') d.data.forEach((r) => { if (String(r.name || '').toLowerCase().includes(q)) hits.push(['p', r]); });
    if (tm) tm.forEach((x) => { if ((x.name + ' ' + (x.short || '')).toLowerCase().includes(q)) hits.push(['t', x]); });
    const fm = HB.four(); if (fm) fm.forEach((x) => { if ((x.name + ' ' + (x.short || '')).toLowerCase().includes(q)) hits.push(['f', x]); });
    if (HB.nationHits && q.length > 2) HB.nationHits(q).slice(0, 6).forEach((r) => hits.splice(Math.min(hits.length, 8), 0, ['n', r]));
    hits.slice(0, 14).forEach(([k, r]) => {
      const row = HB.el('button', 'hb-srow'); row.type = 'button';
      if (k === 'p') { const s = HB.row(r); row.append(HB.logo(r, 26)); const x = HB.el('div'); x.append(HB.el('b', '', r.name), HB.el('small', '', [r.pos || r.role, r.juco].filter(Boolean).join(' · '))); row.append(x, HB.el('span', 'q', s ? s.quad : '')); row.addEventListener('click', () => { HB.clearSearch(); HB.open(r.id); }); }
      else if (k === 'n') { row.append(HB.logo({ juco: r.j }, 26)); const x = HB.el('div'); x.append(HB.el('b', '', r.n), HB.el('small', '', [r.b, r.j].filter(Boolean).join(' · '))); row.append(x, HB.el('span', 'q', 'JUCO player')); row.addEventListener('click', () => { HB.clearSearch(); HB.openNation(r.i); }); }
      else if (k === 't') { row.append(HB.tlogo(r, 26)); const x = HB.el('div'); x.append(HB.el('b', '', r.name), HB.el('small', '', 'JUCO program · ' + (r.state || ''))); row.append(x, HB.el('span', 'q', 'JUCO')); row.addEventListener('click', () => { HB.clearSearch(); HB.openProg(r.id); }); }
      else { row.append(HB.tlogo(r, 26)); const x = HB.el('div'); x.append(HB.el('b', '', r.name), HB.el('small', '', [r.div, r.conf, r.state].filter(Boolean).join(' · '))); row.append(x, HB.el('span', 'q', 'Four-year')); row.addEventListener('click', () => { HB.clearSearch(); if (HB.openFour) HB.openFour(r.id); }); }
      el.append(row);
    });
    if (!hits.length) el.append(HB.el('div', 'hb-empty', 'Nothing matches.'));
  });
})();
