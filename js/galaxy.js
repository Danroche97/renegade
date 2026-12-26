import {SYSTEMS,LANES,findSys} from './data.js';
const CTL={Empire:'#e0705c','Hutt Cartel':'#b9b06a','Black Sun':'#a78bb5','Pyke Syndicate':'#7f9fb5','Crimson Dawn':'#e58f8f',Slavers:'#c98a4c',Nobody:'#cbbba6'};
export const colOf=c=>CTL[c]||'#8cc0b6';
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let V=null,stars=null;
export function mount(cv,S,sel,pick){const g=cv.getContext('2d');let W,H,dp;const here=findSys(S.loc.system);
  V??={z:0,x:here?here.x*.5+.8:1.2,y:here?here.y*.5+1.2:2.4};
  stars??=Array.from({length:900},()=>{const a=Math.random()*6.28,r=Math.sqrt(Math.random())*13,arm=Math.sin(a*2+r*.55);return [Math.cos(a)*r,Math.sin(a)*r,.12+.38*Math.max(0,arm)+Math.random()*.15,Math.random()]});
  const K=()=>Math.min(W,H)/21*Math.pow(1.35,V.z),X=x=>W/2+(x-V.x)*K(),Y=y=>H/2+(y-V.y)*K();
  const draw=()=>{dp=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return;if(cv.width!==Math.round(W*dp)||cv.height!==Math.round(H*dp)){cv.width=Math.round(W*dp);cv.height=Math.round(H*dp)}g.setTransform(dp,0,0,dp,0,0);g.fillStyle='#120b0c';g.fillRect(0,0,W,H);const k=K();
    const gr=g.createRadialGradient(X(0),Y(0),0,X(0),Y(0),k*13);gr.addColorStop(0,'rgba(240,200,150,.5)');gr.addColorStop(.12,'rgba(190,110,80,.3)');gr.addColorStop(.5,'rgba(110,45,45,.2)');gr.addColorStop(1,'rgba(40,15,20,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);
    for(const [x,y,o,q] of stars){g.fillStyle=`rgba(${q>.7?'255,205,170':'240,225,215'},${o})`;const s=q*1.7+.5;g.fillRect(X(x),Y(y),s,s)}
    g.strokeStyle='rgba(240,225,205,.07)';g.lineWidth=1;for(let i=-14;i<=14;i+=2){g.beginPath();g.moveTo(X(i),0);g.lineTo(X(i),H);g.moveTo(0,Y(i));g.lineTo(W,Y(i));g.stroke()}
    for(const [r,n] of [[2.8,'Core'],[5.4,'Mid Rim'],[10.6,'Outer Rim']]){g.strokeStyle='rgba(240,220,200,.13)';g.setLineDash([3,6]);g.beginPath();g.arc(X(0),Y(0),r*k,0,7);g.stroke();g.setLineDash([]);g.fillStyle='rgba(240,220,200,.45)';g.font='500 13px "Saira Semi Condensed"';g.textAlign='center';g.fillText(n,X(-r*.72),Y(-r*.72))}
    for(const n in LANES){const p=LANES[n].map(findSys);g.strokeStyle='rgba(140,192,182,.5)';g.lineWidth=1.6;g.beginPath();p.forEach(s=>g.lineTo(X(s.x),Y(s.y)));g.stroke();if(V.z>1){const a=p[p.length-2],b=p[p.length-1];g.fillStyle='rgba(140,192,182,.8)';g.fillText(n,X((a.x+b.x)/2),Y((a.y+b.y)/2)-5)}}
    if(here&&sel()&&sel()!==here){g.strokeStyle='#f0dcc0';g.lineWidth=2;g.setLineDash([7,5]);g.beginPath();g.moveTo(X(here.x),Y(here.y));g.lineTo(X(sel().x),Y(sel().y));g.stroke();g.setLineDash([])}
    const boxes=[];const pr=s=>s===sel()?3:s===here?2.9:S.visited.includes(s.n)?2:s.dg>3?1:0;
    for(const s of [...SYSTEMS].sort((a,b)=>pr(b)-pr(a))){const x=X(s.x),y=Y(s.y),r=s===sel()?7:4.5;g.fillStyle=colOf(s.ctl);g.beginPath();g.arc(x,y,r,0,7);g.fill();if(S.visited.includes(s.n)){g.strokeStyle='#f0e5d3';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r+3,0,7);g.stroke()}
      if(s===here){g.strokeStyle='#fff6e8';g.lineWidth=2.5;g.beginPath();g.arc(x,y,13,0,7);g.moveTo(x,y-19);g.lineTo(x,y-11);g.moveTo(x,y+11);g.lineTo(x,y+19);g.stroke()}
      g.font=`600 ${pr(s)>2?16:14}px "Saira Condensed",sans-serif`;const w=g.measureText(s.n).width;for(const [dx,dy] of [[9,5],[-w-9,5],[-w/2,-11],[-w/2,21]]){const b=[x+dx-2,y+dy-12,w+4,15];if(b[0]<2||b[0]+b[2]>W-2)continue;if(boxes.some(q=>q[0]<b[0]+b[2]&&b[0]<q[0]+q[2]&&q[1]<b[1]+b[3]&&b[1]<q[1]+q[3]))continue;boxes.push(b);g.fillStyle='rgba(18,11,12,.6)';g.fillRect(...b);g.textAlign='left';g.fillStyle=pr(s)>2?'#fff6e8':'#e2d3c1';g.fillText(s.n,x+dx,y+dy);break}}};
  const pts=new Map();let mv=0,pd=0;
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);mv=0;pd=0};
  cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const q=[e.offsetX,e.offsetY];if(pts.size===1){V.x-=(q[0]-p[0])/K();V.y-=(q[1]-p[1])/K();mv+=Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])}pts.set(e.pointerId,q);if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom((d-pd)/90);pd=d;mv=99}draw()};
  cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);if(e.type==='pointerup'&&mv<8){const s=SYSTEMS.map(s=>[s,Math.hypot(X(s.x)-e.offsetX,Y(s.y)-e.offsetY)]).sort((a,b)=>a[1]-b[1])[0];if(s[1]<26){pick(s[0]);draw()}}};
  const zoom=d=>{V.z=Math.max(-.5,Math.min(6,V.z+d));draw()};cv.onwheel=e=>{e.preventDefault();zoom(-Math.sign(e.deltaY)*.35)};
  const ro=new ResizeObserver(draw);ro.observe(cv);draw();return {draw,zoom,off:()=>ro.disconnect(),go:s=>{V.x=s.x;V.y=s.y;V.z=Math.max(V.z,1.5);draw()}}}
