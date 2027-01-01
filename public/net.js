/*net.js*/
// 온라인 멀티: 모두가 같은 게임을 직접 실행하고 입력만 주고받음 (락스텝)
(()=>{
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'}]},SLOT=[0,2,1,3];
let ws,me=-1,max=2,peers={},hostPc,dc,chain=Promise.resolve(),playing=false;
window.NETK={};window.ME=0;window.ONLINE=false;
const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:9999;background:#10122e;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px';
document.body.appendChild(box);
const q=s=>box.querySelector(s),tx=m=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const msg=t=>{const e=q('#nmsg');if(e)e.textContent=t};
const quit=t=>{if(quitting)return;quitting=true;if(t)alert(t);try{sessionStorage.setItem('shskip','1')}catch(e){}location.reload()};
let quitting=false,mycode='',wantMe=false,wantThem=false,redo=false,waitBox=null,pickTimer=0;window.NETQUIT=()=>quit();
let kind='';function menu(k){kind=k==='siege'?'siege':'';if(!kind&&!friend){rankScreen(false);return}box.style.display='flex';box.innerHTML=`<h2>${kind?'공성전 협동':'친구와 하기 (트로피 변동 없음)'}</h2><div style="color:#ffd34d">${kind?'':MS.tier()+' '+MS.rank.p+'점 · '+MS.rank.w+'승 '+MS.rank.l+'패 (이 기기 기록)'}</div><input id="ncode" maxlength="4" inputmode="numeric" placeholder="숫자 4자리" style="font-size:24px;width:150px;text-align:center">
<select id="nmax" style="${kind?'display:none':''}">${kind?'<option value="4">4인</option>':'<option value="2">1v1</option><option value="4">2v2 난투</option><option value="tag">2v2 태그</option>'}</select>
<div><button class="b" id="nmake">방 만들기</button> <button class="b" id="njoin">들어가기</button> <button class="b" id="nx">닫기</button></div><div id="nmsg"></div>`;
if(kind){const solo=document.createElement('button');solo.className='b';solo.textContent='방 없이 혼자 · 봇과 하기';box.appendChild(solo);solo.onclick=()=>{box.style.display='none';LOBBY.open('siege')}}
 q('#nmake').onclick=()=>connect('make');q('#njoin').onclick=()=>connect('join');q('#nx').onclick=()=>quit()}
/* ===== 랭크 랜덤 매칭: 트로피 100점 구간마다 전용 방 번호(9xxx)를 두고 가까운 구간부터 찾는다 ===== */
const NB=21,SLOTS=3;let seeking=0;
const rcode=(b,s)=>'9'+String(b).padStart(2,'0')+s;
const order=()=>{const mine=Math.max(0,Math.min(NB-1,Math.floor(MS.rank.p/100)));return [...Array(NB).keys()].sort((a,b)=>Math.abs(a-mine)-Math.abs(b-mine)||b-a)};
function tryRoom(t,code){return new Promise(res=>{const s=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);let done=false;
 const fail=()=>{if(done)return;done=true;clearTimeout(tm);try{s.close()}catch(e){}res(false)},tm=setTimeout(fail,9000);
 s.onopen=()=>s.send(JSON.stringify({t,code,max:2}));s.onerror=fail;s.onclose=fail;
 s.onmessage=e=>{const d=JSON.parse(e.data);if(done)return;if(d.t!=='ok')return fail();done=true;clearTimeout(tm);ws=s;room='';window.RANKED=true;
  s.onmessage=ev=>{const x=JSON.parse(ev.data);chain=chain.then(()=>on(x)).catch(console.error)};
  s.onclose=()=>{if(s!==ws)return;if(!playing)quit('서버 연결이 끊겼습니다')};
  chain=chain.then(()=>on(d)).catch(console.error);res(true)}})}
async function match(run){const list=order();
 for(const b of list)for(let s=0;s<SLOTS;s++){if(run!==seeking)return;msg('상대를 찾는 중… (트로피 '+b*100+'~'+(b*100+99)+')');if(await tryRoom('join',rcode(b,s)))return}
 for(const b of list)for(let s=0;s<SLOTS;s++){if(run!==seeking)return;if(await tryRoom('make',rcode(b,s))){
   /* 기다리는 동안에도 가끔 다시 찾아본다 (동시에 방을 만든 두 사람이 만나도록) */
   setTimeout(()=>{if(run!==seeking||playing||Object.keys(peers).length)return;const old=ws;ws=null;try{old.close()}catch(e){}me=-1;rankScreen(true)},7000+Math.random()*8000);return}}
 if(run===seeking)msg('지금은 매칭할 수 없어요. 잠시 뒤 다시 눌러 주세요')}
function rankScreen(go_){const run=++seeking;box.style.display='flex';box.style.justifyContent='center';
 box.innerHTML=`<h2>랭크전 · 랜덤 매칭</h2><div style="color:#ffd34d">${MS.tier()} · 트로피 ${MS.rank.p} · ${MS.rank.w}승 ${MS.rank.l}패</div><div>${go_?'':'<button class="b" id="nrand" style="font-size:22px;padding:14px 36px">랜덤 매칭</button> '}<button class="b" id="nfr">친구와 하기</button> <button class="b" id="nx">${go_?'취소':'닫기'}</button></div><div id="nmsg" style="color:#ffc857">${go_?'상대를 찾는 중…':''}</div>`;
 q('#nx').onclick=()=>quit();q('#nfr').onclick=()=>{seeking++;if(ws){const o=ws;ws=null;try{o.close()}catch(e){}}me=-1;window.RANKED=false;friend=true;menu('');friend=false};
 if(go_)match(run);else q('#nrand').onclick=()=>rankScreen(true)}
let friend=false;
function rankLobby(){const nx=q('#nx'),g=q('#ngo');if(g)g.style.display='none';let left=8;const info=q('#nmsg');
 const iv=setInterval(()=>{if(playing||!info.isConnected){clearInterval(iv);return}
  const n=Object.values(peers).filter(p=>p.c&&p.c.readyState==='open').length;
  if(me){info.textContent='상대를 만났어요! 캐릭터를 고르세요. 곧 시작합니다';return}
  if(!n){left=8;info.textContent='상대를 기다리는 중… (트로피 '+MS.rank.p+')';return}
  info.textContent='상대를 만났어요! 캐릭터를 고르세요. '+left+'초 뒤 시작';if(left--<=0){clearInterval(iv);go()}},1000)}
let room='';
function connect(t){const code=q('#ncode').value.trim(),v=q('#nmax').value,m=v==='tag'?4:+v;room=kind||(v==='tag'?'tag':'');if(!/^\d{4}$/.test(code))return msg('숫자 4자리를 입력하세요');if(code[0]==='9')return msg('9로 시작하는 번호는 랜덤 매칭용이에요');window.RANKED=false;
 if(ws)ws.close();msg('연결 중… (서버가 쉬고 있으면 1분쯤 걸립니다)');
 const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
 s.onopen=()=>tx({t,code,max:m});
 s.onmessage=e=>{const d=JSON.parse(e.data);chain=chain.then(()=>on(d)).catch(console.error)};
 s.onclose=()=>{if(s!==ws)return;if(me<0)msg('서버 연결 실패');else if(!playing)quit('서버 연결이 끊겼습니다')}}
async function on(d){
 if(d.t==='err')return msg(d.m);
 if(d.t==='ok'){me=d.id;max=d.max;mycode=d.code;lobby(d.code)}
 if(d.t==='closed')quit(window.RANKED?'상대가 나갔습니다':'방장이 나갔습니다');
 if(d.t==='peer')await offer(d.id);
 if(d.t==='left')drop(d.id);
 if(d.t==='sig'){if(me===0){const p=peers[d.from];if(p)await signal(p.pc,d.d,d.from)}else{if(!hostPc)guestPc();await signal(hostPc,d.d,0)}}}
// 대기실: 봇전/연습장의 캐릭터 선택창을 그대로 사용
function lobby(code){const cs=$('charSel');
 if(room==='siege'){document.body.appendChild(cs);cs.style.display='none';LOBBY.room({box,code,host:!me,mine:()=>myCh,setMine:k=>{myCh=k;sendChar()},go,quit:()=>quit(),
  people:()=>Object.values(peers).filter(p=>p.c&&p.c.readyState==='open').map(p=>p.ch)});return}
 box.style.justifyContent='flex-start';box.style.overflow='auto';
 box.innerHTML=`<div id="nwrap" style="width:min(94%,760px);margin:auto;padding:12px 0">
<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between"><b style="font-size:18px">방 코드 ${code} ${me?'':'('+(room==='siege'?'공성전 4인':room==='tag'?'2v2 태그':max===4?'2v2 난투':'1v1')+')'}</b>
<span>${me?'':room==='siege'?'<button class="b" id="nfull" disabled>4명 시작</button> <button class="b" id="ngo">봇 채워 시작</button> ':'<button class="b" id="ngo">게임 시작</button> '}<button class="b" id="nx">나가기</button></span></div>
<div id="nmsg" style="color:#ffc857;margin:6px 0">${me?'방장이 시작하기를 기다리는 중':'참가자를 기다리는 중 (빈자리는 AI)'}</div></div>`;
 q('#nwrap').appendChild(cs);cs.style.display='block';$('rnd').style.display=$('backMode').style.display='none';
 q('#nx').onclick=()=>quit();if(!me){q('#ngo').onclick=go;const nf=q('#nfull');if(nf){nf.onclick=go;setInterval(()=>nf.disabled=Object.values(peers).filter(p=>p.c&&p.c.readyState==='open').length<3,300)}}showPick();clearInterval(pickTimer);pickTimer=setInterval(readPick,200);if(window.RANKED)rankLobby()}
function showPick(){$('st').textContent=`내 캐릭터: ${C[myCh].n} (눌러서 바꾸기)`;showSkins()}
function showSkins(){const wrap=q('#nwrap');if(!wrap||!window.MS)return;let row=q('#nskin');if(!row){row=document.createElement('div');row.id='nskin';row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin:6px 0';q('#nmsg').after(row)}
 row.innerHTML='';const n=C[myCh].n,list=n==='박진만'?[]:MS.list(n);if(list.length<2)return;row.append('내 스킨:');
 for(const[k,t]of list){const b=document.createElement('button');b.className='b';b.textContent=t;b.style.outline=MS.skinOf(n)===k?'3px solid #ffc857':'none';b.onclick=()=>{MS.pick(n,k);sendChar();showSkins()};row.appendChild(b)}}
// 선택창에서 강조된 카드를 내 캐릭터로 (시생 카드는 아래 버튼으로 박진만 전환)
function readPick(){const cards=[...$('gr').children],i=cards.findIndex(c=>c.style.borderColor);if(i<0||playing)return;
 let n=C[i].n;if(n==='항도'&&cards[i].textContent.includes('박진만'))n='박진만';
 const k=C.findLastIndex(c=>c.n===n);if(k>=0&&k!==myCh){myCh=k;showPick();sendChar()}}
const choose0=choose;choose=i=>{if(me<0)return choose0(i);readPick()};
const mySkin=()=>C[myCh]&&window.MS?MS.skinOf(C[myCh].n):0;
const sendChar=()=>{if(dc&&dc.readyState==='open')dc.send(JSON.stringify({ch:myCh,sk:mySkin()}))};
async function signal(pc,d,to){if(d.c)return pc.addIceCandidate(d.c);await pc.setRemoteDescription(d.sdp);
 if(d.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());tx({t:'sig',to,d:{sdp:pc.localDescription}})}}
function mkPc(to){const pc=new RTCPeerConnection(ICE);pc.onicecandidate=e=>e.candidate&&tx({t:'sig',to,d:{c:e.candidate}});
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){if(me)quit('P2P 연결 실패 (다른 네트워크에서 시도해 주세요)');else drop(to)}};return pc}
// 방장
async function offer(id){const pc=mkPc(id),p=peers[id]={pc,ch:null};const c=p.c=pc.createDataChannel('in');
 const count=()=>msg(`접속 ${Object.values(peers).filter(x=>x.c.readyState==='open').length+1}/${max}명`);
 c.onmessage=e=>{const d=JSON.parse(e.data);if(Number.isInteger(d.ch)&&C[d.ch]){p.ch=d.ch;p.sk=[1,2,3].includes(d.sk)?d.sk:0}else if(d.again){if(!window.RANKED)go()}else if(d.want){wantThem=true;tryRedo()}else if(d.pong!=null){p.rtt=[...(p.rtt||[]),performance.now()-d.pong].slice(-9)}else if(d.f!=null){d.s=p.s;put(d);send(d,id)}};
 c.onopen=count;c.onclose=()=>drop(id);
 await pc.setLocalDescription(await pc.createOffer());tx({t:'sig',to:id,d:{sdp:pc.localDescription}})}
function send(d,skip){const t=JSON.stringify(d);if(me)return dc&&dc.readyState==='open'&&dc.send(t);for(const i in peers){const c=peers[i].c;if(+i!==skip&&c.readyState==='open')c.send(t)}}
function drop(id){const p=peers[id];if(!p)return;delete peers[id];p.pc.close();if(playing&&p.s!=null){gone[p.s]=1;send({gone:p.s})}msg(id+'번 참가자가 나갔습니다');if(window.RANKED&&(redo||(playing&&S==='over')))quit('상대가 나갔습니다')}
// 방장: 0.3초마다 왕복 지연 측정 (최근 9번의 중간값)
const rttOf=p=>{const a=[...(p.rtt||[])].sort((x,y)=>x-y);return a.length?a[a.length>>1]:100};
setInterval(()=>{if(me!==0)return;ping=Math.round(Math.max(0,...Object.values(peers).map(rttOf)));for(const i in peers){const c=peers[i].c;if(c&&c.readyState==='open')c.send(JSON.stringify({ping:performance.now(),ms:ping}))}},300);
function go(){if(starting)return;const ids=Object.keys(peers).filter(i=>peers[i].c.readyState==='open');if(!ids.length&&room!=='siege')return msg('참가자가 1명 이상 필요합니다');
 const rnd=RNDC,n=max===4?4:2,ch=[...Array(n)].map(rnd),humans=[0];readPick();ch[0]=myCh;
 const bots=room==='siege'?LOBBY.bots().slice(0,3-ids.length):[];bots.forEach((c,j)=>ch[ids.length+1+j]=c);
  const sk=[mySkin()];
  for(const i of ids){const s=room==='siege'?ids.indexOf(i)+1:n===2?1:SLOT[i];peers[i].s=s;humans.push(s);if(peers[i].ch!=null){ch[s]=peers[i].ch;sk[s]=peers[i].sk}}
 const one=ids.map(i=>rttOf(peers[i])/2).sort((x,y)=>y-x),far=one[0]||0;
 // 입력 지연 = 가장 먼 경로의 편도 지연 + 여유 2프레임 (모두 동일)
 const o={go:1,mode:room,size:1+ids.length+bots.length,n,ch,sk,humans,seed:Math.random()*2**31|0,D:Math.max(4,Math.min(24,Math.ceil((far+(one[1]||0))/(1000/60))+2))};
 starting=true;msg('지연 맞추는 중…');
 for(const i of ids){const p=peers[i],t=JSON.stringify({...o,you:p.s});setTimeout(()=>p.c.readyState==='open'&&p.c.send(t),far-rttOf(p)/2)}
 setTimeout(()=>{starting=false;begin({...o,you:0})},far)}
// ── 락스텝 ──
let D=5,ping=0,starting=false;const STEP=1/60,rand=Math.random;let myCh=0,F=0,sent=0,acc=0,inbox={},gone={},humans=[],pend=[],hist={},fix=null,seed=1;
const seeded=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
function begin(o){window.NETSKIN=o.sk||[];D=o.D;ME=o.you;humans=o.humans;seed=o.seed;F=0;sent=D;acc=0;inbox={};gone={};pend=[];hist={};fix=null;
 wantMe=wantThem=redo=false;if(waitBox){waitBox.remove();waitBox=null}NETK={};for(const s of humans){NETK[s]={keys:{},pk:{l:0,r:0}};for(let f=0;f<D;f++)(inbox[f]=inbox[f]||{})[s]=[]}
 for(const k in keys)delete keys[k];MODE=o.mode||(o.n===4?'bot2':'bot');if(o.mode==='siege')SG.setSize(o.size||4);pick=o.ch.map(i=>C[i]);playing=ONLINE=true;box.style.display='none';$('modeSel').style.display='none';document.activeElement&&document.activeElement.blur();
 freeze=0;ultFx=null;RNG=seeded;try{start()}finally{RNG=null}}
const put=d=>(inbox[d.f]=inbox[d.f]||{})[d.s]=d.e;
const state=()=>fs.map(f=>[f.x,f.y,f.vy,f.hp,f.ug]);
const offline=frame;
frame=function(dt){if(!ONLINE)return offline(dt);acc=Math.min(acc+dt,.2);
 for(let n=0;n<4&&acc>=STEP;n++){
  if(sent<=F+D){const d={f:sent++,s:ME,e:pend.splice(0)};put(d);send(d)}
  const b=inbox[F]||{};if(humans.some(s=>!(s in b)&&!gone[s]))break;
  for(const s of humans){const k=NETK[s].keys;if(!(s in b)){NETK[s].keys={};continue}for(const [c,v] of b[s]){k[c]=v;if(v&&window.SG&&SG.picking&&/^Digit[1-3]$/.test(c))NETK[s].tap=c}}
  for(const k in keys)delete keys[k];
  RNG=seeded;try{fairStep()}finally{RNG=null}
  delete inbox[F];acc-=STEP;F++;
  // 어긋남 보정: 0.5초마다 방장 상태와 비교
  if(F%30===0){if(!me)send({sync:F,v:state()});else hist[F]=state()}
  if(fix&&hist[fix.sync]){const a=hist[fix.sync];fix.v.forEach((v,i)=>a[i]&&fs[i]&&v.forEach((x,j)=>{const diff=x-a[i][j];if(diff)fs[i][['x','y','vy','hp','ug'][j]]+=diff}));fix=null;hist={}}
 }};
// 공정 판정: 서로 공격 중이면 타격을 프레임 끝에 동시에 적용 (1P가 먼저 처리돼도 2P 공격이 안 끊김)
let later=null;const ATK=['KeyJ','KeyK','KeyL','Semicolon'];
const hitNow=hit;hit=function(a,b,d,s,bs){const n=later&&NETK[fs.indexOf(b)];
 if(n&&fs.includes(a)&&(b.atk>0||n.hot>0)){later.push([a,b,d,s&&{...s},bs]);return}return hitNow(a,b,d,s,bs)};
function fairStep(){for(const i in NETK){const n=NETK[i];n.hot=ATK.some(k=>n.keys[k])?60:(n.hot||0)-1}later=[];try{offline(STEP)}finally{const l=later;later=null;for(const h of l)hitNow(...h)}}
window.fairStep=fairStep;
// 그리기: 화면 고정 + 흔들림 없음 + 내 캐릭터 기준 UI
camUpdate=()=>{const z=W/WW;return{z,vw:WW,x0:0,y0:H-H/z}};
const draw0=draw;draw=function(){const r=window.RNG;window.RNG=null;const s=shake;shake=0;try{draw0()}finally{shake=s;window.RNG=r}};
const hud0=hud;hud=function(){const a=fs,w=winner,m=MODE,me_=a[ME];
 if(ONLINE){MODE='online';if(me_){fs=a.slice();fs.splice(ME,1);fs.unshift(me_);if(w)winner={c:w.c,team:w.team===me_.team?0:1}}}
 g.save();if(window.TOUCH){g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(0,0,1440,738);g.clip()}
 try{hud0();if(ONLINE){g.setTransform(1,0,0,1,0,0);g.fillStyle=ping>160?'#f66':'#9f9';g.font='18px sans-serif';g.textAlign='center';g.textBaseline='top';g.fillText(`핑 ${ping}ms · 입력지연 ${Math.round(D*1000/60)}ms`,720,66)}}finally{g.restore();fs=a;winner=w;MODE=m}};
const bgm0=playEndBgm;playEndBgm=win=>{const r=window.RNG;window.RNG=null;try{bgm0(ONLINE&&fs[ME]&&fs[ME].team===1?!win:win)}finally{window.RNG=r}};
// 입력: 온라인 중에는 모든 조작을 네트워크로만 전달
const key=v=>e=>{if(!ONLINE)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 if(e.code==='Escape'){if(v&&confirm('방에서 나갈까요?'))quit();return}if(v&&e.code==='KeyR'&&S==='over')return again();if(e.code!=='KeyT')pend.push([e.code,v])};
const again=()=>{if(S!=='over')return;if(!window.RANKED)return me?send({again:1}):go();
 if(!(me?dc&&dc.readyState==='open':Object.values(peers).some(p=>p.c&&p.c.readyState==='open')))return quit('상대가 나갔습니다');
 if(wantMe)return;wantMe=true;notice('상대를 기다리는 중…');send({want:1});tryRedo()};
// 랭크 다시 하기: 둘 다 누르면 캐릭터 선택부터
function notice(t){if(!waitBox){waitBox=document.createElement('div');waitBox.id='nwait';waitBox.style.cssText='position:fixed;left:0;right:0;top:12%;z-index:30000;display:flex;gap:10px;justify-content:center;align-items:center;padding:10px;background:#000d;color:#ffc857;font:bold 18px sans-serif';
  const s=document.createElement('span'),b=document.createElement('button');b.className='b';b.textContent='나가기';b.onclick=()=>quit();waitBox.append(s,b);document.body.appendChild(waitBox)}waitBox.firstChild.textContent=t}
function tryRedo(){if(!wantMe){if(wantThem)notice('상대가 다시 하기를 원해요');return}if(!me&&wantThem){send({re:1});toPick()}}
function toPick(){wantMe=wantThem=false;redo=true;if(waitBox){waitBox.remove();waitBox=null}playing=ONLINE=false;later=null;pend=[];for(const k in keys)delete keys[k];S='sel';stopEndBgm();show('sel');box.style.display='flex';lobby(mycode)}
addEventListener('keydown',key(1),true);addEventListener('keyup',key(0),true);
addEventListener('blur',()=>{if(ONLINE)for(const c in NETK[ME].keys)pend.push([c,0])});
// 참가자
function guestPc(){hostPc=mkPc(0);
 hostPc.ondatachannel=e=>{dc=e.channel;dc.onmessage=m=>{const d=JSON.parse(m.data);if(d.ping!=null){ping=d.ms;dc.send(JSON.stringify({pong:d.ping}))}else if(d.go)begin(d);else if(d.re)toPick();else if(d.want){wantThem=true;tryRedo()}else if(d.f!=null)put(d);else if(d.sync)fix=d;else if(d.gone!=null)gone[d.gone]=1};
  dc.onopen=sendChar;dc.onclose=()=>quit(window.RANKED?'상대가 나갔습니다':'방장과 연결이 끊겼습니다');if(dc.readyState==='open')sendChar()}}
window.NETAGAIN=again;
const back=toSel;toSel=function(){if(me>=0)return quit();back()};
setInterval(()=>{if(me!==0||!playing||!window.boxes)return;const d=JSON.stringify(boxes());for(const i in peers){const c=peers[i].c;if(c&&c.readyState==='open')c.send(d)}},100);
window.NET={open:menu};
})();

