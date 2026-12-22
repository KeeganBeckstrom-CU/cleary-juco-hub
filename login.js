/* Coach sign-in (the Cleary PDP login). The page stays locked until an account with
   profiles.role = 'coach' signs in; the database enforces the same rule on every read and write. */
(function () {
  'use strict';
  const URL_ = 'https://bxnxbyulbjnlkydcmppn.supabase.co', KEY = 'sb_publishable_8H49HwXFPXTBM4KvjLSGGg_J0J2ZhGI';
  const BUCKET = 'juco-hub', TABLE = 'juco_hub_rows';
  let sb = null, name = 'Coach', who = null;
  try { sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'juco-hub-auth' } }); } catch (e) { sb = null; }
  const fail = (r) => { if (r.error) throw new Error(r.error.message); return r.data; };
  window.HUB = {
    name: () => name,
    file: async (id) => { const b = fail(await sb.storage.from(BUCKET).download(id + '.json')); return JSON.parse(await b.text()); },
    rows: async (coll) => { const out = []; for (let i = 0; ; i += 1000) { const d = fail(await sb.from(TABLE).select('id,data').eq('coll', coll).order('id').range(i, i + 999)); d.forEach((r) => out.push(Object.assign({}, r.data, { id: r.id }))); if (d.length < 1000) return out; } },
    put: async (coll, id, row) => { fail(await sb.from(TABLE).upsert({ coll, id: String(id), data: row })); }
  };
  const $ = (s) => document.querySelector(s);
  const say = (t, bad) => { const m = $('#lg-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); };
  const lock = (on) => { $('#lock').hidden = !on; $('#hb').hidden = on; };

  async function open(user) {
    if (who === user.id) return; who = user.id; say('Checking your account…');
    let pr = null; try { pr = fail(await sb.from('profiles').select('full_name,role').eq('id', user.id).maybeSingle()); } catch (e) { who = null; say('Couldn’t check your account: ' + e.message, true); return; }
    if (!pr || pr.role !== 'coach') { who = null; await sb.auth.signOut(); say('That login isn’t a coach account, so this page stays locked.', true); return; }
    name = pr.full_name || user.email; $('#who').textContent = name; lock(false); window.HUB_START();
  }
  function start() {
    lock(true);
    if (!sb) { say('The sign-in library didn’t load. Check your connection and reload.', true); return; }
    $('#lg').addEventListener('submit', async (e) => { e.preventDefault(); const b = $('#lg button'); b.disabled = true; say('Signing in…'); const r = await sb.auth.signInWithPassword({ email: $('#lg-em').value.trim(), password: $('#lg-pw').value }); b.disabled = false; $('#lg-pw').value = ''; if (r.error) say(r.error.message, true); });
    $('#out').addEventListener('click', () => sb.auth.signOut());
    sb.auth.onAuthStateChange((ev, s) => { if (s && s.user) setTimeout(() => open(s.user), 0); else if (who || ev === 'SIGNED_OUT') { who = null; window.HUB_STOP(); lock(true); if (ev === 'SIGNED_OUT' && !$('#lg-msg').classList.contains('bad')) say('Signed out.'); } });
    // data files: a coach can load new ones (players.json and so on) from the footer
    $('#up').addEventListener('change', async (e) => { const out = $('#upmsg'); const ok = [], bad = []; for (const f of e.target.files) { if (!/^[a-z]+\.json$/.test(f.name)) { bad.push(f.name + ' (name not recognized)'); continue; } out.textContent = 'Uploading ' + f.name + '…'; const r = await sb.storage.from(BUCKET).upload(f.name, f, { upsert: true, contentType: 'application/json' }); (r.error ? bad : ok).push(f.name + (r.error ? ' (' + r.error.message + ')' : '')); } out.textContent = (ok.length ? 'Loaded ' + ok.join(', ') + '. ' : '') + (bad.length ? 'Not loaded: ' + bad.join(', ') + '. ' : '') + (ok.length ? 'Reload to see it.' : ''); e.target.value = ''; });
  }
  window.HUB_LOGIN = start;
})();
