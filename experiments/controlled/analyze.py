import csv,json,re,hashlib,statistics,html,itertools
from collections import Counter,defaultdict
from pathlib import Path
digest=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
for l in Path('seal').read_text().splitlines():
 h,p=l.split();assert digest(p)==h
ballots=[]
for j in range(1,6):
 p=Path(f'p{j}/votes.txt')
 votes={}
 for line in p.read_text().splitlines():
  if not line.strip():continue
  k,v,r=line.split(maxsplit=2)
  assert k not in votes and v in ['A','B','T','N'] and r.strip(),line
  votes[k]=v,r
 assert len(votes)==100
 ballots.append(votes)
seal=''.join(f'{digest(p)}  {p}\n' for p in sorted(Path('.').glob('p?/*')))
if Path('sealed.txt').exists():assert Path('sealed.txt').read_text()==seal
else:Path('sealed.txt').write_text(seal)
seed,key=json.loads(Path('key.json').read_text())
titles=json.loads(Path('titles.json').read_text())
res=defaultdict(list);flat=[];pos=Counter()
names={'G':'遊戲','D':'視覺','W':'文案'}
for j,votes in enumerate(ballots,1):
 mapping=key[str(j)]
 assert set(x[0] for x in mapping)==set(votes) and sorted(x[1] for x in mapping)==list(range(1,101))
 for tag in names:
  assert sum(1 if a=='A' else -1 for c,n,a in mapping if c[0]==tag)==0
 for c,n,a in mapping:
  v,r=votes[c]
  z={'T':'平手','N':'皆不宜'}.get(v,'工具組' if a==v else '對照組')
  pos[a,v]+=1
  res[n].append((z,r))
  flat.append([n,names[c[0]],titles[n-1],j,c,a,v,z,r])
def write(name,h,rows):
 with open(name+'.csv','w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f,lineterminator="\n");w.writerow(h);w.writerows(rows)
write('votes',['編號','領域','題名','評審','匿名碼','工具組位置','選擇','揭盲','理由'],sorted(flat))
allrows=[]
for i in range(1,101):
 zs=[x[0] for x in res[i]]
 c=Counter(zs)
 v,m=c.most_common(1)[0]
 allrows.append([i,'遊戲' if i<=30 else '視覺' if i<=60 else '文案',titles[i-1],v if m>=3 else '無多數',c['工具組'],c['對照組'],c['平手'],c['皆不宜'],*zs])
header=['編號','領域','作品','多數結果','工具組票','對照組票','平手票','皆不宜票','評審1','評審2','評審3','評審4','評審5']
write('items',header,allrows)
summary=[]
for g in ['遊戲','視覺','文案','全部']:
 a=[x for x in allrows if g=='全部' or x[1]==g]
 c=Counter(x[3] for x in a)
 z=[sum(x[k] for x in a) for k in range(4,8)]
 print(g,c,z,'unanimous',sum(x[4]==5 for x in a))
 summary.append([g,len(a),c['工具組'],c['對照組'],c['平手'],c['皆不宜'],c['無多數'],f"{100*c['工具組']/len(a):.1f}%"])
print(pos)
print('judges',[Counter(x[i] for x in allrows) for i in range(8,13)])
print('losses',[(r[0],r[2]) for r in allrows if r[3]=='對照組'])
observed=sum(sum(n*(n-1) for n in r[4:8]) for r in allrows)/2000
chance=sum((n/500)**2 for n in z)
print('agreement',observed,'kappa',(observed-chance)/(1-chance))
for n in range(1,101):
 assert sum(x[5]=='A' for x in flat if x[0]==n) in [2,3]
print('net',c['工具組']-c['對照組'])
print('nonmajority',[(r[0],r[2],r[3]) for r in allrows if r[3] not in ['工具組','對照組']])
