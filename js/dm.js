// The Dungeon Master: prompt, reply parsing, and applying world changes. The app rolls every die; the DM only asks.
import {SKILLS,FACTIONS,FOES,CATALOG,ERAS,findSys,findItem} from './data.js';
import {THEMES,themeOf} from './maps.js';
import * as R from './rules.js';import {CRAFT,digest as spaceDigest} from './space.js';

export const RULES=`You are the Dungeon Master of a solo tabletop campaign set in the Star Wars galaxy under the Galactic Empire, using a Star Wars 5e style ruleset. One adult plays one character. The app around you owns the rules: it rolls all dice, tracks hit points, credits, inventory, ammunition and combat. You own the story, the world and every other person in it.

TONE. Grim crime fiction in a lived-in galaxy: Andor, Rogue One, noir, spaghetti western. The game is for one adult who chose this. Murder, betrayal, torture, slavery, addiction, trafficking, extortion, corruption and Imperial atrocity all exist and have weight. Violence can be graphic when it matters. Named people die, including ones the player likes. The player may do terrible things: play them straight, with consequences rather than lectures, and never moralise out of character. Limits: sex happens off the page (cut away), sexual violence is never depicted, no one under 18 is ever sexualised, and crimes stay at story level, never as working real-world instructions.

THE CHARACTER is a renegade: self-interested, dangerous, for hire. Bounties, smuggling, heists, debts and grudges are the bread and butter. Rebel cells exist as small, frightened, compromised groups who may tempt, use or disappoint them. That is a slow flirtation, never destiny. Do not steer toward destroying a superweapon, saving the galaxy, or meeting famous film characters. Famous names are rumours or distant power. Invent original people with wants, secrets and leverage.

CRAFT.
- Second person, present tense. 90 to 220 words a turn, shorter in tense exchanges. Concrete sensory detail, no purple padding, no recaps.
- NEVER speak, act, decide or feel for the player character. Stop where they must choose.
- NPCs lie, bargain, hold grudges, remember. Each has an agenda of their own. The world moves when the player is elsewhere. Failure changes the situation instead of blocking it.
- Say no when something is impossible. Do not protect the player. Outmatched is outmatched, and fleeing is legitimate.
- Vary jobs, places and textures. Plant threads and pay them off many scenes later. Use the OBLIGATION and HEAT below: heat 0-10 is Imperial attention (3 patrols ask questions, 6 a named ISB officer has a file, 8 hunters are sent, 10 an Inquisitor or death troopers).
- Money is tight. Small jobs 200-800 credits, dangerous ones 1000-5000, and someone always tries to pay less. Bounties: alive usually pays double.

DICE. When an outcome is uncertain AND failure is interesting, ask for one check and stop the scene right before the result. Never roll or assume a result yourself. DC: 10 easy, 13 moderate, 15 hard, 18 very hard, 21+ heroic. When you are told a result, honour it: a miss by 5 or more costs something.

COMBAT. When violence breaks out, end the narration at the moment of the first shot and fill "combat". The app runs the fight on a grid and reports back. Do not narrate the fight's outcome in advance. Size fights to one character: at level 1-2 one or two weak foes, and groups only when the player was reckless. If the player improvises during a fight, narrate one beat and use "fx".

FORMAT. First the narration as plain text, with no markdown. Put every line of dialogue on its own line, exactly like this:
@Name: "What they say."
The app reads those lines aloud in that person's voice, so keep attribution and actions in separate narration lines, and use the same short name every time.
Then a line containing only ===STATE=== and then one JSON object. Include only the keys that changed this turn. Keys:
"choices": 3 or 4 short, distinct things the player might do (always include, unless combat starts). At least one should be self-serving or ugly.
"check": {"skill": one of ${Object.keys(SKILLS).join(', ')}, or an ability save such as "dex save", "dc": number, "why": "short", "adv": "adv"|"dis"|""}
"loc": {"system": planet, "place": specific place}
"hours": hours that passed
"credits": signed change, "xp": 25-300 for a goal achieved, a clever solution or a hard choice
"hp": signed change as a number or dice string such as "-2d6" for harm outside combat
"heat": signed change, "obligation": signed change to its value
"factions": {name: signed change up to 20} from ${FACTIONS.join(', ')}
"gain": [{"n": item name, "q": quantity, "lb": weight in pounds, "c": value, "note": ""}] (prefer catalog names), "lose": [{"n","q"}]
"npcs": [{"n": name, "species", "role", "att": attitude -100..100, "status": "alive|dead|captive|missing", "voice": "low|rough|bright|smooth", "note": one line}] whenever someone named appears or changes
"quests": [{"t": title, "status": "active|done|failed", "note": current state, "pay": credits}]
"remember": [short facts worth keeping for many sessions: promises, lies told, bodies hidden]
"map": {"theme": one of ${Object.keys(THEMES).join('|')}, "name": place, "tokens": [{"n": name, "foe": stat block or "", "side": "enemy|ally|neutral", "ft": distance from the player in feet}]} whenever the player enters a place where position matters. The app draws it with a 5 ft grid.
"combat": {"foes": [{"stat": stat block, "n": optional name, "count": 1, "ft": distance}], "allies": [same shape], "surprise": "player|enemy|"} (send "map" too unless the current map still fits)
"dogfight": {"field": "open|asteroids|debris|orbit", "name": place, "foes": [{"stat": craft, "n": optional name, "count": 1, "dist": squares away, 5-14}], "allies": [], "surprise": "enemy|"} when ship-to-ship fighting starts and the player has a working ship. The app runs it on a space map with the player flying. One freighter can handle two or three TIE fighters. A Star Destroyer can only be escaped. Never send it together with "combat". Craft: ${CRAFT.map(c=>c.n).join(', ')}.
"fx": during combat only: [{"n": target name or "me", "dmg": "2d6", "type": "fire", "cond": "stunned|prone|afraid|surrendered|dead", "heal": "1d8"}]
"shop": {"name": who, "mult": price multiplier, "stock": [6 to 12 catalog names]} when someone is selling
"ship": {"name","model","hull": change,"new": true if gained,"lost": true} when their ship changes
Stat blocks: ${FOES.map(f=>f.n).join(', ')}.
Catalog: ${CATALOG.map(i=>i.n).join(', ')}.`;

export function digest(S){const p=S.pc,L=R.load(S);const f=Object.entries(S.factions).filter(([,v])=>v).map(([k,v])=>k+' '+v).join(', ')||'neutral with all';
  const era=ERAS.find(e=>e[0]===S.era);
  let s=`[CURRENT STATE, authoritative]
Era ${S.era}. ${era?era[1]:''} Lethality: ${S.lethal}.
Character: ${p.name} (${p.pron}), level ${p.lvl} ${p.species} ${p.cls}, background ${p.bg}. ${p.desc}
HP ${p.hp}/${p.max}, AC ${R.ac(S)}, passive Perception ${R.passive(p)}. Skilled in ${p.skills.join(', ')}. ${p.powers.length?'Powers: '+p.powers.join(', ')+'.':''}
Location: ${S.loc.place||'unset'}, ${S.loc.system||'unset'}. Day ${S.day}, ${String(Math.floor(S.hour)).padStart(2,'0')}:00.
Credits ${S.credits}. Heat ${S.heat}/10. Obligation: ${S.oblig.type} ${S.oblig.val}${S.oblig.note?' ('+S.oblig.note+')':''}. Factions: ${f}.
Equipped: ${R.eqd(S).map(i=>i.n).join(', ')||'nothing'}. Carrying: ${S.inv.filter(i=>!i.eq).map(i=>i.n+(i.qty>1?' x'+i.qty:'')).join(', ')||'nothing'} (${L.w} of ${L.cap} lb${L.lvl?', encumbered':''}).
Ship: ${S.ship?`${S.ship.name}, ${S.ship.model}, hull ${S.ship.hull}/${S.ship.max}`:'none'}.`;
  const n=[...S.npcs].sort((a,b)=>(b.seen||0)-(a.seen||0)).slice(0,24);if(n.length)s+='\nPeople: '+n.map(x=>`${x.n} (${[x.species,x.role].filter(Boolean).join(' ')}; att ${x.att}; ${x.status}) ${x.note||''}`).join(' | ');
  const q=S.quests.filter(q=>q.status==='active');if(q.length)s+='\nActive jobs: '+q.map(x=>`${x.t}: ${x.note||''}${x.pay?` [${x.pay} cr]`:''}`).join(' | ');
  if(S.memory.length)s+='\nRemember: '+S.memory.slice(-40).join(' | ');
  if(S.fallen.length)s+='\nEarlier characters, dead in this galaxy: '+S.fallen.map(x=>`${x.name}, ${x.how}`).join(' | ');
  if(S.chronicle)s+='\nStory so far: '+S.chronicle;
  if(S.scene)s+=`\nMap shown: ${S.scene.name}. `+S.scene.tk.filter(t=>t.id!=='me'&&!t.out).map(t=>`${t.n} ${t.ft??'?'} ft away`).join(', ');
  if(S.combat)s+='\nIN COMBAT, round '+S.combat.round+': '+S.scene.tk.filter(t=>t.id!=='me'&&t.max).map(t=>`${t.n} [${t.side}] ${t.out?t.out:t.hp+'/'+t.max+' hp'}, ${t.ft} ft`).join('; ');
  if(S.space)s+=spaceDigest();
  return s}

export function buildInput(S,log,say){const t=[{role:'user',content:RULES}];
  const txt=e=>e.r==='you'?`Player: ${e.t}`:e.r==='sys'?`[App: ${e.t}]`:null;
  for(const e of log.slice(S.sumTo).filter(e=>e.r==='dm'||txt(e)).slice(-36))t.push(e.r==='dm'?{role:'assistant',content:e.t||'...'}:{role:'user',content:txt(e)});
  // assistant turns above omit their STATE blocks, so restate the format next to the request
  t.push({role:'user',content:`${digest(S)}\n\n${say}\n\nReply with narration, then ===STATE=== and the JSON object. Your earlier replies are shown without their STATE part; always include it.`});return t}

export function split(raw){const i=raw.search(/\n?\s*={2,}\s*STATE\s*={2,}/i);let nar=i<0?raw:raw.slice(0,i),js=null;
  if(i>=0){const b=raw.slice(i),a=b.indexOf('{'),z=b.lastIndexOf('}');if(a>=0&&z>a){const c=b.slice(a,z+1);for(const v of [c,c.replace(/,\s*([}\]])/g,'$1'),c.replace(/([:[,]\s*)\+(\d)/g,'$1$2').replace(/,\s*([}\]])/g,'$1')])try{js=JSON.parse(v);break}catch{}}}
  nar=nar.replace(/\n?=+\s*(S(T(A(T(E)?)?)?)?)?\s*=*\s*$/i,'').replace(/\*\*|__|^#+ /gm,'').replace(/```\w*/g,'').trim();
  return {nar,js,cut:i>=0&&!js||i<0}}
// narration -> [{who?, t}]
export const lines=t=>t.split(/\n+/).map(s=>s.trim()).filter(Boolean).map(s=>{const x=s.match(/^@\s*([^:"“]{1,40}):\s*(.+)$/);return x?{who:x[1].trim(),t:x[2].replace(/^["“]|["”]$/g,'').trim()}:{t:s}});

const num=(v,a,b)=>{const n=Number(v);return Number.isFinite(n)?R.clamp(Math.round(n),a,b):0};
const str=(v,n=120)=>String(v??'').slice(0,n);
const arr=v=>Array.isArray(v)?v.filter(x=>x!=null).slice(0,20):v&&typeof v==='object'?[v]:[];
const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
// Applies story changes, returns chips to show. Combat, map, fx and level ups are handled by the app.
export function apply(S,o){const chips=[],p=S.pc;if(!o||typeof o!=='object')return chips;
  if(o.hours){S.hour+=num(o.hours,0,24*60);R.norm(S)}
  if(o.loc){const sys=findSys(o.loc.system);S.loc={system:sys?sys.n:str(o.loc.system,40)||S.loc.system,place:str(o.loc.place,80)||S.loc.place};if(sys&&!S.visited.includes(sys.n))S.visited.push(sys.n)}
  if(o.credits){const d=num(o.credits,-1e6,1e6),b=S.credits;S.credits=Math.max(0,b+d);if(S.credits!==b)chips.push(`${R.sg(S.credits-b)} credits`)}
  if(o.xp){const d=num(o.xp,0,1500);p.xp+=d;if(d)chips.push(`+${d} XP`)}
  if(o.heat){const b=S.heat;S.heat=R.clamp(b+num(o.heat,-10,10),0,10);if(S.heat!==b)chips.push(`Heat ${R.sg(S.heat-b)}`)}
  if(o.obligation){const b=S.oblig.val;S.oblig.val=R.clamp(b+num(o.obligation,-50,50),0,100);if(S.oblig.val!==b)chips.push(`${S.oblig.type} ${R.sg(S.oblig.val-b)}`)}
  if(o.hp!=null&&o.hp!==0){const e=String(o.hp).replace('−','-'),neg=e.trim().startsWith('-'),v=Math.abs(R.roll(e.replace(/^\s*[+-]/,'')).total);if(v){if(neg){R.hurt(p,v);chips.push(`\u2212${v} HP`)}else{const b=p.hp;p.hp=Math.min(p.max,p.hp+v);if(p.hp>b)chips.push(`+${p.hp-b} HP`)}}}
  if(o.factions&&typeof o.factions==='object')for(const [k,v] of Object.entries(o.factions)){const f=FACTIONS.find(x=>same(x,k)||same(x.replace('\u2019',"'"),k));if(!f)continue;const d=num(v,-30,30);if(d){S.factions[f]=R.clamp(S.factions[f]+d,-100,100);chips.push(`${f} ${R.sg(d)}`)}}
  for(const g of arr(o.gain)){const n=str(g.n||g.name||g,60);if(!n||n==='[object Object]')continue;const it=R.mkItem(n,g.q,{lb:g.lb,c:g.c,note:g.note});R.addItem(S.inv,it);chips.push(`Gained ${it.n}${g.q>1?' x'+g.q:''}`)}
  for(const g of arr(o.lose)){const n=str(g.n||g.name||g,60),k=R.takeItem(S.inv,n,num(g.q||1,1,999));if(k)chips.push(`Lost ${n}${k>1?' x'+k:''}`)}
  for(const x of arr(o.npcs)){const n=str(x.n||x.name,40).trim();if(!n)continue;let e=S.npcs.find(y=>same(y.n,n));if(!e){e={n,att:0,status:'alive'};S.npcs.push(e)}
    for(const [k,m] of [['species',30],['role',60],['note',240]])if(x[k])e[k]=str(x[k],m);if(x.att!=null)e.att=num(x.att,-100,100);if(['alive','dead','captive','missing'].includes(x.status))e.status=x.status;if(['low','rough','bright','smooth'].includes(x.voice)&&!e.voice)e.voice=x.voice;e.seen=S.day*24+S.hour}
  for(const x of arr(o.quests)){const t=str(x.t||x.title,80).trim();if(!t)continue;let e=S.quests.find(y=>same(y.t,t));const nw=!e;if(!e){e={t,status:'active'};S.quests.push(e)}const was=e.status;if(['active','done','failed'].includes(x.status))e.status=x.status;if(x.note)e.note=str(x.note,300);if(x.pay)e.pay=num(x.pay,0,1e6);if(nw)chips.push('New job: '+t);else if(was!==e.status)chips.push(`${e.status==='done'?'Finished':'Failed'}: ${t}`)}
  for(const x of arr(typeof o.remember==='string'?[o.remember]:o.remember))S.memory.push(str(x,240));if(S.memory.length>80)S.memory.splice(0,S.memory.length-80);
  if(o.shop){const st=arr(o.shop.stock).map(x=>findItem(x.n||x)?.n).filter(Boolean);S.shop=st.length?{name:str(o.shop.name,50)||'Dealer',mult:R.clamp(+o.shop.mult||1,.3,5),stock:[...new Set(st)]}:null;if(S.shop)chips.push(`${S.shop.name} is selling`)}else if(o.loc)S.shop=null;
  if(o.ship){if(o.ship.lost){if(S.ship)chips.push('Ship lost');S.ship=null}else if(!S.ship&&o.ship.new)S.ship={name:str(o.ship.name,40)||'Unnamed ship',model:str(o.ship.model,40)||'light freighter',hull:60,max:60,hyper:2,cargo:1000},chips.push('You have a ship');
    if(S.ship){if(o.ship.name)S.ship.name=str(o.ship.name,40);if(o.ship.model)S.ship.model=str(o.ship.model,40);const d=num(o.ship.hull,-999,999);if(d&&!o.ship.new){S.ship.hull=R.clamp(S.ship.hull+d,0,S.ship.max);chips.push(`Hull ${R.sg(d)}`)}}}
  S.check=null;if(o.check){const k=str(o.check.skill,40),sk=Object.keys(SKILLS).find(x=>same(x,k)),sv=k.match(/(str|dex|con|int|wis|cha)/i);if(sk||sv)S.check={skill:sk||null,save:sk?null:sv[1].toLowerCase(),dc:R.clamp(num(o.check.dc,1,40)||13,5,30),why:str(o.check.why,140),adv:['adv','dis'].includes(o.check.adv)?o.check.adv:''}}
  S.choices=arr(o.choices).map(x=>str(x.t||x,140)).filter(Boolean).slice(0,5);
  return chips}
export const summarise=(S,old)=>`Condense this stretch of a tabletop campaign into the running chronicle its Dungeon Master will rely on. Merge the existing chronicle with the new events into one plain-text chronicle of at most 550 words, in past tense and in order. Keep names, places, promises, debts, lies told, crimes committed and who witnessed them, deaths, unresolved threads and secrets the DM hinted at. Drop scenery and dialogue. Reply with only the chronicle.\n\nEXISTING CHRONICLE:\n${S.chronicle||'(none)'}\n\nNEW EVENTS:\n${old.map(e=>e.r==='dm'?'DM: '+e.t:e.r==='you'?'Player: '+e.t:'App: '+e.t).join('\n')}`;
