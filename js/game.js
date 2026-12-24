'use strict';
/* 제비호2 본체 : 화면과 카메라, 풍경, 효과, 한 걸음의 순서, 계기와 창. 무기는 weapons.js, 적과 보스는 stage.js, 시험장은 dev.js */
const $=id=>document.getElementById(id),cv=$('c'),ui=$('ui'),TOUCH=matchMedia('(hover:none) and (pointer:coarse)').matches,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const load=(k,d)=>{try{return localStorage.getItem('jebi2-'+k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('jebi2-'+k,v)}catch{}};
const SEA=-16,CLOUD=-6,RAD=Math.PI/180;
let state='boot',G=null,time=0,qSet=load('q','auto'),q=qSet=='auto'?(TOUCH?1:2):+qSet,hi=+load('hi',0)||0,view={k:0,c:0};

/* ---------- 화면과 카메라 ---------- */
// F = 전장 : hw 좌우 반폭, top/bot 화면 위아래 끝의 z, L 길이, sk 세로로 긴 화면의 속도 보정
const F={hw:13,top:-20,bot:10,L:30,sk:1,h:30,P:62*RAD,f:38*RAD,asp:1};
function fit(){const w=innerWidth,h=innerHeight,a=w/h;F.asp=a;const P=F.P,f=F.f,wk=Math.cos(f/2)*Math.tan(f/2)*a/Math.sin(P+f/2),lk=1/Math.tan(P-f/2)-1/Math.tan(P+f/2);
  let H=30/lk;const need=a<1?8.2:11;if(wk*H<need)H=need/wk;F.h=H;F.L=lk*H;F.hw=Math.min(13.5,wk*H*(a<1?1.12:.92));F.top=-F.L*.62;F.bot=F.L*.38;F.ez=F.bot+H/Math.tan(P+f/2);F.sk=1+(F.L/30-1)*.45;F.wk=wk*H;
  if(G){G.p.x=clamp(G.p.x,-F.hw,F.hw);G.p.z=clamp(G.p.z,F.top+F.L*.25,F.bot-F.L*.06)}GFX.resize(w,h,devicePixelRatio||1,q);drawLogo()}
const Z=k=>F.top+k*F.L;
const ENV={
 title:{ldir:norm3([-.62,.60,-.42]),lcol:[2.5,2.05,1.75],sdir:norm3([.68,.105,.80]),scol:[2.6,1.15,.36],hi:[.008,.014,.085],lo:[.13,.045,.19],hor:[.74,.235,.115],fog:.0021,cloud:.85},
 play:{ldir:norm3([.34,.90,-.30]),lcol:[2.35,1.8,1.3],sdir:norm3([.42,.52,-.86]),scol:[2.2,1.45,.8],hi:[.04,.10,.28],lo:[.17,.24,.42],hor:[.78,.48,.34],fog:.0010,cloud:.55},
 day:{ldir:norm3([.22,.93,-.28]),lcol:[2.55,2.36,1.95],sdir:norm3([.30,.62,-.80]),scol:[2.0,1.75,1.25],hi:[.09,.30,.66],lo:[.30,.50,.74],hor:[.82,.76,.62],fog:.0012,cloud:.66},
 win:{ldir:norm3([-.34,.62,.50]),lcol:[2.7,2.2,1.7],sdir:norm3([.10,.13,-.98]),scol:[2.5,1.35,.5],hi:[.03,.10,.34],lo:[.20,.22,.40],hor:[.90,.42,.19],fog:.0021,cloud:.8}};
Object.assign(ENV,{
 play2:{ldir:norm3([.46,.80,-.40]),lcol:[2.3,2.02,1.55],sdir:norm3([.20,.80,-.56]),scol:[2.2,1.85,1.3],hi:[.07,.25,.62],lo:[.34,.52,.72],hor:[.86,.80,.70],fog:.0010,cloud:.34},
 day2:{ldir:norm3([-.60,.60,-.36]),lcol:[2.85,1.90,1.05],sdir:norm3([-.30,.70,-.60]),scol:[2.4,1.4,.6],hi:[.10,.20,.42],lo:[.40,.38,.46],hor:[.92,.62,.40],fog:.0011,cloud:.30},
 win2:{ldir:norm3([.34,.52,.50]),lcol:[2.6,1.8,1.2],sdir:norm3([-.10,.14,-.98]),scol:[2.6,1.25,.42],hi:[.05,.10,.30],lo:[.32,.25,.36],hor:[.95,.42,.17],fog:.0046,cloud:.5}});
Object.assign(ENV,{
 play3:{ldir:norm3([-.44,.80,-.40]),lcol:[1.02,1.22,1.72],sdir:norm3([.04,.845,-.535]),scol:[.55,.60,.75],hi:[.020,.038,.110],lo:[.050,.085,.185],hor:[.20,.24,.40],fog:.0010,cloud:.22},
 day3:{ldir:norm3([.46,.78,-.42]),lcol:[1.16,1.38,1.90],sdir:norm3([-.05,.845,-.535]),scol:[.60,.64,.78],hi:[.022,.042,.125],lo:[.058,.095,.205],hor:[.22,.26,.44],fog:.0010,cloud:.24},
 win3:{ldir:norm3([-.30,.62,.52]),lcol:[1.35,1.50,1.95],sdir:norm3([.03,.16,-.98]),scol:[.85,.82,.80],hi:[.012,.024,.085],lo:[.050,.070,.170],hor:[.26,.27,.42],fog:.0034,cloud:.4}});
Object.assign(ENV,{
 play4:{ldir:norm3([.44,.80,-.40]),lcol:[2.45,2.12,1.68],sdir:norm3([.22,.78,-.58]),scol:[2.1,1.75,1.2],hi:[.055,.21,.58],lo:[.30,.47,.70],hor:[.80,.76,.70],fog:.0011,cloud:.26},
 day4:{ldir:norm3([-.56,.64,-.40]),lcol:[2.75,1.72,1.08],sdir:norm3([-.28,.70,-.62]),scol:[2.3,1.25,.65],hi:[.09,.14,.38],lo:[.36,.32,.46],hor:[.92,.56,.44],fog:.0012,cloud:.32},
 win4:{ldir:norm3([-.36,.54,.50]),lcol:[2.6,1.55,1.05],sdir:norm3([-.08,.13,-.98]),scol:[2.6,1.05,.42],hi:[.05,.06,.26],lo:[.38,.19,.36],hor:[.95,.38,.24],fog:.0040,cloud:.5}});
Object.assign(ENV,{
 play5:{ldir:norm3([-.42,.80,-.42]),lcol:[1.42,1.55,2.05],sdir:norm3([.30,.70,-.64]),scol:[.70,.80,1.15],hi:[.014,.018,.070],lo:[.060,.070,.190],hor:[.115,.125,.33],fog:.0009,cloud:.16},
 day5:{ldir:norm3([.44,.78,-.44]),lcol:[1.62,1.52,1.95],sdir:norm3([-.30,.70,-.64]),scol:[.95,.75,1.05],hi:[.020,.014,.070],lo:[.080,.062,.185],hor:[.20,.12,.32],fog:.0009,cloud:.18},
 win5:{ldir:norm3([-.34,.56,.50]),lcol:[2.3,1.75,1.45],sdir:norm3([.04,.13,-.98]),scol:[2.4,1.35,.55],hi:[.014,.018,.085],lo:[.11,.07,.24],hor:[.72,.33,.30],fog:.0034,cloud:.35}});
const E={sea:SEA,cloudY:CLOUD,isl:[],scroll:0,time:0};
function setView(){if(G?.end){endView();return}const k=ease(view.k),cc=ease(view.c||0),A=ENV.title,[B,D,V0]=ST().env.map(n=>ENV[n]),V=G?.intro?{...(G.ph?D:B),fog:.0040}:V0,mm=ease(G?.mx||0),s=G?.shake&&!CALM?G.shake*.028:0,j=()=>rnd(s,-s);for(const n in A){const f=Array.isArray(A[n])?mix3:mix;E[n]=f(f(A[n],f(B[n],D[n],mm),k),V[n],cc)}E.ldir=norm3(E.ldir);E.sdir=norm3(E.sdir);
  const p=G?.p,px=p?G.camx:0,t=time/60,pf=Math.max(1,.78/F.asp),ty=F.asp<1?1.0:.62,e0=[-3.3*pf+Math.sin(t*.22)*.25,1.25+Math.sin(t*.31)*.14,-3.75*pf],t0=[.12,ty*.62,.1],e1=[px+j(),F.h+j(),F.ez+j()],t1=[px*1.0+e1[0]*0,0,F.ez-F.h/Math.tan(F.P)];
  let eye=mix3(e0,e1,k),tg=mix3(t0,t1,k),fv=mix(F.asp<1?44*RAD:36*RAD,F.f,k);eye[1]+=Math.sin(k*Math.PI)*4;
  if(cc){const w=G.intro?.25+.4*(1-G.intro/INTRO):ease((G.clear-CL.cam)/(CL.end-CL.cam)),q=F.asp<1?1.75:1,a=mix(.75,-.55,w);eye=mix3(eye,[p.x+Math.sin(a)*7.6*q+j(),(2.5-.9*w)*q,p.z+1.5+Math.cos(a)*7.6*q],cc);tg=mix3(tg,[p.x,.7+.5*q,p.z-2.5],cc);fv=mix(fv,(F.asp<1?60:48)*RAD+(G.warp-1)*.045,cc)}GFX.camera(eye,tg,fv,F.asp,p?-p.vx*.018*k*(1-cc):0);
  {const d=E.dark=G?.dk||0;if(d){E.lcol=E.lcol.map(v=>v*(1-.42*d));E.hor=E.hor.map(v=>v*(1-.6*d))}}E.land=ST().land||0;E.night=ST().night;E.grow=G?.gw||0;E.sky=k<.98||cc>.01;E.time=time/60;const c=mix3(mix3([0,0,0],[px,-8,(F.top+F.bot)/2-1],k),[p?.x||0,-1,(p?.z||0)-3],cc);E.shc=c;E.shr=mix(mix(7,Math.max(F.L*.64,F.wk*1.5)+3,k),16,cc)}

/* ---------- 바다 풍경 ---------- */
let isles=[],boats=[],nextI=0;
function scenery(init){if(ST().land){E.scroll+=scr();isles=[];boats=[];E.isl=[];[landScape,cityScape,gorgeScape,starScape][ST().land-1](init);return}lands=[];farm=[];vill=[];orbs=[];if(init){isles=[];boats=[];nextI=-150;while(nextI<130)addIsle(nextI+=rnd(17,9));nextI=0}
  E.scroll+=scr();for(const a of[isles,boats])for(const o of a)o.z+=scr()*(o.v||1);const end=view.k>.5?F.bot+26:150;isles=isles.filter(o=>o.z<end);boats=boats.filter(o=>o.z<end);
  nextI-=scr();if(nextI<=0){addIsle(G?.clear>CL.cam?-272:-125);nextI=rnd(16,8);if(Math.random()<.5){const x=rnd(F.wk*1.3,-F.wk*1.3);if(!isles.some(o=>o.z<-85&&Math.abs(o.x-x)<o.m.R*o.s+2.5))boats.push({x,z:-112,v:1,ry:rnd(.5,-.5),r:rnd(6)})}}
  E.isl=isles.map(o=>[o.x,o.z,o.m.R*o.s*.86,0]).sort((a,b)=>Math.abs(a[1]-GFX.tz)-Math.abs(b[1]-GFX.tz)).slice(0,12)}
const scr=()=>state=='title'?.13:.15*F.sk*(G?.warp||1);
let lastI=0;
function addIsle(z){const m=ISLE[lastI=(lastI+1+Math.random()*(ISLE.length-1)|0)%ISLE.length],s=rnd(1.25,.8),w=Math.max(12,F.wk*1.45),x=(Math.random()<.5?-1:1)*rnd(w+4,F.asp<1?6:7);if(isles.some(o=>Math.hypot(o.x-x,o.z-z)<(o.m.R*o.s+m.R*s)*1.15))return;isles.push({m,s,x,z,ry:rnd(6.28)})}

/* ---------- 효과 ---------- */
let parts=[];
const part=o=>{if(parts.length<1500)parts.push({t:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:1,ds:0,life:30,r:1,g:1,b:1,a:1,k:0,rot:0,vr:0,st:1,dr:.96,...o})};
function boom(x,z,s,col,y=0){part({x,y:y+.2,z,s:s*3.2,ds:-s*.09,life:12,r:7,g:4.6,b:2.4});part({x,y:y+.2,z,s:s*1.1,ds:s*.16,life:22,r:2.4,g:1.5,b:.8,k:2,pr:.16});part({x,y:y+.2,z,s:s*5.5,life:16,r:.9,g:.42,b:.16});
  for(let i=0;i<6+s*3;i++){const a=rnd(6.28),v=rnd(.11,.02)*s;part({k:3,x:x+Math.cos(a)*s*.3,y,z:z+Math.sin(a)*s*.3,vx:Math.cos(a)*v,vz:Math.sin(a)*v+.03,vy:rnd(.05),s:rnd(1.1,.6)*s,ds:.022*s,life:rnd(46,26)|0,r:3.4,g:1.35,b:.42,a:.9,rot:rnd(6),vr:rnd(.04,-.04),hot:1,sd:rnd(30)|0,dr:.93})}
  for(let i=0;i<9+s*7;i++){const a=rnd(6.28),v=rnd(.42,.12)*Math.sqrt(s);part({k:4,x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:rnd(.12,-.05),s:rnd(.085,.045),st:rnd(9,4),life:rnd(30,14)|0,r:4,g:2.1,b:.7,dr:.92})}
  if(col)for(let i=0;i<5+s*4;i++){const a=rnd(6.28),v=rnd(.2,.05)*Math.sqrt(s),c=col[i%col.length];part({k:i%4==3?21:20,x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v+.04,vy:rnd(.16,.02),s:rnd(1.5,.6)*Math.sqrt(s),life:150,r:c[0],g:c[1],b:c[2],rx:rnd(6),ry:rnd(6),vr:rnd(.25,-.25),dr:.985})}
  if(waves.length<4)waves.push({x,z,y,r:.0,k:Math.min(.05,.016*s),v:.011+.003*s})}
let waves=[];
const spark=(x,z,c=[2.4,1.7,.8])=>{part({x,y:.2,z,s:.75,life:5,r:c[0],g:c[1],b:c[2]});for(let i=0;i<3;i++){const a=rnd(6.28);part({k:4,x,z,vx:Math.cos(a)*.16,vz:Math.sin(a)*.16-.05,s:.05,st:5,life:9,r:c[0],g:c[1],b:c[2],dr:.88})}};
function stepParts(){for(const p of parts){p.t++;p.x+=p.vx;p.y+=p.vy;p.z+=p.vz;p.vx*=p.dr;p.vz*=p.dr;p.s+=p.ds;p.rot+=p.vr;if(p.k>=20){p.vy-=.0065;p.rx+=p.vr;p.ry+=p.vr*.7;if(p.y<(ST().land?SEA+.6:SEA)){p.dead=1;if(!ST().land&&Math.random()<.5){part({k:2,x:p.x,y:SEA+.1,z:p.z,s:.15,ds:.022,life:22,r:.28,g:.34,b:.36,pr:.35,vz:scr(),dr:1})}}}if(p.t>=p.life)p.dead=1}
  parts=parts.filter(p=>!p.dead&&p.s>0);for(const w of waves)w.r+=w.v;waves=waves.filter(w=>w.r<.42)}
function drawParts(){for(const p of parts){const k=p.t/p.life;if(p.k>=20){GFX.put(p.k==20?SHARD:STICK,M4.trs(p.x,p.y,p.z,p.s,p.ry,p.rx,p.rot),0,p.t<16?.5*(1-p.t/16):0,p.r,p.g,p.b);continue}
    if(p.k==3){const h=p.hot?Math.max(0,1-k*2.1):0,c=.16;GFX.sp(0,p.x,p.y,p.z,p.s,mix(c,p.r,h*h),mix(c*1.02,p.g,h*h),mix(c*1.25,p.b,h*h),p.a*(1-k*k),3,p.rot,1,p.sd+Math.min(.98,k));continue}
    const f=1-k;GFX.sp(1,p.x,p.y,p.z,p.s,p.r*f,p.g*f,p.b*f,p.a,p.k,p.k==4?Math.atan2(p.vz,p.vx):p.rot,p.st,p.pr||0)}}

/* ---------- 한 걸음 ---------- */
function newGame(stage=0,ph=0,loop=0){G={stage,ph,loop,gw:0,intro:0,t:0,wt:0,wi:0,score:0,ships:4,ext:20000,kills:0,bn:0,shake:0,slow:0,warn:0,clear:0,warp:1,mx:ph,es:[],eb:[],ms:[],it:[],bolts:[],rings:[],lz:[],mates:[],camx:0,sub:{id:0,lv:1,am:0},p:{x:0,z:0,vx:0,vz:0,bank:0,pit:0,cd:0,sc:0,inv:150,sh:0,dead:0,pow:Math.min(6,(loop?4:1)+stage*2),pn:0,tr:[[],[],[],[]],mo:[]},boss:null};view.c=0;state='play';$('warn').className='';const s=SND.SONG[ST().songs[ph*2]];if(SND.now!=s)SND.play(ST().songs[ph*2]);SND.sfx('go');hud(1);if(stage)openStage(stage,ph)}
// 엔딩을 본 만큼 다음 회차가 열린다. RD 첫 화면에서 고른 회차
const openLoop=()=>Math.min(99,Math.max(+load('loop',0)||0,load('end')?1:0));let RD=0;
// 엔딩 뒤 다음 회차로 : 점수, 남은 기체, 무기를 그대로 가지고 떠난다
function nextLoop(){const o=G,r=o.end.rec;endOff();view.k=0;view.c=0;newGame(0,0,o.loop+1);Object.assign(G,{score:o.score,ships:o.ships,ext:o.ext,sub:o.sub,past:{t:r.t,kills:r.kills,lost:r.lost}});G.p.pow=o.p.pow;G.p.pn=o.p.pn;scenery(1);hud(1)}
function die(){const p=G.p;if(p.inv||p.dead||G.clear)return;p.dead=95;G.ships--;G.lost=(G.lost||0)+1;boom(p.x,p.z,1.7,[[.15,.4,.95],[.2,.8,.8],[.95,.9,.8]]);SND.sfx('big');G.shake=18;G.slow=26;GFX.flash=.35;p.pow=Math.max(1,p.pow-1);G.sub={id:0,lv:1,am:0};p.tr=[[],[],[],[]];hud()}
const keys={};let drag=null,hudLater=0;
function step(){mark();time++;if(state=='title'){scenery();stepParts();return}if(state=='end'){stepEnd();return}if(state!='play'&&state!='over')return;const p=G.p;
  if(view.k<1)view.k=Math.min(1,view.k+1/115);if(G.slow>0){G.slow--;if(G.slow%3)return}G.t++;scenery();stepParts();if(G.shake>0)G.shake-=.6;GFX.flash*=.86;if(G.ph&&G.mx<1)G.mx=Math.min(1,G.mx+1/300);if(ST().land)G.gw+=((G.ph?1:.15+.35*clamp(G.wt/3600,0,1))-G.gw)*.007;
  if(G.dev&&state=='play')devStep();
  // 기체
  if(view.k<1){p.x=0;p.z=mix(0,F.bot-F.L*.2,ease(view.k));p.inv=100}
  else if(G.intro){stepIntro();p.x=0;p.vx=Math.sin(G.intro*.035)*.03;p.z=F.bot-F.L*.2}
  else if(p.dead){if(!--p.dead){if(G.ships<=0){over(0);p.dead=1e9}else{p.x=0;p.z=F.bot+3;p.inv=170;p.enter=40;if(G.boss&&!G.boss.dying&&p.pow<5&&!G.dev){const x=rnd(4,-4);for(let i=-1;i<2;i++)item(x+i*1.35,Z(.04),0);toast('보급이 내려옵니다')}}}}
  else if(G.clear){const ox=p.x,k=G.clear>CL.song?.03:.008;p.x+=(0-p.x)*k;p.z+=(Z(.62)-p.z)*k;p.vx+=((p.x-ox)-p.vx)*.2;p.vz*=.9}
  else{let dx=(keys.R|0)-(keys.L|0),dz=(keys.D|0)-(keys.U|0),f=keys.F|0,x=keys.X?2:0;for(const g of navigator.getGamepads?.()||[]){if(!g)continue;if(Math.abs(g.axes[0])>.25)dx=g.axes[0];if(Math.abs(g.axes[1])>.25)dz=g.axes[1];const b=i=>g.buttons[i]?.pressed;if(b(14))dx=-1;if(b(15))dx=1;if(b(12))dz=-1;if(b(13))dz=1;if(b(0))f=1;if(b(1)||b(2))x=2}
    if(drag||(G.dev&&DV.auto)){f=1;x=x||1} // 손가락(또는 누른 마우스)으로 움직이는 동안에는 두 무기를 함께 쏜다
    if(f||x)G.shot=1;else if(!G.shot&&!G.dev&&G.t<900&&msgT)msgT=Math.max(msgT,30); // 처음 쏠 때까지 조작 안내를 남겨 둔다
    const m=dx&&dz?.72:1,ox=p.x,oz=p.z,sp=.235;if(p.enter){p.enter--;p.z=mix(p.z,F.bot-F.L*.18,.07)}p.x=clamp(p.x+dx*sp*m+(p.mx||0),-F.hw,F.hw);p.z=p.enter?p.z:clamp(p.z+dz*sp*F.sk*m+(p.mz||0),F.top+F.L*.25,F.bot-F.L*.06);p.mx=p.mz=0;
    p.vx+=((p.x-ox)-p.vx)*.25;p.vz+=((p.z-oz)-p.vz)*.25;if(p.inv)p.inv--;fire(p,f);fireSub(p,x)}
  if(p.sh)p.sh--;if(p.morph)p.morph--;p.bank+=(clamp(p.vx*3.6,-.85,.85)-p.bank)*.16;p.pit+=(clamp(-p.vz*1.2,-.3,.3)-p.pit)*.12;G.camx+=((view.k<1?0:p.x)*(F.asp<1?.16:.10)-G.camx)*.08;
  if(!p.dead){const M=shipM();shipMesh().tips.forEach((t,i)=>{const a=p.tr[i];for(const o of a)o[2]+=.17*F.sk*(1+(G.warp-1)*.25);a.unshift(xf(M,t));if(a.length>(i<2?26:36))a.pop()})}else p.tr.forEach(a=>a.length=0);
  if(state=='play'){if(G.clear)stepClear(p);else stepStage()}stepFoes(p);stepLasers(p);stepWeapons(p);
  for(const b of G.eb){b.t++;if(b.hm&&b.hm-->0&&!p.dead&&b.t>10){const v=Math.hypot(b.vx,b.vz),a=Math.atan2(b.vz,b.vx),q=Math.atan2(p.z-b.z,p.x-b.x)-a,d=clamp(Math.atan2(Math.sin(q),Math.cos(q)),-.026,.026);b.vx=Math.cos(a+d)*v;b.vz=Math.sin(a+d)*v}b.x+=b.vx;b.z+=b.vz;if(b.z>F.bot+2||b.z<F.top-3||Math.abs(b.x)>F.wk*1.9)b.dead=1;if(!b.dead&&!p.dead&&Math.hypot(b.x-p.x,b.z-p.z)<(p.sh>0?1.2:.42)){if(p.sh>0)wipe(b);else if(!p.inv){b.dead=1;die()}}}
  for(const o of G.it){o.t++;o.z+=.055*F.sk;o.x=clamp(o.x+Math.sin(o.t*.04)*.03,-F.hw,F.hw);if(o.w&&o.t%75==0)o.id=(o.id+1)%7;const d=Math.hypot(o.x-p.x,o.z-p.z);if(p.dead)continue;if(!o.w&&d<4){o.x+=(p.x-o.x)*.06;o.z+=(p.z-o.z)*.06}
    if(d<1.45){o.dead=1;SND.sfx('item');G.score+=500;part({x:o.x,y:.2,z:o.z,s:.8,ds:.16,life:24,k:2,r:2.4,g:2,b:1,pr:.12});if(!G.clear)o.w?takeSub(o.id):takeP()}if(o.z>F.bot+2)o.dead=1}
  if(G.score>=G.ext&&!G.dev){G.ext+=50000;G.ships++;toast('제비호 한 대 추가');SND.sfx('life');hud()}
  if(hudLater){hudLater=0;hud()}for(const k of['es','eb','ms','it','bolts','rings'])G[k]=G[k].filter(o=>!o.dead)}

/* ---------- 그리기 ---------- */
const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const shipM=()=>{if(!G||state=='title'){const t=time/60;return M4.trs(0,Math.sin(t*1.1)*.09,0,1,0,Math.sin(t*.9)*.03,Math.sin(t*.7)*.09)}const p=G.p,k=1-view.k;return M4.trs(p.x,0,p.z,1,-p.bank*.22,p.pit+k*.1,-p.bank+Math.sin(ease(view.k)*Math.PI)*-.35)};
const FIVE=[[.25,.75,1.5],[1.5,.32,.28],[1.5,1.1,.3],[1.25,1.2,1.05]]; // 청 적 황 백 : 1편 타이틀의 다섯 색 바람
function drawShip(){const M=shipM(),p=G?.p,t=time,play=p&&view.k>=1&&state!='title',blink=play&&p.inv&&!p.sh&&(p.inv>>2&1)&&!G.clear,S=shipMesh(),fi=formId(),mx=fi>=0,c=mx?WG[fi]:null;GFX.put(S,M,blink?.22:p?.morph?p.morph/40*.8:0,mx?.12:.4);
  S.jets.forEach((j,i)=>{const a=xf(M,j),l=(i<2?1.15:.8)*(mx?1.25:1)*(1+.18*Math.sin(t*1.7+i*2)+(p?clamp(-p.vz*3,-.4,.8)+(G.warp-1)*.12:0)),b=xf(M,[j[0],j[1],j[2]+l]),J=mx?mix3([.55,1.2,2.3],mul(c,1.2),.55):[.55,1.2,2.3];GFX.ribbon([a,mix3(a,b,.3),mix3(a,b,.65),b],k=>(i<2?.085:.095)*(1-k*.75),k=>[J[0]*(1-k)+.06,J[1]*(1-k)+.12,J[2]*(1-k*.85),-1]);GFX.sp(1,a[0],a[1],a[2]+.05,.18,.45,1.1,1.9,.6,0)});
  if(S.hubs)S.hubs.forEach((h,i)=>{const a=xf(M,h);GFX.put(PINW,M4.trs(a[0],a[1],a[2],.52,t*(i?-.4:.4),.1,-p.bank),0,.25)});
  if(mx&&!G.clear){const w=.8+.2*Math.sin(t*.12);GFX.sp(1,p.x,-.2,p.z,2.5,c[0]*.16*w,c[1]*.16*w,c[2]*.16*w,1,0);if(t%4==0&&play&&state=='play')part({k:t%8?0:4,x:p.x+rnd(1.3,-1.3),y:0,z:p.z+rnd(1.2,.3),vz:.09,vx:rnd(.02,-.02),s:t%8?.13:.04,st:6,life:26,r:c[0]*1.5,g:c[1]*1.5,b:c[2]*1.5,dr:1})}
  if(play&&p.inv&&!G.clear&&!(G.dev&&DV.god&&p.inv<4)){const k=Math.min(1,p.inv/40),f=p.sh&&p.inv<50?.55+.45*Math.sin(t*.55):1;if(p.sh){GFX.sp(1,p.x,.2,p.z,2.35+.05*Math.sin(t*.2),.55*k*f,1.2*k*f,1.9*k*f,1,7);GFX.sp(1,p.x,.1,p.z,2.0,.05,.14,.24,k*f,0)}else GFX.sp(1,p.x,.1,p.z,1.75+.06*Math.sin(t*.2),.35*k,1.1*k,1.6*k,1,2,0,1,.09)}}
const titleTr=()=>SHIP.tips.map((q,i)=>{const M=shipM(),n=24,a=xf(M,q);return[...Array(n)].map((_,k)=>[a[0]+Math.sin(time*.035-k*.22+i)*k*k*.0022*(i&1?-1:1),a[1]+Math.sin(time*.03-k*.2+i*1.7)*k*k*.0016+k*k*.0016,a[2]+k*.42])});
// 화면 주사율이 60Hz가 아니어도 매끄럽도록, 그릴 때만 앞뒤 두 걸음 사이의 위치를 쓴다
const moving=()=>[...isles,...boats,...orbs,...lands,...vill,...farm,...parts,...(G?[G.p,...G.es,...(G.boss?.u||[]),...G.mates,...G.eb,...G.ms,...G.it]:[])];
const mark=()=>{for(const o of moving()){o.ox=o.x;o.oy=o.y;o.oz=o.z}E.os=E.scroll;view.oc=view.c;if(G){G.oc=G.camx;G.p.ob=G.p.bank}view.o=view.k};
function draw(a=1){const L=[];let sc=E.scroll,cx=G?.camx,vk=view.k,vc=view.c,bk=G?.p.bank;if(a<1){for(const o of moving())if(o.oz!=null&&Math.abs(o.z-o.oz)+Math.abs(o.x-o.ox)<4){L.push(o,o.x,o.y,o.z);o.x=mix(o.ox,o.x,a);o.y=mix(o.oy,o.y,a);o.z=mix(o.oz,o.z,a)}E.scroll=mix(E.os??sc,sc,a);view.k=mix(view.o??vk,vk,a);if(Math.abs(vc-(view.oc??vc))<.1)view.c=mix(view.oc??vc,vc,a);if(G){G.camx=mix(G.oc??cx,cx,a);G.p.bank=mix(G.p.ob??bk,bk,a)}}
  paint(time-1+a,1-a);for(let i=0;i<L.length;i+=4){const o=L[i];o.x=L[i+1];o.y=L[i+2];o.z=L[i+3]}E.scroll=sc;view.k=vk;view.c=vc;if(G){G.camx=cx;G.p.bank=bk}}
function paint(t,lag){GFX.clear();if(G?.end)G.end.lg=lag;setView();GFX.tz=view.k>.5?(F.top+F.bot)/2:10;if(ST().land)[drawLand,drawCity,drawGorge,drawStar][ST().land-1](t);
  for(const o of isles)GFX.put(o.m,M4.trs(o.x,SEA,o.z,o.s,o.ry));for(const o of boats){GFX.put(BOAT,M4.trs(o.x,SEA+.28+Math.sin(t*.04+o.r)*.06,o.z,1.15,o.ry,Math.sin(t*.03+o.r)*.05,Math.sin(t*.035+o.r)*.08));const s=Math.sin(o.ry),c=Math.cos(o.ry);for(const d of[-1,1])GFX.ribbon([[o.x-s*1.6,SEA+.12,o.z-c*1.6],[o.x+s*.4+c*d*.8,SEA+.12,o.z+c*.4-s*d*.8],[o.x+s*3.4+c*d*1.7,SEA+.12,o.z+c*3.4-s*d*1.7]],k=>.10+.16*k,k=>[.8,.85,.82,.42*(1-k)])}
  if(G?.end){drawEnd();drawParts();GFX.waves=[];GFX.chroma=0;GFX.render(E);return}
  if(!G||state=='title'){titleTr().forEach((P,i)=>GFX.ribbon(P,k=>.02+.035*Math.sin(k*3.14),k=>[...FIVE[i].map(v=>v*.62*(1-k)**1.1),-1]))}
  if(!G||!G.p.dead)drawShip();
  if(G&&state!='title'){const p=G.p;if(!p.dead){const M=shipM();const S=shipMesh(),fi=formId(),mx=fi>=0;p.tr.forEach((P,i)=>{const c=mx?mix3(FIVE[i],WG[fi],.6):FIVE[i];GFX.ribbon([xf(M,S.tips[i]),...P.slice(1).map(q=>[q[0],q[1],q[2]-lag*.17*F.sk])],k=>(i<2?.055:.045)*(mx?1.5:1)*(1-k*.5),k=>[...c.map(v=>v*.75*(1-k)**1.5),-1])})}
    drawFoes(t);
    for(const o of G.it){const i=o.w?o.id:-1,c=o.w?mul(WG[o.id],.5):[.9,.6,.15],near=o.w&&o.t%75>60?1-(o.t%75-60)/15*.25:1;GFX.put(COIN[i+1],M4.trs(o.x,.2,o.z,(o.w?1.32:1.2)*near,0,.46+.12*Math.sin(o.t*.05),Math.sin(o.t*.06)*.5),0,.25);GFX.sp(1,o.x,.1,o.z,2.0,...c,.55+.2*Math.sin(o.t*.12),0)}
    drawWeapons(t);
    for(const b of G.eb){const s=.50+.03*Math.sin(b.t*.3);if(b.ms){const f=1+.25*Math.sin(b.t*.9);GFX.ribbon([0,5,11,19].map(i=>[b.x-b.vx*i*f,-.05,b.z-b.vz*i*f]),k=>.26*(1-k),k=>[2.2*(1-k),.75*(1-k),.18*(1-k),-1])}GFX.sp(2,b.x,0,b.z,Math.min(1,b.t/6+.3)*s,...ST().eb[b.c],1,1)}}
  drawParts();GFX.waves=waves.map(w=>{const s=GFX.project(w.x,w.y,w.z);return[s[0],s[1],w.r,w.k*(1-w.r/.42)]});GFX.chroma=G&&!CALM?clamp(G.shake*.00022+(G.warp-1)*.0006,0,.004):0;GFX.render(E)}
const OB=[[.12,.3,.85],[.88,.14,.16],[.95,.72,.2],[.95,.93,.86],[.1,.1,.16]];
function tail(e,n,sp,w,y,off,cols=OB,ti=time){const C=cols||OB,P=[...Array(n)].map((_,i)=>[e.x+Math.sin(ti*.11-i*.62+e.ph)*.05*i,y-.05-.02*i,e.z-off-i*sp]);GFX.ribbon(P,k=>w*(1-k*.45),k=>[...C[Math.floor(k*(n-1)+.01)%C.length].map(v=>v*1.05),1])}

/* ---------- 계기와 창 ---------- */
const BIRD='<svg viewBox="0 0 38 30" aria-hidden="true"><path d="M19 0l3 9 16 9-13-1-4 3 5 10-7-7-7 7 5-10-4-3-13 1 16-9z"/></svg>';let msgT=0;
const pips=(n,c)=>`<i class="pip" style="--c:${c}">${'<u class="f"></u>'.repeat(n)}${'<u></u>'.repeat(6-n)}</i>`,hudArm=()=>{const p=G.p,S=G.sub;const n=Math.max(0,G.ships-(p.dead?0:1));$('ships').innerHTML=(n>7?BIRD+`<b>×${n}</b>`:BIRD.repeat(n))+(G.loop?`<b>${G.loop+1}회차</b>`:'');$('arm').innerHTML=`<div>주포${pips(p.pow,'#ffc648')}${p.pow<6?`<em>${p.pn}/${PUP}</em>`:''}</div><div>${S.id} ${WN[S.id]}${pips(S.lv,WC[S.id])}${S.id?`<em${S.am<10?' class="low"':''}>${Math.ceil(S.am)}</em>`:''}</div>`};
let toT=0;const toast=s=>{$('toast').textContent=s;$('toast').classList.add('on');toT=110};
function hud(first){$('hud').classList.remove('off');$('pb').hidden=false;hudArm();if(first){ui.hidden=true;$('logo').hidden=true;say(ST().name,G.loop?`${G.loop+1}회차 · 바람이 더 거세집니다`:TOUCH?'화면을 누른 채 끌면 움직이며 공격합니다':'방향키 이동 · Z 주포 · X 보조무기',230)}}
const say=(a,b,n)=>{$('msg').innerHTML=a+(b?`<small>${b}</small>`:'');$('msg').classList.add('on');msgT=n};
const QN=['낮음','보통','높음'],qName=()=>'화질: '+(qSet=='auto'?`자동(${QN[q]})`:QN[q]),vName=()=>'소리: '+(SND.vol()?'켬':'끔');
const opts=(x='')=>`<div class="row"><button type="button" data-a="q">${qName()}</button><button type="button" data-a="v">${vName()}</button>${x}</div>`;
let shownAt=-1e3;function panel(h,cls=''){if(state=='over')shownAt=performance.now();ui.className=cls;ui.innerHTML=h;ui.hidden=false;$('msg').style.visibility=state=='pause'?'hidden':'';if(state!='pause'){msgT=0;$('msg').classList.remove('on')}ui.querySelector('.go')?.focus({preventScroll:true})}
const goN=()=>RD?`${RD+1}회차 출격`:'출격',rdN=()=>`회차: ${RD+1}`;
function title(){state='title';devOff();endOff();$('warn').className='';$('toast').classList.remove('on');view.c=0;G=null;parts=[];waves=[];view.k=0;GFX.flash=0;scenery(1);$('hud').classList.add('off');$('pb').hidden=true;$('logo').hidden=false;$('boss').classList.remove('on');SND.play('title');panel(`<p class="sub">별바람을 타고, 다시 새벽 바다로</p><button type="button" class="go" data-a="go">${goN()}</button>${opts((openLoop()?`<button type="button" data-a="rd">${rdN()}</button>`:'')+(DEV?`<button type="button" data-a="dev">개발자 모드${TOUCH?'':' (F2)'}</button>`:'')+(load('end')?'<button type="button" data-a="end">엔딩 보기</button>':''))}`,'title')}
function pause(){if(state!='play')return;state='pause';drag=null;SND.suspend();panel(`<h2>잠시 멈춤</h2><button type="button" class="go" data-a="resume">계속하기</button>${TOUCH?'':'<p>이동 방향키 / WASD<br>주포 Z / 스페이스 · 보조무기 X / Shift<br>멈춤 P · 소리 M</p>'}${opts()}<div class="row"><button type="button" data-a="title">처음 화면</button></div>`)}
function over(win){state='over';drag=null;devOff();$('warn').className='';$('toast').classList.remove('on');$('score').textContent=G.score.toLocaleString();$('boss').classList.remove('on');hudArm();if(G.score>hi){hi=G.score;save('hi',hi)}$('pb').hidden=true;if(!win||G.dev)SND.play('title');panel(`<h2>${win?`${ST().ob} 지켜 냈습니다`:'제비호가 떨어졌습니다'}</h2><p class="sub">점수 ${G.score.toLocaleString()} · 최고 ${hi.toLocaleString()}</p>${win?'<p>다섯 하늘에 다시 해가 떠올랐습니다.</p>':''}${!win&&(G.stage||G.ph)?`<button type="button" class="go" data-a="cont">${lpN()}${G.stage+1}-${G.ph+1}부터 이어하기</button><p>점수는 0부터 다시 셉니다</p><div class="row"><button type="button" data-a="go">처음부터</button>`:'<button type="button" class="go" data-a="go">다시 출격</button><div class="row">'}<button type="button" data-a="title">처음 화면</button></div>`)}
const act={go(){SND.init();const l=ST().land||G?.end;endOff();view.k=0;view.c=0;newGame(0,0,state=='over'?G.loop:RD);if(l)scenery(1)},next(){SND.init();nextLoop()},rd(b){RD=(RD+1)%(openLoop()+1);b.textContent=rdN();ui.querySelector('.go').textContent=goN()},end:()=>startEnd(1),cont(){SND.init();const{stage,ph,loop,t,kills,lost=0,past:q={t:0,kills:0,lost:0}}=G;view.k=0;newGame(stage,ph,loop);G.past={t:t+q.t,kills:kills+q.kills,lost:lost+q.lost}},dev:()=>startDev(),resume(){SND.init();state='play';ui.hidden=true;$('msg').style.visibility='';last=0},title,q(b){const o=['auto','0','1','2'];qSet=o[(o.indexOf(String(qSet))+1)%4];save('q',qSet);q=qSet=='auto'?(TOUCH?1:2):+qSet;slowN=0;fit();b.textContent=qName()},v(b){SND.vol(SND.vol()?0:1);save('vol',SND.vol());b.textContent=vName()}};
ui.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&performance.now()-shownAt>350){SND.init();act[b.dataset.a](b)}});
$('pb').addEventListener('click',()=>{$('pb').blur();pause()});
const MAP={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',KeyZ:'F',Space:'F',KeyX:'X',ShiftLeft:'X',ShiftRight:'X'}; // 1편과 같은 키
addEventListener('keydown',e=>{if(MAP[e.code]&&state=='play'){keys[MAP[e.code]]=1;e.preventDefault()}if(e.repeat){if(e.code=='Space')e.preventDefault();return}if(e.code=='F2'&&DEV&&state=='title'){e.preventDefault();startDev();return}if(state=='play')devKey(e.code);if((e.code=='KeyP'||e.code=='Escape')){if(state=='play')pause();else if(state=='pause')act.resume()}if(e.code=='KeyM'){SND.vol(SND.vol()?0:1);save('vol',SND.vol())}});
addEventListener('keyup',e=>{const k=MAP[e.code];if(!k)return;if(keys[k]&&state!='play')e.preventDefault();keys[k]=0}); // 쏘던 스페이스를 떼는 동작에 창의 단추가 눌리지 않게
cv.addEventListener('pointerdown',e=>{if(drag||state!='play'||e.button>0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(state!='play'||G.p.dead||view.k<1)return;G.p.mx=(G.p.mx||0)+dx*F.wk*2/innerWidth*1.35;G.p.mz=(G.p.mz||0)+dy*F.L/innerHeight*1.2});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(drag&&e.pointerId==drag.id)drag=null});
for(const n of['gesturestart','contextmenu'])document.addEventListener(n,e=>e.preventDefault());
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();SND.suspend()}else if((state=='title'||state=='end')&&SND.ac)SND.init()});addEventListener('resize',()=>GFX.gl&&fit());
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();state='lost'});cv.addEventListener('webglcontextrestored',()=>location.reload());

// 로고 : 1편의 획을 그대로 쓰고 금빛 면과 붉은 2를 더했다
function drawLogo(){const c=$('logo'),k=Math.min(3,Math.max(1.5,devicePixelRatio||1))*1.7,w=462,h=132;if(c.width==Math.round(w*k))return;c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');
  const path=(z,gw)=>{z.lineJoin='miter';z.lineWidth=gw;const L=(...p)=>{z.beginPath();for(let i=0;i<p.length;i+=2)z.lineTo(p[i],p[i+1]);z.stroke()},Q=(...p)=>{z.beginPath();for(let i=0;i<p.length;i+=2)z.lineTo(p[i],p[i+1]);z.closePath();z.fill();if(gw>13){const o=z.lineWidth;z.lineWidth=gw-13;z.stroke();z.lineWidth=o}};
    Q(2,12,56,12,52,26,0,26);Q(22,24,38,24,30,50,-8,92,4,58);Q(28,42,38,36,58,84,40,68);L(50,48,68,48);L(69,8,69,90);L(90,0,90,102);L(118,12,118,84);L(158,12,158,84);L(118,46,158,46);L(112,79,164,79);L(190,0,190,102);
    Q(246,-6,274,-6,270,7,242,7);Q(214,15,308,15,304,28,210,28);z.beginPath();z.ellipse(258,50,18,13.5,0,0,7);z.stroke();L(258,66,258,86);Q(200,82,320,82,308,96,204,96)},
    two=(z,gw)=>{z.lineJoin='miter';z.lineWidth=gw;z.beginPath();z.moveTo(346,30);z.bezierCurveTo(350,-2,404,-4,404,28);z.bezierCurveTo(404,52,368,64,348,92);z.lineTo(414,92);z.stroke()};
  const lay=(f,c,gw,dx,dy)=>{x.save();x.scale(k,k);x.translate(20+dx,16+dy);x.transform(1,0,-.1,1,8,0);x.fillStyle=x.strokeStyle=c;f(x,gw);x.restore()},gr=a=>{const g=x.createLinearGradient(0,-6,0,102);a.forEach(([o,c])=>g.addColorStop(o,c));return g};
  for(const[f,a,b]of[[path,'#5a2410',gr([[0,'#fffdf0'],[.35,'#ffe49a'],[.62,'#ffc247'],[1,'#f08a2c']])],[two,'#4a0818',gr([[0,'#ffd0b8'],[.4,'#ff6a50'],[1,'#c81838']])]]){lay(f,'#120a24',18,0,3);lay(f,a,14,0,3);lay(f,'#fff8e0',13.4,0,-.7);lay(f,b,12.6,0,.2)}}

/* ---------- 돌리기 ---------- */
let last=0,acc=0,fN=0,fT=0,slowN=0,fpsV=0;
function loop(now){requestAnimationFrame(loop);if(state=='lost'||state=='hold')return;if(!last)last=now;let dt=now-last;last=now;if(dt>250)dt=16.7;fN++;fT+=dt;
  if(fT>=1000){fpsV=fN*1000/fT;if((state=='play'||state=='title'||state=='end')&&!document.hidden){if(FPS)$('fps').textContent=`${Math.round(fpsV)}fps · ${QN[q]} · ${GFX.W}×${GFX.H}`;if(qSet=='auto'&&q>0){slowN=fpsV<50?slowN+1:0;if(slowN>=3){slowN=0;q--;fit()}}}fN=fT=0}
  acc=Math.min(acc+dt,70);const lock=Math.abs(dt-16.7)<1.6;if(lock)acc=Math.max(acc,16.67);let n=0;while(acc>=16.66&&n<4){step();acc-=16.667;n++}
  if(state=='play'){$('score').textContent=G.score.toLocaleString();const b=G.boss;$('boss').classList.toggle('on',!!b);if(b){$('boss').firstChild.textContent=b.d.nm;$('boss').querySelector('b').style.transform=`scaleX(${Math.max(0,b.hp/b.max)})`}if(msgT>0&&!--msgT)$('msg').classList.remove('on');if(toT>0&&!--toT)$('toast').classList.remove('on')}
  if(state!='pause')draw(lock?1:clamp(acc/16.667,0,1));SND.pump()}
const FPS=DEV||/[?&]fps\b/.test(location.search); // 공개판에서는 주소 끝에 ?fps 를 붙일 때만 속도를 보여 준다
function boot(){if(!GFX.init(cv,ATLAS)){panel('<h2>3D 그래픽을 켤 수 없습니다</h2><p>브라우저를 최신 버전으로 바꾸거나, 다른 브라우저에서 열어 주세요.</p>');return}SND.vol(+load('vol',1));fit();title();requestAnimationFrame(loop)}
setTimeout(boot,30);
if(location.protocol=='https:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
