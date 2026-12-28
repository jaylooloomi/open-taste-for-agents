from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
srv=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1130,'height':850})
 e=[];p.on('pageerror',lambda x:e.append(str(x)))
 p.goto(f'http://127.0.0.1:{srv.server_port}/report.html')
 assert not e,e
 assert p.evaluate('''()=>{
 if(p.length!==100)return false
 for(let n=0;n<100;n++){
  p.selectedIndex=n
  for(let j=0;j<2;j++){
   el('phase').selectedIndex=j;draw()
   if(el('reason').children.length!==5||!el('left').childElementCount||!el('right').childElementCount)return false
  }
 }
 return true
 }''')
 p.select_option('#phase',index=0);p.select_option('#pick','30')
 p.screenshot(path='sample.png')
 p.set_viewport_size(dict(width=375,height=820))
 p.select_option('#domain',label='文案')
 p.select_option("#domain",label="遊戲");p.select_option("#pick","0");p.click("#play button");assert p.locator(".live").count()==2; p.click("#play button:last-child");p.select_option("#domain",label="文案")
 assert p.evaluate('p.length===40 && document.documentElement.scrollWidth<=375')
 assert not e,e
 print('OK')
