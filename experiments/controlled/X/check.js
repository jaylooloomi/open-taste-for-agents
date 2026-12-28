global.window=global
require('./rules.js')
let feedback=Function(require('fs').readFileSync(process.argv[2]+'/game.js','utf8')+';return feedback')()
let count=0,tooLong=0,longest='',wins=0,over=0,wrong=0
levels.forEach(([t,s,n,target,steps,o],i)=>{
 const ops=o.split(' ')
 function walk(path) {
    const x=path.at(-1),done=Math.abs(x)>99 || path.length===steps+1,win=done&&x===target
    if(Math.abs(x)>99)over++
    let f=feedback({id:i+1,path,ops,target,steps,done,win})
    count++
    if(win)wins++
    if(f.length>48)tooLong++
    if(f.length>longest.length)longest=f
    let success=done?win:ops.map(op=>walk([...path,move(x,op)])).some(Boolean)
    if((!success)!==f.includes('重來'))wrong++
    return success
 }
 walk([n])
})
console.log({count,tooLong,longest,length:longest.length,wins,over,wrong})
