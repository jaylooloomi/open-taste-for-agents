const order=url.searchParams.get('order')
const cards=[...document.querySelectorAll('article')]
if(order==='01'||order==='10'){
 if(order==='10')cards.reverse()
 cards.forEach((c,k)=>{
  c.querySelector('small').textContent='版本 '+(k+1)
  document.querySelector('main').append(c)
 })
}else{
 const footer=document.createElement('footer'), entry=window.game[i]||window.game[0]
 footer.style.marginTop='24px'
 footer.innerHTML='<details><summary>查看 Codex 評分與修改理由</summary><p></p><a>匿名試玩一</a>　<a>匿名試玩二</a></details>'
 footer.querySelector('p').textContent='初稿 '+entry.before+' → 修訂 '+entry.after+' 分。'+entry.why+' 過關序列共 '+entry.wins+' 條。'
 footer.querySelectorAll('a').forEach((a,k)=>a.href='?i='+i+'&order='+['01','10'][k])
 document.body.append(footer)
}
