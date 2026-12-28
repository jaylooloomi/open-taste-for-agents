import csv,json,re,hashlib,statistics,html,itertools
from collections import Counter,defaultdict
from pathlib import Path
digest=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
for l in Path('seal').read_text().splitlines():
 h,p=l.split();assert digest(p)==h
ballots=[]
for j in range(1,6):
 p=Path(f'p{j}/votes.txt')
 votes={}
 for line in p.read_text().splitlines():
  if not line.strip():continue
  k,v,r=line.split(maxsplit=2)
  assert k not in votes and v in ['A','B','T','N'] and r.strip(),line
  votes[k]=v,r
 assert len(votes)==100
 ballots.append(votes)
seal=''.join(f'{digest(p)}  {p}\n' for p in sorted(Path('.').glob('p?/*')))
if Path('sealed.txt').exists():assert Path('sealed.txt').read_text()==seal
else:Path('sealed.txt').write_text(seal)
seed,key=json.loads(Path('key.json').read_text())
titles=json.loads(Path('titles.json').read_text())
res=defaultdict(list);flat=[];pos=Counter()
names={'G':'遊戲','D':'視覺','W':'文案'}
for j,votes in enumerate(ballots,1):
 mapping=key[str(j)]
 assert set(x[0] for x in mapping)==set(votes) and sorted(x[1] for x in mapping)==list(range(1,101))
 for tag in names:
  assert sum(1 if a=='A' else -1 for c,n,a in mapping if c[0]==tag)==0
 for c,n,a in mapping:
  v,r=votes[c]
  z={'T':'平手','N':'皆不宜'}.get(v,'修稿' if a==v else '初稿')
  pos[a,v]+=1
  res[n].append((z,r))
  flat.append([n,names[c[0]],titles[n-1],j,c,a,v,z,r])
def write(name,h,rows):
 with open(name+'.csv','w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f,lineterminator="\n");w.writerow(h);w.writerows(rows)
write('votes',['編號','領域','題名','評審','匿名碼','修稿位置','選擇','揭盲','理由'],sorted(flat))
allrows=[]
for i in range(1,101):
 zs=[x[0] for x in res[i]]
 c=Counter(zs)
 v,m=c.most_common(1)[0]
 allrows.append([i,'遊戲' if i<=30 else '視覺' if i<=60 else '文案',titles[i-1],v if m>=3 else '無多數',c['修稿'],c['初稿'],c['平手'],c['皆不宜'],*zs])
header=['編號','領域','作品','多數結果','修稿票','初稿票','平手票','皆不宜票','評審1','評審2','評審3','評審4','評審5']
write('items',header,allrows)
summary=[]
for g in ['遊戲','視覺','文案','全部']:
 a=[x for x in allrows if g=='全部' or x[1]==g]
 c=Counter(x[3] for x in a)
 z=[sum(x[k] for x in a) for k in range(4,8)]
 print(g,c,z,'unanimous',sum(x[4]==5 for x in a))
 summary.append([g,len(a),c['修稿'],c['初稿'],c['平手'],c['皆不宜'],c['無多數'],f"{100*c['修稿']/len(a):.1f}%"])
print(pos)
print('judges',[Counter(x[i] for x in allrows) for i in range(8,13)])
print('losses',[(r[0],r[2]) for r in allrows if r[3]=='初稿'])
observed=sum(sum(n*(n-1) for n in r[4:8]) for r in allrows)/2000
chance=sum((n/500)**2 for n in z)
print('agreement',observed,'kappa',(observed-chance)/(1-chance))
def table(h,rs):
 return '<table><thead><tr>'+''.join('<th>'+x+'</th>' for x in h)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+str(v)+'</td>' for v in row)+'</tr>' for row in rs)+'</tbody></table>'
page="""<!doctype html><html lang=zh-Hant><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>匿名評選｜100 組作品</title><style>body{font:16px/1.7 system-ui;margin:4% auto;width:94%;max-width:1050px;background:#f6f5ef;color:#18333e}table{width:100%;background:white;border-collapse:collapse}td,th{padding:8px;text-align:left;border-bottom:1px solid #ccc}th{background:#153f47;color:white;white-space:nowrap}summary{cursor:pointer;padding:10px;font-weight:bold}details{background:white;margin:6px 0}p{padding:0 12px}select,input{padding:8px;margin:5px}div{overflow:auto}</style><h1>100 組作品的匿名比較</h1>"""
page+='<p>五位 Codex 評審各自判斷全部作品，每題至少三票才算多數。修稿指 Open Taste 工作流程後的版本。點開作品可查五則原始理由，理由中的 A、B 只對該位評審有效。</p><div>'+table(['領域','組數','修稿勝','初稿勝','平手','皆不宜','無多數','修稿勝率'],summary)+'</div>'
page+=f'<p>500 票中修稿 {z[0]}、初稿 {z[1]}、平手 {z[2]}、皆不宜 {z[3]}。隨機抽取同題兩位不同評審的判斷一致率為 {observed:.1%}。五位使用同系列模型，並非真人偏好樣本。</p>'
page+='<p>遊戲比較瀏覽器實跑後的控制項與成敗路徑文字摘錄，視覺比較卡片截圖，文案比較全文。原作者在起稿前已知道方法。盲測可降低評分者知道版本的偏差，無法分離多一次修稿的效果。</p>'
page+='<select id="filter"><option value="">所有結果</option>'+''.join('<option>'+x+'</option>' for x in ['初稿','修稿','平手','皆不宜','無多數'])+'</select><input id="q" placeholder="搜尋領域或作品"><span id="num">100 組</span>'
for row in allrows:
 i,g,title,ver,w,l,t,n=row[:8]
 page+=f'<details data-result="{ver}"><summary>{i:03}　{g}　{title}　·　{ver}　｜　修 {w}　初 {l}　平 {t}　皆不宜 {n}</summary>'
 for x in sorted(y for y in flat if y[0]==i):
  page+=f'<p>評審 {x[3]}　{ x[4]}　修稿在 {x[5]}　選 {x[6]}（{x[7]}）<br>{html.escape(x[-1])}</p>'
 page+='</details>'
page+='''<script>const f=document.querySelector("select");f.onchange=q.oninput=()=>{let n=0;for(const d of document.querySelectorAll("details")){d.hidden=(f.value&&d.dataset.result!==f.value)||!d.firstChild.textContent.includes(q.value);if(!d.hidden)n++}num.textContent=n+" 組"}</script></html>'''
Path('report.html').write_text(page)
