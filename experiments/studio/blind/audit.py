from PIL import Image, ImageChops
from pathlib import Path
import json,hashlib,collections
assert Path('sealed.txt').exists()
seen=collections.defaultdict(set)
for j,ks in json.load(open('key.json'))[1].items():
 folder=Path('p'+j)
 for code,i,side in ks:
  n=int(code[1:])-1
  if code[0]=='D':
   img=Image.open(folder/f'{n//5+1}.png')
   y=img.height//5*(n%5)
   parts=[img.crop((10+440*k,y+31,430+440*k,y+img.height//5)).convert('RGB') for k in range(2)]
   def digest(x):
    bg=Image.new('RGB',x.size,(238,238,238))
    return hashlib.sha256(x.crop(ImageChops.difference(bg,x).getbbox()).tobytes()).hexdigest()
   vals=list(map(digest,parts))
  else:
   lines=(folder/(code[0]+'.txt')).read_text().splitlines()
   assert lines[3*n].startswith(code+' ')
   vals=[l[2:] for l in lines[3*n+1:3*n+3]]
  seen[i].add(tuple(vals[::1 if side=='A' else -1]))
print('inconsistent:',[i for i,v in seen.items() if len(v)!=1])
print('identical:',sorted(i for i,v in seen.items() if all(x==y for x,y in v)))
