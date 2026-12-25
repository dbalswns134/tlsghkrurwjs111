// 화면 최대화 + 모바일 터치 조작 + 캐릭터 가림 방지
(()=>{
const touch=matchMedia('(pointer:coarse)').matches,el=(h,p=document.body)=>{const d=document.createElement('div');d.innerHTML=h;const e=d.firstChild;p.appendChild(e);return e};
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
menu.onclick=()=>{menu.blur();if(window.NETBOX!==undefined){if(confirm('방에서 나갈까요?'))toSel()}else document.body.classList.toggle('menu')};
const full=el('<button class="b">⛶ 전체화면</button>',$('bar'));full.onclick=()=>{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})};
if($('comboPanel'))$('bar').appendChild($('comboPanel'));
// 키 입력 (최소 80ms 유지)
const held={},fire=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c,cancelable:true}));
function down(c){let h=held[c];if(h)clearTimeout(h.r);else{held[c]={t:performance.now()};fire('keydown',c)}}
function up(c,wait=0){const h=held[c];if(!h)return;clearTimeout(h.r);h.r=setTimeout(()=>{delete held[c];fire('keyup',c)},Math.max(wait,80-(performance.now()-h.t)))}
const UPBUF=250; // 위 입력을 뗀 뒤에도 유지하는 시간(ms). 클수록 위 콤보가 쉬움
const rel=c=>up(c,c==='KeyW'?UPBUF:0),ctr=[];let stickOn=false;
function ctl(label,size,pos,start,move,end){const e=el(`<div class="tc">${label}</div>`);e.style.cssText=`width:calc(var(--u)*${size});height:calc(var(--u)*${size});${pos.map(([k,v])=>`${k}:calc(var(--u)*${v} + env(safe-area-inset-${k},0px))`).join(';')}`;
 let id=null;e.onpointerdown=v=>{v.preventDefault();if(id!==null)return;id=v.pointerId;e.setPointerCapture(id);e.classList.add('on');start(v,e)};
 e.onpointermove=v=>{if(v.pointerId===id&&move)move(v,e)};
 e.onpointerup=e.onpointercancel=e.onlostpointercapture=v=>{if(v.pointerId!==id)return;id=null;e.classList.remove('on');end(e)};
 e.oncontextmenu=v=>v.preventDefault();ctr.push(e)}
const stick=(v,e)=>{const r=e.getBoundingClientRect(),x=(v.clientX-r.x)/r.width*2-1,y=(v.clientY-r.y)/r.height*2-1;
 [['KeyA',x<-.3],['KeyD',x>.3],['KeyW',y<-.35],['KeyS',y>.6&&Math.abs(x)<.5]].forEach(([c,on])=>on?down(c):rel(c));
 e.firstChild.style.transform=`translate(${Math.max(-1,Math.min(1,x))*100}%,${Math.max(-1,Math.min(1,y))*100}%)`};
ctl('<i style="width:30%;height:30%;border-radius:50%;background:#4cf"></i>',34,[['left',4],['bottom',4]],(v,e)=>{stickOn=true;stick(v,e)},stick,e=>{stickOn=false;['KeyA','KeyD','KeyW','KeyS'].forEach(rel);e.firstChild.style.transform=''});
// 평타: 살짝 늦게 입력해 위 방향이 늦어도 인정, 버튼을 위로 밀면 위평타
let jt=0,y0=0;const jab=()=>{clearTimeout(jt);jt=0;down('KeyJ')};
ctl('👊',24,[['right',2],['bottom',3]],v=>{y0=v.clientY;if(stickOn&&!held.KeyW)jt=setTimeout(jab,90);else jt=setTimeout(jab,50)},
 (v,e)=>{if(y0-v.clientY>e.offsetHeight*.25){down('KeyW');if(jt)jab()}},()=>{if(jt)jab();up('KeyJ');if(!stickOn)rel('KeyW')});
[['⏫',18,3,30,'Space'],['궁',14,24,40,'Semicolon'],['K',15,28,3,'KeyK'],['L',14,27,21,'KeyL'],['대시',12,45,3,'ShiftLeft']].forEach(([l,s,r,b,c])=>ctl(l,s,[['right',r],['bottom',b]],()=>down(c),null,()=>up(c)));
addEventListener('pointerdown',()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}},true);
// 캐릭터 화면 위치 (0~1 비율)
window.boxes=()=>{const c=window._CM;return S==='sel'||!c?[]:fs.filter(f=>f.hp>0).map(f=>[c.z*(f.x-28-c.x0)/W,((H-H*c.z)/2+c.z*(f.y-70))/H,c.z*56/W,c.z*70/H])};
const fit=(x,y,w,h,top)=>{const cw=Math.min(w,h*16/9),ch=cw*9/16;return{x:x+(w-cw)/2,y:top?y:y+(h-ch)/2,w:cw,h:ch}};
let until=0;
setInterval(()=>{const v=document.querySelector('video'),guest=v&&v.style.display!=='none',on=guest||S!=='sel',vw=innerWidth,vh=innerHeight,u=Math.min(vh,vw*.6)/100,port=vh>vw;
 document.body.classList.toggle('fight',on);if(!on)document.body.classList.remove('menu');
 document.documentElement.style.setProperty('--u',u+'px');
 ctr.forEach(e=>e.style.display=on&&touch?'flex':'none');menu.style.display=on?'block':'none';if(!on)return;
 let r=fit(0,0,vw,vh,touch&&port);
 if(touch&&!port){const hit=(guest?window.NETBOX||[]:boxes()).some(([x,y,w,h])=>{const a=r.x+x*r.w,b=r.y+y*r.h;return ctr.some(e=>{const q=e.getBoundingClientRect();return a<q.right&&a+w*r.w>q.left&&b<q.bottom&&b+h*r.h>q.top})});
  if(hit)until=Date.now()+2000;if(Date.now()<until)r=fit(38*u,0,vw-96*u,vh,true)}
 const t=guest?v:$('cv');Object.assign(t.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
 menu.style.left=r.x+r.w/2-17+'px';menu.style.top=r.y+r.h*.18+'px';
 if(!guest&&S==='over'&&touch)document.body.classList.add('menu')},100);
addEventListener('visibilitychange',()=>Object.keys(held).forEach(c=>up(c)));
})();
