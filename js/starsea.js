'use strict';
/* 별바다 : 은하수가 흐르는 하늘. 앞 구간은 은하수와 오작교, 뒷 구간은 달 궁전.
   바닥(성운, 은하수, 별, 먼 천체)은 gl.js의 star 셰이더가 그리고, 여기서는 떠 있는 섬과 별자리, 까치 다리를 놓는다 */
const STAR=(()=>{let sd=41;const sr=(a=1,b=0)=>{sd=(sd*16807)%2147483647;return b+(a-b)*sd/2147483647},L={TL:80,
    // 은하수의 한가운데 (s = 이어진 거리). star 셰이더의 식과 같아야 한다
    river:s=>5.2*Math.sin(s*.021)+2.6*Math.sin(s*.0093+1),
    // 별자리 : 천상열차분야지도처럼 동그라미와 줄로 그린다. [별(x,z,밝기), 줄]
    sky:[
     {s:[[-5.6,-3.2,1],[-3.4,-2.9,1],[-1.6,-1.9,1],[.2,-.9,.7],[.7,1.3,1],[3.7,1.7,1],[4.0,-.8,1]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},           // 북두칠성
     {s:[[-2.6,-3.6,1],[2.0,-3.2,1],[-.7,-.3,.8],[0,0,.8],[.7,.3,.8],[-1.9,3.4,1],[2.5,3.1,1.2],[-.1,1.3,.5],[-.2,2.0,.5]],l:[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,1],[3,7],[7,8]]}, // 삼수
     {s:[[-3.2,-3.4,.8],[-2.6,-2.0,.9],[-2.3,-.5,.8],[-.9,.1,1.3],[-.2,1.4,.8],[.2,3.0,.8],[1.3,4.0,.8],[2.7,3.8,.8],[3.5,2.6,.9],[3.0,1.7,.8]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9]]}, // 심수와 미수, 청룡의 꼬리
     {s:[[0,-2.0,1.5],[-1.0,-.9,.6],[.9,-1.0,.6],[1.6,1.6,.7],[-.2,1.8,.7]],l:[[0,1],[0,2],[1,2],[2,3],[3,4],[4,1]]},                                              // 직녀
     {s:[[0,0,1.5],[-1.1,-.9,.7],[1.0,.9,.7],[-2.6,1.6,.6],[2.4,-1.8,.6]],l:[[1,0],[0,2],[3,0],[0,4]]},                                                             // 견우
     {s:[[-1.0,-.6,.7],[-.3,-1.1,.7],[.5,-.8,.8],[.9,0,.7],[.2,.3,.9],[-.6,.4,.7],[1.8,.8,.6]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[3,6]]}]},                     // 묘수, 좀생이별
    H=(c,m)=>ATLAS.flat(c,m),
    rockT=ATLAS.tile(256,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4c6f58');g.addColorStop(.27,'#35544c');g.addColorStop(.36,'#7d7890');g.addColorStop(.6,'#5e5878');g.addColorStop(1,'#3a3558');x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<520;i++){const v=rnd(h);x.globalAlpha=.35;x.fillStyle=v<h*.31?['#6f9a78','#27443c','#86a878'][i%3]:['#9a94b2','#443e5e','#77709a'][i%3];x.fillRect(rnd(w),v,rnd(9,2),rnd(4,1))}x.globalAlpha=.45;x.strokeStyle='#2c2844';for(let i=0;i<34;i++){const u=rnd(w);x.lineWidth=rnd(2.6,.8);x.beginPath();x.moveTo(u,h*rnd(.5,.34));x.lineTo(u+rnd(12,-12),h);x.stroke()}x.globalAlpha=1},'#280000'),
    gran=H('#a9aebc','#380000'),post=H('#a8342a','#300000'),
    tileT=ATLAS.tile(128,64,(x,w,h)=>{x.fillStyle='#24465a';x.fillRect(0,0,w,h);for(let i=0;i<24;i++){const X=(i+.5)*w/24;x.fillStyle='#3f7088';x.fillRect(X-1.7,0,3.4,h);x.fillStyle='#86bcd0';x.fillRect(X-.8,0,1,h)}x.fillStyle='#e8c060';x.fillRect(0,h*.92,w,h*.08)},'#980000');
  // 떠 있는 바위섬 : 위는 이끼 낀 풀밭, 아래는 거꾸로 선 바위
  const isle=(M,r,h,dome=.12)=>{const p=sr(6.28),q=sr(6.28),K=(a,u)=>1+(.15*Math.sin(a*2+p)+.10*Math.sin(a*5+q))*Math.min(1,u*3)+.04*Math.sin(a*9+u*14);return M.surf(18,24,(u,v)=>{const a=v*6.28318,e=.32,t=u<e?u/e:(u-e)/(1-e),R=u<e?t:Math.max(.02,(1-t)**.75*(1+.12*Math.sin(t*15+a*2))),Y=u<e?dome*r*(1-t*t):-h*t;return[Math.sin(a)*R*r*K(a,u),Y,Math.cos(a)*R*r*K(a,u)]},rockT,(u,v)=>[v,u])};
  L.isle=[0,1,2].map(i=>isle(new Mesh(20),1,[1.5,1.15,1.9][i]));L.base=isle(new Mesh(4),1,.62,.02);
  // 육모정
  L.jeong=(()=>{const M=new Mesh(8);M.lathe(0,0,0,[[1.55,.0],[1.55,.26],[0,.27]],6,gran);for(let i=0;i<6;i++){const a=i*1.0472;M.box(Math.sin(a)*1.18,1.0,Math.cos(a)*1.18,.15,1.6,.15,post)}M.lathe(0,1.62,0,[[1.32,0],[1.32,.22]],6,CITY.danT);M.surf(7,48,(u,v)=>{const a=v*6.28318,k=((v*6)%1+1)%1,c=Math.abs(k-.5)*2,R=mix(.05,2.05,u)*(1/Math.cos((k-.5)*1.0472)*.866+.0)*(1+.05*c**4*u);return[Math.sin(a+.5236)*R,1.82+1.35*(1-u)**1.5+.24*c**5*u**3,Math.cos(a+.5236)*R]},tileT,(u,v)=>[(v*3)%1,u]);M.lathe(0,3.08,0,[[.03,.62],[.16,.42],[.07,.26],[.20,.12],[.14,0]],8,gold);return M})();
  // 계수나무 : 달빛을 머금은 은녹색
  L.laurel=(()=>{const M=new Mesh(10),lf=ATLAS.tile(128,128,(x,w,h)=>{x.fillStyle='#3a7a70';x.fillRect(0,0,w,h);for(let i=0;i<620;i++){x.fillStyle=['#6cb89c','#22564f','#b4e4c8','#468c7c'][i&3];x.beginPath();x.ellipse(rnd(w),rnd(h),rnd(4,1.5),rnd(2.4,1),rnd(3),0,7);x.fill()}},'#301400');tube(M,[[0,-.2,0],[.12,1.0,.05],[-.05,2.2,0]],u=>.30*(1-u*.5),wood,7);for(const[x,y,z,r]of[[0,3.0,0,1.35],[1.15,2.5,.35,.95],[-1.1,2.6,-.2,1.0],[.2,2.55,1.0,.95],[-.2,2.7,-1.05,.95]])FARM.puff(M,x,y,z,r,.78,lf);return M})();
  // 까치
  L.mag=(()=>{const M=new Mesh(230),bk=H('#1a1e2c','#a00000'),wt=H('#f2f4f8','#301000'),bl=H('#141f3c','#a00000');ball(M,0,0,0,.16,.15,.34,bk,5,8);ball(M,0,.05,-.36,.12,.12,.14,bk,5,7);M.face([[-.04,.06,-.47],[.04,.06,-.47],[0,.03,-.62]],bk);for(const s of[-1,1]){M.plate([[s*.08,-.22],[s*.55,-.30],[s*1.02,-.10],[s*.92,.10],[s*.50,.16],[s*.10,.16]],x=>.05+Math.abs(x)*.10,.03,bl);M.plate([[s*.14,-.10],[s*.34,-.14],[s*.36,.06],[s*.15,.10]],x=>.09+Math.abs(x)*.10,.03,wt)}M.plate([[-.09,.26],[.09,.26],[.06,1.02],[0,1.12],[-.06,1.02]],.02,.03,bl);return M})();
  // 견우와 직녀
  L.lover=[['#3a6ac8','#f0ece0','#1a1418'],['#d84a6a','#f4d468','#1a1418']].map(([a,b,c],k)=>{const M=new Mesh(3);M.lathe(0,0,0,[[.05,.98],[.17,.94],[.20,.66],[.13,.60]],10,H(b,'#200400'));M.lathe(0,0,0,k?[[.13,.66],[.30,.35],[.42,0]]:[[.13,.66],[.20,.35],[.20,0]],10,H(a,'#200400'));ball(M,0,1.12,0,.13,.14,.13,H('#f0c8a0','#200000'),6,8);ball(M,0,1.18,.03,.145,.11,.14,H(c,'#400000'),6,8);k?ball(M,0,1.12,.16,.07,.07,.06,H(c,'#400000'),4,6):M.lathe(0,1.22,0,[[.05,.18],[.11,.16],[.12,.02],[.27,0]],10,H(c,'#400000'));return M});
  // 하얀 반달 배 : 계수나무 한 그루와 토끼가 탔다
  L.boat=(()=>{const M=new Mesh(4),hu=ATLAS.tile(64,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff4cc');g.addColorStop(1,'#e8c878');x.fillStyle=g;x.fillRect(0,0,w,h)},'#403800'),wt=H('#f8f4f0','#281800'),pk=H('#f0a0a8','#200800');M.surf(20,10,(u,v)=>{const z=u*2-1,w=.62*Math.sqrt(Math.max(0,1-z*z))+.02,a=(v-.5)*3.1416;return[Math.sin(a)*w,.62*z*z-Math.cos(a)*w*.75,z*1.75]},hu,(u,v)=>[u,v]);M.surf(20,2,(u,v)=>{const z=u*2-1,w=.50*Math.sqrt(Math.max(0,1-z*z))+.01;return[(1-v*2)*w,.62*z*z-.14,z*1.62]},H('#c89a58','#200800'));
    tube(M,[[0,-.2,-.35],[.04,.7,-.35]],.07,wood,5);FARM.puff(M,0,1.05,-.35,.50,.8,H('#8fdcc0','#301400'));ball(M,0,.18,.55,.21,.24,.24,wt,7,9);ball(M,0,.50,.44,.16,.15,.16,wt,7,9);for(const s of[-1,1]){ball(M,s*.07,.78,.50,.045,.20,.06,wt,6,6);ball(M,s*.07,.52,.30,.025,.03,.02,pk,4,5)}tube(M,[[.15,.35,.5],[.95,-.35,.75]],.03,wood,5);return M})();
  L.lamp=(()=>{const M=new Mesh(24);M.lathe(0,0,0,[[.30,.0],[.30,.16],[.12,.22],[.10,.80],[.28,.90],[.28,.98]],6,gran);M.lathe(0,.98,0,[[.20,0],[.20,.34]],6,H('#ffd890','#20ff00'));M.lathe(0,1.32,0,[[.44,0],[.30,.16],[.06,.30],[.03,.46]],6,gran);return M})();
  return L})();

/* ---------- 풍경 ---------- */
let orbs=[],starN=0,starC=[],orbN=0;
const starW=()=>Math.min(44,F.wk*1.7+5);
// 떠 있는 섬 하나 : 위에 얹은 것들도 함께 일렁인다
function starIsle(x,z,r,kind){const L=STAR,fp=rnd(9),y=rnd(-11.5,-14),ry=rnd(6.28),any=a=>a[Math.random()*a.length|0],add=(m,dx,dz,s,o={})=>farm.push({m,x:x+dx,y:y+(o.dy??.10*r),z:z+dz,s,ry:o.ry??rnd(6.28),fp,c:o.c,g:o.g});
  farm.push({m:kind==9?L.base:any(L.isle),x,y,z,s:r,ry,fp});
  if(kind==9){const k=r/9,mint=[.86,1.0,1.22];const H=(m,dx,dz,s,rr=0,c=mint)=>add(m,dx*k,dz*k,s*k,{ry:rr,dy:.02*r,c});H(GORGE.hall,0,-2.0,.92,0);H(GORGE.dorm,-5.6,2.2,.66,1.5708);H(GORGE.dorm,5.6,2.2,.66,-1.5708);H(GORGE.pagoda,-2.6,3.4,.72,0,[1,1.05,1.2]);H(GORGE.pagoda,2.6,3.4,.72,0,[1,1.05,1.2]);H(GORGE.gate,0,6.9,.80);
    for(const s of[-1,1]){H(L.lamp,s*1.6,5.2,1.1,0,[1,1,1]);H(L.lamp,s*1.6,2.6,1.1,0,[1,1,1]);H(L.laurel,s*6.2,-4.2,.95,rnd(6),[1,1,1]);H(L.laurel,s*7.4,5.6,.62,rnd(6),[1,1,1])}return}
  if(kind==1)add(L.jeong,0,0,r*.33);else if(kind==2)add(L.laurel,0,0,r*.36);
  else if(kind==0){const n=1+(r>2.2)+(r>2.9);for(let i=0;i<n;i++){const a=i*2.3+ry;add(any(FARM.pine),Math.cos(a)*r*.34*(n>1),Math.sin(a)*r*.34*(n>1),r*rnd(.42,.32),{c:[.62,.95,.85]})}}
  else if(kind==3)add(L.lamp,0,0,r*.46);
  if(kind<3&&r>2)add(L.lamp,r*.55,r*.45,r*.24,{dy:.05*r})}
function addStar(z){const L=STAR,o={x:0,y:0,z},n=starN++,ph2=G&&state!='title'&&G.ph==1,W=starW(),abs=s=>z+s-E.scroll,riv=s=>L.river(abs(s));lands.push(o);const pal=ph2&&n%2==0,bridge=!ph2&&n%2==1,spots=[];
  if(pal){const s=40,x=riv(s)*.35;starIsle(x,z+s,Math.min(9.5,F.wk*.86),9);spots.push([x,s,12])}
  if(bridge){const s=44;farm.push({mb:1,x:riv(s),y:SEA+1.2,z:z+s,s:1,sl:Math.cos(abs(s)*.021)*.10+Math.cos(abs(s)*.0093+1)*.024});spots.push([riv(s),s,7],[riv(s)-11,s,4],[riv(s)+11,s,4])}
  // 섬 : 강을 막지 않게 바깥쪽에 둔다
  for(let i=0,k=0;i<90&&k<(ph2?5:6)*(W>26?1.8:1);i++){const s=rnd(78,2),sd=Math.random()<.5?-1:1,r=rnd(3.3,1.3),x=riv(s)+sd*rnd(Math.max(9,W-2),6.2);if(Math.abs(x)>W||Math.abs(x)<4||spots.some(p=>Math.hypot(p[0]-x,p[1]-s)<p[2]+r+1.2))continue;spots.push([x,s,r]);starIsle(x,z+s,r,r<1.8?3:[0,1,2,0][(k+n)%4]);k++}
  // 별자리
  for(let i=0;i<2;i++){if(!starC.length)starC=[0,1,2,3,4,5].sort(()=>Math.random()-.5);const c=starC.pop(),s=14+i*40+rnd(8,-8),r=riv(s),x=clamp(r+(r>0?-1:1)*rnd(8.5,5.5),-W*.62,W*.62);farm.push({cs:L.sky[c],x,y:SEA+.4,z:z+s,s:rnd(1.05,.85),ry:rnd(.7,-.7)})}
  if(!ph2&&n%2==0){const s=rnd(66,22);farm.push({m:L.boat,x:riv(s),y:SEA+.7,z:z+s,s:1.15,ry:rnd(.3,-.3),bt:1,fp:rnd(9)})}}
// 먼 천체 : 0 고리 행성, 1 달, 2 푸른 행성, 3 나선 은하. 아주 깊은 곳에 있어 천천히 흐른다
function addOrb(z){const ph2=G&&state!='title'&&G.ph==1,T=ph2?[1,3]:[0,3,2,1],ty=T[orbN++%T.length],r={0:12,1:ph2?25:13,2:10,3:26}[ty]*rnd(1.1,.92),w=F.wk*2.1;orbs.push({x:(orbN&1?-1:1)*rnd(w*.62,w*.28)*(ph2&&ty==1?.6:1),y:0,z,r,ty})}
function starScape(init){if(init){lands=[];farm=[];vill=[];orbs=[];starC=[];starN=0;orbN=0;let z=F.bot+30;while(z>-80*(G?.intro?3.4:1.9)){z-=80;addStar(z)}for(let q=F.bot-6;q>-420;q-=rnd(112,96))addOrb(q)}
  const v=scr();if(!init)for(const a of[lands,farm,orbs])for(const o of a)o.z+=v;
  const end=F.bot+34;lands=lands.filter(o=>o.z<end);farm=farm.filter(o=>o.z<end+6);orbs=orbs.filter(o=>o.z<F.bot+90);const far=G?.clear>=CL.cam?-330:-96;for(let m;(m=Math.min(...lands.map(o=>o.z)))>far;)addStar(m-80);for(let m;(m=Math.min(...orbs.map(o=>o.z)))>-330;)addOrb(m-rnd(112,96));
  // 별똥별 : 싸우는 높이보다 한참 아래에서 가끔 스친다
  if(state!='pause'&&time%70==0&&Math.random()<.6){const s=Math.random()<.5?-1:1,q=rnd(1.3,.8);part({k:4,x:-s*rnd(F.wk*1.6,2),y:-14.5,z:rnd(Z(.6),Z(-.3)),vx:s*q,vz:q*rnd(.6,.2),s:.055,st:44,life:34,r:.42,g:.62,b:1.0,dr:1})}}
function drawStar(t){const T=M4.trs,L=STAR,low=view.c>.02||G?.intro,far=low?-190:F.top-26;E.isl=orbs.filter(o=>o.z<F.bot+70&&o.z>(low?-420:-150)).sort((a,b)=>b.z-a.z).slice(0,4).map(o=>[o.x,o.z,o.r,o.ty]);
  for(const o of farm){if(o.z<far||o.z>GFX.eye[2]+4)continue;
    if(o.cs){const c=Math.cos(o.ry)*o.s,s=Math.sin(o.ry)*o.s,P=o.cs.s.map(p=>[o.x+p[0]*c-p[1]*s,o.y,o.z+p[0]*s+p[1]*c,p[2]]),f=low?Math.min(1,Math.max(0,(o.z+150)/60)):1;for(const[a,b]of o.cs.l){const A=P[a],B=P[b],d=sub3(B,A),l=Math.hypot(...d),e=.34/l;if(l>1)GFX.ribbon([mix3(A,B,e),mix3(A,B,1-e)].map(p=>p.slice(0,3)),()=>.035,()=>[.22*f,.29*f,.46*f,-1])}
      for(const[i,p]of P.entries()){const w=(.8+.2*Math.sin(t*.05+i*2))*f;GFX.sp(0,p[0],p[1],p[2],.27,.40*w,.50*w,.80*w,1,2,0,1,.16);GFX.sp(0,p[0],p[1],p[2],.62+.5*p[3],.16*w*p[3],.24*w*p[3],.52*w*p[3],1,0);GFX.sp(0,p[0],p[1],p[2],.15,.6*w,.72*w,1.0*w,1,0)}continue}
    if(o.mb){// 까치 떼가 이어 놓은 다리
      if(low&&o.z<-120)continue;for(let i=0;i<29;i++)for(let j=0;j<3;j++){const u=i/14-1,x=o.x+u*11.5,a=t*.10+i*1.7+j*2.1;GFX.put(L.mag,T(x,o.y+2.5*(1-u*u)+.08*Math.sin(a),o.z+(j-1)*.72+u*11.5*o.sl+.05*Math.sin(a*.7),1.0,((i+j)&1?.12:-.12)+(j==1?0:3.1416*(j>1)),0,Math.sin(a*1.6)*.16),0,.16)}
      for(const k of[0,1])GFX.put(L.lover[k],T(o.x+(k?.75:-.75),o.y+2.72,o.z,1.25,k?-1.2:1.2),0,.12);GFX.sp(0,o.x,o.y+3,o.z,2.6,.18,.16,.10,1,0);continue}
    const p=GFX.project(o.x,o.y+1,o.z),m=.15+.05*o.s;if(p[0]<-m||p[0]>1+m||!low&&(p[1]<-m||p[1]>1+m))continue;const b=Math.sin(t*.012+(o.fp||0))*.22,c=o.c||[1,1,1];
    if(o.bt){const a=Math.atan(L.river(o.z-E.scroll+1)-L.river(o.z-E.scroll-1))*.5;o.x=L.river(o.z-E.scroll);GFX.put(o.m,T(o.x,o.y+b*.6,o.z,o.s,a+o.ry,0,Math.sin(t*.02+o.fp)*.08),0,.35);GFX.sp(0,o.x,o.y,o.z,2.7,.26,.24,.15,1,0);continue}
    GFX.put(o.m,T(o.x,o.y+b,o.z,o.s,o.ry),0,0,...c);if(o.m==L.lamp)GFX.sp(0,o.x,o.y+b+1.15*o.s,o.z,1.5*o.s,.42,.28,.12,.8,0)}}
