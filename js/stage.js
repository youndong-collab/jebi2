'use strict';
/* 스테이지 : 적의 물결, 중간 보스와 보스, 승리 연출. 흐름은 1편과 같다
   앞 구간 → 중간 보스 → 조금 더 어려운 뒷 구간 → 보스 → 승리 */
const TOP=(()=>{const M=new Mesh(16),T=ATLAS.tile(128,64,(x,w,h)=>{for(const[i,c]of['#d8343a','#f6efe0','#f0b840','#2454b8','#1d9a8c'].entries()){x.fillStyle=c;x.fillRect(0,h*i/5,w,h/5+1)}x.fillStyle='#fff6';for(let i=0;i<8;i++)x.fillRect(i*w/8,0,4,h)},'#a03000');M.lathe(0,0,0,[[0,.62],[.34,.56],[.78,.40],[.92,.18],[.80,-.10],[.42,-.55],[.10,-.86],[0,-.95]],28,(u,v)=>T(v,u));M.lathe(0,.55,0,[[.10,.42],[.10,0]],10,wood);return M})();
const C3=(...a)=>a.map(s=>[1,3,5].map(i=>(parseInt(s.slice(i,i+2),16)/255)**1.6));
const KIND={
 k:{hp:3,sc:100,r:1.0,col:[[.9,.18,.2],[.95,.9,.78],[.15,.32,.8]]},l:{hp:6,sc:180,r:.85,col:[[1,.25,.15],[.2,.4,1],[1,.8,.3]]},r:{hp:4,sc:150,r:1.0,col:[[.5,.22,.75],[.95,.4,.5],[1,.8,.4]]},
 m:{hp:3,sc:130,r:.95,col:[[1,.55,.2],[.7,.15,.35],[.4,.9,.85]]},b:{hp:15,sc:400,r:1.05,col:[[.15,.7,.4],[.9,.7,.3],[.1,.4,.35]]},a:{hp:2,sc:90,r:.45,col:[[1,.5,.2],[.8,.15,.2]]},t:{hp:9,sc:260,r:.95,col:[[.9,.2,.2],[.95,.9,.8],[.2,.35,.8]]}};
// 시각(초), 종류, 수, 움직임. snake 물결, vee 대형, dive 측면 급강하, hover 정지 사격, rise 구름 밑에서 솟구침, loop 선회, flit 나비, dash 돌진, carry 보물 운반
const STAGES=[{name:'새벽 바다',ob:'새벽 바다를',next:['뒷바다','해가 떠오르고 바람이 거세집니다'],mid:'ray',boss:'king',songs:['B','mid','B2','boss'],env:['play','day','win'],eb:[[1.35,.30,.04],[1.25,.10,.52]],
 w:[[[1.6,'k',6,'snake'],[6,'k',5,'vee'],[8.5,'b',1,'carry'],[10.5,'l',2,'hover'],[14,'k',6,'rise'],[18.5,'m',5,'flit'],[22,'l',3,'hover'],[24,'b',1,'carry'],[26,'k',8,'loop'],[31,'r',6,'dive'],[32.5,'k',5,'vee'],[37,'l',4,'hover'],[39,'b',1,'carry'],[41,'k',8,'rise'],[46,'r',7,'dive'],[48,'k',8,'snake'],[52,'a',4,'dash'],[54,'b',1,'carry'],[55,'l',3,'hover']],
    [[1,'k',7,'vee'],[3.5,'m',7,'flit'],[6,'b',1,'carry'],[8,'l',4,'hover'],[12,'k',9,'rise'],[16,'a',5,'dash'],[18,'r',8,'dive'],[20,'b',1,'carry'],[22,'t',2,'hover'],[26,'k',9,'loop'],[30,'m',8,'flit'],[33,'l',5,'hover'],[36,'a',6,'dash'],[37,'b',1,'carry'],[39,'k',9,'snake'],[42,'r',8,'dive'],[46,'t',3,'hover'],[49,'b',1,'carry'],[50,'k',10,'rise'],[54,'a',7,'dash']]],len:[60,58]}];
// 회차 : 엔딩 뒤 다시 출격할 때마다 바람이 거세진다. STEP = 1~6회차의 세기. 1회차(0)는 모든 값이 원래대로이고, 6회차부터는 더 세지지 않는다
// LOOP = [적의 수, 적의 체력, 편대가 나오는 빠르기, 쏘는 간격, 탄의 빠르기, 보스전 탄의 빠르기, 보스 체력, 보스가 격노하는 체력] 이 세기 1마다 늘어나는 몫
const STEP=[0,2,4,6,7,8],LV=()=>STEP[Math.min(G?.loop||0,5)],LOOP=[.10,.20,.05,.10,.055,.04,.07,.06],lp=i=>1+LOOP[i]*LV();
const ST=()=>STAGES[G?.stage||0],hd=()=>1+G.ph*.05+G.stage*.04;
// 스테이지마다 적이 단단해지는 정도. 주포가 다 자란 뒤에도 편대가 싱거워지지 않게 한다
const TOUGH=[1,1.3,1.9,2.6,2.9];
// 1회차의 1, 2스테이지는 주포가 아직 자라는 중이라 적과 보스의 체력을 덜어 준다. [앞 구간, 뒷 구간, 중간 보스, 보스]
const SOFT=[[.67,.75,.6,.66],[.85,.95,.85,1]],soft=i=>G.loop?1:SOFT[G.stage]?.[i]??1;
const MOVE={},DRAW={},FIRE={}; // 다른 스테이지의 적은 여기에 움직임, 그리기, 쏘기를 더한다

function spawn(k,n,mv){const d=KIND[k],s=Math.random()<.5?-1:1,gap={vee:0,hover:0,carry:0,rise:7,flit:13,dash:16,leaf:9,roll:16,glide:22,chime:0,swim:0,flock:0,wisp:0,toss:9,zig:9,mask:0,rocket:0,dart:26,hop:22,drop:0,dance:11,comet:24,bound:0,uturn:22,gyro:0}[mv]??15;if(k!='b')n=Math.round(n*lp(0));for(let i=0;i<n;i++)G.es.push({k,d,rx:d.r,rz:d.r*1.15,hp:d.hp*TOUGH[G.stage]*soft(G.ph)*lp(1),mv,i,n,s,t:-i*gap,x:0,y:0,z:-999,vx:0,fl:0,cd:rnd(120,50)|0,v:i&1,ph:rnd(6.28),rz0:0,ry:0,off:1})}
function move(e){const t=e.t,W=F.hw,s=F.sk,px=e.x;switch(e.mv){
  case'snake':e.x=e.s*Math.sin(t*.024)*W*.68;e.z=Z(-.08)+t*.105*s;break;
  case'vee':{const o=e.i-(e.n-1)/2;e.x=e.s*W*.18+o*Math.min(2.5,W*1.5/e.n);e.z=Z(-.1)-Math.abs(o)*1.7+t*.12*s;break}
  case'dive':{const k=t/170;e.x=e.s*mix(W*1.25,-W*.95,ease(k*1.05));e.z=Z(-.05)+F.L*(.62*Math.sin(Math.min(1.6,k*1.7))+Math.max(0,k-.75)*1.3);break}
  case'hover':{const o=e.n<2?0:(e.i/(e.n-1)-.5)*2,h=.16+.07*(e.i&1);e.x=o*W*.66+Math.sin(t*.02+e.i)*.8;e.z=t<80?mix(Z(-.1),Z(h),ease(t/80)):t<330?Z(h)+Math.sin(t*.03)*.3:Z(h)+((t-330)*.03)**2*3;break}
  case'rise':{const o=e.n<2?0:(e.i/(e.n-1)-.5)*2;e.x=o*W*.78;e.y=mix(ST().land?-6.5:-13,0,ease(t/70));e.z=mix(Z(.42),Z(.2),ease(t/70))+(t>95?(t-95)*.13*s:0);e.spin=(1-ease(t/75))*7;break}
  case'loop':{const c=t<90?0:Math.min(6.283,(t-90)*.036);e.x=e.s*W*.5+Math.sin(c)*W*.42*-e.s;e.z=Z(-.08)+Math.min(t,90)*.11*s+(1-Math.cos(c))*3.2+(t>265?(t-265)*.13*s:0);break}
  case'flit':e.x=e.s*W*(.15+.62*Math.sin(t*.031+e.i*.5))+Math.sin(t*.11+e.ph)*.7;e.z=Z(-.07)+t*.115*s+Math.sin(t*.07+e.ph)*1.3;break;
  case'dash':{if(!e.go){e.x=clamp(G.p.x+(e.i%3-1)*W*.32,-W*.92,W*.92);e.go=1}e.z=t<34?Z(-.06):Z(-.06)+((t-34)*.045)**2*14*s/1.3;break}
  case'carry':e.x=Math.sin(t*.013+(e.s>0?0:3.14))*W*.62;e.z=t<100?mix(Z(-.1),Z(.24),ease(t/100)):t<420?Z(.24)+Math.sin(t*.025)*1.2:Z(.24)+((t-420)*.03)**2*3;break;
  default:MOVE[e.mv]?.(e,t,W,s)}
  e.vx=e.x-px}
const shoot=(x,z,a,v,c=0)=>{v*=lp(G.boss?5:4);if(G.eb.length<220&&!G.clear)G.eb.push({x,z,vx:Math.cos(a)*v*F.sk,vz:Math.sin(a)*v*F.sk,t:0,c})},aim=(x,z)=>Math.atan2(G.p.z-z,G.p.x-x);
// 둥글게 퍼지는 탄. 제비호 쪽 g만큼은 비워 두어, 바로 옆에서 터져도 피할 틈이 있다
const ringGap=(x,z,n,v,g,c=0)=>{const q=aim(x,z),o=rnd(1);for(let i=0;i<n;i++){const a=o+i/n*6.2832,d=a-q;if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>g)shoot(x,z,a,v,c)}};
// 지금 맞힐 수 있는 것들. 가까운 순
const foes=(x,z)=>[...G.es.filter(e=>!e.off&&!e.dead&&!e.dying&&!e.hide),...(G.boss?.u||[]).filter(u=>!u.off)].sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2);
function item(x,z,w){G.it.push({x:clamp(x,-F.hw*.9,F.hw*.9),z,t:rnd(60)|0,w,id:rnd(7)|0})}
function hurt(e,d){if(e.unit){e.fl=1;return hurt(e.unit,d)}if(e.dead||e.dying||e.k=='B'&&!e.on)return;if(G.dev){G.dm+=d;if(e.inf){e.fl=1;return}}e.hp-=d;e.fl=1;if(e.hp>0)return;
  if(e.k=='B'){e.dying=1;e.dt=0;e.hide=0;e.u=[];G.lz=[];G.eb.forEach(b=>part({x:b.x,z:b.z,s:.7,life:16,r:1.4,g:1,b:.5}));G.eb=[];for(const o of G.es)if(o!=e&&o.k!='b')hurt(o,99);SND.play('off');return}
  e.dead=1;G.score+=e.d.sc;G.kills++;if(LV())revenge(e);boom(e.x,e.z,e.k=='b'?1.5:e.k=='a'?.6:e.k=='l'||e.k=='t'?1.15:.95,e.d.col);SND.sfx('boom');G.shake=Math.max(G.shake,3);if(e.k=='b'){item(e.x,e.z,0);if(++G.bn%2==1)item(e.x+(e.x>0?-2.6:2.6),e.z-1.2,1)}else if(Math.random()<.012)item(e.x,e.z,0)}

// 반격탄 : 2회차부터 격추된 적이 마지막 한 발을 쏜다. 코앞에서나 화면 아래쪽에서는 쏘지 않아 피할 틈이 있다
function revenge(e){const p=G.p,L=LV();if(e.k=='a'||e.k=='b'||e.off||G.dev&&e.mv=='dev'||G.clear||p.dead||G.boss?.dying||e.z>Z(.58)||Math.hypot(e.x-p.x,e.z-p.z)<7||L<3&&e.i&1)return;const g=aim(e.x,e.z);for(const o of L>4&&e.d.hp>=6?[-.24,0,.24]:[0])shoot(e.x,e.z,g+o,.075,1)}

/* ---------- 보스 ---------- */
// 행동(act)은 (보스, 행동 시각 t, 격노 R)로 불리고, 끝나면 true. 탄은 언제나 보스나 분신의 몸에서 나온다
const go=(b,x,z,k=.045)=>{b.x+=(x-b.x)*k;b.z+=(z-b.z)*k};
const PT={fan3(b,R){const a=aim(b.x,b.z+1);for(let i=-1;i<2;i++)shoot(b.x,b.z+1,a+i*.26,.115);SND.sfx('guard')},
 fan(b,R){const a=aim(b.x,b.z+1);for(let i=-2;i<3;i++)shoot(b.x,b.z+1,a+i*.3,.10);SND.sfx('guard')},burst(b){b.bu=3},
 ring(b,R){const n=R?15:13,o=b.t*.7;for(let i=0;i<n;i++)shoot(b.x,b.z,o+i/n*6.283,.085,1);SND.sfx('guard');part({x:b.x,y:.4,z:b.z,s:.6,ds:.2,life:20,k:2,r:3,g:.8,b:1.4,pr:.14})}};
const sway=(...P)=>(b,t,R)=>{const n=R?42:52;go(b,Math.sin(b.t*.013)*F.hw*.5,Z(.22)+Math.sin(b.t*.02)*.7);if(t%n==20)PT[P[(t/n|0)%P.length]](b,R);return t>n*4+10};
const unit=(b,o)=>{const u={unit:b,x:b.x,z:b.z,fl:0,off:1,s:0,ph:b.u.length*1.7,...o};b.u.push(u);return u};
// 레이저 : a 각도(1.571이 정면 아래), va 도는 속도, warn 예고, life 지속, end 끝 각도
const laser=o=>G.lz.push({t:0,w:.42,...o});
const diveP=(b,k)=>[b.sd*mix(.82,-.82,k)*F.hw,Z(.16)+Math.sin(Math.PI*k)*F.L*.58];
const BOSSES={
 ray:{nm:'가오리연',sb:'바람을 가르며 날아듭니다',hp:1100,sc:8000,rx:3.2,rz:2.1,s:2.55,mesh:RAYB,col:C3('#5a2aa0','#d04a7a','#f0b040','#1d9a8c'),
  enter(b,t){const k=ease(t/150),a=(1-k)*3.6;b.x=Math.sin(a)*F.hw*1.5*(1-k*.6);b.z=mix(Z(1.15),Z(.22),k);b.y=mix(9,0,ease(t/125));b.roll=Math.sin(k*Math.PI)*-1.0;b.spin=(1-k)*2.4;return t>=150},
  acts:[sway('fan3','burst'),
   // 측면에서 예고한 뒤 크게 휘어 가로지른다
   function dive(b,t,R){if(t<56){const q=diveP(b,0);go(b,q[0],q[1],.09);b.path=t>8?t:0;if(t==10)SND.sfx('gust');return}const k=(t-56)/92,q=diveP(b,k);b.path=0;if(k<=1){b.roll=b.sd*Math.sin(k*Math.PI)*.75;[b.x,b.z]=q;if(t%(15-R*3)==0&&k>.08&&k<.95)for(const s of[-1,1])shoot(b.x,b.z,1.571+s*1.35,.075,1)}else{b.roll=0;b.sd*=-1;return true}},
   // 둘로 갈라져 맴돌며 번갈아 쏜다
   function twin(b,t,R){if(!t){for(const s of[-1,1])unit(b,{m:RAYB,sz:1.5,rx:1.9,rz:1.3,sg:s});SND.sfx('pop');part({x:b.x,y:.3,z:b.z,s:3.5,life:20,r:1.4,g:.6,b:1.8});b.hide=1}const q=ease(t/45)*(1-ease((t-255)/35));go(b,0,Z(.26));b.u.forEach((u,i)=>{const a=t*.027+i*3.1416,ox=u.x;u.x=b.x+Math.cos(a)*F.hw*.62*q;u.z=b.z+Math.sin(a)*F.L*.13*q;u.vx=u.x-ox;u.s=u.sz*mix(.5,1,ease(t/25));if(t>50&&t<250&&t%(92-R*14)==i*40+6){const g=aim(u.x,u.z);for(const o of[-.13,.13])shoot(u.x,u.z,g+o,.105);SND.sfx('guard')}});if(t>290){b.hide=0;b.u=[];SND.sfx('pop');part({x:b.x,y:.3,z:b.z,s:3.5,life:20,r:1.4,g:.6,b:1.8});return true}}]},
 king:{nm:'대왕 방패연',sb:'구름 아래에서 솟아오릅니다',hp:2500,sc:20000,rx:3.1,rz:3.6,s:3.15,mesh:BOSS,col:[[.8,.15,.15],[.95,.75,.3],[.15,.6,.55],[.95,.9,.78]],
  enter(b,t){const k=ease(t/140);b.x=0;b.y=mix(-13,0,k);b.z=mix(Z(.38),Z(.23),k);b.spin=(1-k)*3;if(t==142){G.shake=16;boom(b.x,b.z,1.6,null);SND.sfx('big')}return t>=150},
  acts:[sway('fan3','ring'),
   // 작은 방패연 넷이 앞에 진을 치고 돈다
   function squad(b,t,R){go(b,0,Z(.21));if(!t){KITE.forEach((m,i)=>unit(b,{m,sz:1.05,rx:1.1,rz:1.25,tail:1}));SND.sfx('pop')}const q=ease(t/45)*(1-ease((t-250)/30));b.u.forEach((u,i)=>{const a=t*.026+i*1.571,r=q*(1+Math.sin(t*.03)*.2),ox=u.x;u.x=b.x*(1-q)+Math.cos(a)*F.hw*.62*r;u.z=mix(b.z,Z(.38),q)+Math.sin(a)*F.L*.12*r;u.vx=u.x-ox;u.s=u.sz*ease(t/30)*(1-ease((t-262)/18));if(t>50&&t<245&&t%(128-R*12)==i*14){const g=aim(u.x,u.z);for(let k=-1;k<2;k++)shoot(u.x,u.z,g+k*.22,.095);SND.sfx('guard')}});if(t>282){b.u=[];return true}},
   // 레이저 휩쓸기 : 왼쪽에서 시작하면 5시, 오른쪽에서 시작하면 7시 방향을 넘지 않는다. 세로로 긴 화면에서는 끝 쪽에 피할 자리가 남도록 더 일찍 멈춘다
   function string(b,t,R){go(b,0,Z(.20));if(t==15||t==150){const en=Math.min(.5236,Math.atan2(F.hw*.36,F.bot-b.z)),v=.021+R*.003;laser({o:b,dz:1.2,a:1.571+b.sd*1.2,va:-b.sd*v,warn:56,life:Math.round((1.2+en)/v),end:1.571-b.sd*en});SND.sfx('warn');b.sd*=-1}if(t%(100-R*12)==40)PT.fan3(b,R);return t>270},
   sway('fan','burst'),
   // 바람 : 옆으로 밀어내며 비스듬한 탄을 흘린다
   function gust(b,t,R){go(b,-b.sd*F.hw*.42,Z(.21),.045);const k=ease(t/40)*(1-ease((t-175)/20)),p=G.p;if(t==4){SND.sfx('gust');toast('거센 바람이 붑니다')}if(!p.dead)p.x=clamp(p.x+b.sd*k*.062,-F.hw,F.hw);for(let i=0;i<2;i++)part({k:4,x:-b.sd*(F.wk*1.3),y:rnd(2,-3),z:rnd(F.bot,F.top),vx:b.sd*rnd(1.1,.7),s:.05,st:22,life:38,r:.55,g:.7,b:.9,dr:1});if(t>38&&t<172&&t%(17-R*2)==0)shoot(b.x+rnd(2,-2),b.z+1.5,1.571-b.sd*rnd(1.05,-.1),.092,1);if(t>200){b.sd*=-1;return true}},
   // 양 날개에서 흔들리며 쏟아지는 두 줄기와 호위
   function stream(b,t,R){go(b,Math.sin(b.t*.013)*F.hw*.4,Z(.22));if(t==8)spawn('k',R?5:4,'vee');if(t>60&&t<180&&t%(R?8:10)==0)for(const s of[-1,1])shoot(b.x+s*1.9,b.z-1.6,1.571+s*(Math.sin((t-60)*.045)*.75-.2),.105,s>0?1:0);return t>200}]}};
function callBoss(id){G.warn=150;G.next=id;SND.play('off');SND.sfx('warn');const d=BOSSES[id];$('warn').innerHTML=`<b>경고</b><span>${d.nm}</span><small>${d.sb}</small>`;$('warn').className='on';msgT=1}
function bossIn(id){const d=BOSSES[id],h=d.hp*lp(6)*soft(id==ST().mid?2:3),e={k:'B',id,d,rx:d.rx,rz:d.rz,hp:h,max:h,x:0,y:-20,z:Z(.3),t:0,at:0,ai:0,rest:20,sd:Math.random()<.5?-1:1,u:[],fl:0,vx:0,ph:0,off:1,on:0};G.boss=e;G.es.push(e);SND.play(ST().songs[id==ST().mid?1:3]);return e}
function boss(b){const px=b.x,d=b.d;if(!b.on){if(d.enter(b,b.t)){b.on=1;b.off=0;b.y=0;b.spin=0;b.roll=0}b.vx=b.x-px;return}
  const R=b.hp<b.max*(.45+LOOP[7]*LV())||b.rage?1:0;if(R&&!b.R){b.R=1;if(!G.dev){item(b.x,b.z+1.5,1);if(G.p.pow<6)item(b.x+(b.x>0?-2.8:2.8),b.z+.6,0)}SND.sfx('laser');G.shake=10;part({x:b.x,y:.3,z:b.z,s:1,ds:.5,life:26,k:2,r:4,g:.8,b:.4,pr:.12})}
  if(b.bu&&b.t%9==0){b.bu--;shoot(b.x,b.z+1,aim(b.x,b.z+1),.12);SND.sfx('guard')}
  if(b.rest>0){b.rest--;go(b,Math.sin(b.t*.013)*F.hw*.3,Z(.22),.03);d.idle?.(b)}else{if(!b.at)b.ar=b.R|0; // 격노한 박자는 다음 행동부터 쓴다. 행동 도중에 바뀌면 순서가 어긋난다
    if(d.acts[b.ai%d.acts.length](b,b.at++,b.ar)){b.ai++;b.at=0;b.rest=(R?26:40)-LV()*3}}b.off=b.hide?1:0;b.vx=b.x-px}
function bossDie(e){const n=++e.dt,mid=e.id==ST().mid;if(mid){e.y-=.0016*n;e.spin=(e.spin||0)+n*.0011;e.z+=.02;e.roll=Math.sin(n*.09)*.5}if(n%7==0){boom(e.x+rnd(3,-3),e.z+rnd(3.2,-3.2),rnd(1.3,.7),n%14?null:e.d.col,e.y);SND.sfx('boom');G.shake=8}
  if(n<=105)return;e.dead=1;G.boss=null;G.score+=e.d.sc;for(let i=0;i<4;i++)boom(e.x+rnd(1.5,-1.5),e.z+rnd(1.5,-1.5),2.6,e.d.col,e.y);SND.sfx('big');GFX.flash=.75;G.shake=26;G.slow=mid?20:40;
  if(G.dev){DV.tg='one';devTargets();devUI();return}
  if(mid){item(e.x-1.6,e.z,0);item(e.x+1.6,e.z-1,1);G.ph=1;G.wt=-100;G.wi=0;SND.play(ST().songs[2]);say(...ST().next,170)}else startClear()}
function stepLasers(p){for(const l of G.lz){l.t++;if(l.o.dead||l.o.dying){l.dead=1;continue}if(l.t<=l.warn){if(l.t==l.warn)SND.sfx('laser');continue}l.a+=l.va;if(l.t>l.warn+l.life){l.dead=1;continue}G.shake=Math.max(G.shake,2);
    const x=l.o.x+(l.dx||0),z=l.o.z+l.dz,c=Math.cos(l.a),s=Math.sin(l.a),dx=p.x-x,dz=p.z-z,al=dx*c+dz*s;if(!p.dead&&!p.inv&&al>0&&Math.abs(dx*s-dz*c)<l.w+.22)die();
    if(l.t%2==0)part({k:4,x:x+c*rnd(34,2),y:.2,z:z+s*rnd(34,2),vx:rnd(.2,-.2),vz:rnd(.2,-.2),s:.05,st:5,life:14,r:3,g:1.1,b:.7,dr:.92})}G.lz=G.lz.filter(l=>!l.dead)}

function stepStage(){if(view.k<1||G.intro)return;if(G.warn>0){if(!--G.warn){$('warn').classList.remove('on');bossIn(G.next)}return}if(G.boss||G.clear||G.dev)return;
  G.wt++;const s=ST(),w=s.w[G.ph],T=G.wt/60*lp(2);while(G.wi<w.length&&T>=w[G.wi][0]){const q=w[G.wi++];spawn(q[1],q[2],q[3])}
  if(G.wi>=w.length&&T>s.len[G.ph]&&(!G.es.length||T>s.len[G.ph]+6))callBoss(G.ph?s.boss:s.mid)}
function stepFoes(p){for(const e of G.es){e.t++;e.fl*=.72;if(e.t<0)continue;if(e.dying){bossDie(e);continue}if(e.k=='B'){boss(e);for(const u of e.u){u.fl*=.72;u.off=u.s<.6}}else{(e.mv=='dev'?devMove:move)(e);e.off=e.y<-2.5||e.z<F.top-1||e.z>F.bot;
      if(e.t>60&&e.z>F.bot+3||e.t>900)e.dead=1;
      if(e.y>-1&&e.z>F.top&&e.z<Z(.62)&&!G.clear&&(e.cd-=lp(3))<=0){const v=hd();if(FIRE[e.k])FIRE[e.k](e,v);else if(e.k=='l'){const a=aim(e.x,e.z);for(const o of e.i&1?[-.17,.17]:[0])shoot(e.x,e.z,a+o,.10*v,1);e.cd=95;part({x:e.x,y:.3,z:e.z,s:1.4,life:9,r:2.4,g:.9,b:.5})}
        else if(e.k=='t'){const o=rnd(1);for(let i=0;i<7;i++)shoot(e.x,e.z,o+i*.8976,.078*v,1);e.cd=130;part({k:2,x:e.x,y:.3,z:e.z,s:.4,ds:.12,life:14,r:2.2,g:.7,b:1,pr:.16})}
        else if(e.k=='b'){shoot(e.x,e.z,aim(e.x,e.z),.09*v);e.cd=140}else if(e.k!='a'&&e.i%3==0){shoot(e.x,e.z,aim(e.x,e.z),.095*v);e.cd=170}else e.cd=999}}
    for(const o of e.k=='B'?e.hide?e.u:[e,...e.u]:[e])if(!o.off&&o.y!=-20&&(o.y||0)>-1.2&&(o.y||0)<1.6&&!p.dead&&Math.abs(o.x-p.x)<o.rx*.74+.26&&Math.abs(o.z-p.z)<o.rz*.66+.28&&Math.hypot((o.x-p.x)/(o.rx*.78+.28),(o.z-p.z)/(o.rz*.7+.3))<1){if(e.k!='B'&&!p.inv)hurt(e,99);die()}}}

/* ---------- 승리 연출 : 다섯 색 불꽃 → 편대 합류 → 해 뜨는 쪽으로 질주 ---------- */
const CL={song:56,cam:120,warp:260,end:600};
function startClear(){G.clear=1;G.eb=[];G.lz=[];G.bonus=3000+G.ships*1000;G.mates=[]}
function stepClear(p){const c=++G.clear;p.inv=9;p.sh=0;for(const o of G.it){o.x+=(p.x-o.x)*.08;o.z+=(p.z-o.z)*.08}
  if(c==CL.song){SND.play('win');msgT=1;$('warn').className='win on';$('warn').innerHTML=`<b>STAGE ${G.stage+1}</b><span>${ST().name} 돌파</span><small>보너스 ${G.bonus.toLocaleString()}</small>`;G.score+=G.bonus}
  if(c>CL.song&&c<CL.warp+60&&c%11==0){const q=FIVE[(c/11|0)%4],x=p.x+rnd(F.hw,-F.hw),z=p.z-rnd(F.L*.5,2),y=rnd(5,-1);for(let i=0;i<26;i++){const a=i/26*6.283,v=rnd(.30,.16);part({k:4,x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a*1.0+1)*v*.6,vz:Math.sin(a)*v,s:.07,st:7,life:rnd(46,28)|0,r:q[0]*2.4,g:q[1]*2.4,b:q[2]*2.4,dr:.95})}part({x,y,z,s:3.4,life:16,r:q[0]*1.6,g:q[1]*1.6,b:q[2]*1.6});SND.sfx('pop')}
  if(c==CL.cam){if(!ST().land)for(let z=-130;z>-270;z-=rnd(17,9))addIsle(z);G.mates=[-1,1,-2,2].map((s,i)=>({x:s*3.4,z:p.z+16+i*3,y:-2,s,vx:0}))}
  if(c>CL.cam)view.c=Math.min(1,(view.c||0)+1/130);for(const m of G.mates){const k=Math.abs(m.s),ox=m.x;m.x+=(p.x+m.s*(F.asp<1?1.9:2.6)-m.x)*.028;m.z+=(p.z+k*2.3-m.z)*.022;m.y+=(-.15*k-m.y)*.02;m.vx=m.x-ox}
  if(c>CL.warp){G.warp=1+ease((c-CL.warp)/110)*4.2;if(c%2)part({k:4,x:p.x+rnd(1)<.5?rnd(13,3)*(Math.random()<.5?-1:1):0,y:rnd(6,-4),z:p.z-46,vz:1.5,s:.05,st:26,life:44,r:1.2,g:1.1,b:.9,dr:1})}
  if(c>CL.end-70)GFX.flash=Math.max(GFX.flash,((c-CL.end+70)/70)**2*1.6);if(c==CL.end-150)$('warn').classList.remove('on');if(c>=CL.end){GFX.flash=.9;STAGES[G.stage+1]&&!G.dev?openStage(G.stage+1,0):G.dev?over(1):startEnd()}}
const lpN=()=>G.loop?`${G.loop+1}회차 · `:'';
// 스테이지를 연다 : 낮게 나는 시점에서 시작해 위로 떠오르며 전투 시점이 된다
const INTRO=190;
function openStage(n,ph){const p=G.p;Object.assign(G,{stage:n,ph,mx:ph,gw:ph?.95:.15,wt:-30,wi:0,clear:0,warn:0,warp:1,intro:INTRO,mates:[],es:[],eb:[],ms:[],it:[],bolts:[],rings:[],lz:[],boss:null});Object.assign(p,{x:0,z:F.bot-F.L*.2,vx:0,vz:0,inv:INTRO+60,sh:0,dead:0,enter:0,tr:[[],[],[],[]]});G.camx=0;view.k=1;view.c=1;parts=[];waves=[];scenery(1);$('warn').className='';SND.play(ST().songs[ph*2]);say(ST().name,`${lpN()}STAGE ${n+1}-${ph+1}`,250);hud()}
function stepIntro(){const k=INTRO-G.intro--;view.c=1-ease((k-45)/130);if(!G.intro){view.c=0;G.p.inv=70}}

/* ---------- 그리기 ---------- */
const MOTHS=[MOTH.W,(()=>{const M=new Mesh(64),W=MOTH.W;M.v=W.v.map((v,i)=>i%8==0||i%8==3?-v:v);for(let i=0;i<W.t.length;i+=3)M.t.push(W.t[i],W.t[i+2],W.t[i+1]);return M})()];
// 땅을 딛는 적의 그림자 : 싸우는 높이는 땅보다 16이나 위라서, 그대로 두면 내려앉아도 그림자가 멀리 떨어진다.
// 화면에서 발이 닿아 보이는 땅을 찾아, 그 자리에 서 있는 것으로 보고 그림자를 드리운다. foot 발의 높이, lift 그림이 높이를 따로 갖지 않을 때 뛰어오른 높이
const landY=(x,z)=>{if(ST().land!=3)return SEA+(ST().land?.5:0);const L=GORGE,o=lands.find(o=>z>=o.z&&z<o.z+L.TL);if(!o)return SEA+1;const s=z-o.z;let c=1.7*ease((L.dist(o.t,x,s)-3.4)/1.8)*ease((Math.abs(x-L.path(o.t,s))-.9)/1.2);if(o.t==4)c*=ease(L.yard(x,s)/2);return SEA+L.GY+L.high(o.t,x,s)+c};
const stand=(x,z,y,foot,lift=0)=>{const e=GFX.eye,b=Math.min(0,y||0)+foot;if(view.k<1||view.c>.01)return 0;let k=1.25;for(let i=0;i<3;i++)k=(e[1]-landY(e[0]+(x-e[0])*k,e[2]+(z-e[2])*k)-lift*1.25)/(e[1]-b);return k};
function drawFoes(t){const lw=ST().land==3?1.9:1;for(const e of G.es){if(e.t<0)continue;const w=Math.sin(t*.09+e.ph),bz=clamp(-e.vx*2.4,-.6,.6)+w*.1,T=M4.trs;
    if(e.k=='k'){GFX.put(KITE[e.v],T(e.x,e.y,e.z,.92,(e.spin||0)+w*.08,.42+w*.06,bz),e.fl,0);tail(e,8,.30,.085,e.y,1.05)}
    else if(e.k=='l'){GFX.put(LANT,T(e.x,e.y+w*.12,e.z,1.12,t*.012+e.ph,.62,bz+w*.12),e.fl,.55+.2*Math.sin(t*.13+e.ph));GFX.sp(1,e.x,.1,e.z,2.3,.55,.2,.12,.8,0);const P=[...Array(5)].map((_,i)=>[e.x+Math.sin(t*.1-i*.8)*.05*i,-.4-i*.05,e.z+.75+i*.18]);GFX.ribbon(P,()=>.07,k=>[.75,.08,.08,1])}
    else if(e.k=='r'){const a=Math.atan2(e.vx,.12)*.7;GFX.put(RAY,T(e.x,e.y,e.z,.98,Math.PI+a,-.35,-bz+Math.sin(t*.2+e.ph)*.12),e.fl,0);tail(e,12,.27,.05,0,.9,[[.95,.4,.5],[1,.8,.4]])}
    else if(e.k=='m'){const f=.25+.75*Math.sin(t*.42+e.ph),a=Math.PI+clamp(-e.vx*2,-.6,.6);GFX.put(MOTH.B,T(e.x,.1,e.z,1,a,-.3,0),e.fl,0);for(const s of[0,1])GFX.put(MOTHS[s],T(e.x,.1,e.z,1,a,-.3,(s?-1:1)*f*.95),e.fl,.12)}
    else if(e.k=='b'){GFX.put(BEETLE,T(e.x,.1,e.z,1.12,Math.PI+clamp(e.vx*3,-.4,.4),-.45,bz),e.fl*.3,.05);GFX.sp(1,e.x,.4,e.z,1.9,.55,.42,.12,.6+.25*Math.sin(t*.12),0)}
    else if(e.k=='a'){if(e.t<34){const k=e.t/34;GFX.ribbon([[e.x,.1,Z(0)],[e.x,.1,Z(.95)]],()=>.05*lw,()=>[1.3*k,.22*k,.12*k,-1])}else{GFX.put(ARROW,T(e.x,.1,e.z,1.05,Math.PI,0,t*.2),e.fl,.2);GFX.ribbon([[e.x,.1,e.z-.8],[e.x,.1,e.z-3.6]],k=>.20*(1-k),k=>[2.2*(1-k),.7*(1-k),.18*(1-k),-1]);GFX.sp(1,e.x,.1,e.z+1.2,.8,1.6,.6,.2,.9,0)}}
    else if(e.k=='t'){GFX.put(TOP,T(e.x,.1,e.z,1.1,t*.5,.55+w*.08,w*.16),e.fl*.4,.05);GFX.sp(1,e.x,.1,e.z,1.5,.35,.2,.3,.7,2,0,1,.06)}
    else if(DRAW[e.k])DRAW[e.k](e,t,w,bz);else(e.d.draw||drawBoss)(e,t)}
  for(const l of G.lz){const x=l.o.x+(l.dx||0),z=l.o.z+l.dz,at=(a,r)=>[x+Math.cos(a)*r,.2,z+Math.sin(a)*r],R=F.L*1.25;if(l.t<=l.warn){const k=l.t/l.warn,f=.55+.45*Math.sin(l.t*.5);GFX.ribbon([at(l.a,0),at(l.a,R)],()=>.06*lw,()=>[1.7*f,.25*f,.18*f,-1]);GFX.ribbon([at(l.end,0),at(l.end,R)],()=>.03*lw,()=>[.7,.35,.12,-1]);
        const P=[];for(let i=0;i<=14;i++)P.push(at(mix(l.a,l.end,i/14*k),6.5));GFX.ribbon(P,()=>.045,q=>[.9*(1-q*.6),.35*(1-q*.6),.12,-1]);GFX.sp(1,x,.3,z,.5+1.5*k,1.8*k,.5*k,.3*k,1,0)}
      else{const q=Math.min(1,(l.t-l.warn)/6)*Math.min(1,(l.warn+l.life-l.t)/8+.15),w=l.w*q*(1+.12*Math.sin(t*1.9)),L=(W,c)=>GFX.ribbon([at(l.a,0),at(l.a,R*.3),at(l.a,R)],()=>W,()=>[...c,-1]);L(w*2.6,[.55,.06,.05]);L(w*1.35,[1.6,.30,.16]);L(w*.55,[3.2,2.2,1.5]);GFX.sp(1,x,.3,z,2.3*q,3,.9,.5,1,0)}}
  for(const m of G.mates||[]){GFX.put(SHIP,M4.trs(m.x,m.y+Math.sin(t*.06+m.s)*.12,m.z,.86,0,0,clamp(-m.vx*5,-.6,.6)),0,.3);SHIP.jets.forEach((j,i)=>{const a=[m.x+j[0]*.86,m.y+j[1]*.86,m.z+j[2]*.86];GFX.ribbon([a,[a[0],a[1],a[2]+.9]],k=>.075*(1-k*.7),k=>[.5*(1-k),1.1*(1-k),2.1*(1-k),-1])});const c=FIVE[(m.s+4)%4];for(const s of[0,1]){const q=SHIP.tips[s];GFX.ribbon([0,1,2,3,4].map(i=>[m.x+q[0]*.86,m.y+q[1]*.86,m.z+q[2]*.86+i*1.1]),k=>.045*(1-k*.4),k=>[...mul(c,.6*(1-k)),-1])}}}
function drawBoss(e,t){const T=M4.trs,d=e.dying?Math.sin(t*.9)*.08:0,s=e.d.s,rage=e.R?.12+.1*Math.sin(t*.2):0;
  if(e.path){const k=Math.min(1,e.path/30),P=[];for(let i=0;i<=24;i++){const q=diveP(e,i/24*k);P.push([q[0],.1,q[1]])}GFX.ribbon(P,()=>.055+.02*Math.sin(t*.5),q=>[1.5,.3*(1+q),.2,-1]);GFX.ribbon(P,()=>e.rz*.62,()=>[.10,.012,.02,-1])}
  if(!e.hide){if(e.id=='ray'){const f=Math.sin(t*.07);GFX.put(RAYB,T(e.x,e.y,e.z,s,Math.PI+(e.spin||0)+clamp(e.vx*.9,-.5,.5)+d,-.38+f*.05,(e.roll||0)+clamp(e.vx*1.2,-.45,.45)+f*.07+d),e.fl*.06,.03+rage);for(const q of[-1,1])tail({x:e.x+q*2.7,z:e.z-1.7,ph:q},11,.36,.10,e.y,.2,[[.95,.4,.5],[1,.8,.4],[.2,.7,.65]],t);GFX.sp(0,e.x,e.y-.4,e.z,2.2,.8,.3,1.2,.45,0)}
    else{GFX.put(BOSS,T(e.x,e.y,e.z,s,(e.spin||0)+Math.sin(t*.02)*.06+d,.40+Math.sin(t*.035)*.05,clamp(-e.vx*1.4,-.3,.3)+d),e.fl*.045,.02+rage);for(const q of[-1,0,1])tail({x:e.x+q*2.6,z:e.z-3.3,ph:q},16,.42,.17,e.y,.2,null,t);
      GFX.ribbon([[e.x,e.y-.3,e.z],[e.x*.6,-6,e.z-9],[e.x*.2,-15,e.z-26]],()=>.03,()=>[.75,.7,.6,.7]);GFX.sp(0,e.x,e.y-.4,e.z-.15,1.6,1.6,.35,.2,.8,0)}}
  for(const u of e.u){if(u.m==RAYB){GFX.put(RAYB,T(u.x,.1,u.z,u.s,Math.PI+clamp(u.vx*2,-.6,.6),-.38,clamp(u.vx*2.5,-.6,.6)),u.fl*.1,.05+rage);tail({x:u.x,z:u.z-1.2,ph:u.ph},10,.3,.07,0,.2,[[.95,.4,.5],[1,.8,.4]],t)}
    else{GFX.put(u.m,T(u.x,.1,u.z,u.s,Math.sin(t*.09+u.ph)*.1,.42,clamp(-u.vx*2.2,-.6,.6)),u.fl*.5,.05);tail({x:u.x,z:u.z,ph:u.ph},8,.3,.085,0,1.05,null,t)}GFX.ribbon([[e.x,.0,e.z],[mix(e.x,u.x,.5),-.6,mix(e.z,u.z,.5)],[u.x,.0,u.z]],()=>.022,()=>[.8,.7,.5,.55])}}
