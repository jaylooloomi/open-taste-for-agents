from pathlib import Path
import secrets,random,json,hashlib,os
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from PIL import Image,ImageDraw,ImageFont
import io
root=Path.cwd()
if (root/"key.json").exists(): raise SystemExit("Use an empty output directory")
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
items=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':860,'height':720})
 p.goto(url)
 rows=p.evaluate('rows')
 for i,row in enumerate(rows):
  if i<30:
   p.goto(url+f'game/index.html?i={i}&order=01')
   pair=p.evaluate('''()=>{
   const seq=[]
   function walk(n,path){if(Math.abs(n)>99)return;if(path.length===steps){seq.push([n===target,path]);return}ops.forEach((k,j)=>walk(move(n,k),path.concat(j)))}
   walk(start,[])
   return [...document.querySelectorAll('article')].map(c=>{
    const keys=()=>[...c.querySelectorAll('.actions button')].map(x=>x.innerText.replaceAll('\\n','')).join('/')
    let a=[keys()]
    for(let win of [false,true]){
     c.querySelector('.reset').click()
     const path=seq.find(x=>x[0]===win)[1]
     for(let [j,k] of path.entries()){
      c.querySelectorAll('.actions button')[k].click()
      if(!win&&j===0)a.push(c.querySelector('.bar').innerText.split('\\n').slice(1).join('/')+' '+keys()+' '+c.querySelector('output').innerText)
      if(j===steps-2||!win&&j===steps-1)a.push(c.querySelector('.track').innerText.replaceAll('\\n',',')+' '+c.querySelector('output').innerText)
     }
    }return a.join(' | ')
   })}''')
  elif i<60:
   p.goto(url+f'design/index.html?i={i-30}')
   pair=[Image.open(io.BytesIO(x.screenshot())).convert('RGB') for x in p.locator('article').all()]
   assert len(pair)==2
  else:pair=[row['a'],row['b']]
  items.append(pair)
key={}
seed=secrets.randbits(128);rng=random.Random(seed)
for judge in range(1,6):
 out=root/f'p{judge}';out.mkdir(exist_ok=True)
 ks=[];key[judge]=ks
 for start,end,tag in [(0,30,'G'),(30,60,'D'),(60,100,'W')]:
  ids=list(range(start,end));rng.shuffle(ids)
  sides=[0,1]*((end-start)//2);rng.shuffle(sides)
  lines=[]
  for n,(i,side) in enumerate(zip(ids,sides)):
   code=tag+str(n+1).zfill(2)
   ks.append([code,i+1,'AB'[side]])
   a=items[i][1-side];b=items[i][side]
   lines.append(code+' '+rows[i]['brief'])
   if tag=='D':
    if n%5==0:
     size=max(x.height for j in ids[n:n+5] for x in items[j])+38
     img=Image.new('RGB',(880,5*size),'#eeeeee')
    y=n%5*size
    for k,card in enumerate([a,b]):
     ImageDraw.Draw(img).text((12+440*k,y+3),code+'   '+'AB'[k],font=ImageFont.truetype('DejaVuSans.ttf',19),fill='black')
     img.paste(card,(10+440*k,y+31))
    if n%5==4:img.save(out/f'{n//5+1}.png')
   else:lines.extend(['A '+a,'B '+b])
  (out/(tag+'.txt')).write_text('\n'.join(lines))
(root/'key.json').write_text(json.dumps([seed,key]))
(root/'titles.json').write_text(json.dumps([r['title'] for r in rows],ensure_ascii=False))
