const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const HOOK='<script>{const n=Math.random;window.RNG=null;Math.random=()=>(window.RNG||n)()}</script>';
const srv=http.createServer((q,r)=>{const f={'/':'index.html','/net.js':'net.js','/touch.js':'touch.js'}[q.url.split('?')[0]];
if(!f){r.writeHead(404);return r.end()}
const file=[path.join(__dirname,'public',f),path.join(__dirname,f)].find(p=>fs.existsSync(p));
if(!file){r.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return r.end(f+' 파일이 없습니다')}
let body=fs.readFileSync(file);
if(f==='index.html')body=body.toString().replace('<script>',()=>HOOK+'<script>');
r.writeHead(200,{'Content-Type':(f.endsWith('js')?'text/javascript':'text/html')+'; charset=utf-8'});
r.end(body)});
const rooms=new Map(),send=(w,m)=>w&&w.readyState===1&&w.send(JSON.stringify(m));
new WebSocketServer({server:srv,maxPayload:65536}).on('connection',ws=>{let room,code,id;ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
ws.on('message',b=>{let m;try{m=JSON.parse(b)}catch{return}if(!m)return;
 if((m.t==='make'||m.t==='join')&&!room){if(!/^\d{4}$/.test(m.code))return send(ws,{t:'err',m:'코드는 숫자 4자리입니다'});let r=rooms.get(m.code);
  if(m.t==='make'){if(r)return send(ws,{t:'err',m:'이미 사용 중인 코드입니다'});r={max:m.max===4?4:2,p:[ws]};rooms.set(m.code,r);id=0}
  else{if(!r)return send(ws,{t:'err',m:'없는 방입니다'});for(id=1;id<r.max&&r.p[id];id++);if(id>=r.max)return send(ws,{t:'err',m:'방이 가득 찼습니다'});r.p[id]=ws}
  room=r;code=m.code;send(ws,{t:'ok',id,max:r.max,code});if(id)send(r.p[0],{t:'peer',id})}
 else if(m.t==='sig'&&room){const to=id?0:m.to;send(room.p[to],{t:'sig',from:id,d:m.d})}});
ws.on('close',()=>{if(!room||rooms.get(code)!==room)return;if(id===0){rooms.delete(code);room.p.forEach(w=>w!==ws&&send(w,{t:'closed'}))}else{delete room.p[id];send(room.p[0],{t:'left',id})}})
});
setInterval(()=>rooms.forEach(r=>r.p.forEach(w=>{if(!w)return;if(!w.alive)return w.terminate();w.alive=false;w.ping()})),25000);
srv.listen(process.env.PORT||3000,()=>console.log('listening'));
