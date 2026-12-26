// Draws the scene map with tokens, movement range and shot effects.
import * as M from './maps.js';import * as R from './rules.js';import * as K from './combat.js';import {el,btn,$} from './ui.js';import {cls} from './rules.js';
let cv,sc,G,zoomK=0,C=30,hov=null,fx=[],pos={},raf=0,cache=null;
export let api={onCell(){}};export const setApi=a=>api=a;
const sq=()=>Math.max(16,Math.min(64,Math.round(C)));
export function mount(host,game){G=game;const S=G.S;if(!S.scene){cv=null;host.replaceChildren(el('div.mapbar',{},el('b',{},'Tactical map')),el('div.view',{},el('p',{},'Nothing is mapped right now. The DM draws one when positions matter.'),btn('Map where I am standing',()=>{K.newScene(S,S.loc.place+' '+S.loc.system,S.loc.place||'Here');G.save();mount(host,G)})),el('div'));return}
  cv=el('canvas',{tabindex:0,'aria-label':'Tactical map of '+S.scene.name+'. Arrow keys move the cursor, Enter selects.'});sc=el('div.scroller',{},cv);
  host.replaceChildren(el('div.mapbar',{},el('b',{},S.scene.name),el('span.dim',{},'1 square = 5 ft'),el('div.r',{},btn('\u2212',()=>zoom(-1),'',{'aria-label':'Zoom out'}),btn('+',()=>zoom(1),'',{'aria-label':'Zoom in'}),btn('Find me',()=>center(K.me(S).i,true)))),sc,el('div.maptip',{id:'tip'}));
  size();const go=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*M.MW|0,y=(e.clientY-r.top)/r.height*M.MH|0;return Math.max(0,Math.min(M.MW*M.MH-1,y*M.MW+x))};
  cv.onpointermove=e=>{const i=go(e);if(i!==hov){hov=i;tip();draw()}};cv.onpointerleave=()=>{hov=null;tip();draw()};cv.onclick=e=>{hov=go(e);api.onCell(hov);tip();draw()};
  cv.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-M.MW,ArrowDown:M.MW}[e.key];if(d){e.preventDefault();hov=Math.max(0,Math.min(M.MW*M.MH-1,(hov??K.me(S).i)+d));tip();draw()}else if(e.key==='Enter'&&hov!=null)api.onCell(hov)};
  ro.disconnect();ro.observe(sc);center(K.me(S).i);tip()}
const ro=new ResizeObserver(()=>{size();draw()});
function size(){if(!cv)return;const fit=Math.min(sc.clientWidth/M.MW,Math.max(sc.clientHeight/M.MH,0));C=Math.max(sc.clientWidth<560?25:17,fit)*Math.pow(1.3,zoomK);const dp=Math.min(2,devicePixelRatio||1);cv.style.width=M.MW*C+'px';cv.style.height=M.MH*C+'px';cv.width=M.MW*C*dp;cv.height=M.MH*C*dp;draw()}
function zoom(d){zoomK=Math.max(-2,Math.min(5,zoomK+d));size();center(K.me(G.S).i)}
export function center(i,sm){if(sc)sc.scrollTo({left:(i%M.MW+.5)*C-sc.clientWidth/2,top:((i/M.MW|0)+.5)*C-sc.clientHeight/2,behavior:sm?'smooth':'auto'})}
const at=t=>pos[t.id]||[t.i%M.MW+.5,(t.i/M.MW|0)+.5];
export function invalidate(){cache=null;draw()}
export function reachNow(){const S=G.S,c=S.combat;if(c&&(K.cur(S)?.id!=='me'||G.anim))return null;const mv=c?c.t.mv:999,me=K.me(S),k=me.i+':'+mv+':'+K.alive(S).map(t=>t.i).join();if(cache?.k!==k){cache={k,...M.reach(K.mapOf(S),me.i,mv,K.taken(S,me))}}return cache}
export function draw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)}
function paint(){if(!cv?.isConnected||!G.S?.scene)return;const S=G.S,m=K.mapOf(S),g=cv.getContext('2d'),dp=cv.width/(M.MW*C),q=sq(),now=performance.now();g.setTransform(dp,0,0,dp,0,0);g.imageSmoothingQuality='high';g.drawImage(M.drawBase(m,Math.min(72,Math.round(C*dp))),0,0,M.MW*C,M.MH*C);
  const cell=(i,col)=>{g.fillStyle=col;g.fillRect(i%M.MW*C+1,(i/M.MW|0)*C+1,C-2,C-2)};
  const me=K.me(S),R_=reachNow();if(R_&&S.combat)for(const k in R_.d)if(+k!==me.i)cell(+k,'rgba(140,192,182,.23)');
  const aim=api.aim?.();if(aim){for(let i=0;i<m.c.length;i++)if(M.feet(i,me.i)<=aim.rng)cell(i,'rgba(220,184,120,.1)');if(hov!=null)for(let i=0;i<m.c.length;i++)if(M.feet(i,hov)<=aim.rad*5&&(i===hov||M.sight(m,hov,i)>=0))cell(i,'rgba(214,82,64,.42)')}
  else if(R_&&hov!=null&&R_.d[hov]&&R_.d[hov]<1e8&&hov!==me.i){g.strokeStyle='#f0e5d3';g.lineWidth=2;g.setLineDash([4,4]);g.beginPath();g.moveTo((me.i%M.MW+.5)*C,((me.i/M.MW|0)+.5)*C);for(const p of R_.path(hov))g.lineTo((p%M.MW+.5)*C,((p/M.MW|0)+.5)*C);g.stroke();g.setLineDash([])}
  if(hov!=null){g.strokeStyle='#fff6e8';g.lineWidth=1.5;g.strokeRect(hov%M.MW*C+1,(hov/M.MW|0)*C+1,C-2,C-2)}
  const act=S.combat&&K.cur(S)?.id;
  for(const t of [...S.scene.tk].sort((a,b)=>!!b.out-!!a.out||a.i-b.i)){if(t.out==='fled')continue;const [x,y]=at(t),X=x*C,Y=y*C,r=C*(t.big?.8:.46);if(t.out){g.globalAlpha=.55;g.fillStyle=t.out==='dead'?'#5a1a12':'#4b4540';g.beginPath();g.ellipse(X,Y+r*.2,r*.95,r*.6,.4,0,7);g.fill();M.bust(g,X,Y,r*.7,{...t.look});g.globalAlpha=1;g.strokeStyle='#17100f';g.lineWidth=2.5;g.beginPath();g.moveTo(X-r*.5,Y-r*.5);g.lineTo(X+r*.5,Y+r*.5);g.moveTo(X+r*.5,Y-r*.5);g.lineTo(X-r*.5,Y+r*.5);g.stroke();continue}
    g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(X+C*.05,Y+C*.12,r*1.05,r,0,0,7);g.fill();if(t.cond?.hidden)g.globalAlpha=.55;M.bust(g,X,Y,r,t.look);g.globalAlpha=1;g.lineWidth=Math.max(2,C*.075);g.strokeStyle={me:'#fff6e8',enemy:'#e0503b',ally:'#8cc0b6',neutral:'#a99a88'}[t.side];g.beginPath();g.arc(X,Y,r,0,7);g.stroke();
    if(t.id===act){g.strokeStyle='#dcb878';g.lineWidth=2;g.beginPath();g.arc(X,Y,r+3.5,0,7);g.stroke()}if(t.id===G.tgt&&S.combat){g.strokeStyle='#ff6a50';g.lineWidth=2.5;for(let k=0;k<4;k++){g.beginPath();g.arc(X,Y,r+6,k*1.571+.35,k*1.571+1.2);g.stroke()}}
    const hp=t.id==='me'?S.pc.hp/S.pc.max:t.hp/t.max;if(S.combat&&t.side!=='neutral'||hp<1){g.fillStyle='#17100f';g.fillRect(X-r,Y+r*.98,r*2,4.5);g.fillStyle=hp>.5?'#b7cf94':hp>.25?'#dcb878':'#e0503b';g.fillRect(X-r+.8,Y+r*.98+.8,(r*2-1.6)*Math.max(0,hp),2.9)}
    const st=Object.keys(t.cond||{}).filter(k=>t.cond[k]);if(st.length){g.fillStyle='#dcb878';g.beginPath();g.arc(X+r*.75,Y-r*.75,C*.13,0,7);g.fill()}
    if(C>=26){const nm=t.id==='me'?'You':t.n.length>18?t.n.slice(0,17)+'\u2026':t.n;g.font='600 13px "Saira Condensed",sans-serif';g.textAlign='center';const w=g.measureText(nm).width;g.fillStyle='rgba(18,11,12,.78)';g.fillRect(X-w/2-3,Y-r-17,w+6,14);g.fillStyle='#f0e5d3';g.fillText(nm,X,Y-r-6)}}
  let live=false;fx=fx.filter(f=>now-f.t<f.d);for(const f of fx){live=true;const k=(now-f.t)/f.d;if(f.k==='bolt'){const e=Math.min(1,k*1.15),b=Math.max(0,e-.22),L=v=>[(f.a[0]+(f.b[0]-f.a[0])*v)*C,(f.a[1]+(f.b[1]-f.a[1])*v)*C];g.lineCap='round';for(const [w,c] of [[C*.2,f.c+'66'],[C*.09,'#fff']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...L(b));g.lineTo(...L(e));g.stroke()}}
    if(f.k==='slash'){g.strokeStyle='#fff6e8';g.lineWidth=C*.1*(1-k)+1;g.beginPath();g.arc(f.b[0]*C,f.b[1]*C,C*.55,-2+k*2,-.6+k*2.4);g.stroke()}
    if(f.k==='txt'){g.globalAlpha=1-k**3;g.font=`700 ${Math.max(17,C*.66)}px "Saira Condensed",sans-serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#17100f';const Y=(f.b[1]-.55-k*.9)*C;g.strokeText(f.s,f.b[0]*C,Y);g.fillStyle=f.c;g.fillText(f.s,f.b[0]*C,Y);g.globalAlpha=1}
    if(f.k==='boom'){g.globalAlpha=1-k;const r=f.r*C*Math.sqrt(k);const q2=g.createRadialGradient(f.b[0]*C,f.b[1]*C,0,f.b[0]*C,f.b[1]*C,r+1);q2.addColorStop(0,'#fff2c9');q2.addColorStop(.5,f.c);q2.addColorStop(1,'transparent');g.fillStyle=q2;g.beginPath();g.arc(f.b[0]*C,f.b[1]*C,r,0,7);g.fill();g.globalAlpha=1}}
  if(live||Object.keys(pos).length)draw()}
export const boltC=t=>({energy:'#ff4a35',ion:'#6fb7ff',lightning:'#9fc4ff',kinetic:'#e8d9b8',fire:'#ff9a3d',cold:'#bfe6ee',acid:'#b6e25a',poison:'#b6e25a',necrotic:'#b066c9',psychic:'#d39ae0',force:'#d9c9ff'}[t]||'#ff4a35');
export const pop=(t,s,c='#fff6e8')=>{fx.push({k:'txt',b:at(t),s:String(s),c,t:performance.now(),d:950});draw()};
export function bolt(a,b,type,melee,miss){const B=[...at(b)];if(miss){B[0]+=Math.random()-.5;B[1]+=Math.random()-.5}fx.push({k:melee?'slash':'bolt',a:at(a),b:B,c:boltC(type),t:performance.now(),d:melee?240:230});draw();return new Promise(r=>setTimeout(r,210))}
export function boom(i,r,type){fx.push({k:'boom',b:[i%M.MW+.5,(i/M.MW|0)+.5],r:r+.8,c:boltC(type),t:performance.now(),d:520});draw();return new Promise(r=>setTimeout(r,330))}
export async function slide(t,path){const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;for(const i of path){if(calm||document.hidden){t.i=i;continue}const a=[t.i%M.MW+.5,(t.i/M.MW|0)+.5],b=[i%M.MW+.5,(i/M.MW|0)+.5],s=performance.now();await new Promise(r=>{const f=()=>{const k=Math.min(1,(performance.now()-s)/70);pos[t.id]=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];draw();k<1?setTimeout(f,14):r()};f()});t.i=i}delete pos[t.id];draw()}
export function tip(){const T=$('#tip');if(!T||!G.S.scene)return;const S=G.S,me=K.me(S);if(hov==null){T.textContent=api.aim?.()?'Pick a square to target.':S.combat?'Tap a foe to target them, or a tinted square to move.':'Tap a square to move there. Point at anything to measure the distance.';return}
  const m=K.mapOf(S),ft=M.feet(me.i,hov),t=S.scene.tk.find(t=>t.i===hov&&t.out!=='fled'),s=ft>5?M.sight(m,me.i,hov):0,o=m.ob[hov],c=m.c[hov];
  T.textContent=[t?(t.id==='me'?'You':t.n+(t.out?` (${t.out})`:S.combat&&t.max?`, ${t.hp}/${t.max} HP, AC ${t.ac}`:'')):o?o[0].toUpperCase()+o.slice(1):{'#':'Wall','~':'Rough ground, costs double','!':'Hazard, burns','+':'Doorway'}[c]||'Open floor',ft+' ft away',ft>5?(s<0?'no line of sight':s?'behind half cover (+2 AC)':'clear line'):'' ,...Object.entries(t?.cond||{}).filter(x=>x[1]).map(x=>x[0])].filter(Boolean).join(', ')+'.'}
