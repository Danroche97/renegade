// A small software 3D renderer for polyhedral dice. Each die tumbles, then settles with the rolled face to camera.
const V={add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,k)=>a.map(x=>x*k),dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm:a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)}};
const ph=(1+Math.sqrt(5))/2,pm=[-1,1];
const verts={4:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],6:pm.flatMap(x=>pm.flatMap(y=>pm.map(z=>[x,y,z]))),8:pm.flatMap(s=>[[s,0,0],[0,s,0],[0,0,s]]),
 12:[...pm.flatMap(x=>pm.flatMap(y=>pm.map(z=>[x,y,z]))),...pm.flatMap(a=>pm.flatMap(b=>[[0,a/ph,b*ph],[a/ph,b*ph,0],[a*ph,0,b/ph]]))],
 20:pm.flatMap(a=>pm.flatMap(b=>[[0,a,b*ph],[a,b*ph,0],[a*ph,0,b]])),
 10:(()=>{const o=[],h=.105;for(let i=0;i<10;i++)o.push([Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2?h:-h]);const z=h*(1+Math.cos(Math.PI/5))/(1-Math.cos(Math.PI/5));return [...o,[0,0,z],[0,0,-z]]})()};
const cache={};
function solid(s){if(cache[s])return cache[s];let v=verts[s];const mx=Math.max(...v.map(a=>Math.hypot(...a)));v=v.map(a=>V.mul(a,1/mx));const faces=[],seen=new Set();
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)for(let k=j+1;k<v.length;k++){let n=V.cross(V.sub(v[j],v[i]),V.sub(v[k],v[i]));if(Math.hypot(...n)<1e-6)continue;n=V.nrm(n);let d=V.dot(n,v[i]);if(d<0){n=V.mul(n,-1);d=-d}
    if(v.some(p=>V.dot(n,p)>d+1e-4))continue;const on=v.map((p,q)=>q).filter(q=>Math.abs(V.dot(n,v[q])-d)<1e-4),key=on.join();if(seen.has(key))continue;seen.add(key);
    const c=V.mul(on.reduce((a,q)=>V.add(a,v[q]),[0,0,0]),1/on.length);
    // the vertex farthest from the die's equator of this face sets "up"
    const far=on.reduce((a,q)=>Math.hypot(...V.sub(v[q],c))>Math.hypot(...V.sub(v[a],c))+1e-6?q:a,on[0]);
    const u=V.nrm(s===6?V.sub(V.mul(V.add(v[on[0]],v[on[1]]),.5),c):V.sub(v[far],c)),r=V.cross(u,n);
    on.sort((a,b)=>{const A=V.sub(v[a],c),B=V.sub(v[b],c);return Math.atan2(V.dot(A,u),V.dot(A,r))-Math.atan2(V.dot(B,u),V.dot(B,r))});
    const rad=Math.min(...on.map((q,i)=>{const w=on[(i+1)%on.length];return Math.hypot(...V.sub(V.mul(V.add(v[q],v[w]),.5),c))}));
    faces.push({on,n,c,u,r,rad})}
  return cache[s]={v,faces}}
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qa=(ax,t)=>{const s=Math.sin(t/2);return [...V.nrm(ax).map(x=>x*s),Math.cos(t/2)]};
const qr=(q,v)=>{const u=[q[0],q[1],q[2]],t=V.mul(V.cross(u,v),2);return V.add(V.add(v,V.mul(t,q[3])),V.cross(u,t))};
function settle(f){ // rotate face normal to +z, then up to +y
  const z=[0,0,1],c=V.cross(f.n,z),d=V.dot(f.n,z);let q=Math.hypot(...c)<1e-6?(d>0?[0,0,0,1]:[1,0,0,0]):qa(c,Math.acos(Math.max(-1,Math.min(1,d))));
  const u=qr(q,f.u);return qm(qa([0,0,1],Math.atan2(u[0],u[1])),q)}
const hex=(h,k)=>{const n=parseInt(h.slice(1),16);return `rgb(${[n>>16,n>>8&255,n&255].map(x=>Math.round(Math.max(0,Math.min(255,x*k)))).join()})`};
function drawDie(g,die,x,y,R,q){const {v,faces}=solid(die.shape),L=V.nrm([-.45,.7,.75]);const p=v.map(a=>qr(q,a));
  for(const [i,f] of faces.entries()){const n=qr(q,f.n);if(n[2]<=.02)continue;const lit=.42+.75*Math.max(0,V.dot(n,L));
    g.beginPath();f.on.forEach((k,j)=>g[j?'lineTo':'moveTo'](x+p[k][0]*R,y-p[k][1]*R));g.closePath();g.fillStyle=hex(die.c,lit);g.fill();g.strokeStyle=hex(die.c,lit*1.45);g.lineWidth=1.2;g.lineJoin='round';g.stroke();
    const c=qr(q,f.c),u=qr(q,f.u),r=qr(q,f.r),sz=f.rad*(die.shape===4?.9:die.shape===6?1.05:1)*R;
    g.save();g.transform(r[0],-r[1],-u[0],u[1],x+c[0]*R,y-c[1]*R);g.fillStyle=die.ink;g.globalAlpha=Math.min(1,n[2]*1.6);g.font=`700 ${sz}px "Saira Condensed",sans-serif`;g.textAlign='center';g.textBaseline='middle';
    const t=String(die.lab[i]);g.fillText(t,0,sz*.06);if((t==='6'||t==='9')&&die.shape>8)g.fillRect(-sz*.2,sz*.42,sz*.4,sz*.07);g.restore()}}
// dice:[{s,v,c,ink,dim}] ; resolves when settled
export function throwDice(cv,dice,ms=1150){
  const g=cv.getContext('2d'),dp=Math.min(2,devicePixelRatio||1),W=cv.clientWidth||320,H=cv.clientHeight||200;cv.width=W*dp;cv.height=H*dp;
  const n=dice.length,cols=Math.min(n,Math.max(1,Math.ceil(Math.sqrt(n*W/H)))),rows=Math.ceil(n/cols),R=Math.min(W/cols,H/rows)*.44;
  const D=dice.map((d,i)=>{const shape=verts[d.s]?d.s:d.s<4?6:20,F=solid(shape).faces;let k=Math.min(F.length-1,(d.v-1)%F.length);
    const lab=F.map((_,j)=>j===k?d.v:0);const rest=[];for(let a=1;a<=F.length;a++)if(a!==d.v)rest.push(a);let j=0;for(let a=0;a<lab.length;a++)if(a!==k)lab[a]=rest[j++]??a+1;
    if(shape===10)for(let a=0;a<lab.length;a++)lab[a]=lab[a]%10||10;
    const inRow=Math.floor(i/cols)===rows-1?n-cols*(rows-1):cols;
    return {shape,lab,c:d.c||'#a8322a',ink:d.ink||'#fff4e2',dim:d.dim,q:settle(F[k]),ax:V.nrm([Math.random()-.5,Math.random()-.5,Math.random()-.5]),sp:9+Math.random()*7,x:W/2+((i%cols)-(inRow-1)/2)*W/cols,y:H/rows*(Math.floor(i/cols)+.5),sx:(Math.random()-.5)*W*.9,dl:Math.random()*160}});
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  return new Promise(res=>{const t0=performance.now();let done=false;const fin=()=>{if(!done){done=true;res()}};setTimeout(fin,ms+400);
    const f=now=>{g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,W,H);let live=false;
      for(const d of D){const t=calm?1:Math.max(0,Math.min(1,(now-t0-d.dl)/(ms-160))),e=1-(1-t)**3;if(t<1)live=true;
        const b=Math.abs(Math.sin(t*Math.PI*3))*(1-t)**1.6*H*.32,q=qm(qa(d.ax,(1-e)*d.sp),d.q),x=d.x+d.sx*(1-e),y=d.y-b;
        g.globalAlpha=.35*(1-b/H);g.fillStyle='#000';g.beginPath();g.ellipse(x,d.y+R*.86,R*(.8-b/H),R*.16,0,0,7);g.fill();g.globalAlpha=d.dim&&!live?.35:1;drawDie(g,d,x,y,R,q);g.globalAlpha=1}
      if(live)requestAnimationFrame(f);else fin()};
    requestAnimationFrame(f)})}
