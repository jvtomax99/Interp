import json, pathlib, re
from playwright.sync_api import sync_playwright
root=pathlib.Path('/home/claude/deck/project')
css=(root/'deck.css').read_text()
order=json.load(open(root/'deck.json'))['order']
out=pathlib.Path('/home/claude/slides-png'); out.mkdir(exist_ok=True)
import base64
def du(f): return 'data:font/ttf;base64,'+base64.b64encode(open('/home/claude/fonts/'+f,'rb').read()).decode()
F=''
fonts=f"""@font-face{{font-family:'Inter';src:url('{du("InterVariable.ttf")}');font-weight:100 900;font-style:normal}}
@font-face{{font-family:'Inter';src:url('{du("InterVariable-Italic.ttf")}');font-weight:100 900;font-style:italic}}
@font-face{{font-family:'Space Grotesk';src:url('{du("SpaceGrotesk.ttf")}');font-weight:300 700}}"""
JS=r"""
() => {
 const ICONS={Activity:'<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  Settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/><circle cx="12" cy="12" r="7"/>',
  Lightning:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor"/>',
  Home:'<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9.5 21v-6h5v6"/>',
  Warning:'<path d="M12 3 22 20H2z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
  Check:'<polyline points="20 6 9 17 4 12"/>'};
 document.querySelectorAll('x-icon').forEach(el=>{el.style.display='block';
  el.innerHTML='<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[el.getAttribute('name')]||'')+'</svg>';});
 document.querySelectorAll('x-connector').forEach(el=>{
  const host=el.parentElement, cs=getComputedStyle(el);
  const x1=+el.getAttribute('x1'),y1=+el.getAttribute('y1'),x2=+el.getAttribute('x2'),y2=+el.getAttribute('y2');
  const route=el.getAttribute('route')||'straight', head=el.getAttribute('head')||'end';
  const color=cs.color, w=parseFloat(cs.borderTopWidth)||2, dash=cs.borderTopStyle==='dashed'?`stroke-dasharray="${w*3} ${w*2.5}"`:'';
  let d=`M${x1} ${y1} L${x2} ${y2}`;
  if(route==='elbow'){const m=(x1+x2)/2; d=`M${x1} ${y1} H${m} V${y2} H${x2-(head!=='none'?w*3:0)}`;}
  const arrow=head!=='none'?`<path d="M${x2} ${y2} l${-w*4} ${-w*2.6} v${w*5.2} z" fill="${color}"/>`:'';
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('style',`position:absolute;left:0;top:0;width:${host.offsetWidth}px;height:${host.offsetHeight}px;overflow:visible`);
  s.innerHTML=`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${dash} stroke-linejoin="round"/>${arrow}`;
  host.insertBefore(s, host.firstChild); el.remove();});
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_page(viewport={'width':1920,'height':1080})
    for n,i in enumerate(order,1):
        html=(root/'slides'/f'{i}.html').read_text()
        html=re.sub(r'<img [^>]*data-video=[^>]*>','',html)
        html=re.sub(r'<aside>.*?</aside>','',html,flags=re.S)
        pg.set_content(f"<html><head><style>{fonts}*{{box-sizing:border-box}}*,*::before{{animation-play-state:paused!important;animation-delay:-10s!important}}body{{margin:0}}section{{width:1920px;height:1080px;overflow:hidden;position:relative}}{css}</style></head><body>{html}</body></html>")
        pg.evaluate("document.fonts.ready.then(()=>[...document.fonts].map(f=>f.status).join())")
        pg.evaluate(JS)
        pg.wait_for_timeout(200)
        pg.screenshot(path=str(out/f'{n:02d}-{i}.png'))
    b.close()
print(len(order))
