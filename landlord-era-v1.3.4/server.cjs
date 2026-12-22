const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),G=require('./public/game.js');
const {CLIENT_ID,CLIENT_SECRET,GUILD_ID,PORT=8787,HOST='127.0.0.1',SAVE='town.json'}=process.env;
const discord=!!CLIENT_ID;
if(discord&&(!CLIENT_SECRET||!GUILD_ID||!fs.existsSync('public/sdk.js')))throw Error('Need CLIENT_SECRET, GUILD_ID and npm run build');
if(!discord&&(CLIENT_SECRET||GUILD_ID||HOST!=='127.0.0.1'))throw Error('Demo must stay on localhost');
const sessions=new Map(),file=discord?SAVE:(process.env.TEST_SAVE||'demo.json');
let w=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):discord?G.world():G.demo(Date.now());
if(w.demo===discord)throw Error('Wrong save');
function save(){fs.writeFileSync(file+'.tmp',JSON.stringify(w),{mode:0o600});fs.renameSync(file+'.tmp',file)}
if(discord && Object.values(w.P).some(p=>p.supply134===undefined)){
 G.tick(w);
 save();
}
async function api(path,options){
 const r=await fetch('https://discord.com/api/v10/'+path,options);
 if(!r.ok)throw Error('Discord 授權失敗，請確認身分與伺服器');return r.json()
}
const types={'/pets.js':'text/javascript','/':'text/html','/game.js':'text/javascript','/ui.js':'text/javascript','/yard.png':'image/png','/sdk.js':'text/javascript'};
const scripts=['pets.js','game.js','ui.js'];
let html=fs.readFileSync('public/index.html','utf8');
const versions=new Map();
for(const name of scripts){
 const hash=crypto.createHash('sha256').update(fs.readFileSync('public/'+name)).digest('hex').slice(0,16);
 const path='/'+hash+'-'+name;
 versions.set(path,'/'+name);
 html=html.replace('src="'+name+'"','src="'+path+'"');
}
html=html.replace('<div id="log"></div>','<div id="log"></div><footer style="text-align:center;font-size:12px">大地主時代 v1.3.4</footer>');
http.createServer(async(req,res)=>{
 const reply=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))};
 try{
 const path=req.url.split('?')[0],url=versions.get(path)||path;
 res.setHeader('Cache-Control',versions.has(path)?'public, max-age=31536000, immutable':'no-store');
 if(url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
 if(Object.hasOwn(types,url)){res.setHeader('Content-Type',types[url]);return res.end(fs.readFileSync('public'+(url==='/'?'/index.html':url)))}
 if(url==='/config')return reply({client:CLIENT_ID,guild:GUILD_ID});
 if(url!='/api'||req.method!=='POST'||req.headers['content-type']!=='application/json'){res.writeHead(404);return res.end()}
 let raw='';for await(let part of req){raw+=part;if(raw.length>4096)throw Error('資料過長')}
 const b=JSON.parse(raw);let id=b.id;
 if(discord){
 if(b.cmd==='login'){
 const token=await api('oauth2/token',{method:'POST',body:new URLSearchParams({client_id:CLIENT_ID,client_secret:CLIENT_SECRET,grant_type:'authorization_code',code:b.code})});
 const member=await api('users/@me/guilds/'+GUILD_ID+'/member',{headers:{Authorization:'Bearer '+token.access_token}});
 const user=member.user;id=user.id;let name=member.nick||user.global_name||user.username;
 if(!w.P[id])G.player(w,id,name,Date.now());w.P[id].name=name;
 const key=crypto.randomUUID();sessions.set(key,{id,end:Date.now()+Math.min(3600,token.expires_in)*1000});save();
 return reply({key,access_token:token.access_token})
 }
 let s=sessions.get(req.headers.authorization);if(!s||s.end<Date.now())return reply({code:'SESSION_EXPIRED',error:'請重新開啟遊戲登入'});id=s.id
 }
 if(!Object.hasOwn(w.P,id))throw Error('玩家不存在');
 let msg=G.act(w,id,b);if(b.cmd!=='sync')save();reply({...G.view(w,id),msg});
 }catch(e){reply({error:e.message})}
}).listen(PORT,HOST,()=>console.log('http://'+HOST+':'+PORT));
setInterval(()=>{G.tick(w);save();for(let [k,s]of sessions)if(s.end<Date.now())sessions.delete(k)},2000);



