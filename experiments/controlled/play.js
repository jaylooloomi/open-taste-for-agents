__RULES__
const feedbackFns=__FUNCS__
function playable(i,f){
 const [,scene,start,target,steps,keys]=levels[i],ops=keys.split(' ')
 let path=[start]
 const box=el('play')
 function step(){
  const n=path.at(-1),done=path.length===steps+1||Math.abs(n)>99,win=done&&n===target
  box.replaceChildren()
  const line=document.createElement('h3')
  line.textContent='同步試玩　'+path.join(' → ')+'　目標 '+target+'　'+(done?(win?'成功':'失敗'):'剩 '+(steps+1-path.length)+' 步')
  box.append(line)
  for(const op of [...ops,'重來']){
   const b=document.createElement('button')
   b.textContent=op;b.disabled=done&&op!=='重來'
   b.onclick=()=>{if(op==='重來')path=[start];else path.push(move(n,op));step()}
   box.append(b)
  }
  for(const [id,k] of [['left',0],['right',2]]){
   const a=el(id);a.firstChild?.classList.contains('live')&&a.firstChild.remove()
   const line=document.createElement('p');line.className='live';line.style='background:#e6f5ee;padding:12px'
   line.textContent=feedbackFns[k+f]({id:i+1,path:[...path],ops,target,steps,done,win})
   a.prepend(line)
  }
 }
 step()
}
