from http.server import HTTPServer,SimpleHTTPRequestHandler
from threading import Thread
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=HTTPServer(('127.0.0.1',0),Handler)
Thread(target=srv.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 for w in [375,1100]:
  t.set_viewport_size({'width':w,'height':800})
  for i in range(40):
   t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'+'?i='+str(i))
   assert t.locator('blockquote').all_text_contents()==t.evaluate(f'[writing[{i}].a,writing[{i}].b]')
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
   t.evaluate("document.getElementById('blind').click()")
   assert t.locator('article p').count()==0
   t.evaluate("document.getElementById('blind').click()")
   assert t.locator('article p').count()==2
  print('OK',w,40)
 assert not errors,errors
 b.close()
