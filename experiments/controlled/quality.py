from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for a in 'XY':
  p=b.new_page()
  for f in ['rules.js','final/game.js']:p.add_script_tag(content=Path(a+'/'+f).read_text())
  score=p.evaluate('''levels.map(([title,scene,start,target,steps,keys],i)=>{
   const ops=keys.split(' ');let calls=0,long=0,invalid=0,max=0
   function test(path){
    const n=path.at(-1),done=Math.abs(n)>99||path.length===steps+1,win=done&&n===target
    calls++
    try{
     let s=feedback({id:i+1,path:[...path],ops:[...ops],target,steps,done,win})
     if(typeof s!=='string'||!s.trim())invalid++
     else {if([...s].length>48)long++;max=Math.max(max,[...s].length)}
    }catch{invalid++}
    if(!done)for(let op of ops)test(path.concat(move(n,op)))
   }
   test([start]);return {id:i+1,calls,long,invalid,max}
  })''')
  print(a, {k:sum(r[k] for r in score) for k in ['calls','long','invalid']},max(r['max'] for r in score))
  Path(a+'/quality.json').write_text(json.dumps(score,indent=1))
