import sys,os,sqlite3,gzip,csv,math,statistics as S,datetime
sys.path.insert(0,'/home/claude/db');sys.path.insert(0,'/home/claude/work')
from jl import *
import zipcodes
Z=collections.defaultdict(list)
for z in zipcodes.list_all():
    if z['lat']:
        for n in [z['city']]+list(z.get('acceptable_cities') or []): Z[(n.lower(),z['state'])].append((float(z['lat']),float(z['long'])))
def loc(h):
    if not h or ',' not in h: return None
    n,s=h.rsplit(',',1);s=s.strip();n=n.strip().lower()
    for a in (n,n.replace('st. ','saint '),n.replace('st ','saint '),n.replace('mt. ','mount '),n.replace('ft. ','fort '),n.replace(' twp','').replace(' township','')):
        v=Z.get((a,s))
        if v: return S.median(x[0] for x in v),S.median(x[1] for x in v)
HOW=(42.6073,-83.9294)
def mi(b):
    R=3958.8;r=math.pi/180;dl=(b[0]-HOW[0])*r;dn=(b[1]-HOW[1])*r;x=math.sin(dl/2)**2+math.cos(HOW[0]*r)*math.cos(b[0]*r)*math.sin(dn/2)**2;return int(round(2*R*math.asin(math.sqrt(x))))
SW=json.load(open(UP+'juco-nationwide/sw.json'))['ops']
strength=lambda c:(SW['leagues'].get('JUCO|'+(c or '')) or {}).get('s') if c and (SW['leagues'].get('JUCO|'+c) or {}).get('s') is not None else SW['levels']['JUCO']
# ---- 2026 JUCO players
F1=UP+'juco-2026-teams (1).json';F2=UP+'juco-2026-rest.json'
P=load(F1);J1=json.load(open(F1))
for p in P: p['src']='pull1'
have2=os.path.exists(F2)
if have2:
    J2=json.load(open(F2))
    for t in J2['teams'].values():
        m=re.search(r'2026~([^/&]+)',t.get('cfh') or '');t['conf']=m[1] if m else None
    json.dump(J2,open('/tmp/j2.json','w'));Q=load('/tmp/j2.json')
    for p in Q: p['src']='pull2'
    P+=Q
print('players',len(P),'teams',len({p['tid'] for p in P}))
# league totals: from the pages' own totals when we have them, else added up from every team in the conference
LG={}
for k,v in J1['lg'].items():
    b=v['bat']
    if b.get('ab'): LG[k]=((b['h']+b['bb']+b['hbp'])/(b['ab']+b['bb']+b['hbp']+b['sf']),(b['h']+b['2b']+2*b['3b']+3*b['hr'])/b['ab'],'conference page')
agg=collections.defaultdict(lambda:collections.Counter())
for p in P:
    if p.get('h'):
        for k in('ab','h','2b','3b','hr','bb','hbp','sf'): agg[p['conf']][k]+=p['h'][k] or 0; agg['*'][k]+=p['h'][k] or 0
for c,b in agg.items():
    if c not in LG and b['ab']>1500: LG[c]=((b['h']+b['bb']+b['hbp'])/(b['ab']+b['bb']+b['hbp']+b['sf']),(b['h']+b['2b']+2*b['3b']+3*b['hr'])/b['ab'],'added up from team pages')
# throwing hands from PBR
by=collections.defaultdict(list);JP=json.load(open(UP+'pbr-pitchers-2024-25.json'));ix=0
for nm,c,pos,n in JP['counts']:
    for r in JP['rows'][ix:ix+n]: by[key(r[0])].append((pos,r[4],r[1],r[3],r[5],r[6],r[2]))
    ix+=n
if os.path.exists('/home/claude/db/raw/pbr-names.json'):
    for n,rs in json.load(open('/home/claude/db/raw/pbr-names.json')).items():
        for r in rs: by[key(r[0])].append((r[4],r[4],r[1],r[3],r[5],r[6],r[2]))
hands=collections.Counter()
for p in P:
    c=by.get(key(p['name']),[]);t=jt(p['juco']);m=[x for x in c if jt(x[4])&t]
    if len({x[5] for x in m})==1:
        x=m[0];p['pbr']=x[5];p['hs']=x[6];p['pst']=x[2]
        if p.get('p') and not p['throws']:
            L=any(y[0]=='LHP' for y in m);R=any(y[0]=='RHP' for y in m)
            if L!=R: p['throws']='L' if L else 'R';p['thsrc']='PBR';hands[p['throws']]+=1
print('hands from PBR',dict(hands))
# second Prep Baseball name search (Dec 25): 'ok' = the profile names his JUCO (right 99% of the time on known hands);
# 'likely' = the only pitcher by that name there (92% overall, 83% when it says lefty), so it is shown as a hint and never as his position
H2=json.load(open('/home/claude/db/raw/hands2.json'))
for p in P:
    if p.get('p') and not p['throws']:
        if p['cube'] in H2['ok']: p['throws'],p['pbr']=H2['ok'][p['cube']];p['thsrc']='PBR'
        elif p['cube'] in H2['likely']: p['lk']=H2['likely'][p['cube']]
print('still no hand, freshmen or not',sum(1 for p in P if p.get('p') and not p['throws']))
CK=json.load(open('/home/claude/db/raw/checks.json')) # hometown fixes and commitment lookups by Baseball Cube id
for p in P:
    p['home']=CK['home'].get(p['cube'],p['home']);p['ck']=CK['ck'].get(p['cube'])
    ll=loc(p['home']);p['mi']=mi(ll) if ll else None
    h,q=p.get('h'),p.get('p');lg=LG.get(p['conf']) or LG['*'];s=strength(p['conf'])
    p['iH']=p['iP']=None
    if h and h['ab'] and h['obp'] is not None and h['slg'] is not None:
        pa=h['pa'];h['opsp']=100*(h['obp']/lg[0]+h['slg']/lg[1]-1);h['opsd']=h['opsp']+s;h['k']=100*(h['so'] or 0)/pa;h['bbp']=100*(h['bb'] or 0)/pa
        O=round(h['opsd'])
        if pa>=30: p['iH']=round(100.26+4.8067+.2378*O+.4541*(O-100)*pa/(pa+150)+7.461-.3956*h['k']+34.8064-120.1984*h['avg']-52.4148+10.0156*math.log(pa)+.6)
    if q and q['ip']>0:
        bf=q['ip']*3+(q['h'] or 0)+(q['bb'] or 0)+(q['hb'] or 0);q['pk']=100*(q['so'] or 0)/bf;q['pbb']=100*(q['bb'] or 0)/bf;q['kbb']=q['pk']-q['pbb'];i=q['ip']
        if i>=8: p['iP']=round(100-16+.923*q['kbb']+1.957*q['kbb']*i/(i+40)-7.8+2.0123*math.log(i)+1.1)
    v=[x for x in(p['iH'] if h and h['pa']>=50 else None,p['iP'] if q and q['ip']>=15 else None) if x is not None];p['imp']=max(v) if v else None
