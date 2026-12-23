#!/usr/bin/env python3
"""Builds season.json (this spring's lines for the players on the board) from Baseball Cube team pages.

  python3 weekly_stats.py urls 2027 cube_teams.json                 -> the pages to fetch, one per line
  python3 weekly_stats.py build pages.json roster.js out.json 2027-02-22 [last_season.json]

pages.json : the fetched pages, {"ops":[{"target":url,"data":{"markdown":...}}]} (a Firecrawl job) or
             [{"url":..., "markdown":...}]
roster.js  : stats.js from the public Great Lakes JUCO Stats site (names and team ids only are used)
Nothing private is read or written here. season.json is loaded by a signed-in coach on the site.
"""
import json, re, sys, unicodedata
from collections import defaultdict

NICK = dict(matthew='matt', michael='mike', joseph='joe', christopher='chris', nicholas='nick', zachary='zach', zack='zach', zac='zach', joshua='josh', jacob='jake', benjamin='ben', samuel='sam', william='will', thomas='tom', anthony='tony', alexander='alex', andrew='drew', daniel='dan', cameron='cam', nathan='nate', nathaniel='nate', jonathan='jon', robert='bobby', maxwell='max', theodore='theo', charles='charlie', timothy='tim', patrick='pat', gregory='greg', steven='steve', dominic='dom', dominick='dom')
def clean(s): return re.sub(r'\s+', ' ', re.sub(r"[^a-z ]", ' ', unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower().replace("'", ''))).strip()
def key(s):
    a = re.sub(r'\b(jr|sr|ii|iii|iv)\b', '', clean(s)).split()
    return ' '.join([NICK.get(a[0], a[0])] + a[1:]) if a else ''
def num(v):
    v = str(v).replace(',', '').strip()
    if v in ('', '-', '--', '\\-') or 'premium' in v: return None
    try: f = float(v)
    except ValueError: return None
    return int(f) if f == int(f) and '.' not in v else f
def outs(ip):
    m = re.match(r'(\d+)(?:\.(\d))?$', str(ip).strip()); return int(m[1]) * 3 + int(m[2] or 0) if m else None

def tables(md):
    """every table whose header row starts with # and player: yields (header names, rows of cells)"""
    head = None
    for line in md.split('\n'):
        if not line.startswith('|'): continue
        c = [re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', x).replace('<br>', ' ').strip() for x in line.strip().strip('|').split('|')]
        if len(c) > 2 and c[0] == '#' and c[1].lower() == 'player': head = [x.lower() for x in c]; continue
        if head and len(c) >= len(head) - 1 and c[1] and not set(c[0]) <= set('- :'): yield head, dict(zip(head, c))

def team_page(md):
    bat, pit, bio = {}, {}, {}
    for h, r in tables(md):
        nm = r['player']
        if 'ab' in h and 'obp' in h:
            bat[nm] = dict(G=num(r.get('g')), PA=num(r.get('pa')), AB=num(r.get('ab')), H=num(r.get('h')), D=num(r.get('2b')), T=num(r.get('3b')), HR=num(r.get('hr')), RBI=num(r.get('rbi')), SB=num(r.get('sb')), BB=num(r.get('bb')), SO=num(r.get('so')), HBP=num(r.get('hbp')), BA=num(r.get('avg')), OBP=num(r.get('obp')), SLG=num(r.get('slg')))
            bio.setdefault(nm, {}).update(cls=r.get('class'), ba=r.get('ba'))
        elif 'ip' in h and 'era' in h:
            o = outs(r.get('ip')); p = dict(G=num(r.get('g')), GS=num(r.get('gs')), IP=r.get('ip'), outs=o, ERA=num(r.get('era')), H=num(r.get('h')), HR=num(r.get('hr')), BB=num(r.get('bb')), SO=num(r.get('so')), HBP=num(r.get('hb')))
            if o is not None: p['BF'] = o + (p['H'] or 0) + (p['BB'] or 0) + (p['HBP'] or 0)
            pit[nm] = p; bio.setdefault(nm, {}).update(cls=r.get('class'), th=r.get('th'))
        elif 'place' in h or 'born' in h:
            bio.setdefault(nm, {}).update({k: r.get(k) for k in ('class', 'pos', 'ht', 'wt', 'ba', 'th', 'place') if r.get(k)})
    return bat, pit, bio

def pages(path):
    d = json.load(open(path))
    for o in (d['ops'] if isinstance(d, dict) else d):
        yield o.get('target') or o.get('url') or '', ((o.get('data') or {}).get('markdown') if 'data' in o else o.get('markdown')) or ''

def build(pg, roster, out, as_of, prev=None, teams=None):
    t = open(roster).read(); J = json.loads(t[t.index('{'):t.rindex('}') + 1])
    where = {v: k for k, v in teams.items()}  # Baseball Cube id -> team id
    by = defaultdict(list)
    for p in J['players']: by[key(p['name'])].append(p)
    old = {}
    if prev:
        q = json.load(open(prev)); old = {r['gid']: r for r in (q['rows'] if isinstance(q, dict) else q)}
    rows, seen, empty = {}, 0, []
    for url, md in pages(pg):
        m = re.search(r'stats_college/\d{4}~(\d+)', url)
        if not m: continue
        tid = where.get(m[1]); bat, pit, _ = team_page(md); seen += 1
        if not bat and not pit: empty.append(tid or m[1]); continue
        for nm in set(bat) | set(pit):
            c = by.get(key(nm), []); here = [p for p in c if p['sid'] == tid]
            # his own JUCO first; a name found at only one other JUCO is a player who moved
            hit = here if len(here) == 1 else (c if len(c) == 1 and not here else [])
            if len(hit) != 1: continue
            gid = hit[0]['id']; moved = hit[0]['sid'] != tid
            if gid in rows and moved: continue
            r = dict(gid=gid, asOf=as_of)
            if moved: r['at'] = tid
            if nm in bat and (bat[nm]['PA'] or 0) > 0: r['h'] = bat[nm]
            if nm in pit and (pit[nm]['outs'] or 0) > 0: r['p'] = pit[nm]
            if 'h' in r or 'p' in r:
                o = old.get(gid)
                if o: r['prev'] = {k: o[k] for k in ('asOf', 'h', 'p') if k in o}
                rows[gid] = r
    json.dump(dict(asOf=as_of, rows=list(rows.values())), open(out, 'w'), separators=(',', ':'))
    print(f'{seen} team pages read, {len(rows)} players with a line. No stats posted yet: {len(empty)} teams {empty}')
    if not rows: print('STOP: nothing to load. Leave the current file on the site as it is.')
    return rows

if __name__ == '__main__':
    a = sys.argv[1:]
    here = __file__.rsplit('/', 1)[0] if '/' in __file__ else '.'
    T = json.load(open(here + '/cube_teams.json'))
    if a[0] == 'urls':
        for t, i in T.items(): print(f'https://www.thebaseballcube.com/content/stats_college/{a[1]}~{i}/')
    else: build(a[1], a[2], a[3], a[4], a[5] if len(a) > 5 else None, T)
