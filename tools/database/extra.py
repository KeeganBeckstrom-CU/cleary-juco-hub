import sys;sys.path.insert(0,'/home/claude/db')
from jl import *
import csv,datetime,html
s=open('/home/claude/Juco-Stats/stats.js').read();GLJ=json.loads(s[s.index('{'):s.rindex('}')+1]);SCH=GLJ['schools']
ABB={'hfc':['Henry Ford'],'jc':['Jackson College'],'mcc':['Macomb'],'mott':['Mott'],'sc':['Schoolcraft'],'sc4':['St. Clair County'],'acc':['Alpena'],'bay':['Bay College'],'delta':['Delta College'],'grcc':['Grand Rapids'],'mmc':['Mid Michigan'],'mcc-j':['Muskegon'],'gocc':['Glen Oaks'],'kvcc':['Kalamazoo Valley'],'kcc':['Kellogg'],'lmc':['Lake Michigan'],'lcc':['Lansing'],'mua':['Marian University Plymouth','Marian Plymouth','Ancilla'],'vu':['Vincennes'],'b-s':['Bryant & Stratton College (OH)','Bryant & Stratton (OH)'],'csc':['Clark State'],'tri-c':['Cuyahoga'],'escc':['Edison State'],'lake':['Lakeland Community','Lakeland CC'],'hock':['Hocking'],'lccc':['Lorain'],'occ':['Owens'],'tscc':['Terra'],'ssc':['South Suburban'],'mchenry':['McHenry'],'kish':['Kishwaukee'],'madison':['Madison'],'bhc':['Black Hawk'],'rvc':['Rock Valley'],'morton':['Morton'],'kankakee':['Kankakee'],'bs-wi':['Bryant & Stratton (WI)','Bryant & Stratton College (WI)','Bryant & Stratton College - Wisconsin'],'svcc':['Sauk'],'psc':['Prairie State'],'highland':['Highland - Illinois','Highland Community College - Illinois','Highland Community College (IL)','Highland Community'],'ecc':['Elgin'],'mvcc':['Moraine Valley'],'matc':['Milwaukee Area'],'ivcc':['Illinois Valley'],'sandburg':['Sandburg'],'clc':['Lake County'],'harper':['Harper'],'jjc':['Joliet'],'oakton':['Oakton'],'cod':['DuPage'],'wcc':['Waubonsee'],'jalc':['Logan'],'swic':['Southwestern Illinois'],'lakeland':['Lake Land'],'wvc':['Wabash Valley'],'frontier':['Frontier'],'ltc':['Lincoln Trail'],'rlc':['Rend Lake'],'kaskaskia':['Kaskaskia'],'sic':['Southeastern Illinois'],'olney':['Olney'],'shawnee':['Shawnee'],'heartland':['Heartland'],'parkland':['Parkland'],'icc':['Illinois Central'],'jwcc':['John Wood'],'dacc':['Danville'],'llcc':['Lincoln Land'],'lc':['Lewis & Clark','Lewis and Clark'],'src':['Spoon River'],'wtc':['Western Technical'],'triton':['Triton']}
def sid(n):
    n=re.sub(r'\s*[~*^#].*$','',n or '').strip();n=re.sub(r'^(at|vs)\s+','',n)
    if re.search(r'\bJV\b',n): return None,n
    best=None
    for k,v in ABB.items():
        for a in v:
            if a.lower() in n.lower() and (best is None or len(a)>best[1]): best=(k,len(a))
    return (best[0] if best else None),n
MON={m:i+1 for i,m in enumerate('January February March April May June July August September October November December'.split())}
G=[]
for a,aw,hm,full,cl in json.load(open(UP+'sched27-mccaa.json'))['rows']:
    m=re.search(r' on (\w+) (\d+), (\d{4})(?: at (.*))?$',a)
    if int(m[3])!=2027: continue
    neutral=(hm or '').startswith('vs ');v=re.search(r'(?:[AP]M E[SD]T|TBA)\s*(.*?)\s*(?:Live stats|Details)',full);ven=(v[1] if v else '').lstrip('~ ').replace('Region ','',1).strip()
    t=(m[4] or '').replace(' EST','').replace(' EDT','')
    G.append(dict(d=f'2027-{MON[m[1]]:02d}-{int(m[2]):02d}',t=t,tz='ET',a=sid(aw),h=sid(hm),n=1 if neutral else 0,v=ven[:90],src='MCCAA'))
for l,R_ in [(l,'Region 24') for l in open('raw/r24.txt')]+[(l,l.split('>>')[0]+' site') for l in open('raw/r4.txt')]:
    if '>>' not in l: continue
    T,r=l.strip().split('>>')
    for g in r.split(';'):
        m=re.match(r'(\d+)/(\d+)([@v])(.+?) ?(\d+(?::\d+)?[AP])?$',g)
        if not m: 
            if g: print('?',g)
            continue
        me=sid(T);op=sid(m[4]);t=m[5] or ''
        if t: x=re.match(r'(\d+)(:\d+)?([AP])',t);t=f"{x[1]}{x[2] or ':00'} {x[3]}M"
        G.append(dict(d=f'2027-{int(m[1]):02d}-{int(m[2]):02d}',t=t,tz='CT',a=me if m[3]=='@' else op,h=op if m[3]=='@' else me,n=0,v='',src=R_))
tx=json.load(open(UP+'s27_tri-c.json'))['tx'].split('\n');i=0;tc=0
M3={m[:3]:i for m,i in MON.items()}
while i<len(tx):
    m=re.match(r'(\w{3}) (\d+) \(\w+\)\s*(.*)$',tx[i])
    if m and M3.get(m[1],9)<7:
        o=tx[i+1].strip();mm=re.match(r'(VS|AT|@)\s+(.*)$',o,re.I);nm=mm[2].title() if mm else o.title();op=sid(nm);home=bool(mm and mm[1].upper()=='VS')
        G.append(dict(d=f'2027-{M3[m[1]]:02d}-{int(m[2]):02d}',t=re.sub(r' E[SD]T.*','',m[3]).strip(),tz='ET',a=op if home else ('tri-c','Cuyahoga'),h=('tri-c','Cuyahoga') if home else op,n=0,v='',src='Tri-C'));tc+=1
    i+=1
print('tri-c games',tc,[ (g['d'],g['t'],g['a'],g['h']) for g in G if g['src']=='Tri-C'][:4])
# one row a game, though both schools' pages may list it
def mins(t,tz):
    m=re.match(r'(\d+):(\d+) ([AP])M',t or '');return None if not m else (int(m[1])%12+(12 if m[3]=='P' else 0))*60+int(m[2])+(60 if tz=='CT' else 0)
U={}
for g in G:
    k=(g['d'],tuple(sorted([g['a'][0] or g['a'][1],g['h'][0] or g['h'][1]])))
    U.setdefault(k,collections.defaultdict(list))[g['src']].append(g)
games=[]
for k,by in U.items():
    best=max(by.values(),key=len)
    games+=best
print('listed',len(G),'games',len(games),'with a Great Lakes JUCO',sum(1 for g in games if g['a'][0] or g['h'][0]))
cov=collections.Counter(x for g in games for x in{g['a'][0],g['h'][0]} if x);full=set('hfc jc mcc mott sc sc4 acc bay delta grcc mmc mcc-j gocc kvcc kcc lmc lcc mua tri-c jalc swic lakeland wvc frontier ltc rlc kaskaskia sic olney shawnee heartland parkland icc jwcc dacc llcc lc src vu rvc madison'.split())
print('no games for',[x for x in full if not cov[x]],'all covered',len(full))
games.sort(key=lambda g:(g['d'],mins(g['t'],g['tz']) or 0))
# ---- rivals: NAIA teams near Cleary, who leaves after 2027
N=json.load(open(UP+'naia_2026.json'));off=6
hk={k:i+off for i,k in enumerate(N['HK'])};pk={k:i+off for i,k in enumerate(N['PK'])}
CONF={'Wolverine-Hoosier Athletic Conference':'WHAC','Crossroads League':'Crossroads','Chicagoland Collegiate Athletic Conference':'CCAC','River States Conference':'River States'}
f=lambda x:float(x or 0)
def nc(c):
    c=(c or '').lower().replace('.','').strip()
    return 'SR' if re.search(r'sr|sen|gr|5th|6th',c) else 'JR' if 'jr' in c or 'jun' in c else 'SO' if 'so' in c else 'FR' if 'fr' in c else ''
W='/home/claude/keeganbeckstrom-cu/whac-baseball-2027/data/'
wh={(re.sub(r' \(.*','',x['team']),key(' '.join(reversed([y.strip() for y in x['name'].split(',')])))):x['throws'] for x in json.load(open(W+'w_hands.json'))}
wp={(x['team'],key(x['player'])):x['status'] for x in json.load(open(W+'w_players.json'))}
WN={'Madonna (Mich.)':'Madonna','Cleary (MI)':'Cleary','Defiance College (OH)':'Defiance','Aquinas (Mich.)':'Aquinas'}
def pos(p,pit):
    p=(p or '').upper()
    if pit: return 'LHP' if 'LHP' in p or 'LEFT' in p else 'RHP' if 'RHP' in p or 'RIGHT' in p else 'P?'
    a=re.split(r'[/ ,]',p)[0]
    return 'C' if a in('C','CATCHER') else '1B' if a=='1B' else 'OF' if a in('OF','LF','CF','RF','OUTFIELD','OUTFIELDER') else 'IF' if a in('IF','INF','SS','2B','3B','MIF','CIF','INFIELD','INFIELDER') else 'UT'
R=[]
closed={'Lourdes','Siena Heights'}
for t in N['teams']:
    if t[1] not in CONF: continue
    nm=WN.get(t[0],t[0]);ps=[]
    for kind,rows in(('p',N['pit']),('h',N['hit'])):
        for r in rows:
            if r[1]!=t[0]: continue
            v=f(r[pk['ipraw']]) if kind=='p' else f(r[hk['pa']])
            if (kind=='p' and v<10) or (kind=='h' and v<40): continue
            k=key(r[0]);c=nc(r[4]);st=wp.get((nm,k),'');b=pos(r[3],kind=='p')
            if b=='P?' and wh.get((nm,k)): b='LHP' if wh[(nm,k)]=='L' else 'RHP'
            gone='now' if c=='SR' or st in('Not on the 2027 roster','Listed senior','Gone','Graduated','Grad student','On 2027 staff','Very likely at Akron') else 'after27' if c=='JR' else 'back' if c in('SO','FR') else '?'
            if st=='On the 2027 roster' and c=='SR': gone='after27'
            if kind=='p': line=[round(v,1),round(9*f(r[pk['er']])/v,2),int(f(r[pk['pk']])),int(f(r[pk['pbb']]))]
            else:
                ab=f(r[hk['ab']]);h=f(r[hk['h']]);bb=f(r[hk['bb']]);hb=f(r[hk['hbp']]);tb=f(r[hk['tb']]);line=[int(v),round(h/ab,3) if ab else None,round((h+bb+hb)/v,3),round(tb/ab,3) if ab else None,int(f(r[hk['hr']]))]
            ps.append([r[0],kind,b,c,gone,line,st])
    R.append(dict(team=nm,conf=CONF[t[1]],closed=1 if nm in closed else 0,players=ps))
print('rival teams',len(R),[(r['team'],len(r['players'])) for r in R][:12])
lh=lambda g:sorted([(sum(1 for p in r['players'] if p[2]=='LHP' and p[4]==g),r['team']) for r in R],reverse=True)[:6]
print('lefties gone after 27',lh('after27'))
# ---- summer
def rd(fn): 
    t=open('raw/'+fn).read().split('\n');h=t[0].split('>')[-1] if t[0].startswith('<') else re.sub(r'^untrusted-document-\w+>','',t[0]);return list(csv.DictReader([h]+t[1:]))
SH=rd('summer_hit.csv');SP=rd('summer_pit.csv');print('summer',len(SH),len(SP),list(SH[0])[:4],SH[-1]['player'],SP[-1]['player'])
# ---- bounce-backs
B=json.load(open(UP+'juco-nationwide/b1out.json'));bi={}
for r in B['H']: bi.setdefault(key(r[0]),[]).append(('h',r))
for r in B['P']: bi.setdefault(key(r[0]),[]).append(('p',r))
