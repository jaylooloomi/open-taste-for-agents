import http.server,threading
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
here=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':900,'height':560})
 logs=[]
 for i in range(30):
  page.goto(f'http://127.0.0.1:{server.server_port}/index.html'+'?i='+str(i))
  result=page.evaluate('''()=>{
  let sols=[],loss=[],leaves=0
  function search(n,keys){
   if(Math.abs(n)>99||keys.length===steps){leaves++;if(n===target)sols.push(keys);else if(keys.length===steps&&Math.abs(n)<=99)loss.push(keys);return}
   ops.forEach((key,j)=>search(move(n,key),keys.concat(j)))
  }
  search(start,[])
  const cards=[...document.querySelectorAll('article')]
  const runs=[sols[0],loss[0],loss.at(-1)].map(keys=>cards.map(c=>{
    c.querySelector('.reset').click()
    let log=[]
    for(let key of keys){
     c.querySelectorAll('.actions button')[key].click()
     log.push([c.querySelector('strong').textContent,c.querySelector('output').textContent])
    }
    return log
  }))
  return {i,title,leaves,wins:sols.length,solution:sols[0],runs}
  }''')
  assert len(result["runs"][0])==2
  if 5<=i<10:
   page.locator(".undo").click()
   assert page.locator("article:last-child strong").inner_text()==result["runs"][-1][1][-2][0]
   page.locator("article:last-child .reset").click()
  for j,run in enumerate(result['runs']):
   for card in run:
    assert ('成功' in card[-1][-1])==(j==0)
    assert [s[0] for s in card]==[s[0] for s in run[0]]
  logs.append(result)
  if i%5==0:page.screenshot(path='/tmp/g%d.png'%i)
  page.set_viewport_size({'width':360,'height':800})
  assert page.evaluate('document.body.scrollWidth<=360')
  page.set_viewport_size({'width':900,'height':560})
 print([(x['title'],x['wins']) for x in logs])
 Path('traces.json').write_text(json.dumps(logs,ensure_ascii=False,indent=1))
