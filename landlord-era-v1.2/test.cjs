const G=require('./public/game.js'),assert=require('node:assert/strict');
const t=Date.now();let w=G.demo(t),p=w.P;
const call=(id,cmd,extra={},d=0,r=0)=>G.act(w,id,{cmd,...extra},t+d,()=>r);
call('a','whip',{target:'d'});assert.equal(p.d.anger,100);call('f','sync');call('d','rebel');
assert.equal(G.view(w,'a').vote,null);assert.equal(G.view(w,'a').list[3].anger,undefined);
assert.equal(w.votes.a.answers.f,null);assert.equal(w.votes.a.answers.b,true);
let vote=w.votes.a.id;
call('f','answer',{yes:true,vote});assert.equal(p.a.coins,10145);assert.equal(p.f.lv,1);assert.equal(p.f.coins,1157);assert.throws(()=>call('f','answer',{yes:true,vote}));
w=G.demo(t);p=w.P;call('a','whip',{target:'d'});call('b','sync');call('d','rebel');G.tick(w,t+30000,()=>.95);
assert.equal(p.b.anger,35);assert.equal(p.d.anger,0);assert.equal(w.votes.a,undefined);
w=G.demo(t);p=w.P;call('d','steal',{target:'a',i:0});call('g','report',{target:'d'});assert.equal(p.d.quota,20);call('d','labor',{k:2});call('d','submit',{},16000);assert.equal(p.d.master,'a');assert.equal(p.d.lv,0);
call('a','steal',{target:'h',i:0},17000);call('g','report',{target:'a'},18000);assert.equal(p.a.lv,0);assert.equal(p.d.master,null);assert.equal(p.f.lv,1);assert.equal(w.land,72);call('a','escape',{},19000);assert.equal(p.a.lv,1);assert(p.a.wanted>t);
w=G.demo(t);p=w.P;call('a','harvest');call('a','sell');assert.equal(p.a.coins,113480);
call('a','release',{target:'b'});call('a','capture',{target:'h'});assert.equal(p.h.master,'a');p.h.coins=3000;call('h','redeem');assert.equal(p.h.lv,1);assert.equal(p.h.field.length,4);
w=G.demo(t);p=w.P;call('g','steal',{target:'a',i:0});G.tick(w,t+20001,()=>0);assert.equal(p.g.quota,20);
call('h','harvest');assert.equal(p.h.count,9);call('h','plant',{k:0});
console.log('Game logic OK')
w=G.demo(t);p=w.P;
call('a','steal',{target:'h',i:0});G.tick(w,t+19999);assert.equal(p.a.bag[4],0);G.tick(w,t+20000,()=>.9);
assert.equal(p.a.bag[4],2);assert.equal(p.h.field[0].n,2);assert.equal(p.a.theft,null);
assert.throws(()=>call('a','steal',{target:'h',i:0},21000));
call('a','sell',{},22000);assert.equal(p.a.coins,12776);
console.log('Theft OK')
