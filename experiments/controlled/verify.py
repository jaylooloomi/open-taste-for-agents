import csv, json,hashlib,collections
from pathlib import Path
for a in 'XY':
 for phase in ['draft','final']:
  meta=json.load(open(a+'/'+phase+'.json'))
  for f,h in meta['hashes'].items():assert hashlib.sha256((Path(a)/phase/f).read_bytes()).hexdigest()==h
  assert meta['seconds']<=(420 if phase=='draft' else 300)
v=list(csv.reader(open('votes.csv',encoding='utf-8-sig')))[1:]
r=list(csv.reader(open('items.csv',encoding='utf-8-sig')))[1:]
assert len(v)==500 and len(r)==100
print('by domain and judge')
for g in ['遊戲','視覺','文案','全部']:
 rows=[x for x in v if g=='全部' or x[1]==g]
 print(g,[sum((x[7]=='工具組')-(x[7]=='對照組') for x in rows if x[3]==str(j)) for j in range(1,6)])
for i,x in enumerate(r,1):
 vs=[y[7] for y in v if int(y[0])==i]
 assert len(vs)==5 and vs==x[8:]
 assert x[3]==next((z for z in vs if vs.count(z)>2),'無多數')
print('consensus',collections.Counter(x[3] for x in r if len(set(x[8:]))==1))
print('position',collections.Counter((y[5],y[7]) for y in v))
