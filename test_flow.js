// Exercise the inline event handlers in a small in-memory document with clipboard and storage doubles.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const records=new Map(),storage={getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
function start(n,hash=''){
 const html=fs.readFileSync('dist/'+(n===4?'index':n)+'.html','utf8');
 const nodes={}; let copied='';
 function add(id){return nodes[id]={textContent:'',hidden:false,setAttribute(){},scrollIntoView(){},focus(){},select(){},showModal(){},close(){},insertAdjacentHTML(pos,v){parse(v)},set innerHTML(v){this.contents=v;parse(v)},get innerHTML(){return this.contents}}}
 function parse(v){for(const m of v.matchAll(/\sid="([^"]+)"/g))add(m[1])}
 parse(html.split('<script>')[0]);
 const model={localStorage:storage,navigator:{clipboard:{writeText:t=>{copied=t}}},window:{scrollTo(){},location:{hash}},document:{getElementById:id=>nodes[id]}};
 vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],model);
 assert.equal(nodes.num.textContent,n+'명');
 if(!hash)assert.equal(nodes.pick.textContent,html.match(/id="pick">([^<]*)</)[1]);
 return {d:nodes,copy:()=>copied};
}
for(let i=2;i<=10;i++)start(i);
let {d,copy}=start(4);
assert.equal(d.pick.textContent,'리썰 컴퍼니');
d.prepare.onclick();assert.match(copy(),/4명이면 리썰 컴퍼니.*5명 되면 발헤임/);
d.join.onclick();assert.equal(d.pick.textContent,'발헤임');
assert.match(d.insightBody.innerHTML,/4인 29건 → 5인 6건/);
d.otherPick.onclick();assert.equal(d.pick.textContent,'스타듀 밸리');
d.pickReturn.onclick();assert.equal(d.pick.textContent,'발헤임');
d.delay.value='47';d.delayQuick.onclick();assert.match(d.timeline.innerHTML,/리썰 컴퍼니.*발헤임/);
d.delayCopy.onclick();assert.match(copy(),/지금 4명.*리썰 컴퍼니[\s\S]+5번 친구는 [^\n]*합류 예정.*발헤임/);
d.delay.value='0';d.delay.oninput();assert.equal(d.delayCopy.disabled,true);
d.delay.value='47';d.delay.oninput();assert.equal(d.delayCopy.disabled,false);
d.save.onclick();d.less.onclick();d.load.onclick();assert.equal(d.num.textContent,'5명');
d.fastDemo.onclick();assert.match(d.splitout.innerHTML,/정식판 0개/);
d.swap.onclick();assert.match(d.splitout.innerHTML,/정식판 1개/);
d.backDemo.onclick();d.library.onclick();for(let i=1;i<=5;i++){d.members.onclick({target:{dataset:{i}}});d.matrix.onchange({target:{value:'farm',checked:true}})}
d.apply.onclick({preventDefault(){}});assert.equal(d.pick.textContent,'스타듀 밸리');assert.match(d.note.textContent,/0개/);
d.save.onclick();const key=[...records.keys()][0];let v=JSON.parse(records.get(key));v.week='2026-12-20';v.prior=['farm'];records.set(key,JSON.stringify(v));d.load.onclick();assert.match(d.saved.textContent,/지난번에 없던 게임.*발헤임/);
d.reserve.onchange({target:{checked:true}});assert.equal(d.prepare.hidden,true);d.join.onclick();assert.equal(d.num.textContent,'6명');
d.clear.onclick();assert.equal(records.size,0);
assert.equal(start(5,'#game=farm').d.pick.textContent,'스타듀 밸리');
assert.equal(start(5,'#game=lethal').d.pick.textContent,'발헤임');
assert.equal(start(5,'#game=unknown').d.pick.textContent,'발헤임');
console.log('OK: 9 landing pages, invite, join, alternative, split, ownership, simulated new week, reserve, clear');
