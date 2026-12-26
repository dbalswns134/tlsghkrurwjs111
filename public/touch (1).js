// 화면 최대화 + 모바일 터치 조작 + 캐릭터 가림 방지
(()=>{
let touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0||'ontouchstart' in window;window.TOUCH=touch;
// 태블릿에 마우스·펜이 연결돼 PC로 잡혀도, 화면을 한 번 터치하면 조작 버튼 표시
addEventListener('touchstart',()=>{touch=window.TOUCH=true},{once:true,capture:true});
const el=(h,p=document.body)=>{const d=document.createElement('div');d.innerHTML=h;const e=d.firstChild;p.appendChild(e);return e};
el(`<style>
body.fight{overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
body.fight #fv{position:fixed;inset:0;z-index:50;background:#000;margin:0}
body.fight #cv{position:absolute;max-width:none!important;border:0!important;border-radius:0!important;margin:0!important;transition:all .25s}
body.fight #bar{display:none!important}
body.fight.menu #bar{display:flex!important;flex-wrap:wrap;justify-content:center;gap:8px;position:absolute;z-index:2;left:50%;top:20%;transform:translateX(-50%);width:min(90%,520px);max-height:70%;overflow:auto;background:#171a2bee;padding:12px;border-radius:10px}
body.fight #bar>span{display:none}
.tm{position:fixed;z-index:10002;width:34px;height:26px;border:0;border-radius:6px;background:#0007;color:#fff;display:none}
.tc{position:fixed;z-index:10001;border-radius:50%;background:#10182866;border:2px solid #fff8;color:#fff;display:none;align-items:center;justify-content:center;font-weight:700;font-size:calc(var(--u)*5);touch-action:none;-webkit-user-select:none;user-select:none}
.tc.on{background:#4ad9}
</style>`);
const menu=el('<button class="tm">☰</button>');
menu.onclick=()=>{menu.blur();if(window.ONLINE){if(S==='over'&&confirm('다시 대전할까요?'))return NETAGAIN();if(confirm('방에서 나갈까요?'))toSel()}else document.body.classList.toggle('menu')};
// 🕹 버튼: 조작 버튼을 직접 켜고 끄기 (v3 는 업데이트 확인용)
const pad=el('<button class="tm" style="width:64px">🕹 v3</button>');pad.onclick=()=>{pad.blur();touch=window.TOUCH=!touch};
const full=el('<button class="b">⛶ 전체화면</button>',$('bar'));full.onclick=()=>{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})};
if($('comboPanel'))$('bar').appendChild($('comboPanel'));
// 키 입력 (최소 80ms 유지)
const held={},fire=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c,cancelable:true}));
function down(c){let h=held[c];if(h)clearTimeout(h.r);else{held[c]={t:performance.now()};fire('keydown',c)}}
function up(c,wait=0){const h=held[c];if(!h)return;clearTimeout(h.r);h.r=setTimeout(()=>{delete held[c];fire('keyup',c)},Math.max(wait,80-(performance.now()-h.t)))}
const UPBUF=120; // 위 입력을 뗀 뒤에도 유지하는 시간(ms). 클수록 위 콤보가 쉬움
const rel=c=>up(c,c==='KeyW'?UPBUF:0),ctr=[];let stickOn=false;
function ctl(label,size,pos,start,move,end){const e=el(`<div class="tc">${label}</div>`);e.style.cssText=`width:calc(var(--u)*${size});height:calc(var(--u)*${size});${pos.map(([k,v])=>`${k}:calc(var(--u)*${v} + env(safe-area-inset-${k},0px))`).join(';')}`;
 let id=null;e.onpointerdown=v=>{v.preventDefault();if(id!==null)return;id=v.pointerId;e.setPointerCapture(id);e.classList.add('on');start(v,e)};
 e.onpointermove=v=>{if(v.pointerId===id&&move)move(v,e)};
 e.onpointerup=e.onpointercancel=e.onlostpointercapture=v=>{if(v.pointerId!==id)return;id=null;e.classList.remove('on');end(e)};
 e.oncontextmenu=v=>v.preventDefault();ctr.push(e);return e}
const stick=(v,e)=>{const r=e.getBoundingClientRect(),x=(v.clientX-r.x)/r.width*2-1,y=(v.clientY-r.y)/r.height*2-1;
 [['KeyA',x<-.3],['KeyD',x>.3],['KeyW',y<-.65&&-y>Math.abs(x)*1.2],['KeyS',y>.6&&Math.abs(x)<.5]].forEach(([c,on])=>on?down(c):rel(c));
 e.firstChild.style.transform=`translate(${Math.max(-1,Math.min(1,x))*100}%,${Math.max(-1,Math.min(1,y))*100}%)`};
ctl('<i style="width:30%;height:30%;border-radius:50%;background:#4cf"></i>',34,[['left',4],['bottom',4]],(v,e)=>{stickOn=true;stick(v,e)},stick,e=>{stickOn=false;['KeyA','KeyD','KeyW','KeyS'].forEach(rel);e.firstChild.style.transform=''});
// 평타: 살짝 늦게 입력해 위 방향이 늦어도 인정, 버튼을 위로 밀면 위평타
let jt=0,y0=0;const jab=()=>{clearTimeout(jt);jt=0;down('KeyJ')};
ctl('👊',24,[['right',2],['bottom',3]],v=>{y0=v.clientY;if(stickOn&&!held.KeyW)jt=setTimeout(jab,90);else jt=setTimeout(jab,50)},
 (v,e)=>{if(y0-v.clientY>e.offsetHeight*.45){down('KeyW');if(jt)jab()}},()=>{if(jt)jab();up('KeyJ');if(!stickOn)rel('KeyW')});
const btn={};[['⏫',18,3,30,'Space'],['궁',14,24,40,'Semicolon'],['K',15,28,3,'KeyK'],['L',14,27,21,'KeyL'],['대시',12,45,3,'ShiftLeft']].forEach(([l,s,r,b,c])=>btn[c]=ctl(l,s,[['right',r],['bottom',b]],()=>down(c),null,()=>up(c)));
addEventListener('pointerdown',()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}},true);
// 화면 고정: 위치·크기가 게임 중에 바뀌지 않음
if(touch)camUpdate=()=>{const z=W/WW;return{z,vw:WW,x0:0,y0:H-H/z}};
if(touch){const d0=draw;draw=function(){const s=shake;shake=0;d0();shake=s}}
addEventListener('pointerup',()=>{const d=document.documentElement;if(touch&&S!=='sel'&&!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})});
// 스킬 쿨은 버튼 아이콘에 표시
const peak={};
function cool(code,name,left,id){const e=btn[code],k=id+code;if(left>0)peak[k]=Math.max(peak[k]||0,left);else peak[k]=0;
 e.textContent=left>0?left.toFixed(1):name;e.style.fontSize=name.length>3&&!(left>0)?'calc(var(--u)*3)':'';e.style.textAlign='center';
 e.style.background=left>0?`conic-gradient(#000c ${left/peak[k]*360}deg,#10182866 0)`:''}
setInterval(()=>{const on=S!=='sel',vw=innerWidth,vh=innerHeight,u=Math.min(vh,vw*.6)/100,port=vh>vw;
 document.body.classList.toggle('fight',on);if(!on)document.body.classList.remove('menu');
 document.documentElement.style.setProperty('--u',u+'px');
 ctr.forEach(e=>e.style.display=on&&touch?'flex':'none');menu.style.display=pad.style.display=on?'block':'none';if(!on)return;
 const w=Math.min(vw,vh*16/9),h=w*9/16,x=(vw-w)/2,y=touch&&port?0:(vh-h)/2;
 Object.assign($('cv').style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 menu.style.left=x+w/2-17+'px';menu.style.top=y+h*.18+'px';pad.style.left=x+w/2-32+'px';pad.style.top=y+h*.18+32+'px';
 const f=fs[window.ME||0];if(touch&&f){const c=f.c,id=c.n;cool('KeyK',c.K.n,f.cd[0],id);cool('KeyL',c.L.n,f.cd[1],id);cool('ShiftLeft','대시',f.dcd,id);
  const g_=Math.min(1,f.ug/UGN(f)),e=btn.Semicolon;e.textContent=g_>=1?'궁!':Math.floor(g_*100)+'%';e.style.background=g_>=1?'#c9a227cc':`conic-gradient(#c9a22799 ${g_*360}deg,#10182866 0)`}
 if(!window.ONLINE&&S==='over'&&touch)document.body.classList.add('menu')},100);
addEventListener('visibilitychange',()=>Object.keys(held).forEach(c=>up(c)));
})();
