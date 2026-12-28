// G01: one signal or one action per family. The original move function remains intact.
function revise({n,left,out,done,path,buttons,find,render}){
 const note=find('output')
 const future=ops.map(op=>move(n,op))
 const distance=target-n
 switch(Math.floor(i/5)){
 case 0:
  buttons.forEach((b,j)=>b.innerHTML=ops[j]+(done?'':'<div style="font-size:14px">→ '+future[j]+'</div>'))
  break
 case 1:
  let undo=find('.undo')
  if(!undo){
   undo=document.createElement('button')
   undo.className='undo'
   undo.textContent='退一步'
   undo.onclick=()=>{path.pop();render()}
   find('.reset').before(undo)
  }
  undo.disabled=path.length===1||done&&n===target
  break
 case 2:
  if(path.length>1){
   const prev=path.at(-2)
   const signs=ops.filter(k=>move(prev,k)===n)
   note.textContent=(done?note.textContent+' ':'')+prev+' 經 '+signs.join(' 或 ')+' 得 '+n+'。'
  }
  break
 case 3:
  if(!out&&(!done||n!==target))note.textContent=(done?'未抵達。':'')+(distance===0?'提前到達，還有步數要用完。':'距目標還需'+(distance>0?'增加 ':'減少 ')+Math.abs(distance)+'。')
  break
 case 4:
  if(done&&n!==target){
   function possible(x,k){
    if(Math.abs(x)>99)return false
    if(!k)return x===target
    return ops.some(op=>possible(move(x,op),k-1))
   }
   const at=path.findIndex((val,j)=>!possible(val,steps-j))
   note.textContent=(out?'越界。':'未抵達。')+'第 '+at+' 步後無解，從 '+path[at-1]+' 換條路。'
  }
  break
 case 5:
  if(left===1&&!out)note.textContent=future.includes(target)?'還有一條路可達。':'此路已無解，可重來。'
 }
}
play('修訂',revise)
