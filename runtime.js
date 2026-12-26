/* Runs the Home Base pages outside Claude: dash.data / calc / draw / params, plus the save calls.
   Nothing about players is in this repo. After a coach signs in, the player files come from a private
   Supabase bucket and the staff rows (board, notes, contacts, evals, needs, coaches) from juco_hub_rows. */
(function () {
  'use strict';
  const FILES = ['players', 'teams', 'four', 'fourlogos', 'glxfer', 'outcomes', 'programs', 'jucos', 'roster', 'inventory', 'backtest', 'season', 'finds', 'nation', 'bounce', 'summer', 'games', 'rivals', 'library'];
  const STORES = { board: 'data/team/board', notes: 'data/team/notes', contacts: 'data/team/contacts', evals: 'data/team/evals', needs: 'data/team/needs', coaches: 'data/team/coaches', added: 'data/team/added' };
  const DATA = {}, CALCS = {}, DRAWS = {}, LISTEN = [];
  let PARAMS = {}, pending = null, live = false;
  const HUB = window.HUB; // set by login.js: file(id), rows(coll), put(coll, id, row), del, name()

  const schedule = () => { if (pending || !live) return; pending = setTimeout(() => { pending = null; runAll(); }, 25); };
  const load = (id) => {
    if (DATA[id]) return;
    if (!live) return;
    DATA[id] = { status: 'loading', data: [] };
    const p = STORES[id] ? HUB.rows(STORES[id]) : FILES.includes(id) ? HUB.file(id) : null;
    if (!p) { DATA[id] = { status: 'missing', data: [] }; return; }
    p.then((j) => { if (!['nation', 'summer', 'games', 'rivals', 'bounce', 'library'].includes(id) && j && !Array.isArray(j) && Array.isArray(j.rows)) j = j.rows; DATA[id] = { status: 'ok', data: j }; schedule(); })
      .catch((e) => { console.error(id, e); DATA[id] = { status: 'error', data: [], message: String(e && e.message || e) }; schedule(); });
  };
  // players = the board file plus anyone a coach added from Nationwide (their rows live with the staff saves)
  let mix = null;
  const players = () => {
    load('players'); load('added'); const p = DATA.players || { status: 'loading', data: [] }, a = DATA.added;
    const pk = window.HB_PEEK || null; if (p.status !== 'ok' || !a || a.status !== 'ok' || (!pk && !a.data.some((r) => !r.off))) return p;
    if (mix && mix.p === p.data && mix.a === a.data && mix.k === pk) return mix.out;
    const have = new Set(p.data.map((r) => String(r.id))); const more = a.data.filter((r) => !r.off && !have.has(String(r.id))); if (pk && !have.has(String(pk.id)) && !more.some((r) => String(r.id) === String(pk.id))) more.push(pk); mix = { p: p.data, a: a.data, k: pk, out: { status: 'ok', data: p.data.concat(more) } }; return mix.out;
  };
  const data = (id) => {
    if (id === 'players') return players();
    const c = CALCS[id];
    if (!c) { load(id); return DATA[id] || { status: 'loading', data: [] }; }
    const ins = c.inputs.map(data);
    const bad = ins.find((x) => x.status === 'error' || x.status === 'missing');
    if (bad) return { status: bad.status, data: null, message: bad.message };
    if (ins.some((x) => x.status !== 'ok')) return { status: 'loading', data: null };
    const keys = ins.map((x) => x.data);
    if (!c.keys || c.keys.some((k, i) => k !== keys[i])) {
      try { c.memo = { status: 'ok', data: c.fn(...keys) }; } catch (e) { console.error('calc', id, e); c.memo = { status: 'error', data: null, message: String(e) }; }
      c.keys = keys;
    }
    return c.memo;
  };
  const isHidden = (el) => !!el.closest('[hidden]');
  const widths = new WeakMap();
  const ro = new ResizeObserver((ents) => ents.forEach((e) => { const w = Math.round(e.contentRect.width), prev = widths.get(e.target); widths.set(e.target, w); if (prev !== undefined && prev !== w && !isHidden(e.target)) runOne(e.target.dataset.draw, e.target); }));
  const runOne = (name, el) => { const fn = DRAWS[name]; if (!fn || !live || isHidden(el)) return; try { fn(el); } catch (e) { console.error('draw', name, e); } if (!el.__ro) { el.__ro = 1; ro.observe(el); } };
  const runName = (name) => document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => runOne(name, el));
  const runAll = () => { LISTEN.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); Object.keys(DRAWS).forEach(runName); };

  window.dash = {
    data, calc(id, s) { CALCS[id] = { inputs: s.inputs || [], fn: s.fn }; }, loader() {},
    draw(name, fn) { if (typeof fn === 'function') { DRAWS[name] = fn; schedule(); } else runName(name); },
    onData(fn) { LISTEN.push(fn); schedule(); },
    params() { return PARAMS; },
    setParams(o) { PARAMS = Object.assign({}, PARAMS, o); schedule(); },
    resetParams() { PARAMS = {}; schedule(); },
    setLink(n) { try { history.replaceState(null, '', '#' + n); } catch (e) { /* ignore */ } },
    refresh(id) { delete DATA[id]; schedule(); }, colors: ['#e3264f', '#c9d3e2', '#8fb4ea', '#5c7598']
  };
  new MutationObserver((ms) => { if (ms.some((m) => m.oldValue !== null && !m.target.hasAttribute('hidden') && (m.target.dataset.draw || m.target.querySelector('[data-draw]')))) schedule(); })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });

  // saves: write, then show the new row straight away
  const collOf = (path) => Object.keys(STORES).find((k) => STORES[k] === path);
  const apply = (path, id, row) => { const k = collOf(path); if (!k || !DATA[k] || DATA[k].status !== 'ok') return; const L = DATA[k].data.filter((r) => String(r.id) !== String(id)); L.push(Object.assign({}, row, { id: String(id) })); DATA[k] = { status: 'ok', data: L }; schedule(); };
  const uid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  window.claude = { use: async (what) => what === 'user' ? { name: async () => HUB.name() } : {
    doc: (p) => ({ set: async (row) => { const i = p.lastIndexOf('/'); const coll = p.slice(0, i), id = p.slice(i + 1); const k = collOf(coll); const base = k && DATA[k] && DATA[k].status === 'ok' ? DATA[k].data.find((r) => String(r.id) === String(id)) : null; const saved = await HUB.put(coll, id, row, base); apply(coll, id, saved || row); } }),
    collection: (p) => ({ add: async (row) => { const id = uid(); await HUB.put(p, id, row); apply(p, id, row); } })
  } };

  // pick up other coaches' changes without a reload
  const pull = () => { if (!live || document.hidden) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    Object.keys(STORES).forEach((k) => { if (!DATA[k] || DATA[k].status === 'loading') return; HUB.rows(STORES[k]).then((j) => { if (JSON.stringify(j) !== JSON.stringify(DATA[k].data)) { DATA[k] = { status: 'ok', data: j }; schedule(); } }).catch(() => {}); }); };
  window.HUB_PULL = pull; setInterval(pull, 60000); document.addEventListener('visibilitychange', pull);

  // once the page is up, fetch the rest too, so every page opens with no signal later
  window.HUB_START = () => { live = true; runAll(); setTimeout(() => { if (live) [...FILES, ...Object.keys(STORES)].forEach(load); }, 4000); };
  window.HUB_STOP = () => { live = false; Object.keys(DATA).forEach((k) => delete DATA[k]); Object.values(CALCS).forEach((c) => { c.keys = null; c.memo = null; }); PARAMS = {}; };
})();
