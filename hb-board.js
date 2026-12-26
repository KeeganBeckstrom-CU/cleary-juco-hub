// ---------- Board: the Impact x Gettable grid and the list ----------
(function () {
  const HB = window.HB;
  const n = HB.num;
  // players passing the board filters (not the quadrant)
  HB.pool = () => {
    const d = dash.data('players'); const sc = HB.sc(); if (d.status !== 'ok' || !sc) return null;
    const f = HB.p(); const nd = f.need ? HB.needs() : null;
    return d.data.map((r) => [r, sc.get(String(r.id))]).filter(([r, s]) => {
      if (!s || s.status !== 'Available' || s.impact === null) return false;
      if (f.full && !s.full) return false;
      if (f.role !== 'all' && r.role !== f.role && !(r.role === 'Two-way')) return false;
      if (f.pos !== 'all' && HB.pb(r) !== f.pos) return false;
      if (f.dist !== 'any' && (s.miles === null || s.miles > +f.dist)) return false;
      if (nd) { const o = nd[HB.pb(r)]; if (!o || o.open <= 0) return false; }
      return true;
    });
  };
  // available players with no Impact: too few at-bats or innings last year, or no line on file
  HB.unrated = () => {
    const d = dash.data('players'); const sc = HB.sc(); if (d.status !== 'ok' || !sc) return null;
    const f = HB.p(); const nd = f.need ? HB.needs() : null;
    return d.data.map((r) => [r, sc.get(String(r.id))]).filter(([r, s]) => {
      if (!s || s.status !== 'Available' || s.impact !== null) return false;
      if (f.role !== 'all' && r.role !== f.role && r.role !== 'Two-way') return false;
      if (f.pos !== 'all' && HB.pb(r) !== f.pos) return false;
      if (f.dist !== 'any' && (s.miles === null || s.miles > +f.dist)) return false;
      if (nd) { const o = nd[HB.pb(r)]; if (!o || o.open <= 0) return false; }
      return true;
    });
  };
  HB.lineOf = (r) => { const b = HB.obj(r.bat) || {}, p = HB.obj(r.pit) || {}; const pa = HB.num(r.PA) ?? HB.num(b.PA), ip = HB.num(r.IP) ?? HB.num(p.IP); return [pa ? pa + ' PA' : null, ip ? ip + ' IP' : null].filter(Boolean).join(', ') || 'no 2026 line'; };
  const fkey = () => { const f = HB.p(); return [f.quad, f.role, f.pos, f.dist, f.need, f.full, f.all].join('|'); };

  dash.draw('boardGrid', (el) => {
    const L = HB.pool(); if (!L) { HB.loading(el, 'players'); return; }
    const W = el.clientWidth || 700;
    if (HB.memo(el, [HB.dd('hb'), HB.dd('players'), HB.dd('board'), fkey(), W])) return;
    el.replaceChildren(); const f = HB.p();
    const H = Math.max(300, Math.min(440, W * 0.55)); const m = { t: 16, r: 16, b: 40, l: 44 };
    const ext = d3.extent(L, ([, s]) => s.impact);
    const x = d3.scaleLinear().domain([0, 100]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([Math.min(80, (ext[0] || 80) - 3), Math.max(140, (ext[1] || 140) + 3)]).range([H - m.b, m.t]).nice();
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('aria-label', 'Available JUCO targets by Gettable (across) and Impact (up)');
    // quadrants
    const qx = x(HB.GET), qy = y(HB.IMP);
    [[qx, m.t, W - m.r - qx, qy - m.t, 'Top priority', 'TOP PRIORITY', 'end', W - m.r - 8, m.t + 16], [m.l, m.t, qx - m.l, qy - m.t, 'Long shot', 'LONG SHOTS', 'start', m.l + 8, m.t + 16], [qx, qy, W - m.r - qx, H - m.b - qy, 'Depth', 'DEPTH', 'end', W - m.r - 8, H - m.b - 8], [m.l, qy, qx - m.l, H - m.b - qy, 'Pass', 'PASS', 'start', m.l + 8, H - m.b - 8]].forEach(([rx, ry, rw, rh, q, lab, anc, tx, ty]) => {
      svg.append('rect').attr('x', rx).attr('y', ry).attr('width', Math.max(0, rw)).attr('height', Math.max(0, rh)).attr('fill', q === 'Top priority' ? 'rgba(179,8,56,.14)' : 'rgba(255,255,255,.015)').attr('class', 'hb-quadr' + (f.quad === q ? ' on' : '')).style('cursor', 'pointer').on('click', () => dash.setParams({ quad: q, all: false }));
      svg.append('text').attr('x', tx).attr('y', ty).attr('text-anchor', anc).attr('class', 'hb-qlab' + (q === 'Top priority' ? ' hot' : '')).text(lab);
    });
    svg.append('line').attr('x1', qx).attr('x2', qx).attr('y1', m.t).attr('y2', H - m.b).attr('class', 'hb-qline');
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', qy).attr('y2', qy).attr('class', 'hb-qline');
    svg.append('g').attr('class', 'hb-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(5).tickSize(0).tickPadding(8));
    svg.append('g').attr('class', 'hb-axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(8));
    svg.append('text').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').attr('class', 'hb-atitle').text('GETTABLE →');
    svg.append('text').attr('x', 6).attr('y', m.t - 4).attr('class', 'hb-atitle').text('↑ IMPACT');
    const tip = HB.el('div', 'hb-tip'); el.append(tip);
    const dots = svg.append('g').selectAll('circle').data(L.filter(([, s]) => s.impact >= y.domain()[0])).join('circle')
      .attr('cx', ([, s]) => x(s.get)).attr('cy', ([, s]) => y(Math.min(s.impact, y.domain()[1])))
      .attr('r', ([, s]) => s.quad === f.quad ? 5 : 3.2)
      .attr('fill', ([, s]) => HB.QUAD[s.quad]).attr('fill-opacity', ([, s]) => s.quad === f.quad ? 0.95 : 0.35)
      .attr('stroke', '#001634').attr('stroke-width', 1).style('cursor', 'pointer')
      .on('click', (ev, [r]) => HB.open(r.id))
      .on('mouseenter', (ev, [r, s]) => {
        tip.replaceChildren(); const hd = HB.el('div', 'hd'); hd.append(HB.logo(r, 26)); const t = HB.el('div'); t.append(HB.el('b', '', r.name), HB.el('small', '', [r.pos || r.role, r.juco].filter(Boolean).join(' · '))); hd.append(t); tip.append(hd);
        tip.append(HB.el('div', 'ln', `Impact ${s.impact} · Gettable ${s.get}`), HB.el('div', 'ln dim', [s.quad, s.miles !== null ? s.miles + ' mi from Howell' : null].filter(Boolean).join(' · ')));
        const px = x(s.get), py = y(s.impact); tip.style.left = Math.max(0, Math.min(W - 230, px + 12)) + 'px'; tip.style.top = Math.max(0, py - 10) + 'px'; tip.style.opacity = 1;
      })
      .on('mouseleave', () => { tip.style.opacity = 0; });
    if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches && !el.dataset.played) { el.dataset.played = '1'; dots.attr('r', 0).transition().duration(500).delay((d, i) => Math.min(400, i * 0.6)).attr('r', ([, s]) => s.quad === f.quad ? 5 : 3.2); }
  });

  dash.draw('quadCounts', (el) => {
    const L = HB.pool(); el.replaceChildren(); if (!L) return;
    const c = {}; L.forEach(([, s]) => { c[s.quad] = (c[s.quad] || 0) + 1; });
    el.textContent = ['Top priority', 'Long shot', 'Depth', 'Pass'].map((q) => `${q} ${c[q] || 0}`).concat(`Unrated ${(HB.unrated() || []).length}`).join('  ·  ');
  });

  dash.draw('boardList', (el) => {
    const un = HB.p().quad === 'Unrated'; const L0 = un ? HB.unrated() : HB.pool(); if (!L0) { HB.loading(el, 'players'); return; }
    if (HB.memo(el, [HB.dd('hb'), HB.dd('players'), HB.dd('board'), HB.dd('contacts'), HB.dd('season'), fkey(), el.clientWidth < 620])) return;
    el.replaceChildren(); const f = HB.p(); const bm = HB.board(); const nd = HB.needs();
    const bonus = (r) => f.need ? 5 * Math.min(3, (nd[HB.pb(r)] || {}).open || 0) : 0;
    const L = L0.filter(([, s]) => un || f.quad === 'all' || s.quad === f.quad).sort((a, b) => un ? b[1].get - a[1].get || String(a[0].name).localeCompare(String(b[0].name)) : (b[1].impact + bonus(b[0])) - (a[1].impact + bonus(a[0])) || b[1].get - a[1].get);
    if (!L.length) { el.append(HB.el('div', 'hb-empty', 'Nobody matches. Try another box on the grid, a wider distance, or ' + (un ? 'another position.' : 'turn off "Full seasons only".'))); return; }
    const shown = f.all ? L : L.slice(0, 60);
    const hd = HB.el('div', 'hb-lhead'); ['', 'Player', 'Impact', 'Gettable', 'Miles', 'Where he stands'].forEach((h) => hd.append(HB.el('span', '', h))); el.append(hd);
    shown.forEach(([r, s], i) => {
      const b = bm.get(String(r.id)) || {};
      const row = HB.el('button', 'hb-lrow'); row.type = 'button'; row.addEventListener('click', () => HB.open(r.id));
      row.append(HB.el('span', 'rk', String(i + 1)));
      const who = HB.el('span', 'who'); who.append(HB.logo(r, 34)); const t = HB.el('span', 'tx'); const nb = HB.el('b'); nb.append(HB.el('span', 'hb-pos', r.pos || r.role || '—'), document.createTextNode(r.name)); const tg = HB.trendTag(r); if (tg) nb.append(tg); t.append(nb, HB.el('small', '', [un ? HB.lineOf(r) : null, r.bt, r.juco, (r.xh || r.ig) ? (r.xh ? 'X @' + r.xh : 'IG @' + r.ig) : null].filter(Boolean).join(' · '))); who.append(t); row.append(who);
      const meter = (v, lo, hi, cls) => { const w = HB.el('span', 'meter ' + cls); const bar = HB.el('i'); bar.style.width = Math.max(4, Math.min(100, 100 * (v - lo) / (hi - lo))) + '%'; w.append(HB.el('b', '', String(v)), HB.el('span', 'track')); w.lastChild.append(bar); return w; };
      row.append(un ? HB.el('span', 'meter imp', '—') : meter(s.impact, 80, 140, 'imp'), meter(s.get, 0, 100, 'get'));
      row.append(HB.el('span', 'mi', s.miles === null ? '—' : s.miles + (s.from === 'JUCO' ? '*' : '')));
      row.append(HB.el('span', 'stg' + (b.stage ? ' on' : ''), b.stage ? HB.SAY[b.stage] || b.stage : '—'));
      const wrap = HB.el('div', 'hb-lwrap'); wrap.append(row, HB.cmpBtn(r)); el.append(wrap);
    });
    el.append(HB.el('p', 'hb-note', `${d3.format(',')(L.length)} players${L.length > shown.length ? `, showing the top ${shown.length}` : ''}. ${un ? 'No Impact score yet, usually because he had too few at-bats or innings in 2026 or has no line on file. Sorted by Gettable.' : 'Sorted by Impact'}${un ? '' : f.need ? ' plus 5 per open roster spot at his position (up to 3).' : '.'} * = miles to his JUCO (no hometown on file).`));
  });
})();
