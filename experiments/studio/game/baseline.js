function play(label,review){
 const panel=document.createElement('article')
 document.querySelector('main').append(panel)
 panel.innerHTML='<div class="bar"><small></small><button class="reset">重來</button></div><div class="bar"><strong></strong><b></b></div><div class="track"></div><div class="actions"></div><output></output>'
 const find=q=>panel.querySelector(q)
 find('small').textContent=label
 const path=[start]
 const buttons=ops.map(key=>{
  const b=document.createElement('button')
  b.textContent=key
  b.onclick=()=>{path.push(move(path.at(-1),key));render()}
  find('.actions').append(b)
  return b
 })
 find('.reset').onclick=()=>{path.length=1;render()}
 function render(){
  const n=path.at(-1), left=steps+1-path.length, out=Math.abs(n)>99, done=out||left===0
  find('strong').textContent=n
  find('b').textContent='目標 '+target+' · 剩 '+left+' 步'
  find('.track').innerHTML=Array.from({length:steps+1},(_,j)=>'<span class="'+(j===path.length-1?'on':'')+'">'+(path[j]??'·')+'</span>').join('')
  buttons.forEach(b=>b.disabled=done)
  find('output').textContent=out?'越界，請重試。':done?n===target?'成功抵達！':'未抵達目標。':'選擇一項運算。'
  review({n,left,out,done,path,buttons,find,render})
 }
 render()
}
