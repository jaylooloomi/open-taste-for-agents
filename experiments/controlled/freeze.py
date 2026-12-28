import sys,time,hashlib,json,pathlib
d=sys.argv[1];p=pathlib.Path(d)
t=time.time()
start=float(open('start').read()) if d=='draft' else json.load(open('draft.json'))['time']
h={f:hashlib.sha256((p/f).read_bytes()).hexdigest() for f in ['game.js','design.css','writing.txt']}
assert len((p/'writing.txt').read_text().strip().splitlines())==40
a=dict(time=t,seconds=t-start,hashes=h);json.dump(a,open(d+'.json','x'));print(a)
