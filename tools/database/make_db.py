"""Builds cleary_recruiting.db from every source file, then the hub's library.json."""
from export import *
import gzip
fn='/home/claude/db/out/cleary_recruiting.db'
if os.path.exists(fn): os.remove(fn)
c=sqlite3.connect(fn);cnt={}
def table(name,cols,rows,idx=()):
    rows=[tuple(json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict)) else v for v in r) for r in rows]
    c.execute(f'create table {name} ('+','.join(f'"{x}"' for x in cols)+')');c.executemany(f'insert into {name} values ('+','.join('?'*len(cols))+')',rows)
    for i in idx: c.execute(f'create index {name}_{i} on {name}("{i}")')
    cnt[name]=len(rows)
def dicts(name,L,skip=(),idx=()):
    cols=[]
    for r in L:
        for k in r:
            if k not in cols and k not in skip and k.lower() not in [x.lower() for x in cols]: cols.append(k)
    table(name,cols,[[r.get(k) for k in cols] for r in L],idx)
# 2026 JUCO season
T={}
for p in P: T.setdefault(p['tid'],[p['tid'],p['juco'],p['jst'],p['conf'],0]);T[p['tid']][4]+=1
table('juco_teams_2026',['team_id','name','state','league','players'],T.values(),['team_id'])
table('juco_players_2026',['cube_id','name','team_id','juco','juco_state','league','class','position','height','weight','hometown','miles_to_howell','bats','throws','throws_from','high_school','pbr','impact_est','board_id'],[[p['cube'],p['name'],p['tid'],p['juco'],p['jst'],p['conf'],p['cls'],p['pos'],p['ht'],p['wt'],p['home'],p['mi'],p['bats'],p['throws'],p.get('thsrc') or ('Baseball Cube' if p['throws'] else ''),p.get('hs'),p.get('pbr'),p['imp'],(match(p) or {}).get('id')] for p in P],['cube_id','name'])
hk=['g','pa','ab','r','h','2b','3b','hr','rbi','sb','cs','bb','so','hbp','sf','sh','avg','obp','slg','opsp','opsd','k','bbp'];pk=['g','gs','w','l','sv','ip','h','r','er','hr','bb','so','hb','era','pk','pbb','kbb']
table('juco_batting_2026',['cube_id','team_id']+hk[:-4]+['ops_plus','ops_plus_d1','k_pct','bb_pct','impact_est'],[[p['cube'],p['tid']]+[p['h'].get(k) for k in hk]+[p['iH']] for p in P if p.get('h')],['cube_id'])
table('juco_pitching_2026',['cube_id','team_id']+pk[:-3]+['k_pct','bb_pct','k_bb_pct','impact_est'],[[p['cube'],p['tid']]+[p['p'].get(k) for k in pk]+[p['iP']] for p in P if p.get('p')],['cube_id'])
# nationwide movers, 2015-2026
A=json.load(open(UP+'juco-nationwide/juco-all.json'));pp=A['players'];names=[];bat=[];pit=[]
for i,v in pp['p'].items():
    names.append([i,v[0],v[1]])
    for r in v[2]: bat.append([i]+list(r))
    for r in v[3]: pit.append([i]+list(r))
table('movers',['cube_id','name','last_team_id'],names,['cube_id','name']);table('movers_batting',['cube_id']+pp['BF'],bat,['cube_id']);table('movers_pitching',['cube_id']+pp['PF'],pit,['cube_id'])
table('league_totals',['league_season','batting','pitching'],[[k,v.get('bat'),v.get('pit')] for k,v in A['lgT'].items()])
table('league_strength',['league','d1_scale_shift'],[[k,v['s']] for k,v in SW['leagues'].items()])
# summer
dicts('summer_batting_2026',X.SH);dicts('summer_pitching_2026',X.SP)
# NAIA
N=X.N;hist=json.load(open(UP+'naia_history_2022_2026.json'))
table('naia_batting_2026',['player','team','x','position','class','y']+list(N['HK']),[(list(r)+[None]*99)[:6+len(N['HK'])] for r in N['hit']],['team']);table('naia_pitching_2026',['player','team','x','position','class','y']+list(N['PK']),[(list(r)+[None]*99)[:6+len(N['PK'])] for r in N['pit']],['team'])
def flat(h):
    out=[]
    for yr,v in (h.items() if isinstance(h,dict) else enumerate(h)):
        out.append([str(yr),v])
    return out
for side,ks,nm in(('h','HK','naia_batting_2022_26'),('p','PK','naia_pitching_2022_26')):
    rows=[[y]+list(r) for y,v in hist['HX'].items() for r in v.get(side,[])];w=max(map(len,rows));cols=['season','player_id','player','team','class','position']+hist['KEYS'][ks];cols+=[f'x{i}' for i in range(w-len(cols))];table(nm,cols[:max(w,len(cols))],[(r+[None]*99)[:max(w,len(cols))] for r in rows],['player_id'])
table('naia_openings',['team','conference','player','side','position','class_2026','leaves','line','whac_2027_status'],[[t['team'],t['conf'],p[0],p[1],p[2],p[3],{'now':'before 2027','after27':'after 2027','back':'back in 2028'}.get(p[4],'unknown'),p[5],p[6]] for t in X.R for p in t['players']])
for f,nm in(('w_players','whac_players_2027'),('w_newcomers','whac_newcomers'),('w_teams','whac_teams'),('w_rec_players','whac_recruits_2022_on')): dicts(nm,json.load(open(X.W+f+'.json')))
# schedules, PBR, board, history
dicts('games_2027',GA,idx=['d']);table('pbr_pitchers_2024_25',['name','state','high_school','class','listed_position','commitment','profile','found_under'],[[r[0],r[1],r[2],r[3],r[4],r[5],r[6],pos] for pos,r in ((x[2],r) for x,s in [(q,sum(y[3] for y in JP['counts'][:k])) for k,q in enumerate(JP['counts'])] for r in JP['rows'][s:s+x[3]])],['name'])
for f,nm in(('pbr-study-full.json.gz','pbr_study'),('pbr-full-profiles.json.gz','pbr_profiles'),('pbr-roster-profiles.json.gz','pbr_roster_profiles')):
    j=json.load(gzip.open(UP+f));L=list(j.values()) if isinstance(j,dict) else j
    if len(L)<20 and L and isinstance(max(L,key=lambda x:len(x) if hasattr(x,'__len__') else 0),(list,dict)): L=max(L,key=lambda x:len(x) if hasattr(x,'__len__') else 0);L=list(L.values()) if isinstance(L,dict) else L
    if L and isinstance(L[0],dict): dicts(nm,L)
    else: table(nm,['json'],[[x] for x in L])
for k,nm in(('players','board_players'),('teams','great_lakes_jucos'),('four','four_years'),('glxfer','great_lakes_placements'),('outcomes','placement_results'),('programs','juco_programs'),('roster','cleary_roster')): dicts(nm,S_[k])
dicts('board_scores',S_['hb'],idx=['id']);dicts('bounce_backs',BO)
table('commitment_checks',['cube_id','name','checked','committed_to','commit_date','source','now_at_juco','earlier_school','hs_class'],[[p['cube'],p['name'],p['ck']['d'],*(p['ck'].get('cm') or [None]*3),(p['ck'].get('mv') or [None])[0],p['ck'].get('pv'),p['ck'].get('hc')] for p in P if p.get('ck')])
SRC=[('juco_*_2026','The Baseball Cube 2026 team pages','2026-12-25'),('movers*, league_*','The Baseball Cube, nationwide study','2026'),('summer_*','2026 Summer League Recruiting Board','2026'),('naia_*','NAIA stats 2022-2026','2026'),('whac_*','WHAC Baseball 2027 project','2026-12-04'),('games_2027','MCCAA, Region 24 and Tri-C schedules','2026-12-25'),('pbr_*','Prep Baseball Report','2026-12-25'),('board_*, great_lakes_*, four_years, placement_results, juco_programs, cleary_roster','JUCO Home Base snapshot','2026-12-25'),('bounce_backs','School roster pages','2026-12-24')]
table('sources',['tables','source','as_of'],SRC);c.commit()
for t,k in cnt.items(): assert c.execute(f'select count(*) from {t}').fetchone()[0]==k
print(c.execute('pragma integrity_check').fetchone(),os.path.getsize(fn)//10**6,'MB');print(cnt)
A_=lambda i:'https://claude.ai/artifact/'+i
hd=sum(1 for r in N_ if r['b']=='P?')
G_=json.load(open('/home/claude/db/library_links.json')) # kept out of the repo: links to private pages
DT=[dict(c=cnt['juco_players_2026'],n='JUCO players, 2026 season',note=f"{len(T)} teams, with stats, hometown and class where listed"),dict(c=cnt['movers'],n='JUCO players who reached a four-year school',note='2015 to 2026, every season of stats'),dict(c=cnt['board_players'],n='Players on our board',note='2027 class'),dict(c=cnt['summer_batting_2026']+cnt['summer_pitching_2026'],n='Summer ball stat lines',note='22 leagues, 2026'),dict(c=cnt['naia_batting_2026']+cnt['naia_pitching_2026'],n='NAIA stat lines, 2026',note='Every team. 2022 to 2025 are in the database too'),dict(c=cnt['pbr_pitchers_2024_25'],n='Prep Baseball pitchers',note='High school classes of 2024 and 2025, used to find throwing hands'),dict(c=cnt['great_lakes_placements'],n='Great Lakes JUCO transfers',note='2017 to 2027'),dict(c=cnt['games_2027'],n='2027 JUCO games',note=f'{len(X.full)} full schedules'),dict(c=cnt['whac_players_2027'],n='WHAC players with a 2027 status',note='Checked Dec 4, 2026')]
aw=sum(1 for r in N_ if r.get('mi') is not None and r['mi']<=300 and r['s'] not in('MI','OH','IN','IL','WI'))
print('hand unknown',hd,'midwest far',aw)
cks=sum(1 for p in P if p.get('ck') and str(p['cls']).endswith('FR'));lks=sum(1 for r in N_ if r.get('lk'))
GAP=[f'Throwing hand: {hd:,} freshman pitchers from the rest of the country still have none on file. {lks} of them have a likely one.','2027 schedules: Ohio (except Tri-C) and most of northern Illinois aren’t in. Those schools’ sites ask not to be read by machines, or had nothing up on Dec 25.','2026-27 rosters: Madonna and Cornerstone still showed last year’s when we looked on Dec 25.',f'Commitments: players on the board get checked every week. In the rest of the country, {cks} were looked up on Dec 25.']
D('library.json',dict(made=today,groups=G_,data=DT,gaps=GAP))
