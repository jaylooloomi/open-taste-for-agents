from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
from pathlib import Path
import csv,statistics,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1320,'height':900})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
 rows=t.evaluate('rows')
 assert len(rows)==100 and len(set(r['title'] for r in rows))==100
 with open('scores.csv','w',encoding='utf-8-sig') as f:
  w=csv.writer(f,lineterminator="\n");w.writerow(['編號','領域','題目','需求','初稿','修稿','差值','理由','作品路徑'])
  for r in rows:
   w.writerow([r[k] for k in ('n','dir','title','brief','before','after','d','why')]+[f"{r['dir']}/index.html?i={r['i']}"])
 for k in [1,2,3]:
  a=[r for r in rows if r['k']==k]
  print(k,*[round(statistics.mean(r[j] for r in a),2) for j in ['before','after','d']],sum(r['d']>0 for r in a),sum(r['d']==0 for r in a),sum(r['d']<0 for r in a))
 t.screenshot(path='/tmp/overview.png')
 assert t.evaluate('panel.length')==5
 t.click('#jury');t.keyboard.press('Escape')
 for n in range(1,6):
  t.select_option('#song',str(n))
  if n==1:t.click('#play')
  t.wait_for_function('music.currentTime>0.05 && music.readyState>=2',timeout=4000)
 t.click('#wet');t.wait_for_function('rain.currentTime>0.05',timeout=4000)
 for i in range(100):
  t.evaluate('i=>openRow(rows[i])',i)
  frame=t.frames[-1]
  frame.wait_for_url('**/'+rows[i]['dir']+'/index.html?i='+str(rows[i]['i']))
  assert frame.locator('body').inner_text().strip(),i
  if i in [30,60]:t.screenshot(path=f'/tmp/overview{i}.png')
 assert t.evaluate('!music.paused && !rain.paused')
 t.set_viewport_size(dict(width=375,height=780))
 t.fill('#q','離線筆記')
 assert t.locator('#list button').count()==1
 assert t.evaluate('document.documentElement.scrollWidth<=375')
 t.screenshot(path='/tmp/phone.png')
 assert not errors,errors
