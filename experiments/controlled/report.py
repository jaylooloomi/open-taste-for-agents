import csv,json,base64,html
from pathlib import Path
def read(f):return Path(f).read_text()
def get(f):return json.loads(read(f))
def load(f):return list(csv.reader(open(f,encoding='utf-8-sig')))[1:]
items=load('items.csv');votes=load('votes.csv')
rows=get('X/brief.json')
for i,r in enumerate(items):
 r.extend([rows[i][3],[x[3:] for x in votes if int(x[0])==i+1]])
for arm in 'XY':
 for phase in ['draft','final']:
  p=f'{arm}/{phase}/'
  text=read(p+'writing.txt').strip().splitlines()
  game=get(p+'runs.json')
  for i,r in enumerate(items):
   r.append(game[i] if i<30 else None if i<60 else text[i-60])
cards=['data:image/png;base64,'+base64.b64encode(Path(f'{a}/{p}/cards.png').read_bytes()).decode() for a in 'XY' for p in ['draft','final']]
page=read('template.html').replace('__DATA__',json.dumps(items,ensure_ascii=False).replace('</','<\\/')).replace('__CARDS__',json.dumps(cards))
funcs=','.join('(()=>{'+read(f'{arm}/{phase}/game.js')+'\nreturn feedback})()' for arm in 'XY' for phase in ['draft','final'])
page=page.replace('__PLAY__',read('play.js').replace('__RULES__',read('X/rules.js')).replace('__FUNCS__','['+funcs+']'))
Path('report.html').write_text(page)
