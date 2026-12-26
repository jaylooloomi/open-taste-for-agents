import hashlib, json, pathlib
path=pathlib.Path('originals.txt')
assert hashlib.sha256(path.read_bytes()).hexdigest()==pathlib.Path('baseline.sha256').read_text().split()[0]
items=[]
for l,r in zip(path.read_text().splitlines(),pathlib.Path('revisions.txt').read_text().splitlines(),strict=True):
 title,brief,a=l.split('｜')
 b,left,right,why=r.split('｜')
 scores=[list(map(int,x)) for x in [left,right]]
 assert all(len(t)==4 and all(0<=n<=5 for n in t) for t in scores)
 before,after=[5*sum(t) for t in scores]
 items.append(dict(title=title,brief=brief,a=a,b=b,before=before,after=after,why=why,scores=scores))
assert len(items)==40
pathlib.Path('data.js').write_text('window.writing='+json.dumps(items,ensure_ascii=False,indent=1)+';\n')
print('length matched',sum(abs(len(x['a'])-len(x['b'])) <= len(x['a'])*.1 for x in items))
print('no changes',sum(x['a']==x['b'] for x in items))
print('mean',*[sum(x[k] for x in items)/40 for k in ['before','after']])
