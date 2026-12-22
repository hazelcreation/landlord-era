const $=id=>document.getElementById(id),G=Game,esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const cash=n=>n.toLocaleString()+' 文',btn=(s,cmd='',target='',k='',cl='',dis=false)=>`<button class="${cl}" data-act="${cmd}" data-id="${target}" data-k="${k}" ${dis?'disabled':''}>${s}</button>`,
row=(s,a='')=>'<div class="row"><span>'+s+'</span>'+a+'</div>',bar=(x,max)=>'<progress value="'+x+'" max="'+max+'"></progress>';
let S,P,L={},tab='田莊',focus='',pick='d',seed=0,rank=0,token='',who='a',waiting=false,noticeId,offline=location.protocol==='file:'||window.LOCAL,world,anim,dialogVote,fxId=0;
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
 if(waiting){if(cmd!=='sync')setTimeout(()=>run(cmd,extra),160);return}
 waiting=true;
 try{
 let r=await api({cmd,...extra});if(r.error)throw Error(r.error);
 let old=P,previous=old?.theft;S=r;P=S.me;L=Object.fromEntries(S.list.map(a=>[a.id,a]));
 if(old&&old.id===P.id&&(old.lv!==P.lv||old.master!==P.master||!!old.quota!==!!P.quota)){focus='';tab='田莊';seed=0}
 if(P.quota)focus='';
 if(old?.id===P.id&&previous&&!P.theft)msg(P.quota?'偷菜被抓！已送往官田勞改。':P.notes[0]?.s||'偷菜已結束');
 if(r.msg)msg(r.msg);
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
 let risk=a.dog*5*(own&&P.anger>=40?(P.anger>=60?.5:.8):1);
 $('info').innerHTML='<h2>偷取'+name(a.id)+'的'+G.crops[f.k][0]+'？</h2><p>第 '+(i+1)+' 格 · 可偷 1'+(f.n>2?'～2':'')+' 份 · 消耗 '+cost+' 體力</p><p>護院犬抓獲率 '+risk+'%。20 秒內其他人也能報官。</p><p class="red">偷菜會解除保護。被抓將入獄，田地充公。</p>'+row(btn('算了','close'),btn('確認偷菜','doSteal',a.id,i,'hot'));
 $('info').showModal()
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
 tools='<select id="seed">'+G.crops.map(([s,l,d,c],k)=>l<=P.lv?'<option value="'+k+'" '+(seed===k?'selected':'')+'>'+s+' · '+c+'文 · '+(S.demo?Math.min(30,d)+'秒':d+'分')+'</option>':'').join('')+'</select>'+btn('播滿空田','plant','','','yes')+btn('全部收成','harvest')+btn('賣出背包','sell');
 }else tools='拜訪 '+name(m.id)+' '+stealButton(m)+btn('返回','tab','田莊');
 if(P.theft) tools='<b class="red">正在偷 '+name(P.theft.target)+' 的作物 · '+left(P.theft.end)+'</b>'+bar(Math.max(0,20000-P.theft.end+S.t),20000);
 else if(P.notes[0]?.s.startsWith('偷得')&&S.t-P.notes[0].t<15000)tools+='<b class="red">'+esc(P.notes[0].s)+'，已放入背包</b>'+btn('查看背包','tab','趕集');
 set('fieldtools',tools);
 if(tab==='田莊'){
 if(P.quota){
 head='<h2>官田 · 勞改</h2>';html='<p>尚欠 <b class="red">'+P.quota+' 點</b> 收成</p>'+G.labor.map(([s,d,n],k)=>btn(s+' · '+d+(S.demo?'秒':'分')+' / '+n+'點','labor','',k)).join('')+'<p>'+btn('繳交成熟收成','submit','','','yes')+btn('越獄 25%','escape','','','hot')+'</p><small>越獄消耗 20 體力，失敗追加 15 點。'+(P.master?'出獄返回原地主身邊。':'出獄後回到 Lv.1。')+'</small>';
 }else if(!own){
 head='<h2>'+name(m.id)+'的田莊</h2>';html='<p>'+role(m)+' · '+m.field.length+' 格田</p><p>護院犬　'+G.dogs[m.dog]+' · 抓獲 '+(m.dog*5*(P.master===m.id&&P.anger>=40?(P.anger>=60?.5:.8):1))+'%</p><small>偷菜需 20 秒，期間任何在線玩家都能報官。偷菜會解除保護。</small>';
 if(P.master===m.id){
 html+='<article>'+row('反抗值 '+P.anger+' / 100','<b class="red">'+G.stage(P.anger)+'</b>')+bar(P.anger,100)+row('自贖 '+cash(P.price),left(P.until)+'後期滿')+bar(P.coins,P.price)+btn('工作賺錢','work')+' '+btn('自贖','redeem','','','yes',P.coins<P.price)+' '+btn('賣出贓物','sell')+'</article><div class="secret"><h3>密謀起義</h3>';
 if(v){
 let n=Object.values(v.answers).filter(x=>x===true).length;
 html+='<p>'+name(v.leader)+' 發起 · '+left(v.end)+'</p>'+Object.entries(v.answers).map(([id,x])=>row(name(id)+(v.offline[id]?'（離線）':''),x===null?'等待回應':x?'同意':'拒絕')).join('')+'<p>'+n+' 人參與，勝率 '+(5+15*n)+'%</p>全員回覆或倒數結束即自動結算。'
 }else html+='<p>反抗值滿 100 可召集同府家奴。</p>'+btn(P.cd.rebel>S.t?'冷卻 '+left(P.cd.rebel):'發起起義','rebel','','','hot full',P.anger<100||P.cd.rebel>S.t);
 html+='</div>'
 }
 }else{
 head='<h2>我的田莊</h2><div class="row" style="color:#446139;font-weight:bold;margin-top:5px"><span>護院犬 · '+G.dogs[P.dog]+'</span><span>抓獲率 '+P.dog*5+'%</span></div>';html='<article>'+row('親收 '+P.count+' 格',P.field.length+' 格農地')+(P.lv<5?bar(P.count,G.needs[P.lv])+btn('升至'+G.ranks[P.lv+1]+' · '+cash(G.fees[P.lv])+' / '+G.needs[P.lv]+'格','upgrade','','','full'):'')+'</article>';
 if(P.lv>=4){
 let crew=S.list.filter(a=>a.master===P.id);if(!crew.some(a=>a.id===pick))pick=crew[0]?.id;
 html+='<h3>莊園管事　'+crew.length+' / '+(P.lv===5?5:2)+'</h3>'+crew.map(a=>btn(row(name(a.id),a.jailed?'服刑中':a.stage),'pick',a.id,'','full '+(pick===a.id?'on':''))).join('');
 let a=L[pick];if(a&&!a.jailed)html+='<article>'+row('<b>'+name(pick)+'</b>','體力 '+a.energy)+(a.boost>S.t?'效率 +30%　':'')+(a.rest>S.t?'休息中':'')+(P.lv===5?btn(a.whip>S.t?'冷卻 '+left(a.whip):'鞭打 · '+name(pick),'whip',pick,'','full hot',a.whip>S.t||a.rest>S.t):'')+row(btn('賞百文','gift',pick)+btn('休息','rest',pick)+btn('釋放','release',pick))+'</article>'
 }else html+='<p>Lv.3 起免遭抓捕，Lv.4 可管理家奴，Lv.5 解鎖棉花與鞭策。</p>';
 html+='<p class="dim">白蘿蔔贈種 '+P.freeSeeds+' 顆</p>'+btn(P.opt?'退出抓捕玩法':'參與抓捕玩法','opt')
 }
 if(P.protect>S.t&&!P.master&&!P.quota)html+='<p class="dim">抓捕保護剩餘 '+left(P.protect)+'</p>';
 if(P.theft)html+='<p class="red">偷菜倒數 '+left(P.theft.end)+'</p>';
 if(P.wanted>S.t)html+='<p class="red">通緝剩餘 '+left(P.wanted)+'</p>';
 }else if(tab==='鄉里'){
 html=S.list.filter(a=>a.id!==P.id).map(a=>'<article>'+row('<b>'+name(a.id)+'</b>',(a.online?'● 在線':'○ 離線')+' · '+role(a))+(a.field.length?btn('拜訪','visit',a.id)+' '+stealButton(a):'')+(P.lv>=4&&a.lv>0&&a.lv<=2&&a.opt&&P.opt?btn(a.protect>S.t?'保護中':'抓捕 '+(a.lv===1?1000:3000)+' 文','capture',a.id,'','hot',a.protect>S.t):'')+(a.theft||a.wanted>S.t?btn('報官','report',a.id):'')+'</article>').join('')||'尚無其他鄉民'
 }else if(tab==='趕集'){
 let sum=0;html='<p>種子於播種時自動購買。</p>'+G.crops.map(([s,l,d,c,n,price],k)=>{sum+=P.bag[k]*price;return '<article>'+row('<b>'+s+' × '+P.bag[k]+'</b>','每份 '+price+' 文')+'<small>Lv.'+l+' · 種子 '+c+' 文 · 每格 '+n+' 份</small></article>'}).join('')+btn('全部售出 · '+cash(sum),'sell','','','yes full',!sum)
 }else if(tab==='護院犬'){
 html='<p>每座田莊限一隻，永久持有。被抓獲的小偷會入獄。</p>'+G.dogs.map((s,k)=>'<article>'+row(s+' '+5*k+'%',btn(P.dog===k?'已配置':P.owned.includes(k)?'配置':cash(G.prices[k]),'dog','',k,'',P.dog===k))+'</article>').join('')
 }else if(tab==='天下榜'){
 let score=a=>[a.coins,a.lv,...a.stats][rank];html=['富豪','地主','農業','神偷','正義','犯罪'].map((s,i)=>btn(s,'rank','',i,rank===i?'on':'')).join('')+S.list.slice().sort((a,b)=>score(b)-score(a)||(rank===1?b.count-a.count:0)).map((a,i)=>'<article>'+row((i+1)+'　'+name(a.id),rank===1?'Lv.'+a.lv+' / '+a.count+' 格':score(a).toLocaleString())+'</article>').join('')
 }else if(tab==='成就')html=G.titles.map((s,i)=>'<article class="'+(P.awards.includes(i)?'red':'dim')+'">'+(P.awards.includes(i)?'◆ ':'◇ ')+s+'</article>').join('');
 else html=[...P.notes,...S.events].sort((a,b)=>b.t-a.t).map(e=>'<article><small>'+new Date(e.t).toLocaleTimeString()+'</small> '+esc(e.s)+'</article>').join('');
 set('panel',head+html);
 let alerts=S.list.filter(a=>!P.quota&&a.id!==P.id&&(a.theft||a.wanted>S.t)).map(a=>row(name(a.id)+(a.theft?' 正在偷菜 '+left(a.theft.end):' 正遭通緝'),btn('報官','report',a.id,'','hot'))).join('');
 let latest=[...P.notes,...S.events].sort((a,b)=>b.t-a.t)[0];
 set('log',alerts+'<b class="red">田莊紀事　</b>'+esc(latest?.s||'春風入戶，正是耕種好時節。'))
}
$('ask').oncancel=e=>e.preventDefault();
document.onchange=e=>{if(e.target.id==='who'){who=e.target.value;tab='田莊';focus='';seed=0;run()}if(e.target.id==='seed')seed=+e.target.value};
document.onclick=e=>{
 let b=e.target.closest('button');if(!b)return;
 let {act:c,id,k}=b.dataset;
 if(c==='help'){
 $('info').innerHTML='<h2>江南田莊 · 遊玩指南</h2><p>點空田播種、點成熟作物收成，到趕集換錢。從鄉里拜訪他人，點成熟作物偷菜。失手就會充公降級，須到官田勞改。</p><p>地主到鄉里抓捕，失敗照扣費。家奴可工作、偷菜、自贖或反抗。反抗值達 100 時，線上同伴只須回答要或不要，離線由系統擲骰。</p>'+(S.demo?'<p>試玩捷徑：選晚來天欲雪，鞭打一次，切換為他發起起義。先在第二個分頁切成不渡，就能收到邀請。小滿是新手，雲舟有成熟玉米。</p>':'')+btn('知道了','close');$('info').showModal();return}
 if(c==='stealMenu')return stealMenu(L[id]);
 if(c==='doSteal'){$('info').close();focus=id;tab='田莊';return run('steal',{target:id,i:+k})}
 if(c==='close')return $('info').close();
 if(c==='reset'){if(confirm('重置所有試玩進度？')){try{localStorage.removeItem('town-v1')}catch{}location.reload()}return}
 if(c==='tab'){tab=id;if(tab==='田莊')focus='';render();return}
 if(c==='pick'){pick=id;render();return}
 if(c==='rank'){rank=+k;render();return}
 if(c==='visit'){focus=id;tab='田莊';render();return}
 if(c==='yes'||c==='no')return run('answer',{vote:+id,yes:c==='yes'});
 if(c==='capture'&&!confirm('確認抓捕？失敗仍會扣款。'))return;
 if(c==='release'&&!confirm('確定讓這位家奴恢復自由？'))return;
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
function draw(t){
 requestAnimationFrame(draw);if(!S||!yard.naturalWidth)return;
 let m=where(),crew=members(m.id),prison=P.quota>0,f=prison?P.prison:m.field;
 g.drawImage(yard,0,137,1672,195,0,0,960,177);
 R(0,177,960,483,'#e8c68a');
 g.drawImage(yard,0,329,300,440,0,177,119,483);g.drawImage(yard,1585,329,87,440,900,177,60,483);
 for(let j=0;j<660;j++)R(117+(j*233)%781,179+(j*127)%478,3+j%6,3,j%2?'#e2b97c':'#f3d399');
 let n=Math.sqrt(f.length),step=414/n,x0=137,y0=215;cells=[];hits=[];
 for(let j=0;j<f.length;j++){
 let a=f[j],x=x0+(j%n)*step,y=y0+Math.floor(j/n)*step,z=step-4;cells.push({x,y,z});
 R(x,y,z,z,'#794627');R(x+3,y+3,z-6,z-7,'#ad6c3c');for(let k=0;k<4;k++)R(x+8,y+10+k*z/4,z-16,3,'#95552f');
 if(!a)continue;
 let cx=x+z/2,cy=y+z/2,ripe=a.end<=S.t;
 if(ripe&&!prison&&a.k===9)g.drawImage(yard,345,359,75,57,x+3,y+5,z-6,z-10);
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
 let a=hits.find(p=>Math.abs(p.x-x)<54&&y>p.y-110&&y<p.y+12);
 if(a&&where().id===P.id){pick=a.id;tab='田莊';render();return}
 let i=cells.findIndex(p=>x>=p.x&&x<=p.x+p.z&&y>=p.y&&y<=p.y+p.z);if(i<0)return;
 if(P.quota)return run('submit');
 let m=where(),f=m.field[i];if(f?.end>S.t)return msg('還需 '+left(f.end));
 if(m.id!==P.id)return stealMenu(m,i);
 run(f?'harvest':'plant',{i,k:seed})
};
async function boot(){
 if(!offline){
 let cfg=await(await fetch('/config')).json();
 if(cfg.client){
 await new Promise((ok,no)=>{let s=document.createElement('script');s.src='/sdk.js';s.onload=ok;s.onerror=no;document.head.append(s)});
 let sdk=new DiscordSDK(cfg.client);await sdk.ready();if(sdk.guildId!==cfg.guild)throw Error('請從指定伺服器啟動');
 let {code}=await sdk.commands.authorize({client_id:cfg.client,response_type:'code',state:crypto.randomUUID(),prompt:'none',scope:['identify','guilds.members.read']});
 let r=await api({cmd:'login',code});if(r.error)throw Error(r.error);token=r.key;await sdk.commands.authenticate({access_token:r.access_token})
 }
 }
 await run();requestAnimationFrame(draw);setInterval(()=>run(),1000)
}
boot().catch(e=>$('panel').textContent=e.message||'啟動失敗');
