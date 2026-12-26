from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import io,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [860,340]:
  p=b.new_page(viewport={'width':width,'height':1000})
  for i in range(30):
   p.goto(f'http://127.0.0.1:{server.server_port}/index.html'+'?i='+str(i))
   p.evaluate('document.fonts.ready')
   cards=p.locator('article')
   assert cards.count()==2 and p.evaluate("d[0]===row.title && d[1]===row.brief")
   assert cards.nth(0).text_content()==cards.nth(1).text_content()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   for j in range(cards.count()):
    card=cards.nth(j)
    assert card.evaluate('x=>Array.from(x.children).every(n=>n.getBoundingClientRect().right<=x.getBoundingClientRect().right && n.getBoundingClientRect().bottom<=x.getBoundingClientRect().bottom)')
    if width==340:
     img=Image.open(io.BytesIO(card.screenshot()))
     if i==0 and j==0: sheet=Image.new('RGB',(img.width*cards.count()*3,3000),'white')
     sheet.paste(img,((i%3*cards.count()+j)*img.width,i//3*300))
  p.close()
 sheet.thumbnail((1470,2200))
 sheet.save('/tmp/'+sys.argv[1]+'.png')
