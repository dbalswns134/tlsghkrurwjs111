// 온라인 멀티: 판정은 방장만, 참가자는 입력 전송 + 화면 수신
(()=>{
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'}]},SLOT=[0,2,1,3];
let ws,me=-1,max=2,stream,peers={},hostPc,dc,chain=Promise.resolve(),playing=false;
window.NETK={};
// 게임 소리를 스피커와 동시에 전송용 트랙으로도 보냄
const conn=AudioNode.prototype.connect,taps=new WeakMap();
const tap=c=>{let t=taps.get(c);if(!t){t=c.createMediaStreamDestination();taps.set(c,t)}return t};
AudioNode.prototype.connect=function(to,...a){const r=conn.call(this,to,...a);if(to===this.context.destination&&this.context instanceof AudioContext)conn.call(this,tap(this.context));return r};
const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:9999;background:#10122e;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px';
document.body.appendChild(box);
const q=s=>box.querySelector(s),tx=m=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const msg=t=>{const e=q('#nmsg');if(e)e.textContent=t};
const quit=t=>{if(t)alert(t);location.reload()};
function menu(){box.style.display='flex';box.innerHTML=`<h2>온라인 멀티</h2><input id="ncode" maxlength="4" inputmode="numeric" placeholder="숫자 4자리" style="font-size:24px;width:150px;text-align:center">
<select id="nmax"><option value="2">1v1</option><option value="4">2v2</option></select>
<div><button class="b" id="nmake">방 만들기</button> <button class="b" id="njoin">들어가기</button> <button class="b" id="nx">닫기</button></div><div id="nmsg"></div>`;
q('#nmake').onclick=()=>connect('make');q('#njoin').onclick=()=>connect('join');q('#nx').onclick=()=>quit()}
function connect(t){const code=q('#ncode').value.trim(),m=+q('#nmax').value;if(!/^\d{4}$/.test(code))return msg('숫자 4자리를 입력하세요');
 if(ws)ws.close();msg('연결 중… (서버가 쉬고 있으면 1분쯤 걸립니다)');
 const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
 s.onopen=()=>tx({t,code,max:m});
 s.onmessage=e=>{const d=JSON.parse(e.data);chain=chain.then(()=>on(d)).catch(console.error)};
 s.onclose=()=>{if(s!==ws)return;if(me<0)msg('서버 연결 실패');else if(!playing)quit('서버 연결이 끊겼습니다')}}
async function on(d){
 if(d.t==='err')return msg(d.m);
 if(d.t==='ok'){me=d.id;if(me)window.NETBOX=[];max=d.max;lobby(d.code)}
 if(d.t==='closed')quit('방장이 나갔습니다');
 if(d.t==='peer')await offer(d.id);
 if(d.t==='left')drop(d.id);
 if(d.t==='sig'){if(me===0){const p=peers[d.from];if(p)await signal(p.pc,d.d,d.from)}else{if(!hostPc)guestPc();await signal(hostPc,d.d,0)}}}
function lobby(code){box.innerHTML=`<h2>방 코드 ${code} (${max===4?'2v2':'1v1'})</h2>
<label>내 캐릭터 <select id="nch">${C.map((c,i)=>`<option value="${i}">${c.n}</option>`).join('')}</select></label>
<div id="nmsg">${me?'방장이 시작하기를 기다리는 중':'참가자를 기다리는 중 (빈자리는 AI)'}</div>
<div>${me?'':'<button class="b" id="ngo">게임 시작</button> '}<button class="b" id="nx">나가기</button></div>
<small>${max===4?(SLOT[me]<2?'아군팀':'적군팀'):''} · 이동 A/D, 점프 Space, 공격 J, 스킬 K/L/;</small>`;
 q('#nx').onclick=()=>quit();q('#nch').onchange=sendChar;if(!me)q('#ngo').onclick=go}
const sendChar=()=>{const e=q('#nch');if(dc&&dc.readyState==='open'&&e)dc.send(JSON.stringify({ch:+e.value}))};
async function signal(pc,d,to){if(d.c)return pc.addIceCandidate(d.c);await pc.setRemoteDescription(d.sdp);
 if(d.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());tx({t:'sig',to,d:{sdp:pc.localDescription}})}}
function mkPc(to){const pc=new RTCPeerConnection(ICE);pc.onicecandidate=e=>e.candidate&&tx({t:'sig',to,d:{c:e.candidate}});
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){if(me)quit('P2P 연결 실패 (다른 네트워크에서 시도해 주세요)');else drop(to)}};return pc}
// 방장
async function offer(id){const pc=mkPc(id),p=peers[id]={pc,ch:null};if(!stream){stream=g.canvas.captureStream(60);AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();stream.addTrack(tap(AC).stream.getAudioTracks()[0])}
 stream.getTracks().forEach(t=>pc.addTrack(t,stream));const c=p.c=pc.createDataChannel('in');
 c.onmessage=e=>{const d=JSON.parse(e.data);if(d.ch!=null&&C[d.ch])p.ch=d.ch;const n=NETK[SLOT[id]];if(n&&d.k){n.keys[d.k]=d.v?1:0}if(n&&d.clear)n.keys={}};
 c.onopen=()=>{msg(`접속 ${Object.values(peers).filter(x=>x.ch!=null).length+1}/${max}명`);if(playing)NETK[SLOT[id]]={keys:{},pk:{l:0,r:0}}};
 await pc.setLocalDescription(await pc.createOffer());tx({t:'sig',to:id,d:{sdp:pc.localDescription}})}
function drop(id){if(!peers[id])return;peers[id].pc.close();delete peers[id];delete NETK[SLOT[id]];msg(id+'번 참가자가 나갔습니다')}
function go(){if(!Object.keys(peers).length)return msg('참가자가 1명 이상 필요합니다');
 const rnd=()=>Math.floor(Math.random()*C.length),n=max===4?4:2;NETK={};
 for(let s=0;s<n;s++)pick[s]=C[rnd()];pick[0]=C[+q('#nch').value];
 for(const id in peers){const s=n===2?1:SLOT[id];if(peers[id].ch!=null)pick[s]=C[peers[id].ch];NETK[s]={keys:{},pk:{l:0,r:0}}}
 if(n===2)SLOT[1]=1;MODE=n===4?'bot2':'bot';playing=true;box.style.display='none';$('modeSel').style.display='none';start()}
// 참가자
function guestPc(){hostPc=mkPc(0);
 hostPc.ondatachannel=e=>{dc=e.channel;dc.onmessage=m=>window.NETBOX=JSON.parse(m.data);dc.onopen=sendChar;if(dc.readyState==='open')sendChar()};
 hostPc.ontrack=e=>{let v=q('video');if(v)return;v=document.createElement('video');v.autoplay=v.playsInline=true;v.srcObject=e.streams[0];
  v.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;display:none';
  v.onplaying=()=>{v.style.display='block';playing=true;document.activeElement&&document.activeElement.blur()};box.appendChild(v);
  v.play().catch(()=>{v.muted=true;v.play();const b=document.createElement('button');b.className='b';b.textContent='🔊 소리 켜기';b.style.cssText='position:fixed;top:10px;right:10px;z-index:1';b.onclick=()=>{v.muted=false;v.play();b.remove()};box.appendChild(b)})}}
const key=v=>e=>{if(me>0&&playing&&dc&&dc.readyState==='open'){e.preventDefault();if(!e.repeat)dc.send(JSON.stringify({k:e.code,v}))}};
addEventListener('keydown',key(1),true);addEventListener('keyup',key(0),true);
addEventListener('blur',()=>{if(me>0&&dc&&dc.readyState==='open')dc.send('{"clear":1}')});
const back=toSel;toSel=function(){if(me>=0)return quit();back()};
setInterval(()=>{if(me!==0||!playing||!window.boxes)return;const d=JSON.stringify(boxes());for(const i in peers){const c=peers[i].c;if(c&&c.readyState==='open')c.send(d)}},100);
window.NET={open:menu};
})();
