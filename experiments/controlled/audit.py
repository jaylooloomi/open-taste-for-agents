from PIL import Image
from pathlib import Path
import json
R=lambda p:json.loads(Path(p).read_text())
def fmt(run):return ' → '.join(str(n)+'「'+s.replace('\n',' ')+'」' for n,s in run)
a={}
for arm in 'XY':
 p=Path(arm)/'final'
 im=Image.open(p/'cards.png').convert('RGB')
 a[arm]=['失敗路徑 '+fmt(bad)+' ／ 成功路徑 '+fmt(good[1:]) for bad,good in R(p/'runs.json')]+[im.crop((i%3*400,i//3*280,i%3*400+400,i//3*280+280)).tobytes() for i in range(30)]+(p/'writing.txt').read_text().strip().splitlines()
for j,ks in R('key.json')[1].items():
 p=Path('p'+j)
 for code,i,side in ks:
  n=int(code[1:])-1
  for k,s in enumerate('AB'):
   if code[0]=='D':
    with Image.open(p/f'{n//5+1}.png') as img:
     x=10+k*420;y=(n%5)*320+32
     v=img.crop((x,y,x+400,y+280)).tobytes()
   else:
    v=(p/(code[0]+'.txt')).read_text().splitlines()[3*n+1+k][2:]
   assert v==a['X' if side==s else 'Y'][i-1],(j,code,i,k)
print('verified 1000 stimuli. identical:',[i+1 for i,(x,y) in enumerate(zip(a['X'],a['Y'])) if x==y])
