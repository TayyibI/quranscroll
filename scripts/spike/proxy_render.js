// Spike tool (Slice 2 pre-flight). Usage: NODE_PATH=$(npm root -g) node scripts/spike/proxy_render.js <AmiriQuran-Regular.ttf> <outDir>
// Proxy render (Chromium = HarfBuzz shaping + Skia, same shaper family as Android; NOT React Native, NOT a device).
// Arabic strings below are SYNTHETIC mark-stack test strings built from code points. They are not Quranic text.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [fontPath, outDir] = process.argv.slice(2);
const C = (...cps) => String.fromCodePoint(...cps);
const BEH=0x0628, JEEM=0x062C, YEH=0x064A, MEEM=0x0645, WASLA=0x0671, LAM=0x0644, NOON=0x0646, SEEN=0x0633;
const KASRA=0x0650, KASRATAN=0x064D, FATHA=0x064E, DAMMA=0x064F, DAMMATAN=0x064C, SHADDA=0x0651, SUKUN=0x06E1, DAGGER=0x0670, MADDAH=0x0653;
const WAQF=[0x06D6,0x06D7,0x06D8,0x06D9,0x06DA,0x06DB,0x06DC], LOWMEEM=0x06ED, HIGHMEEM=0x06E2;
const groups = [
  C(BEH,FATHA,WAQF[1]), C(WASLA,SHADDA,DAMMATAN), C(LAM,DAGGER,MADDAH), C(BEH,MEEM,KASRA),
  C(SEEN,SHADDA,FATHA,WAQF[0]), C(BEH,YEH,KASRA), C(JEEM,KASRATAN), C(NOON,SUKUN,BEH,DAMMA,WAQF[3]),
  C(BEH,MEEM,KASRA,LOWMEEM), C(LAM,FATHA,HIGHMEEM), C(BEH,JEEM,KASRA), C(MEEM,SHADDA,KASRA,WAQF[5]),
  C(BEH,YEH,KASRATAN), C(LAM,DAGGER,MADDAH,WAQF[2]), C(BEH,JEEM,KASRATAN),
];
const sample = groups.join(' ');
const T = { light:{bg:'#F7F3EA',ink:'#1C2B26',muted:'#5B6660',line:'#E4DDCC'}, dark:{bg:'#111915',ink:'#ECE5D3',muted:'#A9AFA6',line:'#26302B'} };
const configs = [
  { key:'A-design', label:'A · DESIGN v1.1: LH 2.1×, padding 0.15× top and bottom', lh:s=>Math.round(2.1*s), pt:s=>0.15*s, pb:s=>0.15*s },
  { key:'B-2.1-asym', label:'B · LH 2.1×, padding 0.20× top / 0.40× bottom', lh:s=>Math.round(2.1*s), pt:s=>0.20*s, pb:s=>0.40*s },
  { key:'C-natural', label:'C · LH 2.45× (the font\'s own line spacing), padding 0.10× top / 0.25× bottom', lh:s=>Math.round(2.45*s), pt:s=>0.10*s, pb:s=>0.25*s },
];
const sizes=[24,32,48];
function cell(theme,size,cfg){
  const t=T[theme];
  return `<div class="cell" style="background:${t.bg};color:${t.muted}">
   <div class="cap">${theme} · ${size}px · LH ${cfg.lh(size)}px</div>
   <div class="card"><div class="qt" dir="rtl" style="font-size:${size}px;line-height:${cfg.lh(size)}px;padding:${cfg.pt(size)}px 0 ${cfg.pb(size)}px;color:${t.ink};outline:1px dashed ${theme==='light'?'#c0392b':'#ff6b5b'}">${sample}</div></div></div>`;
}
(async()=>{
  const fontUrl='data:font/ttf;base64,'+fs.readFileSync(fontPath).toString('base64');
  const html=(cfg)=>`<!doctype html><meta charset=utf-8><style>
  @font-face{font-family:AQ;src:url('${fontUrl}')}
  body{margin:0;font:12px/16px system-ui,sans-serif;background:#ddd}
  h1{font-size:14px;margin:8px 12px}
  .note{margin:0 12px 8px;font-size:11px;color:#333}
  .grid{display:grid;grid-template-columns:repeat(2,390px);gap:8px;padding:0 12px 12px}
  .cell{padding:10px 0 14px}
  .cap{font-size:12px;margin:0 22px 6px}
  .card{margin:0 22px;width:346px}
  .qt{font-family:AQ;text-align:right;overflow:visible;letter-spacing:0}
  </style><h1>${cfg.label}</h1>
  <div class="note">Proxy render: Chromium/HarfBuzz, not React Native or a device. Dashed box = the &lt;Text&gt; bounds; ink outside it would be clipped by a view that clips to its bounds (Android TextView). Arabic = SYNTHETIC mark stacks, not Quranic text.</div>
  <div class="grid">${sizes.map(s=>cell('light',s,cfg)+cell('dark',s,cfg)).join('')}</div>`;
  const b=await chromium.launch(); const p=await b.newPage({deviceScaleFactor:2, viewport:{width:820,height:800}});
  for(const cfg of configs){
    await p.setContent(html(cfg)); await p.evaluate(()=>document.fonts.ready);
    const ok=await p.evaluate(()=>document.fonts.check('32px AQ'));
    if(!ok) throw new Error('font not loaded');
    await p.screenshot({path:`${outDir}/${cfg.key}.png`,fullPage:true});
    const cells=await p.$$('.cell');
    for(let i=0;i<cells.length;i++){
      await p.evaluate(()=>document.querySelectorAll('.qt').forEach(e=>e.style.outlineStyle='none'));
      await cells[i].screenshot({path:`${outDir}/m-${cfg.key}-${i}-vis.png`});
      await p.evaluate(()=>document.querySelectorAll('.qt').forEach(e=>e.style.overflow='hidden'));
      await cells[i].screenshot({path:`${outDir}/m-${cfg.key}-${i}-hid.png`});
      await p.evaluate(()=>document.querySelectorAll('.qt').forEach(e=>{e.style.overflow='visible';e.style.outlineStyle='dashed'}));
    }
    // measure ink overflow per cell using canvas-free approach: Range rects don't give ink; report box heights only
  }
  await b.close();
})();
