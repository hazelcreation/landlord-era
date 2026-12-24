const G=require('./public/game.js'),assert=require('node:assert/strict');
const t=Date.now();let w=G.demo(t),p=w.P;
const call=(id,cmd,extra={},d=0,r=0)=>G.act(w,id,{cmd,...extra},t+d,()=>r);
call('a','whip',{target:'d'});assert.equal(p.d.anger,100);call('f','sync');call('d','rebel');
assert.equal(G.view(w,'a').vote,null);assert.equal(G.view(w,'a').list[3].anger,undefined);
assert.equal(w.votes.a.answers.f,null);assert.equal(w.votes.a.answers.b,true);
let vote=w.votes.a.id;
call('f','answer',{yes:true,vote});assert.equal(p.a.coins,10445);assert.equal(p.f.lv,1);assert.equal(p.f.coins,2657);assert.throws(()=>call('f','answer',{yes:true,vote}));
w=G.demo(t);p=w.P;call('a','whip',{target:'d'});call('b','sync');call('d','rebel');G.tick(w,t+30000,()=>.95);
assert.equal(p.b.anger,35);assert.equal(p.d.anger,0);assert.equal(w.votes.a,undefined);
w=G.demo(t);p=w.P;call('d','steal',{target:'a',i:0});call('g','report',{target:'d'});assert.equal(p.d.quota,20);call('d','labor',{k:2});call('d','submit',{},16000);assert.equal(p.d.master,'a');assert.equal(p.d.lv,0);
call('a','steal',{target:'h',i:0},17000);call('g','report',{target:'a'},18000);assert.equal(p.a.lv,0);assert.equal(p.d.master,null);assert.equal(p.f.lv,1);assert.equal(w.land,72);call('a','escape',{},19000);assert.equal(p.a.lv,1);assert(p.a.wanted>t);
w=G.demo(t);p=w.P;call('a','harvest');call('a','sell');assert.equal(p.a.coins,113530);
call('a','release',{target:'b'});call('a','capture',{target:'h'});assert.equal(p.h.master,'a');p.h.coins=3000;call('h','redeem');assert.equal(p.h.lv,1);assert.equal(p.h.field.length,4);
w=G.demo(t);p=w.P;call('g','steal',{target:'a',i:0});G.tick(w,t+20001,()=>0);assert.equal(p.g.quota,20);
call('h','harvest');assert.equal(p.h.count,9);call('h','plant',{k:0});
console.log('Game logic OK')
w=G.demo(t);p=w.P;
call('a','steal',{target:'h',i:0});G.tick(w,t+19999);assert.equal(p.a.bag[4],0);G.tick(w,t+20000,()=>.9);
assert.equal(p.a.bag[4],2);assert.equal(p.h.field[0].n,2);assert.equal(p.a.theft,null);
assert.throws(()=>call('a','steal',{target:'h',i:0},21000));
call('a','sell',{},22000);assert.equal(p.a.coins,12826);
console.log('Theft OK')
w=G.demo(t);p=w.P;p.g.awards=[0,1];p.g.stats[1]=200;call('g','sync');
assert.equal(p.g.coins,200+50+50+200+500+1000);
w=JSON.parse(JSON.stringify(w));p=w.P;call('g','sync');assert.equal(p.g.coins,2000);
assert.equal(p.a.dog,3);assert.deepEqual(p.a.activeDogs,[3]);
for(const [n,seconds] of [[0,20],[10,16],[30,12],[100,8],[200,4]]){
 p.g.stats[1]=n;p.g.cd={};call('g','steal',{target:'h',i:0});assert.equal(p.g.theft.end-t,seconds*1000);p.g.theft=null
}
p.a.coins=500000;
for(let k=1;k<=11;k++)call('a','dog',{k});
assert.equal(p.a.dog,10);assert.equal(p.a.activeDogs.length,11);assert(p.a.paid.includes(20));
call('a','renameDog',{k:7,nick:'溜溜'});assert.equal(G.view(w,'f').list[0].dogNames[7],'溜溜');
assert.throws(()=>call('f','renameDog',{k:7,nick:'x'}));
assert.throws(()=>call('a','renameDog',{k:7,nick:'<img>'}));
call('a','showDog',{k:7,show:false});assert(!G.view(w,'f').list[0].dogNames[7]);assert.equal(p.a.dogNames[7],'溜溜');
console.log('1.3 migration, rewards, skills, dog names and rates OK')
assert.equal(G.crops.length,20)
for (const [j,net] of [55,140,300,220,420,600,420,790,1100,3300].entries()){
 const k=j+10,[s,l,d,c,n,price]=G.crops[k]
 assert.equal(price*n-c,net,s)
 w=G.world();let grow=G.player(w,'farmer','農民',t,l);grow.coins=5000;
 grow.bag=grow.bag.slice(0,10);grow.bag[9]=3;
 const move=(cmd,time=t)=>G.act(w,'farmer',{cmd,i:0,k},time)
 if(l>1){grow.lv=l-1;assert.throws(()=>move('plant'));grow.lv=l}
 move('plant');assert.equal(grow.field[0].end,t+d*60000);assert.equal(grow.coins,5000-c);
 assert.throws(()=>move('harvest',t+d*60000-1))
 move('harvest',t+d*60000);assert.equal(grow.bag[9],3);assert.equal(grow.bag[k],n)
 const before=grow.coins;move('sell',t+d*60000);assert.equal(grow.coins-before,3*350+n*price)
 assert(grow.bag.every(x=>x===0))
}
w=G.world();let farmer=G.player(w,'g','小滿',t),thief=G.player(w,'b','訪客',t);
farmer.field[1]={k:0,n:2,end:t+100000000};farmer.bag.length=thief.bag.length=10;
call('g','plant',{k:12,i:0});assert.equal(farmer.coins,150)
call('b','steal',{target:'g',i:0},28800000);G.tick(w,t+28820000,()=>.95);
assert.equal(thief.bag[12],2);assert.equal(farmer.field[0].n,3);assert.equal(farmer.field[1].k,0);
call('b','sell',{},28820000);assert.equal(thief.coins,390)
console.log('1.3.1 all new crops, unlocks, yields, legacy inventory and theft OK')

w=G.demo(t);p=w.P;
assert.throws(()=>call('a','capture',{target:'g',expected:1000}),/名額/);
call('a','release',{target:'b'});
const beforeCapture=p.a.coins;
assert.throws(()=>call('a','capture',{target:'h',expected:1000}),/費用已變動/);
assert.equal(p.a.coins,beforeCapture);
assert.equal(p.h.master,null);
call('a','capture',{target:'h',expected:3000});
assert.equal(p.h.master,'a');
assert.equal(p.a.coins,beforeCapture-3000);
console.log('Capture confirmation OK');
