// Pure rules: dice, derived stats, inventory. No DOM.
import {ABIL,SKILLS,XP,SPECIES,CLASSES,BACKGROUNDS,POWERS,findItem,FACTIONS} from './data.js';
export const rnd=n=>{const u=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(u);while(u[0]>=m);return u[0]%n+1};
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const sg=n=>(n>=0?'+':'\u2212')+Math.abs(n);
// "2d6+3+1d4" -> {dice:[{s,v}],mod,total}. crit doubles dice.
export function roll(expr,crit){
  const out={dice:[],mod:0,total:0,expr};
  for(const [,s,a,b,c] of String(expr).replace(/\s|−/g,x=>x==='−'?'-':'').matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)){
    const k=s==='-'?-1:1;
    if(b){const n=clamp((+a||1)*(crit?2:1),1,60),sd=clamp(+b,2,100);for(let i=0;i<n;i++){const v=rnd(sd);out.dice.push({s:sd,v});out.total+=k*v}}
    else{out.mod+=k*+c;out.total+=k*+c}
  }
  return out}
export const avg=e=>{let t=0;for(const [,s,a,b,c] of String(e).matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g))t+=(s==='-'?-1:1)*(b?(+a||1)*(+b+1)/2:+c);return Math.round(t)};
export const mod=v=>Math.floor((v-10)/2);
export const pb=l=>2+Math.floor((l-1)/4);
export const spec=p=>SPECIES.find(s=>s.n===p.species)||SPECIES[0];
export const cls=p=>CLASSES.find(c=>c.n===p.cls)||CLASSES[0];
export const m=(p,a)=>mod(p.ab[a]);
export const skill=(p,s)=>m(p,SKILLS[s])+(p.skills.includes(s)?pb(p.lvl):0)+(p.expert?.includes(s)?pb(p.lvl):0);
export const save=(p,a)=>m(p,a)+(cls(p).sv.includes(a)?pb(p.lvl):0);
export const passive=p=>10+skill(p,'Perception');
export const extra=p=>['Fighter','Berserker','Monk','Scout','Sentinel','Guardian'].includes(p.cls)?(p.cls==='Fighter'&&p.lvl>=11?3:p.lvl>=5?2:1):1;
export const maxPts=p=>{const c=cls(p).cast;if(c)return Math.floor(c[1]*p.lvl+Math.max(1,m(p,c[2])));return p.cls==='Monk'?p.lvl+1:0};
export const castMod=p=>{const c=cls(p).cast;if(!c)return 0;return c[0]==='force'?Math.max(m(p,'wis'),m(p,'cha')):m(p,'int')};
export const powDC=p=>8+pb(p.lvl)+castMod(p);
export const powMax=p=>{const c=cls(p).cast;return c?clamp(Math.ceil(p.lvl*c[3]/2),1,3):0};
export const powKnown=p=>{const c=cls(p).cast;if(!c)return [0,0];return c[3]===1?[3,p.lvl+2]:c[3]>=.75?[2,p.lvl+1]:[1,Math.ceil(p.lvl/2)+1]};
export const powList=p=>{const c=cls(p).cast;return c?POWERS.filter(x=>x.ty===c[0]&&x.lv<=powMax(p)):[]};
export const powCost=x=>x.lv?x.lv+1:0;
export const cantrip=(d,l)=>{const k=l>=17?4:l>=11?3:l>=5?2:1;return d.replace(/^(\d+)/,(_,n)=>n*k)};
export const usesMax=p=>({rage:p.cls==='Berserker'?2+(p.lvl>=3)+(p.lvl>=6)+(p.lvl>=12):0,surge:p.cls==='Fighter'&&p.lvl>=2?1:0,wind:p.cls==='Fighter'?2:1,analysis:p.cls==='Scholar'?2+pb(p.lvl):0,jet:1});
export const destMax=p=>3+(p.species==='Human'?1:0);

export const eqd=S=>S.inv.filter(i=>i.eq);
export function ac(S){const p=S.pc,sp=spec(p),e=eqd(S),ar=e.find(i=>i.k==='armor'&&i.ty!=='shield'),sh=e.find(i=>i.ty==='shield'),d=m(p,'dex');
  let v=10+d;
  if(p.cls==='Monk'&&!ar)v=Math.max(v,10+d+m(p,'wis'));
  if(p.cls==='Berserker'&&!ar)v=Math.max(v,10+d+m(p,'con'));
  if(sp.nac)v=Math.max(v,sp.nac+d);
  if(ar)v=Math.max(sp.nac?v:0,ar.ac+Math.min(d,ar.dex)+(ar.bonus||0));
  if(S.combat?.buffs?.precog)v=Math.max(v,13+d);
  return v+(sh?sh.ac:0)+(sp.ac||0)+(S.combat?.buffs?.shield?3:0)}
export const weight=S=>Math.round(S.inv.reduce((t,i)=>t+(i.lb||0)*(i.qty||1),0)*10)/10;
export function load(S){const s=S.pc.ab.str,w=weight(S),cap=s*15;return {w,cap,l1:s*5,l2:s*10,lvl:w>cap?3:w>s*10?2:w>s*5?1:0}}
export const speed=S=>Math.max(5,(spec(S.pc).spd||30)+(S.pc.cls==='Monk'&&S.pc.lvl>=2?10:0)-[0,10,20,25][load(S).lvl]);
export const hpAt=(p,l)=>{const h=cls(p).hd,c=m(p,'con');return h+c+(l-1)*(h/2+1+c)+(spec(p).hp||0)+6}; // +6: solo survivability
export const initMod=p=>m(p,'dex')+(spec(p).init||0);

export function mkItem(n,qty=1,over={}){const b=findItem(n),q=clamp(Math.round(+qty||1),1,999);
  const it=b?{...b,id:uid(),qty:q}:{n:String(n).slice(0,60),k:'gear',lb:clamp(+over.lb||0,0,2000),c:clamp(+over.c||0,0,1e6),stack:1,note:'',id:uid(),qty:q};
  if(over.note)it.note=String(over.note).slice(0,200);
  if(it.mag)it.cur=it.mag;return it}
export function addItem(list,it){const ex=it.stack&&list.find(x=>x.n===it.n&&x.stack&&(x.note||'')===(it.note||''));if(ex)ex.qty+=it.qty;
  else if(!it.stack&&it.qty>1){const q=it.qty;for(let i=0;i<Math.min(q,20);i++)list.push({...it,id:uid(),qty:1})}else list.push(it)}
export function takeItem(list,n,qty=1){const s=String(n).toLowerCase();let left=qty;
  for(const i of [...list].filter(x=>x.n.toLowerCase()===s||x.n.toLowerCase()===s.replace(/s$/,''))){const k=Math.min(left,i.qty);i.qty-=k;left-=k;if(i.qty<=0)list.splice(list.indexOf(i),1);if(left<=0)break}
  return qty-left}
export const hands=i=>i.k!=='weapon'||/Wrist|gauntlet|knuckler/i.test(i.n)?0:/(^| )2( |$)/.test(i.p)?2:1;
export const has=(i,f)=>(' '+(i.p||'')+' ').includes(' '+f+' ');
export function equip(S,it){if(it.eq){it.eq=false;return}
  if(it.k==='armor')S.inv.forEach(x=>{if(x.k==='armor'&&(x.ty==='shield')===(it.ty==='shield'))x.eq=false});
  if(it.k==='weapon'){let free=2-hands(it);for(const x of eqd(S).filter(x=>x.k==='weapon').reverse()){const h=hands(x);if(h<=free)free-=h;else x.eq=false}}
  it.eq=true}
export const profAr=(p,i)=>i.ty==='shield'||cls(p).ar.includes(i.ty);
export function attackOf(S,w,off){const p=S.pc,me=!(w.mag)&&w.r<=15,f=has(w,'F')||p.cls==='Monk';
  let a=me?(f?(m(p,'dex')>m(p,'str')?'dex':'str'):'str'):'dex';
  if(p.cls==='Scholar'&&m(p,'int')>m(p,a))a='int';
  const pr=has(w,'S')||cls(p).wp.includes('M')||has(w,'J')&&cls(p).cast?.[0]==='force';
  const b=m(p,a)+(pr?pb(p.lvl):0)+(w.bonus||0),dm=(off?0:m(p,a))+(w.bonus||0)+(me&&S.combat?.buffs?.rage?2+(p.lvl>=9):0);
  return {hit:b,dmg:w.d+(dm?(dm>0?'+':'-')+Math.abs(dm):''),t:w.t,melee:me,r:w.r,l:w.l||w.r,ab:a,stun:has(w,'stun')||me&&w.t==='kinetic'}}
export function unarmed(p){const sp=spec(p);const d=p.cls==='Monk'?(p.lvl>=11?'1d8':p.lvl>=5?'1d6':'1d4'):sp.claw||'1';return {n:'Unarmed strike',d,t:'kinetic',r:5,l:0,p:'S F stun',lb:0,k:'weapon',id:'fist'}}
export const levelFor=xp=>{let l=1;XP.forEach((x,i)=>{if(xp>=x)l=i+1});return l};

export function newPC(o){const s=SPECIES.find(x=>x.n===o.species),c=CLASSES.find(x=>x.n===o.cls),b=BACKGROUNDS.find(x=>x.n===o.bg);
  const ab={};ABIL.forEach(a=>ab[a]=o.ab[a]+(s.b[a]||0));
  const p={name:o.name,species:s.n,cls:c.n,bg:b.n,lvl:1,xp:0,ab,skills:[...new Set([...o.skills,...b.sk,...(s.prof||[])])],expert:o.expert||[],tmp:0,hd:1,powers:o.powers||[],look:{skin:s.skin,head:s.head,c:o.color||'#8a3b32'},pron:o.pron||'they',desc:o.desc||'',uses:{},asi:0};
  p.max=p.hp=hpAt(p,1);p.pp=maxPts(p);p.uses=usesMax(p);p.destiny=destMax(p);return p}
export function newState(o){const b=BACKGROUNDS.find(x=>x.n===o.bg),sh=o.ship;
  const S={v:1,id:uid(),title:o.title,created:Date.now(),updated:Date.now(),status:'active',era:o.era,opening:o.opening,lethal:o.lethal||'Brutal',pc:newPC(o),inv:[],stash:[],credits:b.cr+(o.cr||0),
    loc:{system:o.start||'',place:''},visited:o.start?[o.start]:[],day:1,hour:20,heat:sh.heat||0,oblig:{type:o.oblig,val:15+(sh.ob||0),note:o.obnote||''},factions:Object.fromEntries(FACTIONS.map(f=>[f,b.fac[f]||0])),
    npcs:[],quests:[],memory:[],chronicle:'',sumTo:0,n:0,scene:null,combat:null,shop:null,check:null,choices:[],ship:sh.c===0&&!sh.model?null:{name:o.shipName||sh.n,model:sh.model,hull:sh.hull,max:sh.hull,hyper:sh.hyper,cargo:sh.cargo},fallen:[]};
  for(const x of [...c_kit(o),...b.g,'Comlink']){const [n,q]=x.split('*');addItem(S.inv,mkItem(n,+q||1))}
  const ar=S.inv.find(i=>i.k==='armor'&&i.ty!=='shield'),w=S.inv.find(i=>i.k==='weapon');if(ar)equip(S,ar);if(w)equip(S,w);const g=S.inv.find(i=>i.ty==='shield');if(g)equip(S,g);
  return S}
const c_kit=o=>CLASSES.find(x=>x.n===o.cls).kits[o.kit||0];

export function shortRest(S){const p=S.pc,out=[];const mx=usesMax(p);p.uses={...mx,rage:p.uses.rage,analysis:mx.analysis};if(p.cls==='Monk')p.pp=maxPts(p);
  if(cls(p).cast?.[0]==='tech')p.pp=maxPts(p);S.hour+=1;norm(S);return out}
export function longRest(S){const p=S.pc;p.hp=p.max;p.tmp=0;p.hd=p.lvl;p.pp=maxPts(p);p.uses=usesMax(p);p.destiny=destMax(p);S.hour+=8;norm(S);const r=rnd(100);return {r,hit:r<=S.oblig.val,dbl:r%11===0}}
export const norm=S=>{while(S.hour>=24){S.hour-=24;S.day++}};
export function hurt(p,n){const a=Math.min(p.tmp,n);p.tmp-=a;p.hp=Math.max(0,p.hp-(n-a))}
