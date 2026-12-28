import csv,json,shutil,random,secrets
from pathlib import Path
k=Path('../taste');s=k/'experiments/studio'
r=[row[:4] for row in list(csv.reader(open(s/'scores.csv',encoding='utf-8-sig')))[1:]]
for i,l in enumerate((s/'design/base.js').read_text().split(chr(96))[1].splitlines()):r[i+30]+=l.split('|')[3:]
for d in ['X','Y']:
 p=Path(d)
 (p/'brief.json').write_text(json.dumps(r,ensure_ascii=False,indent=None).replace('], [','],\n['))
 shutil.copy(s/'game/rules.js',p/'rules.js')
arm=secrets.choice(['X','Y'])
print(arm)
for f in ['TASTE.md','knowledge/README.md','knowledge/game.md','knowledge/writing.md','knowledge/visual-design.md','taste-pool/README.md','.agents/skills/open-taste/SKILL.md','experiments/studio/game.json','experiments/studio/visual-design.json','experiments/studio/writing.json']:
 with open(arm+'/method.md','a') as out:out.write((k/f).read_text()+'\n')
