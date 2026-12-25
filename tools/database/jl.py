import json,re,collections,unicodedata,sys
sys.path.insert(0,'/home/claude/cleary-juco-hub/tools')
from weekly_stats import key
UP='/mnt/user-data/uploads/Downloads/'
STOP=set('community college cc jc juco junior the of state and technical tech campus county university at district'.split())
def jt(s):
    s=unicodedata.normalize('NFKD',s or '').lower();s=re.sub(r'\([^)]*\)',' ',s);s=re.sub(r'[^a-z ]',' ',s)
    return frozenset(w for w in s.split() if w not in STOP and len(w)>1)
def fnum(s):
    try: return float(str(s).replace(',',''))
    except: return None
def ip(s):
    m=re.match(r'(\d+)(?:\.(\d))?$',str(s).strip()); return int(m[1])+int(m[2] or 0)/3 if m else None
def cls(c):
    c=(c or '').lower().replace('.','').replace(' ','')
    fr='fr' in c; so='so' in c; rs=c.startswith('r')
    return ('RS-' if rs else '')+('FR' if fr else 'SO' if so else 'JR' if 'jr' in c else '') if (fr or so or 'jr' in c) else ''
def load(path):
    """team dict -> list of player dicts"""
    J=json.load(open(path));out=[]
    for tid,t in J['teams'].items():
        P={}
        for tb in t['tabs']:
            h=['id']+tb['h'];kind='bio' if 'place' in h else 'pit' if 'era' in h else 'bat'
            for r in tb['rows']:
                d=dict(zip(h,r))
                if d.get('player') in ('player','',None) or not d['id']: continue
                P.setdefault(d['id'],{})[kind]=d
        for i,x in P.items():
            a=x.get('bio') or x.get('pit') or x['bat'];b=x.get('bio',{});p=x.get('pit');q=x.get('bat')
            c=next((v for v in (cls(y.get('class')) for y in (b,p or {},q or {})) if v),'')
            th=next((v for v in ((p or {}).get('th'),b.get('th')) if v in('L','R')),'');ba=next((v for v in ((q or {}).get('ba'),b.get('ba')) if v in('L','R','S','B')),'')
            o=dict(cube=i,name=a['player'],tid=tid,juco=t['name'],jst=t['st'],conf=t.get('conf'),cls=c,pos=b.get('pos') or '',ht=b.get('ht') or '',wt=b.get('wt') or '',home=b.get('place') or '',bats=ba,throws=th,hilvl=a.get('hilvl') or '')
            if q and fnum(q.get('pa')): o['h']={k:fnum(q.get(k)) for k in('g','pa','ab','r','h','2b','3b','hr','rbi','sb','cs','bb','so','hbp','sf','sh')}|{'avg':fnum(q['avg']),'obp':fnum(q['obp']),'slg':fnum(q['slg'])}
            if p and ip(p.get('ip')): o['p']={k:fnum(p.get(k)) for k in('w','l','g','gs','sv','h','r','er','hr','bb','so','hb')}|{'ip':ip(p['ip']),'era':fnum(p['era'])}
            out.append(o)
    return out
