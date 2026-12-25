/* Coach sign-in (the Cleary PDP login), private data access, offline copies and the save queue.
   The page stays locked until an account with profiles.role = 'coach' signs in; the database
   enforces the same rule on every read and write. Data kept on the device is wiped at sign-out. */
(function () {
  'use strict';
  const URL_ = 'https://bxnxbyulbjnlkydcmppn.supabase.co', KEY = 'sb_publishable_8H49HwXFPXTBM4KvjLSGGg_J0J2ZhGI';
  const BUCKET = 'juco-hub', TABLE = 'juco_hub_rows', BOARD = 'data/team/board';
  const STORE = 'jh-data-v1', QKEY = 'jh-queue', CKEY = 'jh-coach', DAYS = 7;
  let sb = null, name = 'Coach', who = null, offline = false;
  try { sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'juco-hub-auth' } }); } catch (e) { sb = null; }
  const $ = (s) => document.querySelector(s);
  const fail = (r) => { if (r.error) throw new Error(r.error.message || String(r.error)); return r.data; };
  const isNet = (e) => navigator.onLine === false || /fetch|network|load failed|timed out|connection/i.test(String((e && e.message) || e));
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timed out')), ms))]);
  const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } } };

  // ---- copies kept on this device ----
  const ck = (k) => new URL('__data/' + encodeURIComponent(k), location.href).href.split('#')[0];
  const cget = async (k) => { try { const c = await caches.open(STORE); const r = await c.match(ck(k)); return r ? { ver: r.headers.get('x-ver') || '', at: +r.headers.get('x-at') || 0, data: await r.json() } : null; } catch (e) { return null; } };
  const cput = async (k, text, ver) => { try { const c = await caches.open(STORE); await c.put(ck(k), new Response(text, { headers: { 'content-type': 'application/json', 'x-ver': ver || '', 'x-at': String(Date.now()) } })); } catch (e) { /* no room or no cache support: the page still works online */ } };
  const wipe = async () => { try { await caches.delete(STORE); } catch (e) { /* ignore */ } ls.del(QKEY); ls.del(CKEY); };

  let LIST = null; // file name -> last updated, so unchanged files aren't downloaded again
  const list = () => LIST || (LIST = within(sb.storage.from(BUCKET).list('', { limit: 100 }), 8000).then((r) => new Map(fail(r).map((f) => [f.name, f.updated_at || '']))).catch((e) => { LIST = null; throw e; }));

  // ---- queue for saves made without a signal ----
  const queue = () => { const q = ls.get(QKEY); return q && q.user === who && Array.isArray(q.items) ? q.items : []; };
  const setQueue = (items) => { const ok = ls.set(QKEY, { user: who, items }); status(); return ok; };
  const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  const diffOf = (row, base) => { const d = {}; new Set([...Object.keys(row), ...Object.keys(base || {})]).forEach((k) => { if (k !== 'id' && !same(row[k], (base || {})[k])) d[k] = row[k] === undefined ? null : row[k]; }); ['at', 'by'].forEach((k) => { if (row[k] !== undefined) d[k] = row[k]; }); return d; };
  const merge = (cur, d) => { const o = Object.assign({}, cur, d); if (Array.isArray(d.moves) && Array.isArray(cur.moves)) { const m = new Map(); cur.moves.concat(d.moves).forEach((x) => m.set(x.at + '|' + x.s, x)); o.moves = [...m.values()].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-40); } return o; };
  const send = async (q) => {
    let row = q.row;
    if (q.diff) { const cur = fail(await within(sb.from(TABLE).select('id,data').eq('coll', q.coll).eq('id', q.id).range(0, 0), 8000)); if (cur && cur[0] && cur[0].data) row = merge(cur[0].data, q.diff); }
    fail(await within(sb.from(TABLE).upsert({ coll: q.coll, id: q.id, data: row }), 8000)); return row;
  };
  let flushing = false;
  const flush = async () => {
    if (flushing || !who || !queue().length) return; flushing = true; let sent = 0;
    try { while (queue().length) { const q = queue()[0]; await send(q); setQueue(queue().slice(1)); sent++; } offline = false; } catch (e) { offline = isNet(e); if (!offline) { console.error('sync', e); note = 'A save couldn’t be sent: ' + e.message; } }
    flushing = false; if (sent && !queue().length) { note = `${sent} save${sent === 1 ? '' : 's'} sent.`; setTimeout(() => { note = ''; status(); }, 5000); if (window.HUB_PULL) window.HUB_PULL(); } status();
  };
  let note = '', dataAt = 0;
  const status = () => {
    const el = $('#sync'); if (!el) return; const n = who ? queue().length : 0; const off = offline || navigator.onLine === false;
    const t = off ? `No signal. You’re seeing the copy saved on this device${dataAt ? ' ' + new Date(dataAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}.` + (n ? ` ${n} save${n === 1 ? '' : 's'} waiting to send.` : ' Anything you log is kept and sent later.') : n ? `${n} save${n === 1 ? '' : 's'} waiting to send…` : note;
    el.textContent = t; el.hidden = !t || !who; el.classList.toggle('off', off);
  };

  window.HUB = {
    name: () => name,
    pending: () => queue().length,
    file: async (id) => {
      const c = await cget(id); let ver = null;
      try { ver = (await list()).get(id + '.json'); offline = false; } catch (e) { if (isNet(e)) { offline = true; if (c) { dataAt = Math.max(dataAt, c.at); status(); return c.data; } } if (!c && isNet(e)) throw e; }
      if (c && ver && c.ver === ver) return c.data;
      const opt = ['season', 'finds', 'nation', 'bounce', 'summer', 'games', 'rivals', 'library'].includes(id); if (ver === undefined && opt) return [];
      try { const b = fail(await sb.storage.from(BUCKET).download(id + '.json')); const t = await b.text(); const j = JSON.parse(t); cput(id, t, ver || ''); return j; } catch (e) { if (opt) return c ? c.data : []; if (c) return c.data; throw e; }
    },
    rows: async (coll) => {
      let out = [];
      try { for (let i = 0; ; i += 1000) { const d = fail(await within(sb.from(TABLE).select('id,data').eq('coll', coll).order('id').range(i, i + 999), 9000)); d.forEach((r) => out.push(Object.assign({}, r.data, { id: r.id }))); if (d.length < 1000) break; } cput('rows-' + coll, JSON.stringify(out), ''); if (offline) { offline = false; } }
      catch (e) { const c = await cget('rows-' + coll); if (!isNet(e) || !c) { if (isNet(e)) { offline = true; status(); out = []; } else throw e; } else { offline = true; out = c.data; dataAt = Math.max(dataAt, c.at); } }
      // show saves that are still waiting
      queue().filter((q) => q.coll === coll).forEach((q) => { const i = out.findIndex((r) => String(r.id) === q.id); const cur = i < 0 ? {} : out[i]; const row = Object.assign(q.diff && i >= 0 ? merge(cur, q.diff) : Object.assign({}, q.row), { id: q.id }); if (i < 0) out.push(row); else out[i] = row; });
      status(); return out;
    },
    // returns the row as saved; a board row is merged so two coaches can't wipe each other's changes
    put: async (coll, id, row, base) => {
      const q = { coll, id: String(id), row, at: Date.now() }; if (coll === BOARD) q.diff = diffOf(row, base);
      if (queue().length || navigator.onLine === false) { if (!setQueue(queue().concat(q))) throw new Error('This device is out of storage'); offline = navigator.onLine === false; status(); flush(); return row; }
      try { return await send(q); } catch (e) { if (!isNet(e)) throw e; offline = true; if (!setQueue(queue().concat(q))) throw e; return row; }
    }
  };

  const say = (t, bad) => { const m = $('#lg-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); };
  const lock = (on) => { $('#lock').hidden = !on; $('#hb').hidden = on; document.body.classList.toggle('in', !on); };
  const enter = (id, nm) => { who = id; name = nm; $('#who').textContent = nm; say(''); lock(false); window.HUB_START(); status(); flush(); };
  const kept = () => { const c = ls.get(CKEY); return c && c.id && Date.now() - c.at < DAYS * 864e5 ? c : null; };

  async function open(user) {
    if (who === user.id) return; const id = user.id; say('Checking your account…');
    let pr = null;
    try { pr = fail(await within(sb.from('profiles').select('full_name,role').eq('id', id).maybeSingle(), 9000)); }
    catch (e) { const c = kept(); if (isNet(e) && c && c.id === id) { offline = true; enter(id, c.name); return; } say('Couldn’t check your account: ' + e.message, true); return; }
    if (!pr || pr.role !== 'coach') { await wipe(); await sb.auth.signOut(); say('That login isn’t a coach account, so this page stays locked.', true); return; }
    offline = false; const nm = pr.full_name || user.email; ls.set(CKEY, { id, name: nm, at: Date.now() }); enter(id, nm);
  }
  function start() {
    lock(true);
    if (!sb) { say('The sign-in library didn’t load. Check your connection and reload.', true); return; }
    $('#lg').addEventListener('submit', async (e) => { e.preventDefault(); const b = $('#lg button'); b.disabled = true; say('Signing in…'); let r; try { r = await sb.auth.signInWithPassword({ email: $('#lg-em').value.trim(), password: $('#lg-pw').value }); } catch (x) { r = { error: x }; } b.disabled = false; $('#lg-pw').value = ''; if (r.error) say(r.error.message, true); });
    $('#out').addEventListener('click', async (e) => { const n = queue().length; const b = e.currentTarget; if (n && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `${n} unsent save${n === 1 ? '' : 's'} will be lost. Sign out anyway?`; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Sign out'; }, 6000); return; } delete b.dataset.sure; b.textContent = 'Sign out'; await wipe(); await sb.auth.signOut({ scope: 'local' }); });
    sb.auth.onAuthStateChange((ev, s) => { if (s && s.user) setTimeout(() => open(s.user), 0); else if (ev === 'SIGNED_OUT') { if (navigator.onLine === false) return; if (who) window.HUB_STOP(); who = null; LIST = null; offline = false; wipe(); lock(true); status(); if (!$('#lg-msg').classList.contains('bad')) say('Signed out.'); } });
    // no signal at start: a coach who signed in on this device in the last week gets the saved copy
    setTimeout(() => { const c = kept(); if (!who && c && navigator.onLine === false && localStorage.getItem('juco-hub-auth')) { offline = true; enter(c.id, c.name); } }, 1500);
    window.addEventListener('online', async () => { status(); try { await sb.auth.getSession(); } catch (e) { /* retried on the next save */ } LIST = null; flush(); if (window.HUB_PULL) window.HUB_PULL(); });
    window.addEventListener('offline', status); setInterval(flush, 20000);
    // data files: a coach can load new ones (players.json and so on) from the footer
    $('#up').addEventListener('change', async (e) => { const out = $('#upmsg'); const ok = [], bad = []; for (let f of e.target.files) { if (/^finds[^a-z]*\.json$/i.test(f.name)) { let j = null; try { j = JSON.parse(await f.text()); } catch (x) { j = null; } if (!j || !j.made || !Array.isArray(j.finds) || !Array.isArray(j.batches)) { bad.push(f.name + ' (not a commitment check file)'); continue; } f = new File([JSON.stringify(j)], 'finds.json', { type: 'application/json' }); } if (!/^[a-z]+\.json$/.test(f.name)) { bad.push(f.name + ' (name not recognized)'); continue; } out.textContent = 'Uploading ' + f.name + '…'; const r = await sb.storage.from(BUCKET).upload(f.name, f, { upsert: true, contentType: 'application/json' }); (r.error ? bad : ok).push(r.error ? f.name + ' (' + r.error.message + ')' : f.name); } LIST = null; e.target.value = ''; if (ok.includes('finds.json')) window.dash.refresh('finds'); out.textContent = (ok.length ? 'Loaded ' + ok.join(', ') + (ok.length === 1 && ok[0] === 'finds.json' ? '.' : '. Reload to see it.') : '') + (bad.length ? ' Not loaded: ' + bad.join(', ') : ''); const cn = $('#ck-note'); if (cn) cn.textContent = out.textContent; });
  }
  window.HUB_LOGIN = start;
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker && navigator.serviceWorker.register('sw.js').catch(() => {});
})();
