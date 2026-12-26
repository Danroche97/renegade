// Grid combat: setup, enemy turns, damage. The UI drives the player's turn.
import {findFoe,FOES} from './data.js';
import * as R from './rules.js';
import * as M from './maps.js';
export const mapOf=S=>M.gen(S.scene.theme,S.scene.seed);
export const me=S=>S.scene.tk[0];
export const alive=(S,side)=>S.scene.tk.filter(t=>!t.out&&(!side||t.side===side));
export const taken=(S,but)=>new Set(S.scene.tk.filter(t=>!t.out&&t!==but).map(t=>t.i));
export const refeet=S=>S.scene.tk.forEach(t=>t.ft=M.feet(t.i,S.scene.tk[0].i));
export const isDroid=t=>!!FOES.find(f=>f.n===t.stat)?.dr;
export function newScene(S,theme,name){const th=M.themeOf(theme),seed=R.rnd(1e9);S.scene={theme:th,seed,name:String(name||M.THEMES[th].name).slice(0,60),tk:[]};const m=mapOf(S);
  S.scene.tk.push({id:'me',n:S.pc.name,side:'me',i:M.start(m),look:S.pc.look});return S.scene}
export function addToken(S,o,side){const f=findFoe(o.stat||o.foe)||(side==='neutral'?findFoe('Civilian'):findFoe(o.n)||(S.combat||o.stat?findFoe('Street thug'):findFoe('Civilian')));
  const base=String(o.n||f.n).slice(0,40),c=S.scene.tk.filter(t=>t.n===base||t.n.startsWith(base+' ')&&/ \d+$/.test(t.n)).length;const n=c?`${base} ${c+1}`:base;
  const npc=S.npcs.find(x=>x.n.toLowerCase()===base.toLowerCase());const hp=side==='ally'?Math.max(f.hp,14+S.pc.lvl*5):Math.max(1,Math.round(f.hp*(.85+Math.random()*.3)));
  const t={id:R.uid(),n,stat:f.n,side,ac:f.ac,hp,max:hp,look:npc&&f.h==='human'?M.lookOf(npc.n,npc.species,npc.role):{...M.foeLook(f),...(['human','cap','officer'].includes(f.h)?{skin:M.lookOf(n).skin,hair:M.lookOf(n).hair}:{})},big:f.big,cond:{},rx:1};
  t.i=M.spot(mapOf(S),me(S).i,R.clamp(+o.ft||35,5,110),taken(S));S.scene.tk.push(t);refeet(S);return t}
export function begin(S,c){
  if(!S.scene)newScene(S,S.loc.place,S.loc.place);
  const add=(l,side)=>{for(const o of [].concat(l||[]).slice(0,8)){if(!o)continue;const k=R.clamp(Math.round(+o.count||1),1,8);
    for(let j=0;j<k;j++){const nm=String(o.n||'').toLowerCase(),T=S.scene.tk.filter(t=>t.id!=='me'&&!t.out&&!t.used),fs=findFoe(o.stat||o.n)?.n,ex=nm&&T.find(t=>t.n.toLowerCase()===nm)||T.find(t=>t.side===side&&t.stat===fs);
      if(ex){const f=findFoe(o.stat)||findFoe(ex.stat);Object.assign(ex,{side,stat:f.n,ac:f.ac,used:1});if(ex.max!==f.hp&&f.n!=='Civilian'){ex.max=ex.hp=f.hp}continue}
      addToken(S,{...o,stat:o.stat||o.n||'Street thug',ft:(+o.ft||35)+j*5},side).used=1}}};
  S.scene.tk.forEach(t=>{if(t.out)t.old=1});S.combat={round:1,order:[],turn:0,buffs:{},log:[],start:0};add(c.foes,'enemy');add(c.allies,'ally');
  S.scene.tk.forEach(t=>{delete t.used;t.cond={};t.rx=1});
  if(!alive(S,'enemy').length){S.combat=null;return false}
  const sur=c.surprise;S.combat.order=alive(S).filter(t=>t.side!=='neutral').map(t=>({id:t.id,v:t.id==='me'?R.rnd(20)+R.initMod(S.pc)+(sur==='player'?20:0):R.rnd(20)+2+(sur==='enemy'&&t.side==='enemy'?20:0)})).sort((a,b)=>b.v-a.v);
  if(sur==='player')alive(S,'enemy').forEach(t=>t.cond.surprised=1);
  S.combat.t=fresh(S);S.combat.stunMode=false;refeet(S);return true}
export const fresh=S=>({act:1,bon:1,mv:R.speed(S),atk:0,maxAtk:R.extra(S.pc),sneak:0,dis:0,off:0});
export const cur=S=>S.scene.tk.find(t=>t.id===S.combat.order[S.combat.turn]?.id);
export const adjFoe=(S,t)=>alive(S).some(x=>x!==t&&(x.side==='enemy')!==(t.side==='enemy')&&x.side!=='neutral'&&!x.cond?.stunned&&M.feet(x.i,t.i)<=5);
// what applies when `a` shoots or strikes `b`: advantage, cover and range
export function terms(S,a,b,w){const m=mapOf(S),ft=M.feet(a.i,b.i),c=S.combat,s=M.sight(m,a.i,b.i);const adv=[],dis=[];
  if(s<0&&ft>5)return {no:'No line of sight'};if(ft>(w.melee?w.r:w.l))return {no:`Out of range (${ft} ft)`};
  if(!w.melee){if(ft>w.r)dis.push('long range');if(adjFoe(S,a))dis.push('foe adjacent')}
  const B=b.cond||{},A=a.cond||{};if(B.stunned||B.sleep||B.surprised)adv.push('helpless target');if(B.prone)(ft<=5?adv:dis).push('prone');if(A.hidden)adv.push('hidden');if(A.stim)adv.push('stimpak');if(A.rattled)dis.push('rattled');if(A.afraid)dis.push('afraid');if(A.prone)dis.push('prone');
  if(b.id==='me'){if(c.buffs.dodge)dis.push('dodging');if(c.buffs.shroud)dis.push('shrouded');if(c.buffs.reckless)adv.push('reckless')}if(b.cond?.hidden)dis.push('hidden');if(a.id==='me'&&c.buffs.reckless&&w.melee)adv.push('reckless');
  return {ft,cover:w.melee?0:s,adv,dis,net:Math.sign(!!adv.length-!!dis.length)}}
export const acOf=(S,t)=>t.id==='me'?R.ac(S):t.ac;
export function d20(net){const a=R.rnd(20),b=R.rnd(20);return net?{v:net>0?Math.max(a,b):Math.min(a,b),o:net>0?Math.min(a,b):Math.max(a,b)}:{v:a}}
export function scale(t,S,n,type){if(t.id==='me'){const sp=R.spec(S.pc);if(S.combat?.buffs.rage&&['kinetic','energy'].includes(type))n=Math.floor(n/2);if(sp.res?.includes(type))n=Math.floor(n/2);if(sp.vul?.includes(type))n*=2;return n}
  const d=isDroid(t);if(type==='ion')return d?n*2:Math.ceil(n/2);if(d&&(type==='poison'||type==='psychic'))return 0;return n}
export function damage(S,t,n,type,stun){n=scale(t,S,n,type);if(t.id==='me'){R.hurt(S.pc,n);if(S.pc.hp<=0)S.combat.down=1;return n}
  t.hp=Math.max(0,t.hp-n);if(t.cond.sleep&&n)delete t.cond.sleep;if(t.hp<=0)t.out=stun&&!isDroid(t)?'stunned':stun?'disabled':'dead';return n}
export const foeSave=(t,dc)=>{const f=findFoe(t.stat);return R.rnd(20)+(f?.sv||0)+(t.cond.stunned?-3:0)>=dc};
export const over=S=>!alive(S,'enemy').length;
export function burst(S,i,rad){const m=mapOf(S);return alive(S).filter(t=>M.feet(t.i,i)<=rad*5&&(t.i===i||M.sight(m,i,t.i)>=0))}
// one AI turn; ui supplies {move, shot, say, wait}
export async function aiTurn(S,t,ui){const f=findFoe(t.stat),m=mapOf(S),C=t.cond;t.rx=1;
  if(C.surprised){delete C.surprised;ui.say(`${t.n} is caught off guard.`);return}if(C.sleep){ui.say(`${t.n} is out cold.`);if(!--C.sleep)delete C.sleep;return}if(C.stunned){ui.say(`${t.n} is stunned.`);if(!--C.stunned)delete C.stunned;return}
  if(C.prone){delete C.prone;ui.say(`${t.n} gets up.`)}
  const foes=()=>alive(S).filter(x=>x.side!=='neutral'&&(x.side==='enemy')!==(t.side==='enemy')&&!(x.cond?.hidden&&M.feet(x.i,t.i)>10));
  const T=foes().sort((a,b)=>M.feet(a.i,t.i)-M.feet(b.i,t.i)||(a.id==='me'?-1:1));
  const {d,path}=M.reach(m,t.i,f.sp,taken(S,t)),cells=Object.keys(d).map(Number);
  const flee=C.afraid||f.mor===2||f.mor===1&&t.hp<t.max*.3&&t.side==='enemy';
  if(flee){const x=me(S).i,far=cells.sort((a,b)=>M.feet(b,x)-M.feet(a,x))[0];await ui.move(t,path(far));if(C.afraid){if(!--C.afraid)delete C.afraid}const ed=t.i%M.MW<1||t.i%M.MW>M.MW-2||t.i<M.MW||t.i>=M.MW*(M.MH-1);if(!C.afraid&&(ed||m.c[t.i]==='+'||M.feet(t.i,x)>70&&M.sight(m,t.i,x)<0)){t.out='fled';ui.say(`${t.n} runs and is gone.`)}else ui.say(`${t.n} breaks and runs.`);return}
  if(!T.length){ui.say(`${t.n} searches for a target.`);return}
  const rgd=f.a.find(a=>a.r>15),mel=f.a.find(a=>a.r<=15);let G=T[0];
  if(rgd){const vis=T.find(x=>{const s=M.sight(m,t.i,x.i);return s>=0&&M.feet(x.i,t.i)<=rgd.l});if(vis)G=vis}
  let w=mel&&(!rgd||M.feet(t.i,G.i)<=10&&mel)?mel:rgd||mel;
  if(!rgd){// close in
    const ok=cells.filter(c=>M.feet(c,G.i)<=mel.r).sort((a,b)=>d[a]-d[b])[0];const go=ok??cells.map(c=>[c,M.feet(c,G.i)]).sort((a,b)=>a[1]-b[1]||d[a[0]]-d[b[0]])[0][0];await ui.move(t,path(go))}
  else if(w===rgd){// prefer a spot with sight, cover from the target and some distance
    const sc=c=>{const s=M.sight(m,c,G.i);if(s<0)return -100;const ft=M.feet(c,G.i),back=M.sight(m,G.i,c);return (ft<=rgd.r?10:0)+(back>0?6:0)-(s>0?3:0)+(ft<=5?-9:0)+(ft<15?-3:0)-d[c]/18-(m.c[c]==='!'?20:0)};
    const bestC=cells.reduce((a,c)=>sc(c)>sc(a)?c:a,t.i);if(sc(bestC)>-50){if(bestC!==t.i&&sc(bestC)>sc(t.i)+1.5)await ui.move(t,path(bestC))}else{const to=cells.sort((a,b)=>M.feet(a,G.i)-M.feet(b,G.i))[0];await ui.move(t,path(to))}}
  else{const ok=cells.filter(c=>M.feet(c,G.i)<=mel.r).sort((a,b)=>d[a]-d[b])[0];if(ok!==undefined)await ui.move(t,path(ok));else w=rgd||mel}
  if(t.out)return;const n=f.m||1;
  for(let k=0;k<n&&!G.out&&!S.combat.down;k++){const W={...w,melee:w.r<=15,l:w.l||w.r},x=terms(S,t,G,W);if(x.no){if(!k)ui.say(`${t.n} has no shot.`);return}
    const r=d20(x.net),tot=r.v+w.b,A=acOf(S,G)+x.cover,hit=r.v===20||r.v!==1&&tot>=A;let dm=0;if(hit){dm=damage(S,G,Math.max(1,R.roll(w.d,r.v===20).total),w.t)}
    await ui.shot(t,G,W,hit,dm);ui.say(`${t.n} attacks ${G.id==='me'?'you':G.n} with ${w.n.toLowerCase()}: ${tot} vs AC ${A}, ${hit?`${r.v===20?'critical, ':''}${dm} ${w.t}`:'miss'}.${G.out?` ${G.n} goes down.`:''}`,hit&&G.id==='me')}
  delete C.rattled}
export function next(S){const c=S.combat;do{c.turn++;if(c.turn>=c.order.length){c.turn=0;c.round++}}while(cur(S)?.out);if(cur(S)?.id==='me'){delete c.buffs.dodge;delete c.buffs.reckless;c.t=fresh(S);if(c.buffs.speed)c.t.mv+=R.speed(S);me(S).rx=1;const C=me(S).cond;if(C.prone){delete C.prone;c.t.mv/=2}}}
export const lootOf=S=>S.scene.tk.filter(t=>t.side==='enemy'&&t.out&&!t.old&&t.out!=='fled'&&!FOES.find(f=>f.n===t.stat)?.be);
