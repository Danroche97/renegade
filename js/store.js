// Saves. Uses the artifact database (follows your account across devices), else this browser.
const LS='renegade:';const CH=30;
let col=null,logs=null,mode='local',timer={};
export const where=()=>mode;
const j=x=>JSON.parse(JSON.stringify(x));
const ls={get(k){try{return JSON.parse(localStorage.getItem(LS+k))}catch{return null}},set(k,v){try{localStorage.setItem(LS+k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem(LS+k)}catch{}},keys(p){try{return Object.keys(localStorage).filter(k=>k.startsWith(LS+p)).map(k=>k.slice(LS.length))}catch{return []}}};
export async function init(){
  if(!window.claude?.use)return mode;
  try{const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const id=await user?.id?.();
    if(db&&id){const b='data/users/'+id+'/lists/';col=db.collection(b+'campaigns');logs=db.collection(b+'logs');mode='cloud'}}catch(e){console.warn('db',e)}
  return mode}
const once=async f=>{try{return await f()}catch(e){if(e?.code!=='unavailable')throw e;await new Promise(r=>setTimeout(r,600+Math.random()*600));return f()}};
export async function list(){
  if(mode==='cloud'){const s=await once(()=>col.get());return s.docs.map(d=>j(d.data())).sort((a,b)=>b.updated-a.updated)}
  return ls.keys('c:').map(k=>ls.get(k)).filter(Boolean).sort((a,b)=>b.updated-a.updated)}
export async function loadLog(S){const n=Math.ceil((S.n||0)/CH),ids=Array.from({length:n},(_,i)=>S.id+'_'+i);
  const parts=await Promise.all(ids.map(async i=>mode==='cloud'?(await once(()=>logs.doc(i).get())).data()?.e||[]:ls.get('l:'+i)?.e||[]));return j(parts.flat())}
const chain={};// one write at a time per doc; the last value queued wins
function put(ref,key,val){const c=chain[key]??={};c.next=val;if(c.busy)return c.busy;return c.busy=(async()=>{try{while(c.next!==undefined){const v=c.next;c.next=undefined;await once(()=>ref.set(v))}}finally{c.busy=null}})()}
export async function save(S,log,from=0){S.updated=Date.now();S.n=log.length;const st=j(S),jobs=[];
  for(let i=Math.floor(from/CH);i*CH<Math.max(1,log.length);i++){const id=S.id+'_'+i,v={e:j(log.slice(i*CH,(i+1)*CH))};jobs.push(mode==='cloud'?put(logs.doc(id),id,v):Promise.resolve(ls.set('l:'+id,v)||Promise.reject({code:'full'})))}
  await Promise.all(jobs);
  await (mode==='cloud'?put(col.doc(S.id),S.id,st):ls.set('c:'+S.id,st)||Promise.reject({code:'full'}))}
export async function remove(S){for(let i=0;i<Math.ceil((S.n||0)/CH);i++){const id=S.id+'_'+i;mode==='cloud'?await logs.doc(id).delete():ls.del('l:'+id)}
  mode==='cloud'?await col.doc(S.id).delete():ls.del('c:'+S.id)}
export const pref=(k,v)=>v===undefined?ls.get('p:'+k):ls.set('p:'+k,v);
