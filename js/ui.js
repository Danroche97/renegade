// DOM helpers, dialogs, and the dice table.
import {throwDice} from './dice.js';import * as R from './rules.js';import * as A from './audio.js';import {bust} from './maps.js';
export const $=s=>document.querySelector(s);
export function el(t,p,...k){const [tag,...c]=t.split('.'),e=document.createElement(tag||'div');if(c.length)e.className=c.join(' ');
  for(const [a,v] of Object.entries(p||{})){if(v==null||v===false)continue;if(a.startsWith('on'))e[a]=v;else if(a==='style')e.style.cssText=v;else if(a in e&&a!=='list'&&typeof v!=='string'||a==='value'||a==='textContent')e[a]=v;else e.setAttribute(a==='cls'?'class':a,v===true?'':v)}
  e.append(...k.flat(9).filter(x=>x!=null&&x!==false));return e}
export const btn=(t,f,c='',p={})=>el('button'+(c?'.'+c.split(' ').join('.'):''),{type:'button',onclick:f,...p},t);
export function face(look,px=64){const c=el('canvas',{width:px*2,height:px*2,'aria-hidden':'true'});bust(c.getContext('2d'),px,px,px-1,look);return c}
let tt;export function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3600)}
let back=null;
export function modal(title,body,acts=[['Close']],{lock}={}){return new Promise(res=>{const m=$('#modal');back??=document.activeElement;const end=v=>{m.hidden=true;m.replaceChildren();removeEventListener('keydown',key);back?.focus?.();back=null;res(v)};
  const key=e=>{if(e.key==='Escape'&&!lock){e.preventDefault();end(null)}};addEventListener('keydown',key);
  m.replaceChildren(el('div.mbox',{role:'dialog','aria-label':title},el('h2',{style:'margin-bottom:12px'},title),body,acts.length?el('div.row.end',{},acts.map(([t,v,c])=>btn(t,()=>end(typeof v==='function'?v():v??null),c||''))):null));m.hidden=false;m.onclick=e=>{if(e.target===m&&!lock)end(null)};m.querySelector('input,textarea,button')?.focus();m.end=end})}
export const closeModal=v=>$('#modal').end?.(v);
export const confirmBox=(t,b,yes='Yes')=>modal(t,el('p',{},b),[['Cancel',false],[yes,true,'go']]);
const COL={20:'#a8322a',12:'#5d6f3a',10:'#3f6d75',8:'#7a4a86',6:'#a06a26',4:'#54606e'};
let S=null;export const bind=s=>S=s;
const show=(label,h=240)=>{$('#dlabel').textContent=label;$('#dres').className='';$('#dres').textContent='';$('#dbtn').replaceChildren();$('#dcv').style.height=h+'px';$('#dice').hidden=false};
const hide=()=>{$('#dice').hidden=true};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const hold=(ms,btns=[])=>new Promise(r=>{let d=0;const f=v=>{if(!d++){clearTimeout(t);$('#dice').onclick=null;r(v)}};const t=ms?setTimeout(()=>f(null),ms):0;$('#dbtn').replaceChildren(...btns.map(([a,v,c])=>btn(a,e=>{e.stopPropagation();f(v)},c)));$('#dice').onclick=()=>f(null);$('#dbtn button')?.focus()});
// d20 roll against a target number. Offers a destiny point reroll on a miss.
export async function rollD20({label,mod=0,net=0,dc,vs='DC',parts='',extra,noReroll}){
  for(;;){show(label);A.sfx('dice');const a=R.rnd(20),b=R.rnd(20),v=net>0?Math.max(a,b):net<0?Math.min(a,b):a,o=v===a?b:a;const ex=extra?R.roll(extra):null;
    const dice=[{s:20,v,c:COL[20]}];if(net)dice.push({s:20,v:o,c:'#5a3a34',dim:1});if(ex)ex.dice.forEach(d=>dice.push({...d,c:COL[d.s]}));await throwDice($('#dcv'),dice);
    const tot=v+mod+(ex?.total||0),crit=v===20,fum=v===1,ok=dc==null?null:vs==='AC'?crit||!fum&&tot>=dc:tot>=dc;
    const r=$('#dres');r.className=ok==null?'':ok?'good':'bad';A.sfx(ok?'good':ok===false?'bad':'');r.replaceChildren(vs==='AC'&&crit?'Critical hit':ok==null?String(tot):ok?(vs==='AC'?'Hit':'Success'):(vs==='AC'?'Miss':'Failure'),el('small',{},`${v}${mod?` ${mod<0?'\u2212':'+'} ${Math.abs(mod)}`:''}${ex?` + ${ex.total}`:''} = ${tot}${dc!=null?` against ${vs} ${dc}`:''}${net?net>0?', advantage':', disadvantage':''}${parts?'. '+parts:''}`));
    if(ok===false&&!noReroll&&S?.pc.destiny>0){const c=await hold(0,[['Accept it',null],[`Spend destiny, reroll (${S.pc.destiny} left)`,'re','go']]);if(c==='re'){S.pc.destiny--;continue}}else await hold(ok==null?1200:1300);
    hide();return {v,total:tot,ok,crit,fum}}}
export async function rollDmg(label,expr,crit){const r=R.roll(expr,crit);show(label);A.sfx('dice');await throwDice($('#dcv'),(r.dice.length?r.dice:[{s:6,v:Math.min(6,Math.max(1,r.total))}]).slice(0,24).map(d=>({...d,c:COL[d.s]||COL[6]})),950);$('#dres').replaceChildren(String(Math.max(0,r.total)),el('small',{},expr.replace(/-/g,' \u2212 ').replace(/\+/g,' + ')+(crit?', dice doubled':'')));await hold(1000);hide();return Math.max(0,r.total)}
// tiny die glyphs for action buttons
const SH={4:'15,3 28,27 2,27',6:'4,4 26,4 26,26 4,26',8:'15,1 28,15 15,29 2,15',10:'15,1 28,12 24,24 15,29 6,24 2,12',12:'15,1 28,11 23,27 7,27 2,11',20:'15,1 28,8 28,22 15,29 2,22 2,8'};
export function glyphs(expr){const ns='http://www.w3.org/2000/svg',o=el('span.g');for(const [,n,s] of String(expr||'').matchAll(/(\d*)d(\d+)/g)){const k=+s in SH?+s:4,v=document.createElementNS(ns,'svg');v.setAttribute('viewBox','0 0 30 30');v.setAttribute('class','dg');v.setAttribute('aria-hidden','true');const p=document.createElementNS(ns,'polygon'),t=document.createElementNS(ns,'text');p.setAttribute('points',SH[k]);p.setAttribute('fill',COL[k]);t.setAttribute('x',15);t.setAttribute('y',k===4?24:19);t.textContent=(+n>1?n:'')+'d'+s;v.append(p,t);o.append(v)}return o}
export {wait};
