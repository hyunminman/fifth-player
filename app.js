const $=id=>document.getElementById(id),G=DATA.games,R=DATA.rows,top10=R.slice(0,10),key='fifth:v1';
const rank=k=>R.indexOf(k)+1,range=n=>Array.from({length:n},(_,i)=>i+1);
let example=0,original=null;
let n=START,prev=n,extra=false,own={},mode=false,tab='can',picked='',draft={},who=1,lock='',splitText='',last='';
const tag=i=>i===1?'나':i+'번', group=arr=>arr.map(tag).join('·');
const enough=(k,t)=>G[k].cap>=t;
const can=t=>top10.filter(k=>enough(k,t));
const party=()=>range(n+Number(extra));
function need(k,ids,owned){
 const missing=ids.filter(i=>!owned[i]?.includes(k));
 return G[k].full?(missing.length===ids.length?1:0):missing.length;
}
function pairPlan(ids,fixed,owned,options){
 if(ids.length<4||ids.length>10)return null;
 let best=null,score=Infinity;
 const first=options.filter(k=>!fixed||fixed===k);
 // Each offer seats every participant exactly once. In ties prefer the smaller
 // difference in room size, then different titles, then ranking order.
 for(let mask=1;mask<(1<<ids.length)-1;mask++){
  let left=[],right=[];
  ids.forEach((id,j)=>(mask&(1<<j)?left:right).push(id));
  if(left.length<2||right.length<2||(!fixed&&!(mask&1)))continue;
  for(const a of first){
   if(!enough(a,left.length))continue;
   const aa=need(a,left,owned);
   for(const b of options){
    if(!enough(b,right.length))continue;
    const bb=need(b,right,owned),cost=aa+bb;
    const s=cost*10000+Math.abs(left.length-right.length)*1000+(a===b?100:0)+(rank(a)||20)+(rank(b)||20);
    if(s<score){score=s;best={a,b,left,right,aa,bb,cost}}
   }
  }
 }
 return best
}
const colors=['#a3caff','#fa9b6f','#fbd666','#ceaef6','#dfff78','#82d5c3','#ffadbf','#f3ebb7','#cbeaf0','#d1b9a4'];
function avatar(i,wait){
 const c=colors[i-1],shape=[9,18,5,13,20][(i-1)%5];
 const hat=['M24 12V5h6v7h6V5h6v7','M16 14V5h7v5h23V5h7v9','M27 14V8h6V2h7v6h-3v6','M14 15V7h12v8m16 0V7h12v8','M19 12V3l10 9h12L50 3v9'][(i-1)%5];
 return '<svg viewBox="0 0 68 80" style="opacity:'+(wait?0.55:1)+'"><path fill="'+c+'" d="'+hat+'"/><rect x="10" y="12" width="48" height="42" rx="'+shape+'" fill="'+c+'"/><path d="M10 30H5v12h6m47-12h5v12h-5M24 52v6h-6m26-6v6h6" stroke="'+c+'" stroke-width="5" fill="none"/><rect x="15" y="23" width="38" height="20" rx="8" fill="#232525"/><path d="M26 29v8m15-8v8" stroke="#fff" stroke-width="4"/><text x="34" y="77" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">'+(wait?'예정':tag(i))+'</text></svg>'
}
const hint=k=>({farm:'PC 1.6 이상 · 농장에 친구용 오두막 준비',pal:'일반 협동 4인 · 전용 서버는 최대 32인',split:'정식판 한 명과 친구 패스 한 명',takes:'같은 플랫폼 · 정식판 한 명과 친구 패스 한 명',repo:'최대 6인 공포 협동',valheim:'같은 월드에 최대 10명 접속'}[k]||'');
const compareFor=ids=>(a,b)=>(mode?need(a,ids,own)-need(b,ids,own):0)
 ||(DATA.hits[b]||0)-(DATA.hits[a]||0)||(rank(a)||999)-(rank(b)||999)||a.localeCompare(b);
const sort=(a,b)=>compareFor(party())(a,b);
function options(t){return pool().filter(k=>enough(k,t)).sort(compareFor(range(t)))}
const pool=()=>[...new Set([...R,...Object.keys(DATA.hits),...Object.keys(DATA.extras)])].filter(k=>Object.hasOwn(G,k));
const hasDemo=()=>pool().includes('lethal')&&pool().includes('takes');
function modelView(t,ids,counts=DATA.hits){
 const keys=Object.keys(counts).filter(k=>G[k]&&counts[k]>0);
 const total=keys.reduce((s,k)=>s+counts[k],0);
 const usable=keys.filter(k=>enough(k,t));
 const sum=limit=>keys.reduce((s,k)=>s+(enough(k,limit)?counts[k]:0),0);
 const eligible=usable.sort((a,b)=>(mode?need(a,ids,own)-need(b,ids,own):0)||counts[b]-counts[a]||(rank(a)||999)-(rank(b)||999));
 return {total,now:sum(t),before:sum(t-1),next:sum(t+1),best:eligible[0],size:keys.length}
}
function showProof(t,ids){
 const {total,now,before,next,best,size}=modelView(t,ids),action=$('smart');
 action.hidden=true; action.onclick=null;
 const area=$('insightBody');
 if(!total){area.textContent='모델 언급 정보가 없어 공개 순위만 표시해요.';return}
 const future=t<10&&(t===2||next<now&&now-before===0);
 const a=future?t:t-1,b=a+1,u=future?now:before,v=future?next:now;
 const change=u-v;
 const title=change?b+'명이 되면 추천에서 '+change+'건이 빠져요':t+'명이 할 수 있는 게임은 '+now+'건 언급됐어요';
 area.innerHTML='<b>'+title+'</b><span>정원을 확인한 '+size+'개 게임 · AI 언급 '+total+'건 중 함께 할 수 있는 게임의 언급 수</span><strong>'+a+'인 '+u+'건 → '+b+'인 '+v+'건</strong>';
 if(!best||!picked||mode||top10.includes(best))return;
 const alternative=options(t).filter(k=>rank(k)>0).sort((k,j)=>rank(k)-rank(j))[0];
 if(best===picked&&(!alternative||alternative===picked))return;
 const dest=best===picked?alternative:best;
 action.textContent=dest===best?'추천으로 돌아가기 · '+G[dest].label:'주간 순위로 고르면 '+G[dest].label+' →';
 action.hidden=false;action.disabled=false;
 action.onclick=()=>{picked=dest;last='';tab=top10.includes(dest)?'can':'extra';render();$('decision').scrollIntoView({block:'center'})};
}
function render(){
 if(DATA.week&&$('alert').textContent===''){
 const age=Date.now()-Date.parse(DATA.week+'T00:00:00+09:00');
 if(age>=7*86400000)$('alert').textContent=DATA.week+' 주 저장본이에요. 새 주차 확인 전까지 이전 추천을 표시해요.';
 }
 $('fastDemo').hidden=mode||!hasDemo();
 const ids=party(),t=ids.length,all=options(t),cur=can(t),before=can(prev),loss=before.length-cur.length;
 if(!all.includes(picked))picked=all[0]||'';
 $('pickReturn').hidden=!picked||picked===all[0];
 $('pickReturn').onclick=()=>{picked=all[0];tab='can';last='';render()};
 if(tab==='extra'&&!all.some(k=>!top10.includes(k)))tab='can';
 const x=G[picked];
 if(picked&&!top10.includes(picked)&&tab==='can')tab='extra';
 $('num').textContent=n+'명';$('less').disabled=n<=2;$('plus').disabled=$('join').disabled=n>=10;
 $('reserve').checked=extra;$('reserve').disabled=n>=10;
 $('join').textContent=n===10?'열 명이 다 모였어요':extra?'예정된 친구가 왔어요':'“나도 껴도 돼?” 한 명 합류';
 $('avatars').innerHTML=ids.map(i=>avatar(i,i>n)).join('');
 $('change').innerHTML='<h2>'+t+'명이면 10개 중 '+cur.length+'개</h2>';
 $('meter').innerHTML=range(10).map(i=>'<i class="'+(i<=cur.length?'on':i<=before.length?'dropped':'')+'"></i>').join('');
 $('sub').textContent=loss>0?prev+'명일 때 '+before.length+'개에서 '+loss+'개가 빠졌어요. 빗금이 정원 초과예요.':loss<0?(-loss)+'개가 다시 가능해졌어요.':t<10?'한 명 더 오면 '+can(t+1).length+'개가 남아요.':'초록 칸은 전원이 한 방에 들어가는 게임이에요.';
 $('label').textContent=picked!==all[0]?'직접 선택':last&&G[last]&&!enough(last,t)?G[last].label+' 대신':extra?'한 자리 남긴 선택':mode?'보유 목록 반영':'AI 언급 수 기준';
 $('rank').textContent=x?(rank(picked)&&rank(picked)<=10?rank(picked)+'위 · ':'주간 언급 · ')+'최대 '+x.cap+'인':'';
 $('pick').textContent=x?x.label:'조건에 맞는 후보가 없어요';
 const cost=x?need(picked,ids,own):0;
 const hit=DATA.hits[picked]||0;
 const byRank=R.find(k=>enough(k,t));
 const contrast=!mode&&picked===all[0]&&byRank&&byRank!==picked&&hit>(DATA.hits[byRank]||0);
 $('whyPick').textContent=!x?'':contrast?
  '주간 '+rank(byRank)+'위 '+G[byRank].label+' '+(DATA.hits[byRank]||0)+'곳, '+x.label+' '+hit+'곳. 더 많은 AI가 언급한 게임을 골랐어요.':
  (picked!==all[0]?'직접 선택 · ':mode?'추가 정식판 최소 · ':'')+(hit?'AI '+hit+'곳 언급':'주간 순위 기준');
 $('otherPick').hidden=!contrast;
 if(contrast){
  $('otherPick').textContent=G[byRank].label+'로 바꾸기';
  $('otherPick').onclick=()=>{picked=byRank;last='';tab='can';render()};
 }
 $('note').textContent=!x?'인원을 바꾸거나 두 방을 확인해 보세요.':mode?(cost?'정식판 '+cost+'개 더 필요':'추가 정식판 0개')+(extra?' · 예정 인원 포함':''):'정원 기준으로 '+t+'명 모두 가능해요.';
 $('how').innerHTML=x?(hint(picked)||'각자 PC 한 대로 함께 플레이')+' · <a href="'+x.url+'" target="_blank" rel="noopener">정원 확인</a>':'';
 $('text').value=x?'오늘 '+n+'명'+(extra?'에 한 명 더 와도 되는':'이 같이 할 수 있는')+' '+x.label+' 어때? 최대 '+x.cap+'명이야. '+(mode?(cost?'정식판 '+cost+'개가 더 필요해.':'우리가 가진 정식판으로 가능해.'):'갖고 있는 사람 손!')+(x.full?' 친구 패스 설치도 확인하자.':'')+(picked==='farm'?' 농장 오두막 확인하자.':'')+' 미리 설치랑 업데이트 확인해 줘!'+'\n'+(gameLink(t,picked)||x.url):'';
 $('copy').disabled=!x;$('feedback').textContent='';
 showProof(t,ids);const plus=t<10?options(t+1):[];
 const hold=plus.includes(picked)&&(!mode||need(picked,range(t+1),own)===need(plus[0],range(t+1),own))?picked:plus[0];
 $('nextFriend').hidden=$('prepare').hidden=t>=10||!hold||extra||!picked;
 $('nextFriend').textContent=!hold?'':hold===picked?'한 명 더 와도 그대로 가능해요.':(t+1)+'번째가 오면 '+G[hold].label+'도 가능해요.';
 $('delayQuick').hidden=t<3||!picked;
 $('delayQuick').textContent=(t===5?'다섯 번째 친구가 늦는다면?':'한 명이 늦는다면?')+'  시간표 짜기 →';
 delayPanel(t);list();split();
}
function list(){
 const t=party().length;
 const side=options(t).filter(k=>!top10.includes(k));
 $('bonus').hidden=!side.length;
 $('bonus').textContent='상위 10개 밖에도 '+t+'인 게임 '+side.length+'개 더 보기';
 $('aside').hidden=tab!=='extra'||!side.length;
 $('aside').textContent='같은 질문의 AI 답변에서 찾았어요. 정원을 확인한 게임만 보여줘요.';
 $('extra').hidden=!side.length;
 if(tab==='extra'&&!side.length)tab='can';
 for(const id of ['can','cannot','extra'])$(id).setAttribute('aria-pressed',tab===id);
 const rows=tab==='extra'?side:tab==='can'?can(t).sort(sort):top10.filter(k=>!enough(k,t));
 $('games').innerHTML=rows.map(k=>{
 const g=G[k],v=need(k,party(),own),active=tab!=='cannot';
 return '<div class="item"><span class="ix">'+(rank(k)&&rank(k)<=10?rank(k):'+')+'</span><div class="title"><div class="name"><h3>'+g.label+'</h3><span class="seat">최대 '+g.cap+'인</span></div><div class="reason">'+(active?(mode?(v?'정식판 '+v+'개 더 필요':'추가 정식판 0개'):(hint(k)||'전원 참여 가능')):(t-g.cap)+'자리 부족')+(DATA.hits[k]?' · 측정 주 '+DATA.hits[k]+'개 모델 언급':DATA.extras[k]?' · '+DATA.extras[k]+' 답변':'')+'</div></div>'+(active?'<button data-id="'+k+'" aria-label="'+g.label+' 선택" aria-pressed="'+(picked===k)+'">'+(picked===k?'선택됨':'선택')+'</button>':'<a href="'+g.url+'" target="_blank" rel="noopener">정원 근거</a>')+'</div>'
 }).join('')||(tab==='cannot'?'<p>정원을 초과한 게임이 없어요.</p>':'<p>이 인원으로 한 방에 들어갈 후보가 없어요. 아래에서 두 방을 비교해 보세요.</p>');
 $('rule').textContent=(tab==='extra'?'상위 10개 밖에서 정원을 확인한 추가 후보만 표시해요. ':'')+(mode?'체크한 정식판만 반영해요. 동점이면 언급 수, 주간 순위 순이에요.':'정식판 보유 여부는 아직 반영하지 않았어요.');
}
function split(){
 const ids=party(),t=ids.length;
 if(t<4){$('splitdata').innerHTML='';$('splitout').innerHTML='<p class="meta">두 방을 만들려면 최소 네 명이 필요해요.</p>';return}
 const usable=pool().filter(k=>G[k].cap>=2);
 if(!usable.includes(lock))lock='';
 $('splitdata').hidden=!mode||!!example;
 $('splitdata').innerHTML='<label>남길 게임　<select id="fixed"><option value="">자동 선택</option>'+usable.map(k=>'<option value="'+k+'" '+(k===lock?'selected':'')+'>'+G[k].label+'</option>').join('')+'</select></label>';
 $('fixed').onchange=e=>{lock=e.target.value;split()};
 if(!mode){$('splitout').innerHTML='<p>보유 게임을 체크하면 실제 멤버별 조합을 계산해요.</p><button class="second" id="try">5인 예시로 보기</button><p class="meta">예시를 열면 현재 인원과 체크가 바뀌어요. 저장한 모임은 그대로 남아요.</p>';$('try').hidden=!hasDemo();$('try').onclick=()=>demo(1);return}
 let plan=pairPlan(ids,lock,own,usable);
 if(!plan){$('splitout').innerHTML='<p>이 게임으로는 두 방에 다 들어갈 수 없어요.</p>';return}
 const {a,b,left,right,aa,bb,cost}=plan;
 const line=(k,p,m)=>G[k].label+' ('+group(p)+')'+(m?' · 정식판 '+m+'개 더 필요':'')+(G[k].full?(!m&&p.filter(i=>own[i]?.includes(k)).length===1?' · '+tag(p.find(i=>own[i]?.includes(k)))+' → 친구 패스로 초대':' · 친구 패스 가능'):'');
 const best=options(t).map(k=>need(k,ids,own)),single=best.length?Math.min(...best):null;
 splitText='오늘 '+t+'명이 두 방으로 나눠서 하자!\n1방 '+line(a,left,aa)+'\n2방 '+line(b,right,bb)+(extra?'\n'+t+'번은 합류 예정이야.':'')+'\n각자 게임 업데이트부터 확인하자!';
 $('splitout').innerHTML='<div class="plan"><h3>두 방이면 추가 정식판 '+cost+'개</h3><p>'+(single===null?'한 방에 전원이 들어가는 후보가 없어요.':'한 방 최소 '+single+'개와 비교했어요. '+(single>cost?(single-cost)+'개를 덜 준비해도 돼요.':single===cost?'한 방과 같아요.':'한 방이 더 유리해요.'))+'</p><p><strong>1방 · '+line(a,left,aa)+'</strong></p><p><strong>2방 · '+line(b,right,bb)+'</strong></p><button class="second" id="send">두 방 배정 문구 복사</button><textarea hidden id="manual" readonly aria-label="두 방 초대 문구"></textarea><div class="msg" id="done" role="status"></div></div>';
 if(example){
  $('splitout').insertAdjacentHTML('afterbegin','<div class="scenario"><strong>정식판 4개, 주인만 바뀌면?</strong><p>나·2번·3번은 리썰 컴퍼니를 한 개씩 갖고 있어요. 잇 테이크 투 한 개는 <b>'+(example===1?'4번':'3번')+'</b>이 갖고 있어요.</p><p>'+(example===1?'4번이 친구 패스로 5번을 초대하면 다섯 명 모두 시작할 수 있어요.':'3번은 두 방에서 동시에 뛸 수 없어요. 잇 테이크 투를 한 명 더 갖거나 리썰 한 자리를 채워야 해요.')+'</p><button id="swap" class="second">'+(example===1?'3번이 두 게임을 다 갖고 있다면?':'4번이 잇 테이크 투를 갖고 있다면?')+'</button> <button id="backDemo" class="plain">예시 닫고 내 모임으로</button></div>');
  $('swap').onclick=()=>demo(3-example);
  $('backDemo').onclick=()=>{({n,prev,extra,mode,lock,picked,tab,last,own}=original);example=0;original=null;$('saved').textContent='예시 직전 모임으로 돌아왔어요.';render();window.scrollTo(0,0)};
 }
 $('send').onclick=()=>copy(splitText,'done','manual');
}
function demo(ex=1){
 if(!example)original={n,prev,extra,mode,lock,picked,tab,last,own};
 example=ex;prev=4;n=5;extra=false;mode=true;lock='lethal';picked='';tab='can';last='';own={1:['lethal'],2:['lethal'],3:['lethal'],4:[],5:[]};
 own[ex===1?4:3].push('takes');
 $('saved').textContent='5인 예시 · 정식판 4개. 인원이나 보유 목록을 바꾸면 예시를 직접 편집해요.';render()
}
function edited(){if(example){$('saved').textContent='예시 모임을 수정했어요.';lock=''}example=0;original=null}
function move(d){
 if(n+d<2||n+d>10)return;
 edited();last=picked;prev=party().length;
 if(d<0&&extra){const guest=own[n+1];delete own[n+1];delete own[n];if(guest)own[n]=guest}
 n+=d;if(d>0)extra=false;
 for(const k of Object.keys(own))if(+k>n+Number(extra))delete own[k];
 picked='';tab='can';$('saved').textContent=mode?'번호순으로 인원을 바꿨어요. 새 친구 보유 게임도 확인하세요.':'';
 render()
}
function openEditor(){
 draft=JSON.parse(JSON.stringify(own));who=1;matrix();$('editor').showModal()
}
function matrix(){
 $('instruction').textContent='친구 번호를 누르고 각자가 가진 정식판을 체크하세요.';
 $('members').innerHTML=party().map(i=>'<button type="button" data-i="'+i+'" aria-label="'+tag(i)+(i>n?' 합류 예정':'')+'" aria-pressed="'+(i===who)+'">'+(i===1?'나':i)+'</button>').join('');
 $('matrix').innerHTML='<h3>'+tag(who)+(who>n?' · 합류 예정':'')+'의 게임</h3>'+pool().map(k=>'<label class="row"><input type="checkbox" value="'+k+'" '+(draft[who]?.includes(k)?'checked':'')+'>'+G[k].label+'</label>').join('');
}
async function copy(text,notice,target){
 try{await navigator.clipboard.writeText(text);$(notice).textContent='복사했어요. 단톡방에 붙여 넣어 주세요.'}
 catch{if(target==='text')$('preview').open=true;let el=$(target);el.hidden=false;el.value=text;el.focus();el.select();$(notice).textContent='문구를 선택했어요. 복사 메뉴를 눌러 주세요.'}
}
// Each missing full copy belongs to a specific player AND game. A copy used
// twice is bought once. With a Friend's Pass one new copy covers a pair.
function staggered(ids, guest, finalGame, owned, considerOwnership, games=pool()){
 const early=ids.filter(id=>id!==guest);
 if(early.length<2||early.length===ids.length||!finalGame||!enough(finalGame,ids.length))return null;
 const finish=considerOwnership?need(finalGame,ids,owned):0;
 const candidates=games.filter(k=>enough(k,early.length)).map(k=>{
  const add=considerOwnership?need(k,early,owned):0;
  return {k,add,total:k===finalGame?finish:add+finish};
 });
 candidates.sort((a,b)=>a.total-b.total||(DATA.hits[b.k]||0)-(DATA.hits[a.k]||0)
  ||Number(b.k===finalGame)-Number(a.k===finalGame)||(rank(a.k)||999)-(rank(b.k)||999)||a.k.localeCompare(b.k));
 const best=candidates[0];
 return best?{...best,early,guest,finalGame,finish}:null;
}
function meetingTime(start,minutes){
 const end=new Date(start.getTime()+minutes*60000);
 const pad=v=>String(v).padStart(2,'0');
 return (start.getDate()!==end.getDate()?'내일 ':'')+pad(end.getHours())+':'+pad(end.getMinutes());
}
function gameLink(t,k){
 const base=DATA.base;
 if(!base||!k)return '';
 return base+'/'+(t===4?'index':t)+'.html#game='+encodeURIComponent(k);
}
let arrival=null;
function updateDelay(reset=false){
 const t=party().length;
 const minutes=Number($('delay').value);
 const guest=Number($('lateGuest').value);
 const plan=staggered(party(),guest,picked,own,mode);
 const ok=plan&&Number.isInteger(minutes)&&minutes>=1&&minutes<=180;
 $('delayCopy').disabled=!ok;
 $('lateStatus').textContent='';
 $('lateManual').hidden=true;
 if(!ok){
  $('timeline').innerHTML='';
  $('timeNote').textContent=plan?'1분부터 180분 사이의 정수로 입력해 주세요.':'세 명 이상이고 전원이 할 게임이 있어야 해요.';
  return '';
 }
 if(reset===true||!arrival||arrival.minutes!==minutes)arrival={start:new Date(),minutes};
 const time=meetingTime(arrival.start,minutes),same=plan.k===picked;
 if(Date.now()>=arrival.start.getTime()+minutes*60000){
  $('timeline').innerHTML='';$('timeNote').textContent='합류 시간이 지났어요. 남은 시간을 다시 입력하세요.';$('delayCopy').disabled=true;return '';
 }
 const cost=mode?'두 시간대 합쳐 추가 정식판 '+plan.total+'개'+(same?' · 같은 정식판은 한 번만 계산':''):'보유 정보 미입력 · 정원과 AI 언급 기준';
 const phase=(when,people,k)=>'<div class="stop"><span>'+when+'</span><b>'+G[k].label+'</b><small>'+people+'명 · '+(DATA.hits[k]||0)+'곳 언급</small></div>';
 $('timeline').innerHTML=phase('지금',t-1,plan.k)+phase(time+' 합류',t,picked);
 $('timeNote').textContent=cost+' · '+(same?'게임을 바꾸지 않아도 돼요.':'지금 판을 마칠 때 합류 시간을 확인하세요.');
 return '지금 '+plan.early.length+'명은 '+G[plan.k].label+'부터 하자!\n'+(guest===1?'나는':tag(guest)+' 친구는')+' '+time+'에 합류 예정. '+t+'명이 모이면 '+(same?'그대로 이어가자.':G[picked].label+'로 바꾸자.')+'\n'+(mode?'체크 기준 추가 정식판 '+plan.total+'개. ':'')+'미리 업데이트 확인해 줘!\n'+(gameLink(t,picked)||G[picked].url);
}
function delayPanel(t){
 const panel=$('delayPanel');
 panel.hidden=t<3||!picked;
 if(panel.hidden){panel.open=false;arrival=null;return}
 if(lastSize!==t)arrival=null;
 const old=$('lateGuest').value;
 const choose=extra||lastSize!==t||!party().includes(Number(old))?t:Number(old);
 lastSize=t;
 $('lateGuest').innerHTML=party().map(i=>'<option value="'+i+'">'+tag(i)+(i>n?' (예정)':'')+'</option>').join('');
 $('lateGuest').value=String(choose);
 $('lateGuest').disabled=extra;
 if(panel.open)updateDelay();
}
let lastSize=0;
function bindDelay(){
 $('delayPanel').ontoggle=()=>{if($('delayPanel').open)updateDelay(true)};
 $('delay').oninput=()=>updateDelay(true);
 $('lateGuest').onchange=()=>updateDelay();
 $('restart').onclick=()=>updateDelay(true);
 $('delayCopy').onclick=()=>{const text=updateDelay();if(text)copy(text,'lateStatus','lateManual')};
 $('delayQuick').onclick=()=>{
  if(party().length<3||!picked)return;
  $('delayPanel').open=true;updateDelay();$('delayPanel').scrollIntoView({block:'center'})
 };
}

function init(){
 bindDelay();
 const hash=typeof window.location==='object'?window.location.hash:'';
 const shared=hash.match(/^#game=([a-z0-9]+)$/);
 if(shared&&pool().includes(shared[1])&&enough(shared[1],n)){
  picked=shared[1];$('saved').textContent='친구가 고른 게임이에요. 인원과 게임만 공유됐어요.';
 }else if(shared){$('saved').textContent='공유한 게임이 지금 조건과 맞지 않아 대안을 보여 드려요.'}
 $('prepare').onclick=()=>{
 const t=party().length, choices=options(t+1);
 const k=choices.includes(picked)&&(!mode||need(picked,range(t+1),own)===need(choices[0],range(t+1),own))?picked:choices[0];if(!k||t>=10||extra||!picked)return;
 const invite='오늘 '+t+'명이면 '+G[picked].label+'! '+(t+1)+'명 되면 '+(k===picked?'같은 게임으로 가자.':G[k].label+'로 바꾸자.')+'\n미리 설치랑 업데이트 확인해 줘!\n'+(gameLink(t,picked)||G[picked].url)+'\n'+(gameLink(t+1,k)||G[k].url);
 $('text').value=invite;copy(invite,'feedback','text');
 };
 $('fastDemo').onclick=()=>{demo();$('split').scrollIntoView({block:'start'})};
 $('bonus').onclick=()=>{tab='extra';list();$('list').scrollIntoView({block:'start'})};
 $('less').onclick=()=>move(-1);$('plus').onclick=$('join').onclick=()=>move(1);
 $('reserve').onchange=e=>{edited();last=picked;prev=party().length;extra=e.target.checked;if(!extra)delete own[n+1];picked='';tab='can';render()};
 $('games').onclick=e=>{if(e.target.dataset.id){picked=e.target.dataset.id;last='';render();$('decision').scrollIntoView({block:'center'})}};
 for(const id of ['can','cannot','extra'])$(id).onclick=()=>{tab=id;list()};
 $('library').onclick=$('edit').onclick=openEditor;
 $('members').onclick=e=>{if(e.target.dataset.i){who=Number(e.target.dataset.i);matrix()}};
 $('matrix').onchange=e=>{let s=new Set(draft[who]||[]);if(e.target.checked)s.add(e.target.value);else s.delete(e.target.value);draft[who]=[...s]};
 $('apply').onclick=e=>{e.preventDefault();edited();own=draft;mode=true;picked='';last='';tab='can';$('saved').textContent='체크하지 않은 게임은 미보유로 계산해요.';$('editor').close();render();$('decision').scrollIntoView({block:'center'})};
 $('copy').onclick=()=>{render();copy($('text').value,'feedback','text')};
 $('save').onclick=()=>{if(example){$('saved').textContent='예시를 닫은 뒤 내 모임을 저장해 주세요.';return}try{localStorage.setItem(key,JSON.stringify({n,extra,own,mode,lock,picked,week:DATA.week,prior:options(party().length)}));$('load').hidden=false;$('saved').textContent='이 기기에 저장했어요. 다음에 이 모임을 다시 열 수 있어요.'}catch{$('saved').textContent='이 브라우저에서는 저장할 수 없어요.'}};
 try{$('load').hidden=!localStorage.getItem(key)}catch{}
 $('load').onclick=()=>{try{
 let v=JSON.parse(localStorage.getItem(key));if(!Number.isInteger(v.n)||v.n<2||v.n>10||!v.own||!Object.values(v.own).every(row=>Array.isArray(row)&&row.every(k=>Object.hasOwn(G,k))))throw Error();
 edited();prev=n=v.n;own=v.own;extra=n<10&&!!v.extra;mode=!!v.mode;lock=pool().includes(v.lock)?v.lock:'';picked=DATA.week===v.week&&pool().includes(v.picked)?v.picked:'';last='';tab='can';render();
 const after=options(party().length),added=Array.isArray(v.prior)?after.filter(k=>!v.prior.includes(k)):[];
 $('saved').textContent=DATA.week===v.week?'지난 모임을 불러왔어요.':(added.length?'지난번에 없던 게임 · '+added.map(k=>G[k].label).join(', '):'새 순위로 지난 모임을 다시 계산했어요.')
 }catch{$('saved').textContent='모임 기록을 읽을 수 없어요.'}};
 $('clear').onclick=()=>{edited();$('delayPanel').open=false;$('delay').value='47';lastSize=0;try{localStorage.removeItem(key);$('load').hidden=true;$('saved').textContent='저장 기록을 지웠어요.'}catch{$('saved').textContent='저장소에 접근할 수 없어요.'}own={};mode=false;n=prev=START;extra=false;last=lock=picked='';tab='can';render();window.scrollTo(0,0)};
 $('sources').innerHTML=Object.keys(G).map(k=>'<a target="_blank" rel="noopener" href="'+G[k].url+'">'+G[k].label+' '+G[k].cap+'인</a>').join('');
 render()
}
init();
