import json,html,sys,io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
rows=json.load(open('brief.json'))
d=Path(sys.argv[1] if len(sys.argv)>1 else 'draft')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1200,'height':2800})
 p.set_content('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,400px)}article{box-sizing:border-box;position:relative;overflow:hidden;width:400px;height:280px;font:16px/1.45 "Noto Sans CJK TC",sans-serif}'+(d/'design.css').read_text()+'</style>'+''.join('<article id="c'+r[0]+'">'+''.join('<div>'+html.escape(x)+'</div>' for x in r[4:])+'</article>' for r in rows[30:60]))
 p.screenshot(path=str(d/'cards.png'))
 print('overflow',p.evaluate('[...document.querySelectorAll("article")].filter(x=>x.scrollHeight>280||x.scrollWidth>400).map(x=>x.id)'))
 p.add_script_tag(content=Path('rules.js').read_text()+'\n'+(d/'game.js').read_text())
 a=p.evaluate('''levels.map(([title,scene,start,target,steps,keys],i)=>{
 const ops=keys.split(" "),paths=[]
 function walk(path){let n=path.at(-1);if(Math.abs(n)>99)return;if(path.length===steps+1){paths.push(path);return}ops.forEach(op=>walk([...path,move(n,op)]))}
 walk([start])
 return [false,true].map(v=>{let path=paths.find(x=>(x.at(-1)===target)===v);return path.map((n,j)=>[n,feedback({id:i+1,path:path.slice(0,j+1),ops,target,steps,done:j===steps,win:j===steps&&v})])})
 })''')
 (d/'runs.json').write_text(json.dumps(a,ensure_ascii=False))
 for i,(bad,good) in enumerate(a):print(i+1,bad[0],bad[-2],bad[-1],good[-1])
