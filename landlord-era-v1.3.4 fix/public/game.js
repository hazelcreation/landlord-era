'use strict';
const Game=(()=>{
const ranks=['無田','貧困農民','自耕農','富農','小地主','大地主'],
crops=[['白蘿蔔',1,5,5,2,6],['胡蘿蔔',1,15,10,3,9],['高麗菜',1,30,20,3,18],['馬鈴薯',2,60,35,4,25],['玉米',2,120,60,4,48],['番茄',3,180,100,5,65],['小麥',3,240,150,5,90],['甘蔗',4,360,250,5,150],['葡萄',4,480,400,6,200],['棉花',5,720,800,8,350],
// 作物索引同時是舊存檔的田格及背包編號，只在尾端新增。
['小黃瓜',1,60,25,4,20],['茄子',1,180,35,5,35],['南瓜',1,480,50,5,70],
['辣椒',2,240,80,6,50],['西瓜',2,480,150,6,95],['冬瓜',2,720,180,6,130],
['草莓',3,360,180,6,100],['水稻',3,720,250,8,130],
['茶葉',4,720,500,8,200],['人參',5,1440,1500,8,600]],
dogs=['無','吉娃娃','臘腸犬','柴犬','米克斯','柯基犬','邊境牧羊犬','台灣犬','德國牧羊犬','羅威納犬','藏獒','馬爾濟斯'],
prices=[0,300,800,1500,3000,5000,10000,20000,40000,80000,150000,500],
fees=[0,1500,8000,35000,120000],needs=[0,30,80,200,500],
labor=[['雜草',1,1],['白蘿蔔',5,4],['馬鈴薯',15,10],['小麥',30,18]],
stage=n=>['忠心耿耿','任勞任怨','心生不滿','暗生反骨','蓄勢待發','揭竿而起'][Math.floor(n/20)],
titles=['初出茅廬','不勞而獲','正義使者','鐵窗淚','監獄是我家','越獄高手','重獲自由','白手起家','昨日地主，今日佃農','翻身做主人','狗比人可靠','富可敵國','王侯將相，寧有種乎','養虎為患','臥薪嘗膽','偷菜成癮','雁過拔毛','來無影去無蹤','愛犬人士','汪汪大隊','百犬莊主'];
const rewards=[50,50,50,50,200,150,300,1500,500,800,300,3000,1500,300,1500,200,500,1000,200,500,2000];
const goals=['首次親自收成','首次成功偷菜','首次成功報官','首次入獄','入獄 10 次','首次越獄成功','首次自贖','升到大地主','大地主入獄','抓捕昔日地主','護院犬抓獲 10 次','持有百萬文','五人起義成功','遭遇成功起義','起義後抓捕原地主','成功偷菜 30 次','成功偷菜 100 次','成功偷菜 200 次','擁有 3 種犬','擁有 5 種犬','集齊 11 種犬'];
const rates=[0,5,10,15,20,25,30,35,40,45,50,8];
const levelAwards=[null,null,21,22,23,7];
const reportSteps=[5,10,20,30];
titles.push('自立門戶','良田千頃','初掌田莊','鄉里巡守','明察秋毫','鐵面無私','鄉里青天');
rewards.push(500,1000,1500,150,300,600,1000);
goals.push('升到自耕農','升到富農','升到小地主',...reportSteps.map(n=>'累計成功報官 '+n+' 次'));
const seedAwards={21:3,22:5,23:7,7:9};
function seedLabel(i){
 const k=seedAwards[i];
 return k===undefined?'':' ＋ '+crops[k][0]+'種子 × 10'
}
function prepareSeeds(p,t){
 if(p.supply134!==undefined)return;
 p.supply134=true;
 p.seeds=crops.map(()=>0);
 p.seeds[0]=p.freeSeeds||0;
 delete p.freeSeeds;
 const level=p.lv||1;
 crops.forEach((crop,k)=>{if(crop[1]===level)p.seeds[k]+=5});
 p.coins+=500;
 note(p,'舊玩家補給 ＋500 文 · Lv.'+level+' 各種作物種子 × 5',t)
}
function skill(p){
 const n=p.stats[1],limits=[0,10,30,100,200],i=limits.filter(x=>x<=n).length-1;
 return {lv:i+1,name:['初出茅廬','妙手小賊','飛天大盜','盜中高手','江湖神偷'][i],seconds:20-i*4,next:limits[i+1]}
}
function updateDogs(p){
 p.dogNames??={};p.activeDogs??=p.dog?[p.dog]:[];
 p.dog=p.activeDogs.reduce((a,b)=>rates[a]>=rates[b]?a:b,0)
}
function bonus(p,t){
 reportSteps.forEach((n,i)=>{if(p.stats[2]>=n)award(p,24+i)});
 const dogsOwned=p.owned.filter(Boolean).length;
 [30,100,200].forEach((x,i)=>{if(p.stats[1]>=x)award(p,15+i)});
 [3,5,11].forEach((x,i)=>{if(dogsOwned>=x)award(p,18+i)});
 p.paid??=[];
 let fresh=p.awards.filter(i=>!p.paid.includes(i)&&rewards[i]);
 if(!fresh.length)return;
 let amount=fresh.reduce((n,i)=>n+rewards[i],0);
 for(const i of fresh){
  const k=seedAwards[i];
  if(k!==undefined)p.seeds[k]+=10;
 }
 p.coins+=amount;p.paid.push(...fresh);
 note(p,'成就獎勵 ＋'+amount+' 文 · '+fresh.map(i=>titles[i]+seedLabel(i)).join('、'),t)
}
function world(demo=false){return {demo,P:{},events:[],votes:{},land:16,seq:0}}
function player(w,id,name,t,lv=1){
 let p=w.P[id]={id,name,lv,coins:lv===1?200:12680,energy:100,regen:t,protect:t+4*3600000,seen:0,bag:crops.map(()=>0),supply134:false,seeds:crops.map((_,i)=>i===0?8:0),field:Array((lv+1)**2).fill(null),count:0,master:null,anger:0,history:[],wins:[],quota:0,prison:[],wanted:0,cd:{},stats:[0,0,0,0,0],awards:[],dog:0,owned:[0],crimes:[],reports:[],notes:[]};
 return p
}
function demo(t){
 let w=world(true),a=player(w,'a','月下聽風',t,5);a.dog=3;a.owned.push(3);a.field.fill(0);a.field=a.field.map(()=>({k:9,n:8,end:t}));
 ;['一劍霜寒','江南煙雨','晚來天欲雪','清風徐來','不渡','小滿','雲舟'].forEach((name,i)=>{
 let p=player(w,'bcdefgh'[i],name,t,i===6?2:1);p.protect=0;
 if(i<5){bind(w,p,a,t);p.anger=[35,62,75,85,20][i];p.coins=650;p.price=3000}else if(i===6)p.field=p.field.map(()=>({k:4,n:4,end:t}))
 });return w
}
function award(p,i){if(!p.awards.includes(i))p.awards.push(i)}
function note(p,s,t){p.notes=[{s,t},...p.notes].slice(0,18)}
function event(w,s,t,fx){w.events=[{s,t,fx,id:++w.seq},...w.events].slice(0,24)}
const all=w=>Object.values(w.P),crew=(w,p)=>all(w).filter(a=>a.master===p.id),online=(p,t)=>t-p.seen<8500,minute=w=>w.demo?1000:60000;
function take(w,p){w.land+=p.field.length;p.lv=0;p.field=[];p.count=0;p.theft=null}
function farm(p){p.lv=1;p.field=[null,null,null,null];p.count=0;p.seeds[0]=Math.max(p.seeds[0],4)}
function bind(w,p,a,t){
 p.price=p.lv===1?1500:3000;take(w,p);p.master=a.id;p.history.push(a.id);p.anger=10;p.decay=t;p.until=t+72*3600000;p.rest=p.boost=0;p.cd.whip=0
}
function release(w,p,t){
 p.master=null;p.protect=t+43200000;p.boost=p.rest=0;p.anger=0;p.theft=null;if(!p.quota)farm(p)
}
function jail(w,p,t,extra=0){
 if(p.lv===5)award(p,8);
 delete w.votes[p.id];for(let a of crew(w,p))release(w,a,t)
 p.crimes=p.crimes.filter(x=>x>t-86400000);p.crimes.push(t);p.stats[3]++;award(p,3);if(p.stats[3]>=10)award(p,4)
 take(w,p);p.quota=(p.wanted>t?p.debt+30:Math.min(60,20*p.crimes.length))+extra;p.wanted=0;p.prison=[null,null,null,null];p.rest=p.boost=0;
 event(w,p.name+'被押入大牢，須繳交 '+p.quota+' 點收成。',t)
}
function settle(w,m,t,random){
 let v=w.votes[m.id];if(!v)return;
 let active=crew(w,m).filter(p=>!p.quota&&Object.hasOwn(v.answers,p.id));
 if(!active.some(a=>a.id===v.leader)){delete w.votes[m.id];return}
 if(t<v.end&&active.some(p=>v.answers[p.id]===null))return;
 delete w.votes[m.id];let group=active.filter(p=>v.answers[p.id]===true),n=group.length,chance=20+15*(n-1),roll=Math.floor(random()*100)+1,ok=roll<=chance,amount=Math.floor(m.coins*.2/n);
 if(ok){m.coins-=amount*n;award(m,13)}
 for(let a of group){
 if(ok){release(w,a,t);a.coins+=amount;a.wins.push(m.id);if(n===5)award(a,12)}
 else{a.anger=0;a.cd.rebel=t+(w.demo?30000:3600000)}
 }
 let s='起義'+(ok?'成功，每人分得 '+amount+' 文':'失敗，反抗值歸零')+'。勝率 '+chance+'%，擲出 '+roll+'。參與者 '+group.map(a=>a.name).join('、');
 for(let p of [m,...active])note(p,s,t)
}
function tick(w,t=Date.now(),random=Math.random){
 for(let p of all(w)){
  // 在偷竊結算前補齊所有玩家的舊背包，包括尚未上線的人。
  while(p.bag.length<crops.length)p.bag.push(0);
  prepareSeeds(p,t);
  updateDogs(p)
 }
 for(let p of all(w)){
 let n=Math.floor((t-p.regen)/(w.demo?5000:300000));if(n>0){p.energy=Math.min(100,p.energy+n);p.regen+=n*(w.demo?5000:300000)}
 if(p.master){
 if(t>=p.until){release(w,p,t);note(p,'役期結束，恢復自由。',t)}
 else{let d=Math.floor((t-p.decay)/3600000);if(d>0){p.anger=Math.max(0,p.anger-5*d);p.decay+=d*3600000}}
 }
 if(p.coins>=1000000)award(p,11);
 if(p.theft&&p.theft.end<=t){
 let {target,index}=p.theft,a=w.P[target],f=a?.field[index];p.theft=null;
 if(!f||f.n<2||f.end>t){note(p,'作物已被收走。',t);continue}
 let r=rates[a.dog]/100*(p.master===a.id&&p.anger>=40?(p.anger>=60?.5:.8):1)
 if(random()<r){a.stats[4]++;if(a.stats[4]>=10)award(a,10);event(w,(a.dogNames[a.dog]||dogs[a.dog])+'逮到偷菜的'+p.name,t);jail(w,p,t)}
 else{let n=Math.min(f.n-1,1+Math.floor(random()*2));f.n-=n;p.bag[f.k]+=n;p.stats[1]++;award(p,1);note(p,'偷得 '+crops[f.k][0]+' × '+n,t);note(a,p.name+'偷走了 '+n+' 份'+crops[f.k][0],t)}
 }
 }
 for(let id in w.votes)settle(w,w.P[id],t,random);for(let p of all(w))bonus(p,t)
}
function check(ok,s='目前無法進行這項操作'){if(!ok)throw Error(s)}
function act(w,id,b,t=Date.now(),random=Math.random){
 let result=action(w,id,b,t,random);
 if(b.cmd!=='sync')for(let q of all(w))bonus(q,t);
 return result
}
function action(w,id,b,t,random){
 tick(w,t,random);let p=w.P[id],a=w.P[b.target],k=b.k,i=b.i,h=minute(w),cmd=b.cmd,m=w.P[p.master],v=w.votes[p.master],cd=p.cd;
 check(p);p.seen=t;
 if(cmd==='sync')return;
 let is=(...s)=>s.includes(cmd);
 if(is('opt'))throw Error('抓捕規則已更新，請重新開啟遊戲')
 if(p.quota){
 if(cmd==='labor'){check(Number.isInteger(k)&&labor[k]);for(let j=0;j<4;j++)if(!p.prison[j])p.prison[j]={k,end:t+labor[k][1]*h};return}
 if(cmd==='submit'){let sum=0;p.prison=p.prison.map(f=>{if(f&&f.end<=t){sum+=labor[f.k][2];return null}return f});check(sum,'尚無可繳交的收成');p.quota=Math.max(0,p.quota-sum);if(p.quota)return}
 else if(cmd==='escape'){check(p.energy>=20&&!(cd.escape>t));cd.escape=t+15*h;p.energy-=20;if(random()>=.25){p.quota+=15;return '越獄失敗，追加 15 點'}p.wanted=t+120*h;p.debt=p.quota;p.quota=0;award(p,5)}
 else throw Error('服刑中，請先完成勞改');
 p.prison=[];if(!m){farm(p);p.protect=Math.max(p.protect,t+21600000)}event(w,p.name+(p.wanted>t?'越獄，現正遭通緝！':m?'出獄，返回原田莊。':'出獄，獲發四格田。'),t);return
 }
 if(cmd==='answer'){
 check(v&&v.id===b.vote&&v.answers[id]===null&&typeof b.yes==='boolean','邀請已結束或已回覆');v.answers[id]=b.yes;settle(w,m,t,random);return
 }
 check(!p.theft,'正在偷菜，請稍候')
 if(cmd==='rebel'){
 check(m&&!v&&p.anger>=100&&!(cd.rebel>t));
 v=w.votes[m.id]={id:++w.seq,leader:id,end:t+30000,answers:{},offline:{}};
 for(let q of crew(w,m).filter(q=>!q.quota&&!(q.cd.rebel>t))){
 v.offline[q.id]=!online(q,t);v.answers[q.id]=q===p?true:online(q,t)?null:random()<[.1,.3,.5,.7,.9,1][Math.floor(q.anger/20)]
 }
 settle(w,m,t,random);return '密信已送出'
 }
 if(cmd==='sell'){let total=p.bag.reduce((s,n,j)=>s+n*crops[j][5],0);check(total,'背包空空');p.coins+=total;p.bag.fill(0);return '售得 '+total+' 文'}
 if(cmd==='renameDog'){
 check(Number.isInteger(k)&&k>0&&p.owned.includes(k),'只能替自己的狗狗取名');
 check(typeof b.nick==='string');let nick=b.nick.normalize('NFC').trim();
 check([...nick].length<=12&&!/[\p{Cc}\p{Cf}<>]/u.test(nick),'名字最多 12 字，不可使用控制符號或角括號');
 if(nick)p.dogNames[k]=nick;else delete p.dogNames[k];
 return nick?'已替'+dogs[k]+'取名為「'+nick+'」':'已恢復犬種名稱'
 }
 if(cmd==='showDog'){
 check(Number.isInteger(k)&&k>0&&p.owned.includes(k)&&typeof b.show==='boolean');
 p.activeDogs=p.activeDogs.filter(i=>i!==k);if(b.show)p.activeDogs.push(k);
 updateDogs(p);return
 }
 if(cmd==='dog'){check(Number.isInteger(k)&&prices[k]!==undefined);if(!p.owned.includes(k)){check(p.coins>=prices[k],'銅錢不足');p.coins-=prices[k];p.owned.push(k)}if(!k)p.activeDogs=[];else if(!p.activeDogs.includes(k))p.activeDogs.push(k);updateDogs(p);return}
 if(cmd==='report'){
 check(a&&p!==a&&(a.theft||a.wanted>t),'已無可舉報的對象');let reward=a.wanted>t?500:a.crimes.some(x=>x>t-86400000)?200:100;
 let day=Math.floor((t+28800000)/86400000);if(p.day!==day){p.day=day;p.daily=0}if(p.daily++>=5)reward=Math.floor(reward*.2);
 p.coins+=reward;p.stats[2]++;award(p,2);jail(w,a,t);return '報官成功，賞金 '+reward+' 文'
 }
 if(cmd==='steal'){
 let f=a?.field[i];check(Number.isInteger(i)&&a!==p&&f&&f.n>1&&f.end<=t,'此格無可偷取的作物');
 check(!(cd.steal>t||cd['farm'+a.id]>t),'偷菜冷卻中');let cost=m===a?8:10;check(p.energy>=cost,'體力不足');p.energy-=cost;p.protect=0;cd.steal=t+Math.max(25000,3*h);cd['farm'+a.id]=t+30*h;p.theft={target:a.id,index:i,duration:skill(p).seconds*1000,end:t+skill(p).seconds*1000};return
 }
 if(m){
 if(cmd==='redeem'){check(p.coins>=p.price,'銅錢不足');p.coins-=p.price;m.coins+=p.price;release(w,p,t);award(p,6);return '自贖成功'}
 check(cmd==='work'&&p.energy>=5&&!(p.rest>t)&&!(cd.work>t),'體力不足或工作冷卻中');
 cd.work=t+(w.demo?1200:60000);p.energy-=5;p.coins+=p.price===1500?30:50;let gain=p.boost>t?13:p.anger<20?11:10;m.coins+=gain;
 let f=m.field.find(f=>f&&f.end>t);if(f)f.end=Math.max(t,f.end-h*gain/10);return '工作完成，工錢已入帳'
 }
 if(is('whip','rest','gift','release')){
 check(a&&a.master===id&&!a.quota);if(cmd==='release'){release(w,a,t);return}
 if(cmd==='whip'){check(p.lv===5&&!(a.cd.whip>t||a.rest>t),'此人正在休息或鞭策冷卻中');a.cd.whip=t+(w.demo?8000:3600000);a.anger=Math.min(100,a.anger+25);a.boost=t+20*h;event(w,p.name+'鞭策了'+a.name,t,{owner:id,target:a.id});return}
 if(cmd==='gift'){check(p.coins>=100,'銅錢不足');p.coins-=100;a.coins+=100;a.anger=Math.max(0,a.anger-20);return}
 check(!(a.cd.rest>t));a.cd.rest=t+120*h;a.rest=t+10*h;a.boost=0;a.energy=Math.min(100,a.energy+20);a.anger=Math.max(0,a.anger-10);return
 }
 if(cmd==='capture'){
 check(a&&p.lv>=4&&crew(w,p).length<(p.lv===4?2:5)&&a.lv>=1&&a.lv<=2&&!(a.protect>t||a.wanted>t||cd.capture>t),'保護中、名額已滿或不符合抓捕條件');
 let cost=a.lv===1?1000:3000;check(b.expected===undefined||b.expected===cost,'抓捕費用已變動，請重新確認');check(p.coins>=cost,'銅錢不足');p.coins-=cost;cd.capture=t+60*h;
 if(random()<(a.lv===1?.6:.45)-(online(a,t)?.15:0)){if(p.history.includes(a.id))award(p,9);if(p.wins.includes(a.id))award(p,14);bind(w,a,p,t);event(w,a.name+'成為'+p.name+'的家奴，田地充公。',t);return '抓捕成功'}
 a.protect=t+120*h;return '抓捕失敗，費用已扣除'
 }
 if(cmd==='upgrade'){check(p.lv<5&&p.coins>=fees[p.lv]&&p.count>=needs[p.lv],'尚未滿足升級條件');p.coins-=fees[p.lv];p.count=0;p.lv++;while(p.field.length<(p.lv+1)**2)p.field.push(null);award(p,levelAwards[p.lv]);return}
 check(is('plant','harvest'));let n=0;
 for(let j=0;j<p.field.length;j++){
 if(i!=null&&i!==j)continue;
 let f=p.field[j];
 if(cmd==='plant'){let c=crops[k];check(Number.isInteger(k)&&c&&c[1]<=p.lv);if(f)continue;
 if(p.seeds[k]>0)p.seeds[k]--;else if(p.coins>=c[3])p.coins-=c[3];else if(!k&&p.coins<5&&!p.bag.some(Boolean)&&!p.field.some(Boolean)){}else continue;
 p.field[j]={k,end:t+(w.demo?Math.min(30,c[2])*1000:c[2]*h),n:c[4]};n++
 }else if(f&&f.end<=t){p.bag[f.k]+=f.n;p.field[j]=null;p.count++;p.stats[0]++;award(p,0);n++}
 }
 check(n,'沒有可操作的田格或銅錢不足');return '完成 '+n+' 格'
}
function view(w,id,t=Date.now()){
 let me=w.P[id],v=w.votes[me.master];
 return {t,me,land:w.land,events:w.events,demo:w.demo,vote:v&&Object.hasOwn(v.answers,id)?v:null,
 list:all(w).map(p=>({id:p.id,name:p.name,lv:p.lv,field:p.field,master:p.master,jailed:!!p.quota,wanted:p.wanted,online:online(p,t),dog:p.dog,activeDogs:p.activeDogs||[],dogNames:Object.fromEntries((p.activeDogs||[]).map(k=>[k,p.dogNames[k]||''])),stats:p.stats,coins:p.coins,count:p.count,protect:p.protect,theft:p.theft,
 ...(p.master===id?{stage:stage(p.anger),rest:p.rest,boost:p.boost,whip:p.cd.whip,energy:p.energy}:{} )}))}
}
return {world,player,demo,tick,act,view,ranks,crops,dogs,prices,fees,needs,labor,stage,titles,rewards,goals,rates,skill,seedLabel,levelAwards}
})();
if(typeof module!=='undefined')module.exports=Game;

