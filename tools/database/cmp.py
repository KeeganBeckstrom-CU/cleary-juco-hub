from build import *
S_=json.load(open('/home/claude/db/raw/snapshot.json'));B=collections.defaultdict(list)
for r in S_['players']: B[key(r['name'])].append(r)
def match(p):
    c=[r for r in B.get(key(p['name']),[]) if jt(r['juco'])&jt(p['juco'])]
    return max(c,key=lambda r:(r.get('fit') is not None,r.get('PA') or 0,r.get('IP') or 0)) if c else None
if __name__=='__main__':
    dH=[];dP=[];n=0;src=collections.Counter()
    for p in P:
        r=match(p)
        if not r: continue
        n+=1;src[r['src']]+=1
        if r.get('fitH') and p['iH'] and (p['h']['pa']>=50): dH.append((p['iH']-r['fitH'],p['name'],p['iH'],r['fitH'],r.get('OPSd'),round(p['h']['opsd'])))
        if r.get('fitP') and p['iP'] and p['p']['ip']>=15: dP.append((p['iP']-r['fitP'],p['name'],p['iP'],r['fitP'],r.get('KBB'),round(p['p']['kbb'],1)))
    print(n,src)
    for L in(dH,dP):
        a=sorted(abs(x[0]) for x in L);print(len(L),'median',S.median(a),'p90',a[int(.9*len(a))],'bias',S.mean(x[0] for x in L));print(sorted(L)[:4],sorted(L)[-4:])
    fr=[p for p in P if 'FR' in p['cls']];print('freshmen',len(fr),'on board',sum(1 for p in fr if match(p)))
    for s in('PBR board','Great Lakes JUCO site'):
        L=[(p['iH']-r['fitH'],p['name'],p['conf'],r['OPSd'],round(p['h']['opsd']),p['h']['k']-(r['K'] or 0), p['h']['avg']-(r['AVG'] or 0),r.get('EVmax'),r.get('sixty'),r.get('dist')) for p in P for r in [match(p)] if r and r['src']==s and r.get('fitH') and p['iH'] and p['h']['pa']>=50]
        a=sorted(abs(x[0]) for x in L);print(s,len(L),S.median(a),a[int(.9*len(a))],S.mean(x[0] for x in L));
        print(collections.Counter(x[3]-x[4] for x in L).most_common(12))
        by=collections.defaultdict(list)
        for x in L: by[x[2]].append(x[3]-x[4])
        print({k:(len(v),round(S.median(v))) for k,v in by.items()})
        print([x for x in L if abs(x[3]-x[4])<=1 and abs(x[0])>3][:6])
