# Spike tool (Slice 2 pre-flight). Usage: python -I scripts/spike/font_stacks.py <AmiriQuran-Regular.ttf> <out.json>  (needs fonttools, uharfbuzz)
# Font-level stress test of Amiri Quran mark stacking with HarfBuzz.
# Strings are synthetic combinations of code points (escapes), NOT Quranic text.
import itertools, json, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
FONT=sys.argv[1]
blob=hb.Blob.from_file_path(FONT); face=hb.Face(blob); font=hb.Font(face)
tt=TTFont(FONT); gs=tt.getGlyphSet(); order=tt.getGlyphOrder()
from fontTools.pens.boundsPen import BoundsPen
bb={}
cls=tt['GDEF'].table.GlyphClassDef.classDefs
ismark=lambda gid: cls.get(order[gid])==3
def gb(gid):
    if gid not in bb:
        p=BoundsPen(gs); gs[order[gid]].draw(p); bb[gid]=p.bounds
    return bb[gid]
def shape(s):
    buf=hb.Buffer(); buf.add_str(s); buf.guess_segment_properties(); hb.shape(font,buf,{})
    x=0; boxes=[]
    for i,p in zip(buf.glyph_infos,buf.glyph_positions):
        b=gb(i.codepoint)
        if b: boxes.append((i.codepoint,i.cluster,(x+p.x_offset+b[0],p.y_offset+b[1],x+p.x_offset+b[2],p.y_offset+b[3])))
        x+=p.x_advance
    return boxes
C=chr
bases=[0x0628,0x062A,0x062B,0x062C,0x062D,0x062E,0x062F,0x0630,0x0631,0x0632,0x0633,0x0634,0x0635,0x0636,0x0637,0x0638,0x0639,0x063A,0x0641,0x0642,0x0643,0x0644,0x0645,0x0646,0x0647,0x0648,0x064A,0x0627,0x0671,0x0649,0x0629]
above_v=[0x064E,0x064F,0x064B,0x064C,0x0652,0x06E1]   # vowels/sukun above
below_v=[0x0650,0x064D]
extra_above=[0x0670,0x0653,0x0654,0x06DF,0x06E2]          # dagger alef, maddah, hamza, small marks
waqf=[0x06D6,0x06D7,0x06D8,0x06D9,0x06DA,0x06DB,0x06DC]
extra_below=[0x0655,0x06ED,0x06E3]
SH=0x0651
combos=[]
for v in above_v+below_v: combos.append(('v',[v]))
for v in above_v+below_v: combos.append(('shadda+v',[SH,v]))
for v in above_v+below_v:
    for w in waqf: combos.append(('v+waqf',[v,w]))
    for w in waqf: combos.append(('shadda+v+waqf',[SH,v,w]))
for e in extra_above:
    combos.append(('extra',[e]))
    for w in waqf: combos.append(('extra+waqf',[e,w]))
combos.append(('dagger+maddah',[0x0670,0x0653]))
for w in waqf: combos.append(('dagger+maddah+waqf',[0x0670,0x0653,w]))
for e in extra_below:
    for v in below_v+above_v: combos.append(('v+low',[v,e]))
res=[]
for b in bases:
  for ctx in ('iso','init','medi','fina'):
    for name,ms in combos:
        core=C(b)+''.join(map(C,ms))
        s={'iso':core,'init':core+C(0x0628),'medi':C(0x0628)+core+C(0x0628),'fina':C(0x0628)+core}[ctx]
        bx=shape(s)
        top=max(r[2][3] for r in bx); bot=min(r[2][1] for r in bx)
        # mark-mark overlap within target cluster
        cl=1 if ctx in('medi','fina') else 0
        mk=[r for r in bx if r[1]==cl]
        ov=0
        for (g1,_,a),(g2,_,c) in itertools.combinations([m for m in mk if ismark(m[0])],2):
            ix=min(a[2],c[2])-max(a[0],c[0]); iy=min(a[3],c[3])-max(a[1],c[1])
            if ix>15 and iy>15: ov=max(ov,ix*iy)
        res.append(dict(base=hex(b),ctx=ctx,combo=name,marks=[hex(m) for m in ms],top=top,bot=bot,overlap=ov))
json.dump(res,open(sys.argv[2],'w'))
# standalone signs
for cp in (0x06DE,0x06E9,0x06DD,0x0660,0x0669):
    bx=shape(C(cp)); print('sign',hex(cp),[r[2] for r in bx])
print('n',len(res))
