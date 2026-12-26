import sys,io,contextlib,datetime
sys.path.insert(0,'/home/claude/db')
from cmp import *
import extra as X
S_teams={t['id']:t for t in S_['teams']}
out='/home/claude/db/out/';os.makedirs(out,exist_ok=True)
D=lambda n,o:open(out+n,'w').write(json.dumps(o,separators=(',',':'),ensure_ascii=False)) and print(n,round(os.path.getsize(out+n)/1024),'KB',len(o['rows']) if isinstance(o,dict) and 'rows' in o else len(o))
r1=lambda v,n=1:None if v is None else round(v,n)
def pb(p):
    x=(p['pos'] or '').upper();a=re.split(r'[/,\- ]',x)[0];q,h=p.get('p'),p.get('h');pit=bool(q and q['ip']>=8 and (not h or h['pa']<30 or a in('P','RHP','LHP')))
    if pit or a in('P','RHP','LHP'): return 'LHP' if p['throws']=='L' else 'RHP' if p['throws']=='R' else 'P?'
    return 'C' if a=='C' else '1B' if a=='1B' else 'IF' if a in('2B','3B','SS','IF','INF','MIF','CIF') else 'OF' if a in('OF','LF','CF','RF') else 'UT'
# summer lines, matched on name plus a shared school word, or name plus hometown state
sm=collections.defaultdict(list)
for k,L in(('h',X.SH),('p',X.SP)):
    for r in L: sm[key(r['player'])].append((k,r))
def sfind(name,juco,home):
    c=sm.get(key(name),[]);t=jt(juco)
    return [(k,r) for k,r in c if jt(r['school'])&t or (r['level'] in('JUCO','Unknown') and home and r['state'] and home.endswith(r['state']) and r['hometown'].split(',')[0].lower()==home.split(',')[0].lower())]
def sline(k,r):
    return dict(k=k,lg=r['league'],tm=r['team'],l=[int(float(r['PA'] or 0)),r['AVG'],r['OPS'],int(float(r['HR'] or 0)),r['K%'],r['BB%']] if k=='h' else [r['IP'],r['ERA'],int(float(r['SO'] or 0)),int(float(r['BB'] or 0)),r['K9'],r['BB9']])
N_=[]
for p in P:
    if 'FR' not in p['cls']: continue
    h,q=p.get('h'),p.get('p');uh=h and h['pa']>=30;uq=q and q['ip']>=8
    if not(uh or uq): continue
    b=match(p);o=dict(i='c'+p['cube'],n=p['name'],j=p['juco'],s=p['jst'],c=p['conf'],y=p['cls'],t=p['tid'],b=pb(p),pos=p['pos'],ht=p['ht'],wt=p['wt'] if p['wt']!='0' else '',hm=p['home'],mi=p['mi'],ba=p['bats'],th=p['throws'],hs=p.get('hs'),pbr=p.get('pbr'),bd=b and b['id'],im=p['imp'])
    if p.get('thsrc'): o['ts']=1
    if p.get('lk') and not p['throws']: o['lk']=p['lk']
    if p.get('ck'): o['ck']=p['ck']
    if uh: o['H']=[int(h['pa']),r1(h['avg'],3),r1(h['obp'],3),r1(h['slg'],3),int(h['hr'] or 0),int(h['sb'] or 0),r1(h['k']),r1(h['bbp']),round(h['opsd'])]
    if uq: o['P']=[r1(q['ip']),r1(q['era'],2),int(q['so'] or 0),int(q['bb'] or 0),r1(q['pk']),r1(q['pbb']),r1(q['kbb'])]
    if p['iH'] is not None and uh and h['pa']>=50: o['iH']=p['iH']
    if p['iP'] is not None and uq and q['ip']>=15: o['iP']=p['iP']
    s=sfind(p['name'],p['juco'],p['home'])
    if s: o['su']=[sline(*x) for x in s]
    N_.append({k:v for k,v in o.items() if v not in(None,'',[])})
N_.sort(key=lambda r:-(r.get('im') or 0))
today='2026-12-25'
D('nation.json',dict(made=today,teams=len({p['tid'] for p in P}),rows=N_))
print('states',collections.Counter(r['s'] for r in N_).most_common(8),'hand unknown',sum(1 for r in N_ if r['b']=='P?'),'summer',sum(1 for r in N_ if r.get('su')),'on board',sum(1 for r in N_ if r.get('bd')))
# summer page: JUCO players, plus anyone on the board
SU=[]
for name,L in(('h',X.SH),('p',X.SP)):
    for r in L:
        bd=[b for b in B.get(key(r['player']),[]) if jt(b['juco'])&jt(r['school'])];na=[x for x in N_ if False]
        if r['level']!='JUCO' and not bd: continue
        o=sline(name,r);o.update(n=r['player'],sc=r['school'],hm=r['hometown'].replace(',',', '),pos=r.get('pos') or ('LHP' if r['throws']=='L' else 'RHP' if r['throws']=='R' else 'P'),th=r['throws'],bd=bd[0]['id'] if len(bd)==1 else None);ll=loc(o['hm']);o['mi']=mi(ll) if ll else None
        SU.append({k:v for k,v in o.items() if v not in(None,'')})
nix={}
for r in N_:
    nix.setdefault(key(r['n']),[]).append(r)
for o in SU:
    c=[r for r in nix.get(key(o['n']),[]) if jt(r['j'])&jt(o['sc'])]
    if len(c)==1: o['nt']=c[0]['i']
D('summer.json',dict(made=today,rows=SU));print('summer on board',sum(1 for o in SU if o.get('bd')),'in nationwide',sum(1 for o in SU if o.get('nt')))
GA=[dict(d=g['d'],t=g['t'],tz=g['tz'],a=g['a'][0] or '',an=S_teams[g['a'][0]]['name'] if g['a'][0] in S_teams else g['a'][1],h=g['h'][0] or '',hn=S_teams[g['h'][0]]['name'] if g['h'][0] in S_teams else g['h'][1],**({'n':1} if g['n'] else {}),**({'v':g['v']} if g['v'] and (g['n'] or 1) else {})) for g in X.games]
D('games.json',dict(made=today,full=sorted(X.full),rows=GA))
D('rivals.json',dict(made=today,rows=[r for r in X.R if r['players']]))
BO=[]
for l in open('/home/claude/db/raw/bounce.txt'):
    a=l.rstrip('\n').split('|');ll=loc(a[3]);BO.append(dict(top=int(a[0]),n=a[1],pos=a[2],hm=a[3],mi=mi(ll) if ll else None,ju=a[4],jl=a[5],to=a[6],u=a[7],note=a[8],url=a[9]))
D('bounce.json',dict(made='2026-12-24',rows=BO))
