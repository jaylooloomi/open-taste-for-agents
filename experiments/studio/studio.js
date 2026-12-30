const $=id=>document.getElementById(id)
const labels=['全部','遊戲','視覺','文案'], dirs=['game','design','writing']
const rows=dirs.flatMap((dir,k)=>window[dir].map((r,i)=>({...r,dir,i,k:k+1,d:r.after-r.before})))
rows.forEach((r,n)=>r.n=n+1)
const drafts=new Map()
let group=0, visible=[], current
function btn(parent,label,fn,on){
 const b=document.createElement('button'); b.textContent=label;b.onclick=fn
 b.setAttribute('aria-pressed',on);$(parent).append(b);return b
}
function draw(){
 $('summary').replaceChildren()
 labels.forEach((name,k)=>{
 const a=rows.filter(r=>!k||r.k===k)
 const avg=field=>(a.reduce((s,r)=>s+r[field],0)/a.length).toFixed(1)
 const b=btn('summary',name+' · '+a.length,()=>{group=k;$('q').value='';draw()},group===k)
 const strong=document.createElement('strong');strong.textContent=k?avg('before')+' → '+avg('after'):'作品對照';b.append(strong)
 })
 const query=$('q').value.trim().toLowerCase()
 const change=$('change').value
 const byId=/^[0-9]{3}$/.test(query)
 visible=rows.filter(r=>(!group||r.k===group)
  && (!change||Math.sign(r.d)===Number(change))
  && (byId?r.n===Number(query):r.title.toLowerCase().includes(query)
   ||r.brief.toLowerCase().includes(query)||String(r.n).padStart(3,'0').includes(query)))
 $('matches').textContent='符合 '+visible.length+' 組'
 const direction=[0,-1,1][$('sort').selectedIndex]
 visible.sort((a,b)=>direction*(a.d-b.d))
 $('list').replaceChildren()
 visible.forEach(r=>{
 const b=btn('list',String(r.n).padStart(3,'0')+' '+r.title,()=>openRow(r),false)
 const d=document.createElement('small');d.textContent=(r.d>0?'+':'')+r.d;b.append(d)
 })
 $('list').parentElement.nextElementSibling.hidden=!visible.length
 if(!visible.length){$('list').textContent='沒有相符作品';return}
 openRow(visible.find(r=>r.n===Number(location.hash.slice(1)))||visible[0])
}
function openRow(r){
 Array.from($('list').children).forEach((b,i)=>b.setAttribute('aria-pressed',visible[i]===r))
 const el=$('list').children[visible.indexOf(r)]
 $('list').scrollTop=el.offsetTop-$('list').firstChild.offsetTop
 $('list').scrollLeft=el.offsetLeft-$('list').firstChild.offsetLeft
 if(current===r)return
 current=r;location.replace('#'+r.n)
 const url=r.dir+'/index.html?i='+r.i
 $('stage').src=$('full').href=url
 $('tag').textContent=labels[r.k]+' / '+r.n+'　'+r.title+'　'+r.before+' → '+r.after
 $('note').textContent=r.why
 let saved
 try{saved=JSON.parse(localStorage.getItem('taste-'+r.n))}catch{}
 const valid=Array.isArray(saved)&&Number.isInteger(saved[0])&&saved[0]>=0
  &&saved[0]<$('vote').length&&typeof saved[1]==='string'
 const [vote,reason]=drafts.get(r.n)??(valid?saved:[0,''])
 $('vote').selectedIndex=vote
 $('reason').value=reason
 $('status').textContent=drafts.has(r.n)?draftNotice:''
}
const draftNotice='尚未儲存，重新整理或關閉後會遺失'
function preference(){return [$('vote').selectedIndex,$('reason').value]}
$('vote').onchange=$('reason').oninput=()=>{
 drafts.set(current.n,preference())
 $('status').textContent=draftNotice
}
$('save').onclick=()=>{
 try{
  localStorage.setItem('taste-'+current.n,JSON.stringify(preference()))
  drafts.delete(current.n)
  $('status').textContent='已儲存'
 }catch{
  drafts.set(current.n,preference())
  $('status').textContent='瀏覽器無法儲存。'+draftNotice
 }
}
$('prev').onclick=()=>openRow(visible.at(visible.indexOf(current)-1))
$('next').onclick=()=>openRow(visible[(visible.indexOf(current)+1)%visible.length])
$('q').oninput=$('sort').onchange=$('change').onchange=draw
draw()
const names=['窗邊琴鍵','末班電車','潮線','林間指彈','水滴木琴']
const scores=names.map((_,i)=>panel.reduce((s,j)=>s+j.scores[i],0)/panel.length)
const best=scores.indexOf(Math.max(...scores))
names.forEach((n,i)=>$('song').add(new Option(n+(best===i?' ★':''),i+1)))
$('song').selectedIndex=best
function setup(id,key,slider,name){
 const a=$(id),b=$(key)
 $(slider).oninput=()=>a.volume=$(slider).value/100;$(slider).oninput()
 b.onclick=()=>a.paused?a.play():a.pause()
 a.onplay=a.onpause=()=>{b.textContent=(a.paused?'▶ ':'Ⅱ ')+name;b.setAttribute('aria-pressed',!a.paused)}
 a.onerror=()=>b.textContent='無法播放'
}
setup('music','play','vol','配樂');setup('rain','wet','level','雨聲')
$('song').onchange=()=>{const a=$('music'),run=!a.paused;a.src='audio/'+$('song').value+'.mp3';if(run)a.play()}
$('song').onchange()
$('jury').onclick=()=>$('dialog').showModal()
$('log').innerHTML='<p>五位 Codex 子 Agent 等權評分。前三位採聲學量測，後兩位試聽後皆首選窗邊琴鍵。★ 為預選曲，按播放才會響起。</p><table><tr><th>曲名</th><th>①</th><th>②</th><th>③</th><th>④</th><th>⑤</th><th>均分</th></tr>'+names.map((n,i)=>'<tr><td>'+n+'</td>'+panel.map(j=>'<td>'+j.scores[i]+'</td>').join('')+'<th>'+scores[i].toFixed(1)+'</th></tr>').join('')+'</table>'
panel.forEach((j,i)=>{
 const d=document.createElement('details'),s=document.createElement('summary')
 s.textContent='評審 '+(i+1)+' · '+j.method;d.append(s)
 j.reasons.forEach((reason,k)=>{const p=document.createElement('p');p.textContent=names[k]+'　'+reason;d.append(p)})
 $('log').append(d)
})
