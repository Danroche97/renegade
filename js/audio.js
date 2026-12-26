// Voices and small synthesised effects.
import {pref} from './store.js';
let T=null,native=false,off=false,dict=null;export let auto=pref('auto')!==false;export let sfxOn=pref('sfx')!==false;
export const narr=()=>pref('narr')||'buttery',rate=()=>+pref('rate')||1;
const VO=['buttery','airy','glassy','rounded'],hs=s=>[...String(s)].reduce((h,c)=>Math.abs(h*31+c.charCodeAt(0)|0),7);
let onSt=()=>{},onLn=()=>{};export const hooks=(a,b)=>{onSt=a;onLn=b};
export async function attach(slot){try{return native=!!await T?.soundButton?.(slot,{tone:'dark'})}catch{return false}}
export async function init(){if(window.claude?.use){try{T=await claude.use('tts')}catch{}try{dict=await claude.use('dictation')}catch{}}
  if(T){T.onState(e=>{onSt(e.state);if(e.reason==='not_granted')off=true});T.onLine(e=>onLn(e.id));T.setRate?.(rate())?.catch?.(()=>{});}
  return {tts:!!T||'speechSynthesis' in window,native}}
export const can=()=>!off&&(!!T||'speechSynthesis' in window);
export function setAuto(v){auto=v;pref('auto',v);if(!v)stop()}export function setSfx(v){sfxOn=v;pref('sfx',v)}export function setRate(v){pref('rate',v);T?.setRate?.(v)?.catch?.(()=>{})}
const KIND={low:['rounded',.88],rough:['glassy',.94],bright:['airy',1.08],smooth:['rounded',1.02]};
function voice(who,npc){if(!who)return [narr(),1];const pool=VO.filter(v=>v!==narr()),h=hs(who),k=KIND[npc?.voice];return k?[k[0]===narr()?pool[h%3]:k[0],k[1]+(h%5-2)*.015]:[pool[h%3],.9+(h%7)*.035]}
export function stop(){T?.stop().catch(()=>{});try{speechSynthesis.cancel()}catch{}}
let warned=0;
// segs: [{who,t,id}] appended to whatever is playing
export function say(segs,npcs,fail){segs=segs.filter(s=>/\w/.test(s.t));if(!segs.length||!can())return;
  const L=segs.map(s=>{const [v,r]=voice(s.who,npcs?.find(n=>n.n===s.who));return {text:s.t.slice(0,1900),voice:v,rate:Math.max(.7,Math.min(1.5,r*rate())),language:'en',gapBeforeMs:s.who?220:320,id:s.id}});
  if(T)return T.add(L).catch(e=>{if(e?.code==='rate_limited'&&!warned++)fail?.('The voice service is resting for a while. The text keeps coming.');if(e?.code==='not_granted')off=true});
  L.forEach((l,i)=>{const u=new SpeechSynthesisUtterance(l.text),h=hs(segs[i].who||''),vs=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));u.rate=l.rate;u.pitch=segs[i].who?.6+(h%9)*.1:.9;if(vs.length)u.voice=vs[segs[i].who?h%vs.length:0];u.onstart=()=>{onSt('speaking');onLn(l.id)};u.onend=()=>{if(!speechSynthesis.pending)onSt('idle')};speechSynthesis.speak(u)})}
export const mic=()=>dict;
let AC;const ac=()=>AC??=new (window.AudioContext||window.webkitAudioContext)();
export function sfx(k){if(!sfxOn)return;try{const c=ac(),t=c.currentTime,g=c.createGain();c.resume?.();g.connect(c.destination);
  const tone=(ty,a,b,d,v)=>{const o=c.createOscillator();o.type=ty;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);o.start(t);o.stop(t+d)};
  const noise=(d,v,f,at=0)=>{const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*(1-i/q.length)**2;const s=c.createBufferSource(),l=c.createBiquadFilter(),h=c.createGain();l.type='bandpass';l.frequency.value=f;h.gain.value=v;s.buffer=b;s.connect(l).connect(h).connect(c.destination);s.start(t+at)};
  if(k==='dice')for(let i=0;i<7;i++)noise(.05,.5*(1-i/8),1800+i*160,.09*i*(1+i*.12));
  if(k==='shot')tone('sawtooth',1500,180,.18,.07);if(k==='slug')noise(.16,.5,700);if(k==='hit')noise(.12,.5,300);if(k==='melee')tone('sawtooth',160,90,.2,.09);if(k==='boom'){noise(.7,.9,160);tone('sine',90,30,.6,.25)}if(k==='good')tone('triangle',520,780,.2,.07);if(k==='bad')tone('triangle',260,130,.35,.08)}catch{}}
