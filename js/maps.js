// Tactical maps: seeded generation, pathing, line of sight, drawing. One square is 5 ft.
export const MW=26,MH=18;
const T=(layout,floor,floor2,wall,top,o)=>({layout,floor,floor2,wall,top,...o});
export const THEMES={
 cantina:T('hall','#4a3428','#523a2c','#1f1512','#6d4b35',{ob:['table','table','bar','stool','crate'],n:20,name:'Cantina'}),
 street:T('street','#4b4540','#514a44','#1b1917','#6b5f55',{ob:['crate','barrel','speeder','stall'],n:16,name:'Street'}),
 hangar:T('hall','#4a4d4f','#515558','#1a1c1d','#6c7173',{ob:['crate','crate','barrel','console'],n:14,big:'ship',name:'Docking bay'}),
 ship:T('rooms','#514b47','#59524d','#191614','#81766d',{ob:['console','crate','bunk'],n:14,name:'Ship interior'}),
 warehouse:T('hall','#4c4336','#53493b','#1c1813','#75654e',{ob:['crate','crate','crate','stack','barrel'],n:38,name:'Warehouse'}),
 facility:T('rooms','#55585a','#5d6062','#151617','#8e9396',{ob:['console','pillar','crate'],n:16,name:'Imperial facility'}),
 palace:T('hall','#57402f','#614835','#23150f','#8f6a48',{ob:['pillar','table','statue'],n:14,name:'Palace'}),
 sewer:T('rooms','#3d4238','#434940','#161913','#5b6351',{ob:['barrel','rubble'],n:12,liq:'#53692e',name:'Undercity tunnels'}),
 mine:T('cave','#4a3a30','#52412f','#1b130f','#6b5140',{ob:['rock','crate','barrel'],n:18,liq:'#b4531f',hz:1,name:'Mine'}),
 desert:T('open','#b08a5a','#b99462','#7a5a38','#d0aa77',{ob:['rock','rock','boulder','wreck'],n:22,ruf:'#a37c4d',name:'Desert'}),
 forest:T('open','#46523a','#4d5a3f','#2c3324','#6b7a55',{ob:['tree','tree','tree','rock','log'],n:44,ruf:'#3a4630',name:'Forest'}),
 swamp:T('open','#3f4636','#464d3b','#272c20','#5f6950',{ob:['tree','log','rock'],n:26,liq:'#2c4240',name:'Swamp'}),
 ice:T('open','#b9c3c6','#c3cdd0','#7e8b91','#e2eaec',{ob:['rock','boulder','wreck'],n:20,ruf:'#a5b2b8',name:'Ice field'}),
 rooftop:T('roof','#4e4744','#554d49','#110e0e','#766b66',{ob:['vent','vent','crate','antenna'],n:22,name:'Rooftops'})};
const ALIAS={bar:'cantina',casino:'palace',alley:'street',city:'street',market:'street',spaceport:'hangar',dock:'hangar',bay:'hangar',corridor:'ship',prison:'facility',base:'facility',lab:'facility',imperial:'facility',office:'facility',cave:'mine',tunnel:'sewer',undercity:'sewer',jungle:'forest',snow:'ice',ruin:'desert',canyon:'desert',grass:'forest',roof:'rooftop',home:'cantina',apartment:'ship',temple:'palace',factory:'warehouse',scrap:'warehouse'};
export const themeOf=s=>{s=String(s||'').toLowerCase();if(THEMES[s])return s;for(const k in THEMES)if(s.includes(k))return k;for(const k in ALIAS)if(s.includes(k))return ALIAS[k];return 'street'};
const TALL=new Set(['pillar','stack','tree','boulder','statue','ship','wreck']);
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const memo={};
export function gen(theme,seed){const key=theme+seed;if(memo[key])return memo[key];const th=THEMES[theme]||THEMES.street,r=rng(seed),R=(a,b)=>a+Math.floor(r()*(b-a+1));
  const c=new Array(MW*MH).fill('.'),ob={},I=(x,y)=>y*MW+x,In=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;const set=(x,y,v)=>{if(In(x,y))c[I(x,y)]=v};const rect=(x,y,w,h,v)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)set(i,j,v)};
  const border=()=>{rect(0,0,MW,1,'#');rect(0,MH-1,MW,1,'#');rect(0,0,1,MH,'#');rect(MW-1,0,1,MH,'#')};
  const blob=(v,n)=>{let x=R(3,MW-4),y=R(3,MH-4);for(let i=0;i<n;i++){if(In(x,y)&&c[I(x,y)]==='.')set(x,y,v);if(r()<.5)x+=R(-1,1);else y+=R(-1,1)}};
  const L=th.layout;
  if(L==='hall'){border();const dx=R(5,MW-7);rect(dx,MH-1,2,1,'+');rect(R(5,MW-7),0,2,1,'+');rect(r()<.5?0:MW-1,R(5,MH-7),1,2,'+');
    if(!th.big){const w=R(5,8),h=R(4,6),left=r()<.5,x0=left?1:MW-1-w;rect(left?x0+w:x0-1,1,1,h,'#');rect(x0,1+h,w,1,'#');set(x0+R(1,w-2),1+h,'+')}
    if(theme==='cantina'){const x=R(8,11);for(let i=0;i<7;i++){set(x+i,4,'o');ob[I(x+i,4)]='bar'}}
    if(theme==='palace')for(let x=5;x<MW-4;x+=5)for(const y of [5,MH-6])if(c[I(x,y)]==='.'){set(x,y,'O');ob[I(x,y)]='pillar'}}
  if(L==='rooms'){border();const xs=[R(7,9),R(16,18)],ys=R(8,10);xs.forEach(x=>rect(x,1,1,MH-2,'#'));rect(1,ys,MW-2,1,'#');
    const seg=[1,...xs,MW-1];for(let i=0;i<3;i++){const a=i?seg[i]+1:1,b=seg[i+1]-1;set(R(a+1,b-1),ys,'+')}
    for(const x of xs){set(x,R(2,ys-2),'+');set(x,R(ys+2,MH-3),'+')}
    rect(0,R(3,5),1,2,'+');rect(MW-1,R(ys+2,MH-4),1,2,'+')}
  if(L==='street'){let x=0;while(x<MW){const w=R(4,7);rect(x,0,w,R(2,5),'#');x+=w+(r()<.6?2:0)}x=R(0,2);while(x<MW){const w=R(4,7),h=R(2,5);rect(x,MH-h,w,h,'#');x+=w+(r()<.6?2:0)}}
  if(L==='roof'){rect(0,0,MW,MH,'#');const a=R(9,11),b=R(16,18);rect(1,1,a-1,MH-3,'.');rect(a+2,2,b-a-2,MH-3,'.');rect(b+2,1,MW-b-3,MH-4,'.');for(const x of [a,b])for(let k=0;k<2;k++)rect(x,R(3+k*7,7+k*7),2,1,'.')}
  if(L==='cave'){rect(0,0,MW,MH,'#');for(let k=0;k<5;k++){let x=R(4,MW-5),y=R(4,MH-5);for(let i=0;i<120;i++){rect(x,y,2,2,'.');const d=R(0,3);x=Math.max(1,Math.min(MW-3,x+[1,-1,0,0][d]));y=Math.max(1,Math.min(MH-3,y+[0,0,1,-1][d]))}}for(let i=1;i<MW-1;i++)set(i,9,'.')}
  if(L==='open')for(let k=0;k<3;k++)if(th.ruf)blob('~',26);
  if(th.liq)for(let k=0;k<3;k++)blob(th.hz?'!':'~',18);
  if(th.big){const x=R(8,11),y=R(4,6);for(let j=0;j<7;j++)for(let i=0;i<9;i++)if(((i-4)/4.6)**2+((j-3)/3.6)**2<=1){set(x+i,y+j,'O');ob[I(x+i,y+j)]='ship'}ob.ship=[x+4.5,y+3.5]}
  for(let k=0,g=0;k<th.n&&g<400;g++){const x=R(1,MW-2),y=R(1,MH-2),o=th.ob[R(0,th.ob.length-1)];if(c[I(x,y)]!=='.')continue;let bad=false;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(In(x+i,y+j)&&c[I(x+i,y+j)]==='+')bad=true;if(bad)continue;
    c[I(x,y)]=TALL.has(o)?'O':'o';ob[I(x,y)]=o;k++;if((o==='crate'||o==='stack')&&r()<.5&&c[I(x+1,y)]==='.'&&x<MW-2){c[I(x+1,y)]=c[I(x,y)];ob[I(x+1,y)]=o;k++}}
  // keep the largest connected area
  const comp=new Array(c.length).fill(-1);let best=-1,bs=0,id=0;for(let i=0;i<c.length;i++)if(comp[i]<0&&!solidC(c[i])){let q=[i],s=0;comp[i]=id;while(q.length){const a=q.pop();s++;for(const b of nb4(a))if(comp[b]<0&&!solidC(c[b])){comp[b]=id;q.push(b)}}if(s>bs){bs=s;best=id}id++}
  return memo[key]={theme,seed,c,ob,ok:comp.map(x=>x===best),r0:seed}}
const solidC=v=>v==='#'||v==='O'||v==='o';
const nb4=a=>{const x=a%MW,o=[];if(x)o.push(a-1);if(x<MW-1)o.push(a+1);if(a>=MW)o.push(a-MW);if(a<MW*(MH-1))o.push(a+MW);return o};
export const feet=(a,b)=>Math.max(Math.abs(a%MW-b%MW),Math.abs((a/MW|0)-(b/MW|0)))*5;
export function reach(M,from,ft,block=new Set()){const d={[from]:0},prev={},q=[from];
  while(q.length){q.sort((a,b)=>d[a]-d[b]);const a=q.shift(),x=a%MW,y=a/MW|0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const X=x+i,Y=y+j;if(X<0||Y<0||X>=MW||Y>=MH)continue;const b=Y*MW+X;if(solidC(M.c[b])||block.has(b))continue;if(i&&j&&(solidC(M.c[y*MW+X])&&solidC(M.c[Y*MW+x])))continue;
    const n=d[a]+(M.c[b]==='~'||M.c[b]==='!'?10:5);if(n<=ft&&n<(d[b]??1e9)){d[b]=n;prev[b]=a;if(!q.includes(b))q.push(b)}}}
  return {d,path:to=>{const p=[];let a=to;while(a!==from&&a!==undefined){p.unshift(a);a=prev[a]}return p}}}
// 0 clear, 2 half cover, -1 blocked
export function sight(M,a,b){let x=a%MW+.5,y=(a/MW|0)+.5;const X=b%MW+.5,Y=(b/MW|0)+.5,n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))*4);let cov=0;
  for(let i=1;i<n;i++){const t=i/n,c=(Math.floor(y+(Y-y)*t))*MW+Math.floor(x+(X-x)*t);if(c===a||c===b)continue;const v=M.c[c];if(v==='#'||v==='O')return -1;if(v==='o'&&feet(a,c)>5)cov=2}return cov}
export function spot(M,from,ft,taken,rand=Math.random){const {d}=reach(M,from,400);let best=null,bs=1e9;for(const k in d){const i=+k;if(taken.has(i)||!M.ok[i]||M.c[i]==='!')continue;const s=Math.abs(feet(from,i)-ft)+rand()*8;if(s<bs){bs=s;best=i}}return best??from}
export function start(M){const c=[];for(let y=MH-2;y>MH/2;y--)for(let x=1;x<MW-1;x++){const i=y*MW+x;if(M.ok[i]&&M.c[i]==='.')c.push(i)}c.sort((a,b)=>(b/MW|0)-(a/MW|0)||Math.abs(a%MW-MW/2)-Math.abs(b%MW-MW/2));return c[Math.min(3,c.length-1)]??M.ok.indexOf(true)}

// ---------- drawing ----------
const sh=(h,k)=>{const n=parseInt(h.slice(1),16);return `rgb(${[n>>16,n>>8&255,n&255].map(x=>Math.round(Math.max(0,Math.min(255,x*k)))).join()})`};
const base={};
export function drawBase(M,C){const key=M.theme+M.seed+'@'+C;if(base.key===key)return base.cv;const cv=document.createElement('canvas');cv.width=MW*C;cv.height=MH*C;const g=cv.getContext('2d'),th=THEMES[M.theme],r=rng(M.seed+7);
  const bx=(x,y,w,h,col,rad=C*.08)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,rad);g.fill()};
  const disc=(x,y,q,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,q,0,7);g.fill()};
  const out=th.layout==='open'||th.layout==='cave'||th.layout==='street';
  for(let i=0;i<M.c.length;i++){const x=i%MW*C,y=(i/MW|0)*C;g.fillStyle=sh(r()<.5?th.floor:th.floor2,.94+r()*.1);g.fillRect(x,y,C+1,C+1);
    if(out)for(let k=0;k<3;k++){g.fillStyle=`rgba(0,0,0,${r()*.12})`;g.fillRect(x+r()*C,y+r()*C,C*.12,C*.06)}else{g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1;if((i%MW)%2===0&&(i/MW|0)%2===0)g.strokeRect(x+.5,y+.5,C*2,C*2)}}
  for(let i=0;i<M.c.length;i++){const v=M.c[i],x=i%MW*C,y=(i/MW|0)*C;
    if(v==='~'||v==='!'){const col=th.liq||th.ruf;disc(x+C/2,y+C/2,C*.66,col);if(v==='!'){disc(x+C*(.3+r()*.4),y+C*(.3+r()*.4),C*.2,'#f0a24a')}else for(let k=0;k<2;k++){g.strokeStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(x+r()*C,y+r()*C,C*.18,0,3);g.stroke()}}
    if(v==='+'){bx(x,y,C,C,sh(th.top,.8),0);g.fillStyle='#c0402f';g.fillRect(x+C*.44,y+C*.1,C*.12,C*.8)}}
  // shadows then walls
  g.fillStyle='rgba(0,0,0,.38)';for(let i=0;i<M.c.length;i++)if(M.c[i]==='#')g.fillRect(i%MW*C+C*.16,(i/MW|0)*C+C*.22,C,C);
  for(let i=0;i<M.c.length;i++)if(M.c[i]==='#'){const x=i%MW*C,y=(i/MW|0)*C,void_=M.theme==='rooftop';g.fillStyle=th.wall;g.fillRect(x,y,C+.5,C+.5);const dn=M.c[i+MW];if(!void_&&dn&&dn!=='#'){g.fillStyle=th.top;g.fillRect(x,y+C*.62,C+.5,C*.38);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x,y+C*.62,C+.5,Math.max(1,C*.06))}
    if(void_&&r()<.35){g.fillStyle=['#e7b85c','#c0402f','#8fb7b4'][r()*3|0];g.globalAlpha=.7;g.fillRect(x+r()*C*.8,y+r()*C*.8,C*.1,C*.06);g.globalAlpha=1}
    else if(!void_&&(dn==='#'||!dn)&&r()<.12){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x+C*.2,y+C*.2,C*.6,C*.5)}}
  for(let i=0;i<M.c.length;i++){const o=M.ob[i];if(!o||o==='ship')continue;const x=i%MW*C,y=(i/MW|0)*C,cx=x+C/2,cy=y+C/2;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx+C*.08,cy+C*.14,C*.46,C*.4,0,0,7);g.fill();
    if(o==='crate'||o==='stack'){const cl=['#7d6a47','#5f6b62','#7a4a35'][r()*3|0];bx(x+C*.08,y+C*.08,C*.84,C*.84,sh(cl,.7));bx(x+C*.08,y+C*.04,C*.84,C*.72,cl);g.strokeStyle=sh(cl,.6);g.lineWidth=C*.05;g.strokeRect(x+C*.2,y+C*.16,C*.6,C*.48);if(o==='stack'){bx(x+C*.2,y-C*.1,C*.6,C*.5,sh(cl,1.25))}}
    else if(o==='barrel'||o==='vent'){const cl=o==='vent'?'#7f7a75':['#8c4a30','#5b6a6c'][r()*2|0];disc(cx,cy,C*.4,sh(cl,.65));disc(cx,cy-C*.06,C*.34,cl);disc(cx,cy-C*.06,C*.2,sh(cl,o==='vent'?.4:.8))}
    else if(o==='table'||o==='stool'){const q=o==='table'?.46:.24;disc(cx,cy,C*q,'#2e1f18');disc(cx,cy-C*.05,C*(q-.05),'#7c5a40');if(o==='table'){disc(cx-C*.12,cy-C*.12,C*.07,'#c9a35d');disc(cx+C*.14,cy+C*.02,C*.06,'#6fa39b')}}
    else if(o==='bar'){bx(x,y+C*.12,C+1,C*.76,'#33201a',0);bx(x,y+C*.12,C+1,C*.46,'#9a6b45',0);if(r()<.6)disc(cx,cy-C*.12,C*.08,'#d8c27a')}
    else if(o==='console'){bx(x+C*.06,y+C*.1,C*.88,C*.8,'#2b2e30');bx(x+C*.14,y+C*.16,C*.72,C*.34,'#6fa39b');g.fillStyle='#c0402f';for(let k=0;k<4;k++)g.fillRect(x+C*(.18+k*.17),y+C*.62,C*.08,C*.08)}
    else if(o==='bunk'){bx(x+C*.05,y+C*.12,C*.9,C*.76,'#3b3d40');bx(x+C*.1,y+C*.18,C*.8,C*.6,'#8b6b5b');bx(x+C*.1,y+C*.18,C*.24,C*.6,'#cfc5b4')}
    else if(o==='pillar'||o==='statue'){disc(cx,cy,C*.48,sh(th.top,.6));disc(cx,cy-C*.08,C*.4,sh(th.top,1.15));if(o==='statue')disc(cx,cy-C*.12,C*.2,'#c9a35d')}
    else if(o==='tree'){disc(cx,cy,C*.62,'#26301f');disc(cx-C*.06,cy-C*.1,C*.5,'#40552f');disc(cx-C*.16,cy-C*.22,C*.26,'#5a7340')}
    else if(o==='log'){g.save();g.translate(cx,cy);g.rotate(r()*3);bx(-C*.5,-C*.16,C,C*.32,'#5c4531',C*.16);g.restore()}
    else if(o==='speeder'){bx(x+C*.02,y+C*.2,C*.96,C*.56,'#3a2522',C*.25);bx(x+C*.05,y+C*.16,C*.9,C*.48,'#a5452f',C*.22);bx(x+C*.36,y+C*.24,C*.3,C*.28,'#c5b9a4',C*.1)}
    else if(o==='stall'){for(let k=0;k<4;k++){g.fillStyle=k%2?'#d8c9ae':'#96382d';g.fillRect(x+C*(.04+k*.23),y+C*.08,C*.24,C*.8)}}
    else if(o==='antenna'){disc(cx,cy,C*.36,'#8a857e');disc(cx,cy,C*.26,'#5d5955');g.strokeStyle='#d8d2c8';g.lineWidth=C*.06;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+C*.24,cy-C*.3);g.stroke()}
    else{const cl=o==='wreck'?'#6d6a66':sh(th.wall==='#7a5a38'?'#8a6844':th.wall,1.15).replace(/rgb\((.*)\)/,'rgb($1)');const s=o==='boulder'||o==='wreck'?.52:.4;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();for(let k=0;k<7;k++){const a=k/7*6.28,q=C*s*(.8+r()*.35);g.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}g.fill();g.fillStyle=cl;g.beginPath();for(let k=0;k<7;k++){const a=k/7*6.28,q=C*s*(.75+r()*.3);g.lineTo(cx+Math.cos(a)*q-C*.03,cy+Math.sin(a)*q-C*.08)}g.fill();g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.ellipse(cx-C*.12,cy-C*.18,C*s*.45,C*s*.28,-.5,0,7);g.fill()}}
  if(M.ob.ship){const [sx,sy]=M.ob.ship.map(v=>v*C);g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(sx+C*.3,sy+C*.4,C*4.5,C*3.6,0,0,7);g.fill();disc(sx,sy,C*3.55,'#6d6a64');disc(sx,sy,C*3.35,'#a8a297');g.fillStyle='#a8a297';g.beginPath();g.roundRect(sx+C*2,sy-C*1.5,C*2.5,C*1.15,C*.2);g.roundRect(sx+C*2,sy+C*.35,C*2.5,C*1.15,C*.2);g.fill();g.strokeStyle='#7e796f';g.lineWidth=C*.06;for(let k=0;k<14;k++){const a=k/14*6.28;g.beginPath();g.moveTo(sx+Math.cos(a)*C*1.2,sy+Math.sin(a)*C*1.2);g.lineTo(sx+Math.cos(a)*C*3.2,sy+Math.sin(a)*C*3.2);g.stroke()}disc(sx,sy,C*1.15,'#837d72');disc(sx,sy,C*.7,'#4d4a45');disc(sx+C*1.4,sy+C*2.6,C*.6,'#7e796f');disc(sx+C*1.4,sy+C*2.6,C*.36,'#2f3a3c');g.fillStyle='#96382d';g.fillRect(sx-C*2.8,sy-C*.3,C*1.1,C*.5)}
  // grid overlay with a stronger line each 25 ft
  for(let x=0;x<=MW;x++){g.fillStyle=x%5?'rgba(255,240,215,.13)':'rgba(255,240,215,.32)';g.fillRect(x*C,0,1,MH*C)}for(let y=0;y<=MH;y++){g.fillStyle=y%5?'rgba(255,240,215,.13)':'rgba(255,240,215,.32)';g.fillRect(0,y*C,MW*C,1)}
  base.key=key;base.cv=cv;return cv}

// Head-and-shoulders portrait used for tokens, dialogue and character art
export function bust(g,x,y,r,l){const sk=l.skin||'#b98363',c=l.c||'#6d3a3a',h=l.head||'human';g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();
  const E=(a,b,w,q,col,rot=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x+a*r,y+b*r,w*r,q*r,rot,0,7);g.fill()},B=(a,b,w,q,col,rd=.05)=>{g.fillStyle=col;g.beginPath();g.roundRect(x+a*r,y+b*r,w*r,q*r,rd*r);g.fill()},PG=(p,col)=>{g.fillStyle=col;g.beginPath();p.forEach(([a,b])=>g.lineTo(x+a*r,y+b*r));g.closePath();g.fill()};
  g.fillStyle=l.bg||'#2b211d';g.fillRect(x-r,y-r,2*r,2*r);E(-.3,-.3,.9,.9,'rgba(255,235,205,.08)');
  const eyes=(yy=-.12,col='#17110f',w=.07)=>{E(-.17,yy,w,w*.9,col);E(.17,yy,w,w*.9,col)};
  if(h==='beast'){E(0,.55,.9,.6,sh(c,.75));PG([[-.6,-.2],[-.5,-.8],[-.2,-.4]],c);PG([[.6,-.2],[.5,-.8],[.2,-.4]],c);E(0,0,.55,.5,c);E(0,.28,.34,.28,sh(c,1.2));eyes(-.1,'#f0c050',.09);PG([[-.2,.34],[-.12,.55],[-.05,.34]],'#fff');PG([[.2,.34],[.12,.55],[.05,.34]],'#fff');g.restore();return}
  if(h==='probe'){E(0,-.1,.55,.5,c);E(-.2,-.15,.15,.15,'#c0402f');E(.16,-.2,.09,.09,'#8a9296');for(let i=-2;i<=2;i++)B(i*.18-.03,.3,.06,.6,sh(c,1.4));g.restore();return}
  // shoulders
  E(0,.98,.86,.5,sh(c,.7));E(-.04,.96,.8,.46,c);if(h!=='droid')B(-.14,.3,.28,.3,sh(sk,.75));
  const face=()=>{E(0,-.08,.4,.5,sh(sk,.8));E(-.03,-.1,.37,.47,sk)};
  if(h==='trooper'||h==='scout'){const w=c;E(0,-.12,.5,.54,sh(w,.75));E(-.03,-.15,.47,.5,w);if(h==='scout'){B(-.4,-.24,.8,.24,'#15161a',.1);B(-.18,.1,.36,.26,'#4a4a4c')}else{PG([[-.38,-.2],[-.04,-.14],[-.08,.02],[-.34,.0]],'#15161a');PG([[.38,-.2],[.04,-.14],[.08,.02],[.34,.0]],'#15161a');B(-.18,.14,.36,.1,'#3a3b3e');B(-.4,-.34,.8,.05,'#3a3b3e');for(const s of [-1,1])E(s*.3,.24,.09,.09,'#3a3b3e')}}
  else if(h==='mando'){E(0,-.12,.48,.55,sh(c,.7));E(-.03,-.14,.45,.52,sh(c,1.15));B(-.34,-.24,.68,.12,'#101113',.02);B(-.07,-.24,.14,.56,'#101113',.02);PG([[-.42,.0],[-.16,.02],[-.2,.34],[-.4,.2]],sh(c,.85));PG([[.42,.0],[.16,.02],[.2,.34],[.4,.2]],sh(c,.85))}
  else if(h==='inq'){E(0,-.12,.5,.56,'#17171a');E(-.03,-.14,.44,.5,'#2b2b30');B(-.36,-.2,.72,.09,'#c0402f',.02);PG([[-.1,.0],[.1,.0],[.05,.36],[-.05,.36]],'#101013')}
  else if(h==='droid'){const w=l.c&&!l.skin?c:sk;B(-.12,.25,.24,.35,'#45484a');B(-.34,-.55,.68,.85,sh(w,.75),.18);B(-.33,-.57,.6,.8,w,.18);E(-.15,-.18,.1,.1,'#f0c050');E(.15,-.18,.1,.1,'#f0c050');B(-.18,.06,.36,.05,'#2b2d2f')}
  else if(h==='gamor'){E(0,-.05,.55,.55,'#5f7a3f');E(-.04,-.08,.5,.5,'#738f4c');E(0,.12,.24,.18,'#8aa763');E(-.08,.12,.05,.06,'#33431f');E(.08,.12,.05,.06,'#33431f');eyes(-.16,'#2a1a10',.06);PG([[-.3,.3],[-.24,.02],[-.18,.3]],'#efe6cf');PG([[.3,.3],[.24,.02],[.18,.3]],'#efe6cf')}
  else if(h==='pyke'){E(0,-.32,.52,.44,'#6d8290');E(0,.05,.26,.34,'#7d93a1');eyes(-.02,'#c0402f',.06);B(-.14,.16,.28,.2,'#39424a')}
  else{ if(h==='twilek'){for(const s of [-1,1])E(s*.42,.3,.13,.62,sh(sk,.85),-s*.16)}if(h==='togruta'){for(const s of [-1,1]){PG([[s*.1,-.5],[s*.42,-.98],[s*.46,-.3]],'#e8dfd0');E(s*.4,.32,.12,.6,'#e8dfd0');B(s*.4-.12,.1,.24,.1,'#4b6a86');B(s*.4-.12,.42,.24,.1,'#4b6a86')}}
    if(h==='wookiee'){E(0,0,.6,.72,sh(sk,.7));E(0,-.05,.5,.62,sk)}if(h==='cat'){PG([[-.42,-.2],[-.4,-.76],[-.08,-.5]],sk);PG([[.42,-.2],[.4,-.76],[.08,-.5]],sk);E(0,-.05,.52,.56,sh(sk,.7))}
    face();
    if(h==='human'||h==='chiss'){const hair=l.hair||(h==='chiss'?'#171a2a':'#2b1c15');g.fillStyle=hair;g.beginPath();g.ellipse(x,y-.26*r,.42*r,.38*r,0,3.14,6.29);g.fill();E(-.36,-.2,.08,.2,hair);E(.36,-.2,.08,.2,hair)}
    if(h==='zabrak'){for(const [a,b] of [[-.3,-.45],[-.1,-.58],[.1,-.58],[.3,-.45]])PG([[a-.06,b+.08],[a,b-.18],[a+.06,b+.08]],'#e6d9c0');B(-.3,.02,.14,.05,'#3b1712');B(.16,.02,.14,.05,'#3b1712')}
    if(h==='twilek')B(-.4,-.46,.8,.12,'#5b3b2c');
    if(h==='rodian'){for(const s of [-1,1]){E(s*.24,-.68,.05,.18,sh(sk,.8),s*.4);E(s*.22,-.14,.19,.2,'#141d2b');E(s*.18,-.2,.05,.05,'#8fb7b4')}E(0,.24,.13,.18,sh(sk,1.15))}
    else if(h==='duros'){E(-.18,-.12,.14,.17,'#8c1f1a');E(.18,-.12,.14,.17,'#8c1f1a')}
    else if(h==='rept'){E(0,.12,.32,.24,sh(sk,1.12));eyes(-.18,'#f0a03a',.08);B(-.24,.16,.48,.04,'#2d2a16')}
    else if(h==='chiss')eyes(-.1,'#d3321f',.07);
    else if(h==='officer'){B(-.42,-.58,.84,.2,sh(c,.75),.04);B(-.46,-.42,.92,.09,'#1a1c1b',.03);E(0,-.48,.05,.05,'#cfcabc');eyes()}
    else if(h==='cap'){B(-.44,-.62,.88,.34,sh(c,1.2),.16);eyes()}
    else if(h==='hood'){g.strokeStyle=sh(c,.8);g.lineWidth=r*.24;g.beginPath();g.ellipse(x,y-.06*r,.5*r,.62*r,0,2.5,6.93);g.stroke();E(0,-.32,.36,.2,'rgba(0,0,0,.45)');eyes(-.08,'#efe0c0',.05)}
    else eyes(-.1);
    if(h==='wookiee'){E(0,.18,.2,.16,sh(sk,1.3));E(0,.1,.07,.05,'#17110f');g.strokeStyle='#a98a5b';g.lineWidth=r*.12;g.beginPath();g.moveTo(x-.8*r,y+.5*r);g.lineTo(x+.5*r,y+r);g.stroke()}
    if(!['rept','rodian','wookiee'].includes(h))B(-.1,.2,.2,.035,'rgba(40,15,10,.65)')}
  g.restore()}
const hs=s=>{let h=0;for(const c of String(s))h=h*31+c.charCodeAt(0)|0;return Math.abs(h)};
const HEADS=[[/twi/i,'twilek',['#5f93a8','#a3546b','#7f9a4d','#c48b4a']],[/rodian/i,'rodian',['#5f8d57']],[/trandosh|clawd|rept/i,'rept',['#8a8a45','#7c6a3c']],[/wook/i,'wookiee',['#6b4a2f']],[/zabrak|devaron/i,'zabrak',['#a8563a','#a83d35']],[/chiss/i,'chiss',['#3e64a3']],[/duros|neimo|mon cal/i,'duros',['#5a8a86']],[/togrut/i,'togruta',['#b4543a']],[/bothan|cathar/i,'cat',['#9b6d45']],[/droid|unit/i,'droid',['#8f9498','#a98d5f']],[/pyke/i,'pyke',['#6d8290']],[/gamor|hutt/i,'gamor',['#738f4c']],[/inquis/i,'inq',['#17171a']],[/mandal/i,'mando',['#5f6e63']],[/trooper/i,'trooper',['#d9d6cc']]];
export function lookOf(name,species='',role=''){const s=species+' '+role,h=hs(name);const f=HEADS.find(([re])=>re.test(s));const cs=['#6d3a3a','#4f6271','#6a5a35','#5a4660','#3f5a4f','#7a4a2a'];
  if(f)return {head:f[1],skin:f[2][h%f[2].length],c:f[1]==='trooper'?'#d9d6cc':cs[h%6]};
  return {head:/officer|imperial|isb|moff/i.test(role)?'officer':'human',skin:['#c69472','#8d5a3b','#5f3b28','#d9ae8c','#a8734e'][h%5],hair:['#2b1c15','#6b4a2a','#8d8a86','#14110f','#7a3320'][(h>>3)%5],c:cs[(h>>5)%6]}}
export const foeLook=f=>({head:f.h,c:f.c,skin:f.h==='rept'?'#7c6a3c':f.h==='zabrak'?'#a8563a':f.h==='droid'?null:'#b98363'});
