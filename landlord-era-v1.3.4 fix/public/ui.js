const $=id=>document.getElementById(id),G=Game,esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const cash=n=>n.toLocaleString()+' 文',btn=(s,cmd='',target='',k='',cl='',dis=false)=>`<button class="${cl}" data-act="${cmd}" data-id="${target}" data-k="${k}" ${dis?'disabled':''}>${s}</button>`,
row=(s,a='')=>'<div class="row"><span>'+s+'</span>'+a+'</div>',bar=(x,max)=>'<progress value="'+x+'" max="'+max+'"></progress>';
let S,P,L={},tab='田莊',focus='',pick='d',seed=0,rank=0,token='',who='a',waiting=false,noticeId,offline=location.protocol==='file:'||window.LOCAL,world,anim,dialogVote,fxId=0;
if(window.parent!==window||location.hostname.endsWith('discordsays.com'))document.documentElement.style.setProperty('--top','62px');
const petImages=window.petData.map(src=>{const a=new Image();a.src=src;return a});
let pets=[];
function petName(p,k){return esc(p.dogNames?.[k]||G.dogs[k])}
function profile(a,k,edit=false){
 const mine=P.id===a.id;
 $('info').innerHTML='<img alt="" src="'+petImages[k].src+'"><h2>'+petName(a,k)+'</h2><p>'+G.dogs[k]+' · 基礎抓獲率 '+G.rates[k]+'%</p>'+
 (edit?'<form id="petForm"><label>狗狗的名字<input id="nickname" autocomplete="off" placeholder="'+G.dogs[k]+'" value="'+esc(a.dogNames?.[k]||'')+'"></label><p class="dim">最多 12 字，訪客也看得到。留空可恢復犬種名稱。</p><div class="row"><button type="button" data-act="close">取消</button><button type="submit" class="yes">儲存名字</button></div></form>':row(btn('關閉','close'),mine?btn('取名','rename','',k,'yes'):''));
 if(!$('info').open)$('info').showModal();
 if(edit){
 $('nickname').focus();
 $('petForm').onsubmit=e=>{e.preventDefault();let nick=$('nickname').value.trim();
 if([...nick].length>12||/[<>]/.test(nick)){$('nickname').setCustomValidity('請填 12 字內，不含角括號');$('nickname').reportValidity();$('nickname').oninput=()=>$('nickname').setCustomValidity('');return}
 $('info').close();run('renameDog',{k,nick})}
 }
}
function dogsMenu(){
 return '<p>出場 '+P.activeDogs.length+' 隻 · 基礎抓獲率 <b>'+G.rates[P.dog]+'%</b></p><p class="dim">同時出場只取最高值。點田莊裡的狗狗可以看名字。</p>'+
 G.dogs.map((_,k)=>k).slice(1).sort((a,b)=>Number(P.owned.includes(b))-Number(P.owned.includes(a))||G.prices[a]-G.prices[b]).map(k=>{
 let own=P.owned.includes(k),on=P.activeDogs.includes(k);
 return '<article class="pet"><img alt="" src="'+petImages[k].src+'"><div><b>'+petName(P,k)+'</b><small>'+(P.dogNames[k]?G.dogs[k]+' · ':'')+G.rates[k]+'%'+(on?'　巡邏中':'')+'</small>'+
 (own?btn(P.dogNames[k]?'改名':'取名','rename','',k)+' '+btn(on?'收回':'出場','toggle','',k,on?'':'yes'):btn('買入 '+cash(G.prices[k]),'dog','',k,'',P.coins<G.prices[k]))+'</div></article>'
 }).join('')
}
const yard=new Image();yard.src='yard.png';
let msg=s=>{clearTimeout(noticeId);$('toast').hidden=false;$('toast').textContent=s;noticeId=setTimeout(()=>$('toast').hidden=true,3000)};
const name=id=>esc(L[id]?.name||'鄉民'),left=t=>{let n=Math.max(0,Math.ceil((t-S.t)/1000));return n>=3600?Math.floor(n/3600)+'時'+Math.floor(n%3600/60)+'分':n>=60?Math.floor(n/60)+'分'+n%60+'秒':n+'秒'};
const role=p=>p.jailed||p.quota?'囚犯':p.master?'家奴':G.ranks[p.lv],members=id=>S.list.filter(a=>a.master===id&&!a.jailed);
function where(){return L[focus]||L[P.master]||L[P.id]}
async function api(b){
 if(offline){
 const perform=()=>{try{let saved=localStorage.getItem('town-v1');if(saved)world=JSON.parse(saved)}catch{}
 world??=G.demo(Date.now());let result=G.act(world,who,b);
 try{localStorage.setItem('town-v1',JSON.stringify(world))}catch{}
 return {...G.view(world,who),msg:result}};
 return navigator.locks? navigator.locks.request('town-v1',perform):perform()
 }
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:token},body:JSON.stringify({...b,id:who})});return r.json()
}
async function run(cmd='sync',extra={}){
 if(loginPaused || reconnecting)return;
 if(waiting){if(cmd!=='sync')setTimeout(()=>run(cmd,extra),160);return}
 waiting=true;
 try{
 let r=await api({cmd,...extra});
 if(r.code==='SESSION_EXPIRED' && discordClient){
   r=await reconnect(cmd);
   if(!r)return;
 }
 if(r.error)throw Error(r.error);
 let old=P,previous=old?.theft;S=r;P=S.me;L=Object.fromEntries(S.list.map(a=>[a.id,a]));
 if(old&&old.id===P.id&&(old.lv!==P.lv||old.master!==P.master||!!old.quota!==!!P.quota)){focus='';tab='田莊';seed=0}
 if(P.quota)focus='';
 if(old?.id===P.id&&previous&&!P.theft)msg(P.quota?'偷菜被抓！已送往官田勞改。':P.notes[0]?.s||'偷菜已結束');
 if(r.msg)msg(r.msg);
 let earned=(P.paid||[]).filter(i=>!old||old.id===P.id&&!(old.paid||[]).includes(i));
 if(old&&earned.length)msg('解鎖 '+earned.map(i=>G.titles[i]+G.seedLabel(i)).join('、')+' · ＋'+cash(earned.reduce((n,i)=>n+G.rewards[i],0)));
 let e=S.events.find(e=>e.fx);if(e&&e.id>fxId){fxId=e.id;if(S.t-e.t<2200)anim={...e.fx,start:performance.now()}}
 render()
 }catch(e){msg(e.message);if(!S)$('panel').textContent=e.message}
 finally{waiting=false}
}
function set(id,s){if($(id)._s!==s&&!$(id).contains(document.activeElement?.tagName==='SELECT'?document.activeElement:null)){$(id).innerHTML=s;$(id)._s=s}}
function ready(a){return a.field.filter(f=>f&&f.n>1&&f.end<=S.t).length}
function cooldown(a){return Math.max(P.cd.steal||0,P.cd['farm'+a.id]||0)}
function stealButton(a){
 if(P.quota||a.id===P.id||!a.field.length)return '';
 let n=ready(a),cd=cooldown(a),cost=P.master===a.id?8:10;
 let wait=a.field.filter(f=>f&&f.end>S.t).sort((a,b)=>a.end-b.end)[0];
 let why=P.theft?'偷菜中 '+left(P.theft.end):cd>S.t?'冷卻 '+left(cd):P.energy<cost?'體力不足':!n?(wait?'待成熟 '+left(wait.end):a.field.some(Boolean)?'僅剩保留收成':'空田'):'';
 return btn(why||'偷菜 · '+n+' 格可偷','stealMenu',a.id,'','hot',!!why)
}
function stealMenu(a,i){
 if(P.quota)return msg('服刑中無法偷菜');
 if(P.theft)return msg('正在偷菜，還需 '+left(P.theft.end));
 if(cooldown(a)>S.t)return msg('偷菜冷卻剩餘 '+left(cooldown(a)));
 if(i==null)i=a.field.findIndex(f=>f&&f.n>1&&f.end<=S.t);
 let f=a.field[i];if(!f)return msg('這格是空田，請選有成熟作物的田格。');
 if(f.end>S.t)return msg('還需 '+left(f.end)+' 成熟');
 if(f.n<2)return msg('這格只剩最後一份，留給田主。');
 let own=P.master===a.id,cost=own?8:10;
 if(P.energy<cost)return msg('至少需要 '+cost+' 點體力');
 let risk=G.rates[a.dog]*(own&&P.anger>=40?(P.anger>=60?.5:.8):1);
 $('info').innerHTML='<h2>偷取'+name(a.id)+'的'+G.crops[f.k][0]+'？</h2><p>第 '+(i+1)+' 格 · 可偷 1'+(f.n>2?'～2':'')+' 份 · 消耗 '+cost+' 體力</p><p>護院犬抓獲率 '+risk+'%。'+G.skill(P).seconds+' 秒內其他人也能報官。</p><p class="red">偷菜會解除保護。被抓將入獄，田地充公。</p>'+row(btn('算了','close'),btn('確認偷菜','doSteal',a.id,i,'hot'));
 $('info').showModal()
}
const cropIds=G.crops.map((_,i)=>i).sort((a,b)=>G.crops[a][1]-G.crops[b][1]||G.crops[a][2]-G.crops[b][2]);
const duration=d=>d<60?d+' 分鐘':d/60+' 小時';
function choices(){
 return Array.from({length:P.lv},(_,i)=>i+1).map(l=>{
 let options=cropIds.filter(k=>G.crops[k][1]===l).map(k=>{
 const [s,,d,c]=G.crops[k];
 return '<option value="'+k+'" '+(seed===k?'selected':'')+'>'+s+' · '+(P.seeds[k]?'贈種 × '+P.seeds[k]:c+'文')+' · '+(S.demo?Math.min(30,d)+'秒':duration(d))+'</option>'
 });
 return '<optgroup label="Lv.'+l+' '+G.ranks[l]+'">'+options.join('')+'</optgroup>'
 }).join('')
}
function render(){
 let m=where(),own=m.id===P.id,v=S.vote;
 set('title','<b>'+name(P.id)+'</b><br>'+role(P)+(P.lv?' Lv.'+P.lv:''));
 set('wallet','<b class="gold">◉ '+cash(P.coins)+'</b><br>體力 '+P.energy+' / 100');
 if(S.demo)set('demo','<label>試玩身分　<select id="who">'+S.list.map(a=>'<option value="'+a.id+'" '+(P.id===a.id?'selected':'')+'>'+name(a.id)+' · '+role(a)+'</option>').join('')+'</select></label><small>同一瀏覽器另開分頁，可扮演另一位群友</small>'+(offline?btn('重置','reset'):'')+btn('玩法','help'));
 let invite=v&&v.answers[P.id]===null;
 if(invite){
 if($('info').open)$('info').close();dialogVote=v.id;
 set('ask','<h2>密信 · 是否加入起義？</h2><p>'+name(v.leader)+' 邀你一同反抗 '+name(P.master)+'。</p><p>成功可重獲自由並平分地主兩成現金。失敗會暴露身分，反抗值歸零。</p><p>剩餘 '+left(v.end)+'，逾時視為拒絕。</p>'+row(btn('要，加入','yes',v.id,'','yes'),btn('不要','no',v.id)));
 if(!$('ask').open)$('ask').showModal()
 }else $('ask').close();
 let tabs=['田莊','鄉里','趕集','護院犬','天下榜','成就','紀事'];
 set('nav',tabs.map(t=>btn(t,'tab',t,'',tab===t?'on':'')).join('')+btn('說明','help'));
 let head='<h2>'+tab+'</h2>',html='',tools='';
 if(P.quota){
 tools='官田共 '+S.land+' 格　｜　個人勞改田 4 格';
 }else if(own){
 tools='<select id="seed">'+choices()+'</select>'+btn('播滿空田','plant','','','yes')+btn('全部收成','harvest')+btn('賣出背包','sell');
 }else tools='拜訪 '+name(m.id)+' '+stealButton(m)+btn('返回','tab','田莊');
 if(P.theft) tools='<b class="red">正在偷 '+name(P.theft.target)+' 的作物 · '+left(P.theft.end)+'</b>'+bar(Math.max(0,(P.theft.duration||20000)-P.theft.end+S.t),P.theft.duration||20000);
 else if(P.notes[0]?.s.startsWith('偷得')&&S.t-P.notes[0].t<15000)tools+='<b class="red">'+esc(P.notes[0].s)+'，已放入背包</b>'+btn('查看背包','tab','趕集');
 set('fieldtools',tools);
 if(tab==='田莊'){
 if(P.quota){
 head='<h2>官田 · 勞改</h2>';html='<p>尚欠 <b class="red">'+P.quota+' 點</b> 收成</p>'+G.labor.map(([s,d,n],k)=>btn(s+' · '+d+(S.demo?'秒':'分')+' / '+n+'點','labor','',k)).join('')+'<p>'+btn('繳交成熟收成','submit','','','yes')+btn('越獄 25%','escape','','','hot')+'</p><small>越獄消耗 20 體力，失敗追加 15 點。'+(P.master?'出獄返回原地主身邊。':'出獄後回到 Lv.1。')+'</small>';
 }else if(!own){
 head='<h2>'+name(m.id)+'的田莊</h2>';html='<p>'+role(m)+' · '+m.field.length+' 格田</p><p>護院犬　'+petName(m,m.dog)+' · 抓獲 '+(G.rates[m.dog]*(P.master===m.id&&P.anger>=40?(P.anger>=60?.5:.8):1))+'%</p><small>偷菜需 '+G.skill(P).seconds+' 秒，期間任何在線玩家都能報官。偷菜會解除保護。</small>';
 if(P.master===m.id){
 html+='<article>'+row('反抗值 '+P.anger+' / 100','<b class="red">'+G.stage(P.anger)+'</b>')+bar(P.anger,100)+row('自贖 '+cash(P.price),left(P.until)+'後期滿')+bar(P.coins,P.price)+btn('工作賺錢','work')+' '+btn('自贖','redeem','','','yes',P.coins<P.price)+' '+btn('賣出贓物','sell')+'</article><div class="secret"><h3>密謀起義</h3>';
 if(v){
 let n=Object.values(v.answers).filter(x=>x===true).length;
 html+='<p>'+name(v.leader)+' 發起 · '+left(v.end)+'</p>'+Object.entries(v.answers).map(([id,x])=>row(name(id)+(v.offline[id]?'（離線）':''),x===null?'等待回應':x?'同意':'拒絕')).join('')+'<p>'+n+' 人參與，勝率 '+(5+15*n)+'%</p>全員回覆或倒數結束即自動結算。'
 }else html+='<p>反抗值滿 100 可召集同府家奴。</p>'+btn(P.cd.rebel>S.t?'冷卻 '+left(P.cd.rebel):'發起起義','rebel','','','hot full',P.anger<100||P.cd.rebel>S.t);
 html+='</div>'
 }
 }else{
 head='<h2>我的田莊</h2><div class="row" style="color:#446139;font-weight:bold;margin-top:5px"><span>護院犬 · '+petName(P,P.dog)+'</span><span>抓獲率 '+G.rates[P.dog]+'%</span></div>';html='<article>'+row('親收 '+P.count+' 格',P.field.length+' 格農地')+(P.lv<5?bar(P.count,G.needs[P.lv])+btn('升至'+G.ranks[P.lv+1]+' · '+cash(G.fees[P.lv])+' / '+G.needs[P.lv]+'格','upgrade','','','full'):'')+'</article>';
 if(P.lv>=4){
 let crew=S.list.filter(a=>a.master===P.id);if(!crew.some(a=>a.id===pick))pick=crew[0]?.id;
 html+='<h3>莊園管事　'+crew.length+' / '+(P.lv===5?5:2)+'</h3>'+crew.map(a=>btn(row(name(a.id),a.jailed?'服刑中':a.stage),'pick',a.id,'','full '+(pick===a.id?'on':''))).join('');
 let a=L[pick];if(a&&!a.jailed)html+='<article>'+row('<b>'+name(pick)+'</b>','體力 '+a.energy)+(a.boost>S.t?'效率 +30%　':'')+(a.rest>S.t?'休息中':'')+(P.lv===5?btn(a.whip>S.t?'冷卻 '+left(a.whip):'鞭打 · '+name(pick),'whip',pick,'','full hot',a.whip>S.t||a.rest>S.t):'')+row(btn('賞百文','gift',pick)+btn('休息','rest',pick)+btn('釋放','release',pick))+'</article>'
 }else html+='<p>Lv.3 起免遭抓捕，Lv.4 可管理家奴，Lv.5 解鎖棉花與鞭策。</p>';
 html+='<p class="dim">播種優先使用贈種，用完自動購買。<br>'+cropIds.filter(k=>P.seeds[k]).map(k=>G.crops[k][0]+' × '+P.seeds[k]).join('、')+'</p>';
 if(P.lv<5){
  const reward=G.levelAwards[P.lv+1];
  if(!P.paid.includes(reward))html+='<p class="dim">升級成就可領 '+cash(G.rewards[reward])+G.seedLabel(reward)+'</p>';
 }
 }
 if(P.protect>S.t&&!P.master&&!P.quota)html+='<p class="dim">抓捕保護剩餘 '+left(P.protect)+'</p>';
 if(P.theft)html+='<p class="red">偷菜倒數 '+left(P.theft.end)+'</p>';
 if(P.wanted>S.t)html+='<p class="red">通緝剩餘 '+left(P.wanted)+'</p>';
 }else if(tab==='鄉里'){
 html=S.list.filter(a=>a.id!==P.id).map(a=>'<article>'+row('<b>'+name(a.id)+'</b>',(a.online?'● 在線':'○ 離線')+' · '+role(a))+(a.field.length?btn('拜訪','visit',a.id)+' '+stealButton(a):'')+captureButton(a)+(a.theft||a.wanted>S.t?btn('報官','report',a.id):'')+'</article>').join('')||'尚無其他鄉民'
 }else if(tab==='趕集'){
 const sum=P.bag.reduce((total,n,k)=>total+n*G.crops[k][5],0);
 html='<p>播種時自動購買種子。淨利按整格收成扣除種子費計算。</p>'+btn('全部售出 · '+cash(sum),'sell','','','yes full',!sum)+
 cropIds.map(k=>{
 const [s,l,d,c,n,price]=G.crops[k];
 return '<article>'+row('<b>'+s+' × '+P.bag[k]+'</b>',duration(d))+'<small>Lv.'+l+' · 贈種 '+P.seeds[k]+' 顆 · 種子 '+c+' 文 · 每格 '+n+' 份<br>單價 '+price+' 文 · 每格淨利 '+cash(price*n-c)+'</small></article>'
 }).join('')
 }else if(tab==='護院犬'){
 html=dogsMenu()
 }else if(tab==='天下榜'){
 let score=a=>[a.coins,a.lv,...a.stats][rank];html=['富豪','地主','農業','神偷','正義','犯罪'].map((s,i)=>btn(s,'rank','',i,rank===i?'on':'')).join('')+S.list.slice().sort((a,b)=>score(b)-score(a)||(rank===1?b.count-a.count:0)).map((a,i)=>'<article>'+row((i+1)+'　'+name(a.id),rank===1?'Lv.'+a.lv+' / '+a.count+' 格':score(a).toLocaleString())+'</article>').join('')
 }else if(tab==='成就')html='<p>解鎖即入帳，每項限領一次。</p>'+G.titles.map((s,i)=>'<article>'+row('<b>'+s+'</b>',(P.paid.includes(i)?'已領 ':'＋')+cash(G.rewards[i]))+'<small>'+G.goals[i]+G.seedLabel(i)+'</small></article>').join('');
 else html=[...P.notes,...S.events].sort((a,b)=>b.t-a.t).map(e=>'<article><small>'+new Date(e.t).toLocaleTimeString()+'</small> '+esc(e.s)+'</article>').join('');
 if(tab==='田莊'){
 let sk=G.skill(P);html+='<article><b>偷竊 Lv.'+sk.lv+' · '+sk.name+'</b><p>成功 '+P.stats[1]+(sk.next?' / '+sk.next:'')+' 次　耗時 '+sk.seconds+' 秒</p>'+bar(P.stats[1],sk.next||200)+'</article>';
 }
 set('panel',head+html);
 let alerts=S.list.filter(a=>!P.quota&&a.id!==P.id&&(a.theft||a.wanted>S.t)).map(a=>row(name(a.id)+(a.theft?' 正在偷菜 '+left(a.theft.end):' 正遭通緝'),btn('報官','report',a.id,'','hot'))).join('');
 let latest=[...P.notes,...S.events].sort((a,b)=>b.t-a.t)[0];
 set('log',alerts+'<b class="red">田莊紀事　</b>'+esc(latest?.s||'春風入戶，正是耕種好時節。'))
}
$('ask').oncancel=e=>e.preventDefault();
document.onchange=e=>{if(e.target.id==='who'){who=e.target.value;tab='田莊';focus='';seed=0;run()}if(e.target.id==='seed')seed=+e.target.value};
function captureButton(a){
 if(P.lv<4||a.lv<1||a.lv>2)return '';
 const fee=a.lv===1?1000:3000;
 const reason=S.list.filter(q=>q.master===P.id).length>=(P.lv===4?2:5)?'已滿員，請先釋放家奴':
   P.cd.capture>S.t?'抓捕冷卻 '+left(P.cd.capture):
   a.protect>S.t?'保護中 '+left(a.protect):
   a.wanted>S.t?'通緝中':P.coins<fee?'銅錢不足，需 '+cash(fee):'';
 return btn(reason||'抓捕 '+cash(fee),'capture',a.id,'','hot',!!reason)
}
function crewDialog(cmd,id){
 const a=L[id],box=$('info');
 if(!a)return;
 const capture=cmd==='capture',fee=a.lv===1?1000:3000;
 box.innerHTML='<h2>'+(capture?'抓為家奴':'釋放家奴')+'</h2><p>'+esc(a.name)+'</p><p>'+
   (capture?'費用 '+cash(fee)+'，失敗仍會扣款。':'確定讓這位家奴恢復自由？')+'</p>'+
   row(btn('取消','close'),btn(capture?'確認抓捕':'確認釋放','crewConfirm','','','hot'));
 const submit=box.querySelector('[data-act="crewConfirm"]');
 submit.onclick=e=>{
   e.stopPropagation();
   if(!box.open||submit.disabled)return;
   submit.disabled=true;
   box.close();
   run(cmd,capture?{target:id,expected:fee}:{target:id})
 };
 box.showModal()
}
document.onclick=e=>{
 let b=e.target.closest('button');if(!b)return;
 let {act:c,id,k}=b.dataset;
 if(!c)return;
 if(c==='toggle')return run('showDog',{k:+k,show:!P.activeDogs.includes(+k)});
 if(c==='rename')return profile(P,+k,true);
 if(c==='help'){
 $('info').innerHTML='<h2>江南田莊 · 遊玩指南</h2><p>點空田播種、點成熟作物收成，到趕集換錢。從鄉里拜訪他人，點成熟作物偷菜。失手就會充公降級，須到官田勞改。</p><p>地主到鄉里抓捕，失敗照扣費。家奴可工作、偷菜、自贖或反抗。反抗值達 100 時，線上同伴只須回答要或不要，離線由系統擲骰。</p>'+(S.demo?'<p>試玩捷徑：選晚來天欲雪，鞭打一次，切換為他發起起義。先在第二個分頁切成不渡，就能收到邀請。小滿是新手，雲舟有成熟玉米。</p>':'')+btn('知道了','close');$('info').showModal();return}
 if(c==='stealMenu')return stealMenu(L[id]);
 if(c==='doSteal'){$('info').close();focus=id;tab='田莊';return run('steal',{target:id,i:+k})}
 if(c==='close')return $('info').close();
 if(c==='reset'){if(confirm('重置所有試玩進度？')){try{localStorage.removeItem('town-v1')}catch{}location.reload()}return}
 if(c==='tab'){tab=id;if(tab==='田莊')focus='';render();$('panel').scrollTop=0;if(innerWidth<=840){if(tab==='田莊')window.scrollTo(0,0);else $('panel').scrollIntoView({block:'start'})};return}
 if(c==='pick'){pick=id;render();return}
 if(c==='rank'){rank=+k;render();return}
 if(c==='visit'){focus=id;tab='田莊';render();return}
 if(c==='yes'||c==='no')return run('answer',{vote:+id,yes:c==='yes'});
 if(c==='capture'||c==='release')return crewDialog(c,id);
 run(c,{target:id,k:c==='plant'?seed:+k})
};
let g=$('map').getContext('2d');g.imageSmoothingEnabled=false;
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function tag(s,x,y,color='#463022'){
 g.font='bold 19px sans-serif';g.textAlign='center';let n=g.measureText(s).width+18;
 R(x-n/2-2,y-23,n+4,33,'#f8d180');R(x-n/2,y-21,n,29,color);g.fillStyle='#fff1c5';g.fillText(s,x,y)
}
let hits=[],cells=[];
function actor(a,x,y,owner,index,t,pose){
 let color=owner?'#127e73':['#486795','#bc6068','#ae7841','#5d836d','#887496'][index%5],selected=P.master?P.id===a.id:pick===a.id;
 g.beginPath();g.ellipse(x,y,30,9,0,0,7);g.fillStyle='#54361c4d';g.fill();if(selected){g.strokeStyle='#ba3225';g.lineWidth=4;g.stroke()}
 g.save();g.translate(x,y+Math.sin(t/350+index)*2);g.scale(2.65,2.65);
 const ink='#2c202a',skin='#ffdbac',gold=owner?'#ffd665':'#ebce9a';
 R(-6,-4,5,4,ink);R(2,-4,5,4,ink);R(-8,-13,16,10,ink);R(-7,-13,14,9,color);R(-8,-6,16,2,gold);R(-9,-12,4,6,color);R(-9,-7,3,2,skin);R(5,-12-pose,5,6,color);R(8,-7-pose,2,2,skin);R(-6,-9,12,2,'#6f3a23');R(-1,-9,3,2,gold);R(-3,-13,2,2,gold);R(-1,-11,2,2,gold);R(1,-13,2,2,gold);
 R(-8,-23,16,11,ink);R(-6,-21,13,8,skin);R(-6,-25,12,6,ink);R(-3,-28,6,4,ink);R(-4,-25,8,1,gold);R(-6,-20,4,3,ink);R(-2,-17,2,2,ink);R(5,-17,1,2,ink);R(1,-14,2,1,'#ad5653');R(-4,-15,2,1,'#ee9990');
 if(owner||index%2){R(-9,-21,3,13,ink);R(-9,-24,4,3,gold);R(-8,-25,2,5,gold);R(-9,-20,1,5,gold)}
 g.restore();tag(a.name.slice(0,5),x,y-86,selected?'#a53825':owner?'#6b4323':'#423328');
 if(!owner)hits.push({x,y,id:a.id})
}
// 32 格像素畫布，成熟時用外形與配色區分作物。
function drawProduce(k,x,y,size){
 g.save();g.translate(x,y);let scale=Math.min(3,size/32);g.scale(scale,scale);
 const dark='#3b4823',light='#a5d545',leaf='#52822b',gold='#ffdb59';
 function dot(x,y,w,h,col){R(x,y,w,h,col)}
 function fruit(x,y,w,h,c){
  dot(x+2,y,w-4,h,'#56351e');dot(x,y+2,w,h-4,'#56351e');
  dot(x+2,y+1,w-4,h-2,c);dot(x+1,y+3,w-2,h-6,c);
  dot(x+3,y+3,2,3,'#fff6bc')
 }
 function leaves(x,y){
  dot(x-6,y-3,6,4,dark);dot(x,y-4,6,4,leaf);dot(x-5,y-3,4,2,light);dot(x+2,y-4,4,2,light);dot(x-1,y-6,2,7,leaf)
 }
 if(k===10||k===11||k===15){
  g.rotate(k===10?.5:k===11?-.4:.9);
  if(k===10)for(let i of [-6,4]){fruit(i-4,-10,9,22,'#4f9b39');dot(i,-6,2,12,'#8acd4c');dot(i,-12,2,3,dark)}
  else{fruit(-7,-7,15,20,k===11?'#803e9f':'#92c68a');dot(-4,-10,9,7,k===11?'#ac57bf':'#b0d9a4');leaves(0,-7)}
 }else if(k===12||k===14){
  let pump=k===12;fruit(-13,pump?-7:-10,26,pump?19:23,pump?'#f29420':'#86bc41');
  for(let i of [-8,-3,3,8]){let offset=i<0?1:-1;let col=pump?'#c55817':'#29753b';dot(i,-4,2,12,col);dot(i+offset,pump?-6:-8,2,4,col);dot(i+offset,8,2,3,col)}
  leaves(0,pump?-6:-9)
 }else if(k===13){
  for(let i of [-9,-1,7]){let d=i===-1?3:0;dot(i,-8+d,7,10,'#9b231c');dot(i+1,-7+d,5,11,'#f34022');dot(i,-1+d,4,8,'#ed3322');dot(i-3,6+d,5,2,'#d62218');dot(i+2,-6+d,1,4,gold);leaves(i+3,-7+d)}
 }else if(k===16){
  for(let [a,b] of [[-7,-5],[6,-5],[0,4]]){fruit(a-6,b-3,12,11,'#ed3343');dot(a-2,b+6,4,3,'#cd192e');leaves(a,b-2);dot(a+2,b,1,2,gold);dot(a,b+3,1,1,gold)}
 }else if(k===17){
  for(let i of [-8,0,8]){dot(i,-9,2,22,leaf);for(let j=0;j<5;j++){let q=i+(j%2?1:-2);dot(q,-11+j*3,4,3,'#d38a1d');dot(q,-11+j*3,3,2,gold)}}
  dot(-10,6,20,3,'#efb338')
 }else if(k===18){
  for(let j=0;j<3;j++){leaves(-6,j*6-5);leaves(6,j*6-5)}leaves(0,11)
 }else if(k===19){
  fruit(-5,-6,10,13,'#ffe4a6');for(let i of [-1,1]){dot(i*3-1,4,3,6,'#ffe4a6');dot(i*5-1,9,2,4,'#ffc974');dot(i*7-1,-1,6,2,'#ffe4a6')}
  leaves(0,-6);dot(-2,-12,5,4,'#dd3019')
 }
 g.restore()
}
function draw(t){
 requestAnimationFrame(draw);if(!S||!yard.naturalWidth)return;
 let m=where(),crew=members(m.id),prison=P.quota>0,f=prison?P.prison:m.field;
 g.drawImage(yard,0,137,1672,195,0,0,960,177);
 R(0,177,960,483,'#e8c68a');
 g.drawImage(yard,0,329,300,440,0,177,119,483);g.drawImage(yard,1585,329,87,440,900,177,60,483);
 for(let j=0;j<660;j++)R(117+(j*233)%781,179+(j*127)%478,3+j%6,3,j%2?'#e2b97c':'#f3d399');
 let n=Math.sqrt(f.length),step=414/n,x0=137,y0=215;cells=[];hits=[];
 if(petImages[0].naturalWidth)g.drawImage(petImages[0],559,72,145,116);
 for(let j=0;j<f.length;j++){
 let a=f[j],x=x0+(j%n)*step,y=y0+Math.floor(j/n)*step,z=step-4;cells.push({x,y,z});
 R(x,y,z,z,'#794627');R(x+3,y+3,z-6,z-7,'#ad6c3c');for(let k=0;k<4;k++)R(x+8,y+10+k*z/4,z-16,3,'#95552f');
 if(!a)continue;
 let cx=x+z/2,cy=y+z/2,ripe=a.end<=S.t;
 if(ripe&&!prison&&a.k>=10)drawProduce(a.k,cx,cy,z);
 else if(ripe&&!prison&&a.k===9)g.drawImage(yard,345,359,75,57,x+3,y+5,z-6,z-10);
 else{
 g.save();g.translate(cx,cy);let scale=Math.min(1.8,z/63);g.scale(scale,scale);
 let col=prison?'#edda81':['#fff6cf','#ff9031','#9bc952','#dcb378','#ffdb4a','#ea5134','#e9bf48','#90be50','#995eac','#fff'][a.k];
 R(-2,-12,4,22,'#355f2b');R(-15,-13,13,8,'#609538');R(1,-17,14,9,'#9cca4e');R(-10,-18,9,6,'#9ecb56');
 if(ripe){R(-13,-6,26,18,'#633823');R(-11,-8,22,18,col);R(-7,6,14,9,col);R(-7,-5,6,4,'#ffffff88')}g.restore()
 }
 if(ripe&&!prison&&m.id!==P.id){
 R(x+2,y+2,26,20,a.n>1?'#456338':'#705645');g.font='bold 14px sans-serif';g.textAlign='center';g.fillStyle='white';g.fillText(a.n>1?'偷':'留',x+15,y+17)
 }
 if(!ripe||z>90){g.font='bold 15px sans-serif';g.textAlign='center';g.fillStyle='#fff5d1';g.fillText(ripe?(prison?G.labor[a.k]:G.crops[a.k])[0]:left(a.end),cx,y+z-5)}
 }
 pets=[];
 if(!prison){
 const active=m.activeDogs.slice().sort((a,b)=>a-b);
 active.forEach((k,i)=>{
 const slot=[4,6,3,7,2,8,1,9,5,0,10][i],phase=t/1500+k*4.1;
 let x=52+slot*85+Math.sin(phase)*8,y=206+Math.sin(phase*1.2)*3;
 let size=[0,60,72,72,70,72,75,77,79,78,83,64][k];
 pets.push({k,x,y});
 g.save();g.translate(x,y);g.beginPath();g.ellipse(0,-4,size*.36,5,0,0,7);g.fillStyle='#6436184a';g.fill();
 if(Math.cos(phase)>0)g.scale(-1,1);
 if(petImages[k].naturalWidth)g.drawImage(petImages[k],-size/2,-size+Math.sin(t/110+k)*1.5,size,size);
 g.restore()
 })
 }
 let ax=700,ay=315,hit,delta=anim?(t-anim.start)/1000:5;
 if(!prison)crew.forEach((p,i)=>{
 let [x,y]=[[625,449],[812,449],[728,605],[610,605],[850,605]][i]||[630,455];
 if(anim?.owner===m.id&&anim.target===p.id&&delta<2){
 let u=Math.min(1,delta*2,(2-delta)*2);ax+=(x-61-ax)*u;ay+=(y-ay)*u;hit={x,y};if(delta>.77&&delta<1.14)y-=Math.sin((delta-.77)*8.48)*25
 }
 actor(p,x,y,false,i,t,0)
 });
 actor(prison?P:m,ax,ay,!prison,0,t,hit&&delta>.45&&delta<1.2?5:0);
 if(hit&&delta>.5&&delta<1.14){
 g.beginPath();g.moveTo(ax+22,ay-30);g.quadraticCurveTo(ax+50,ay-120,hit.x-12,hit.y-38-Math.max(0,.78-delta)*200);g.strokeStyle='#462922';g.lineWidth=4;g.stroke();
 if(delta>.78){g.fillStyle='#ffea5d';g.font='bold 39px serif';g.fillText('✷',hit.x-12,hit.y-27)}
 }

 if(prison)tag('官田 · 尚欠 '+P.quota+' 點',718,440);
 if(!prison&&!crew.length)tag(P.id===m.id?'點擊田格耕作':'點成熟作物偷菜',715,455,'#57703f')
}
$('map').onclick=e=>{
 let b=$('map').getBoundingClientRect(),x=(e.clientX-b.left)*960/b.width,y=(e.clientY-b.top)*660/b.height;
 let dog=pets.find(d=>Math.abs(x-d.x)<41&&y>d.y-76&&y<d.y+4);if(dog)return profile(where(),dog.k);
 let a=hits.find(p=>Math.abs(p.x-x)<54&&y>p.y-110&&y<p.y+12);
 if(a&&where().id===P.id){pick=a.id;tab='田莊';render();return}
 let i=cells.findIndex(p=>x>=p.x&&x<=p.x+p.z&&y>=p.y&&y<=p.y+p.z);if(i<0)return;
 if(P.quota)return run('submit');
 let m=where(),f=m.field[i];if(f?.end>S.t)return msg(G.crops[f.k][0]+' 還需 '+left(f.end));
 if(m.id!==P.id)return stealMenu(m,i);
 run(f?'harvest':'plant',{i,k:seed})
};
let discordClient, config, loginPaused=false, reconnecting=false;
let lastReconnect=-Infinity;

async function login(){
 if(discordClient.guildId!==config.guild)throw Error('請從指定伺服器啟動');
 const {code}=await discordClient.commands.authorize({
   client_id:config.client,response_type:'code',state:crypto.randomUUID(),
   prompt:'none',scope:['identify','guilds.members.read']
 });
 const session=await api({cmd:'login',code});
 if(session.error || !session.key)throw Error(session.error||'登入失敗');
 await discordClient.commands.authenticate({access_token:session.access_token});
 token=session.key;
}

function pauseLogin(){
 loginPaused=true;
 const box=document.createElement('dialog');
 box.innerHTML='<h2>連線已暫停</h2><p>請重新登入，再確認田莊進度。若仍無法登入，請退出活動後重新開啟。</p><button type="button">重新登入</button>';
 box.oncancel=e=>e.preventDefault();
 box.querySelector('button').onclick=e=>{e.stopPropagation();location.reload()};
 document.body.append(box);
 box.showModal();
}

async function reconnect(cmd){
 if(performance.now()-lastReconnect<30000){
   pauseLogin();
   return;
 }
 reconnecting=true;
 lastReconnect=performance.now();
 msg('正在重新連線…');
 try{
   await Promise.race([
     login(),
     new Promise((_,reject)=>setTimeout(()=>reject(Error('登入逾時')),20000))
   ]);
   // Refresh state only. Never replay a purchase, capture or other action.
   const state=await api({cmd:'sync'});
   if(state.error || !state.me || (P && state.me.id!==P.id))throw Error('請重新登入');
   state.msg=cmd==='sync'?'已重新連線':'已重新連線，請再操作一次';
   return state;
 }catch{
   pauseLogin();
 }finally{
   reconnecting=false;
 }
}

async function boot(){
 if(!offline){
   config=await(await fetch('/config')).json();
   if(config.client){
     await new Promise((ok,no)=>{
       const script=document.createElement('script');
       script.src='/sdk.js';script.onload=ok;script.onerror=no;
       document.head.append(script);
     });
     discordClient=new DiscordSDK(config.client);
     await discordClient.ready();
     await login();
   }
 }
 await run();
 requestAnimationFrame(draw);
 setInterval(()=>run(),1000);
}
boot().catch(e=>{
 $('panel').textContent=e.message||'啟動失敗';
 if(discordClient)pauseLogin();
});

