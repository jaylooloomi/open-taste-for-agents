from pathlib import Path
import json,random,secrets,hashlib,subprocess
from PIL import Image,ImageDraw,ImageFont
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
assert not Path('key.json').exists()
for f in ['rules.js','preview.py','guide','brief.json','start.py','freeze.py']:assert sha('X/'+f)==sha('Y/'+f)
rows=read('X/brief.json')
material={}
for arm in 'XY':
 for phase in ('draft','final'):
  record=read(f'{arm}/{phase}.json')
  print(arm,phase,record['seconds'])
  for f,h in record['hashes'].items():assert sha(f'{arm}/{phase}/{f}')==h
 subprocess.run(['python','preview.py','final'],cwd=arm,stdout=open(arm+'/check.log','w'),check=True)
 p=Path(arm)/'final'
 img=Image.open(p/'cards.png').convert('RGB')
 assert img.size==(1200,2800)
 games=read(p/'runs.json')
 texts=(p/'writing.txt').read_text().strip().splitlines()
 assert len(texts)==40 and len(games)==30
 def fmt(g):
  bad,good=g
  def show(run):return ' → '.join(str(n)+'「'+s.replace('\n',' ')+'」' for n,s in run)
  return '失敗路徑 '+show(bad)+' ／ 成功路徑 '+show(good[1:])
 material[arm]=[fmt(g) for g in games]+[img.crop((i%3*400,i//3*280,i%3*400+400,i//3*280+280)) for i in range(30)]+texts
for a,b in zip(read('X/final/runs.json'),read('Y/final/runs.json')):
 assert [[v for v,_ in path] for path in a]==[[v for v,_ in path] for path in b]
seed=secrets.randbits(128);rng=random.Random(seed)
key={j:[] for j in range(1,6)}
for start,end,tag in [(0,30,'G'),(30,60,'D'),(60,100,'W')]:
 ids=list(range(start,end));rng.shuffle(ids)
 sides={}
 for a,b in zip(ids[::2],ids[1::2]):
  who=set(rng.sample(range(1,6),rng.choice([2,3])))
  sides[a]=who;sides[b]=set(range(1,6))-who
 for j in key:
  out=Path(f'p{j}');out.mkdir(exist_ok=True)
  rng.shuffle(ids);lines=[]
  for n,i in enumerate(ids):
   code=tag+str(n+1).zfill(2);ab='XY' if j in sides[i] else 'YX'
   key[j].append([code,i+1,'AB'[ab.index('X')]])
   lines.append(code+' '+rows[i][3])
   if tag=='D' and n%5==0:img=Image.new('RGB',(840,1600),'#dddddd')
   for k,arm in enumerate(ab):
    item=material[arm][i]
    if tag=='D':
     y=n%5*320;x=10+k*420
     ImageDraw.Draw(img).text((x,y+4),code+'  '+'AB'[k],font=ImageFont.truetype('DejaVuSans.ttf',18),fill='black')
     img.paste(item,(x,y+32))
    else:lines.append('AB'[k]+' '+item)
   if tag=='D' and n%5==4:img.save(out/f'{n//5+1}.png')
  (out/(tag+'.txt')).write_text('\n'.join(lines))
Path('key.json').write_text(json.dumps([seed,key]))
Path('titles.json').write_text(json.dumps([r[2] for r in rows],ensure_ascii=False))
Path('seal').write_text(''.join(sha(p)+'  '+str(p)+'\n' for p in ['protocol.txt','guide','key.json','titles.json',*sorted(Path('.').glob('p[1-5]/*'))]))
