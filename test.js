const fs=require("node:fs"),assert=require("node:assert/strict");
const page=fs.readFileSync("dist/index.html","utf8");
const code=page.split('<script>')[1].split('</script>')[0].split('function init(){')[0];
eval(code+`
const fixture=JSON.parse(fs.readFileSync("snapshot.json","utf8"));
if(DATA.week==='2026-12-27'){
 if(fixture.origin==='public'||fixture.origin==='hybrid'){
  assert.deepEqual(can(5),['farm','valheim']);
  assert.deepEqual(options(5).slice(2).sort(),['core','pico','repo']);
  assert.equal(new Set(pool()).size,15);
  n=5;mode=true;own=Object.fromEntries(range(5).map(id=>[id,['pico']]));
  assert.equal(options(5)[0],'pico');
  n=START;mode=false;own={};
 }
 assert.deepEqual(range(9).map(i=>can(i+1).length),[10,7,7,2,2,2,2,1,1]);
 for(const w of fixture.weeks)for(const size of [4,5])
  assert.equal(w.rows.slice(0,10).filter(k=>G[k].cap>=size).length,size===4?7:2);
}
assert.equal(need('takes',[1,2],{2:['takes']}),0);
assert.equal(need('takes',[1,2],{}),1);
assert.equal(pairPlan(range(3),'',{},R),null);
const a={1:['lethal'],2:['lethal'],3:['lethal'],4:['takes']};
const b={1:['lethal'],2:['lethal'],3:['lethal','takes']};
if(hasDemo()){
 assert.equal(pairPlan(range(5),'lethal',a,pool()).cost,0);
 assert.equal(pairPlan(range(5),'lethal',b,pool()).cost,1);
}
// Independent recursive partition oracle. For each partition choose each room's cheapest game separately.
function oracle(ids,lock,library){
 function cheapest(room,games){
  let value=Infinity;
  for(let k of games)if(room.length<=G[k].cap){
   let count=room.reduce((v,i)=>v+Number((library[i]||[]).includes(k)),0);
   value=Math.min(value,Math.max(0,(G[k].full?1:room.length)-count));
  }
  return value;
 }
 function search(i,l,r){
  if(i===ids.length)return Math.min(l.length,r.length)<2?Infinity:cheapest(l,lock?[lock]:pool())+cheapest(r,pool());
  return Math.min(search(i+1,l.concat(ids[i]),r),search(i+1,l,r.concat(ids[i])));
 }
 return search(0,[],[]);
}
let tests=0;
for(let t=4;t<=10;t++)for(const lock of ['',R[0],R[1]])for(const owner of [a,b,{},Object.fromEntries(range(t).map(i=>[i,pool().filter((_,j)=>(i*5+j*3)%7<3)]))]){
 const ids=range(t), p=pairPlan(ids,lock,owner,pool());
 assert.equal(p?.cost??Infinity,oracle(ids,lock,owner));
 if(p){
  assert.deepEqual([...p.left,...p.right].sort((a,b)=>a-b),ids);
  assert(p.left.length>=2&&p.left.length<=G[p.a].cap&&p.right.length>=2&&p.right.length<=G[p.b].cap);
  if(lock)assert.equal(p.a,lock);
 }
 tests++;
}
console.log('OK:',tests,'split comparisons, capacity and pass checks');
`);
