# Spike tool (Slice 2 pre-flight). Usage: python -I scripts/spike/font_overhang.py <AmiriQuran-Regular.ttf>  (needs fonttools, uharfbuzz)
# Horizontal ink overhang of shaped 2-letter sequences (synthetic, not Quranic text).
import sys, itertools, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
F=sys.argv[1]; face=hb.Face(hb.Blob.from_file_path(F)); font=hb.Font(face)
tt=TTFont(F); gs=tt.getGlyphSet(); order=tt.getGlyphOrder(); cache={}
def gb(g):
    if g not in cache: p=BoundsPen(gs); gs[order[g]].draw(p); cache[g]=p.bounds
    return cache[g]
letters=list(range(0x0628,0x063B))+list(range(0x0641,0x064B))+[0x0627,0x0671,0x0649,0x0629]
marks=['',chr(0x0650),chr(0x064D),chr(0x064E)]
right=[];left=[]
for a,b in itertools.product(letters,repeat=2):
  for m in marks:
    s=chr(a)+chr(b)+m
    buf=hb.Buffer(); buf.add_str(s); buf.guess_segment_properties(); hb.shape(font,buf,{})
    x=0;xmin=1e9;xmax=-1e9
    for i,p in zip(buf.glyph_infos,buf.glyph_positions):
        bb=gb(i.codepoint)
        if bb: xmin=min(xmin,x+p.x_offset+bb[0]); xmax=max(xmax,x+p.x_offset+bb[2])
        x+=p.x_advance
    right.append((xmax-x,s)); left.append((-xmin,s))
right.sort(reverse=True); left.sort(reverse=True)
n=len(right)
print('pairs',n)
print('right overhang (line start in RTL) max/p99/p90 em:',round(right[0][0]/1000,3),round(right[n//100][0]/1000,3),round(right[n//10][0]/1000,3),'share>0:',round(sum(1 for v,_ in right if v>0)/n,3))
print('left overhang (line end in RTL) max/p99/p90 em:',round(left[0][0]/1000,3),round(left[n//100][0]/1000,3),round(left[n//10][0]/1000,3),'share>0:',round(sum(1 for v,_ in left if v>0)/n,3))
print('worst right:',[(round(v),[hex(ord(c)) for c in s]) for v,s in right[:4]])
print('worst left:',[(round(v),[hex(ord(c)) for c in s]) for v,s in left[:4]])
