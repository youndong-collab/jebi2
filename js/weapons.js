'use strict';
/* 무기 : 주포 1~6단계와 보조무기 0~6번 각 1~6단계. 규칙과 단계별 수치는 1편을 따르고, 표현은 입체로 새로 만들었다
   주포는 힘 아이템을 PUP 개 모을 때마다 한 단계 오른다 (G.p.pow 단계, G.p.pn 모은 개수). 3초 무적은 하나를 집을 때마다 받는다
   G.sub = {id 번호, lv 단계, am 남은 탄}
   탄을 다 쓰면 같은 무기의 한 단계 아래로 내려가 절반의 탄으로 시작하고, 1단계에서 다 쓰면 0번이 된다. 같은 무기를 집으면 한 단계 오르고 탄이 가득 찬다 */
const WN=['바람개비','깃털 유도탄','달 방패','번개','물결파','불꽃','종소리'],FN=['회오리 제비','깃털 제비','달빛 제비','번개 제비','물결 제비','불새','범종 제비','황금 제비'];
const WG=[[.75,1.5,.45],[.35,1.6,.8],[.95,1.05,1.7],[1.9,1.5,.55],[.35,.95,2.1],[2.2,.85,.25],[.4,1.6,1.45],[2.2,1.5,.45]]; // 빛깔 (7은 황금 제비)
const A=(v,...a)=>a[v-1],SD=1.7,PX=.115; // SD 2편 적의 체력에 맞춘 피해 배율, PX 1편 1픽셀의 크기
const MOON=[[2,1.8,18],[2,2.4,19],[3,2.4,20],[3,3,21],[4,3.1,23],[5,3.6,26]];
const PUP=3;
const formId=()=>!G?-1:G.sub.lv==6?G.sub.id:G.p.pow==6?7:-1,shipMesh=()=>{const i=formId();return i<0?SHIP:SHIPS.forms[i]};

/* ---------- 아이템 ---------- */
function transform(i){const p=G.p;say(FN[i],i==7?'주포 최고 단계':WN[i]+' 최고 단계',130);SND.sfx('max');G.shake=Math.max(G.shake,8);p.morph=40;GFX.flash=Math.max(GFX.flash,.22);const c=WG[i];
  for(let k=0;k<3;k++)part({x:p.x,y:.1,z:p.z,s:.5+k*.5,ds:.34+k*.1,life:34+k*6,k:2,r:c[0]*1.7,g:c[1]*1.7,b:c[2]*1.7,pr:.10});for(let k=0;k<34;k++){const a=k/34*6.283,q=FIVE[k%4],v=rnd(.34,.18);part({k:4,x:p.x,z:p.z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,s:.07,st:9,life:rnd(44,26)|0,r:q[0]*2.4,g:q[1]*2.4,b:q[2]*2.4,dr:.955})}}
function takeP(){const p=G.p,o=formId();p.inv=Math.max(p.inv,180);p.sh=180;if(p.pow<6&&++p.pn<PUP){if(G.t-(p.up??-99)>45)toast(`힘 ${p.pn}/${PUP} · 3초 무적`)}else if(p.pow<6){p.pn=0;p.pow++;p.up=G.t;const n=formId();toast(`주포 ${p.pow}단계 · 3초 무적`);if(n==7&&o!=7)transform(7);else SND.sfx('up')}else{G.score+=1500;toast('3초 무적 · +1,500')}hud()}
const FULL=id=>id==0?0:id==2?60:99,HALF=id=>Math.ceil(FULL(id)/2);
function takeSub(id){const S=G.sub,same=S.id==id,o=S.lv,was=formId();let v=same?Math.min(6,S.lv+1):Math.max(1,S.lv-2);
  G.sub={id,lv:v,am:same?FULL(id):id==2?HALF(id):id?65:0};const now=formId();
  if(now>=0&&now!=was&&now<7)transform(now);else{toast(`${id}번 ${WN[id]} ${v}단계${v<o?` · ${o-v}단계 내려감`:v>o?' · 한 단계 올라감':same&&id?' · 탄 가득':''}`);SND.sfx(v<o?'down':'item')}
  G.p.sc=0;hud()}
function useAmmo(n){const S=G.sub;if(!S.id||(G.dev&&DV.inf))return;S.am-=n;if(S.am<=.001){if(S.lv>1){G.sub={id:S.id,lv:S.lv-1,am:HALF(S.id)};toast(`${WN[S.id]} ${S.lv-1}단계로 내려감`)}else{G.sub={id:0,lv:1,am:0};toast(`${WN[S.id]} 탄을 다 썼습니다`)}SND.sfx('down')}hudLater=1}

/* ---------- 쏘기 ---------- */
// on : 0 쏘지 않음, 1 화면을 누르는 동안(표적이 있을 때만 탄을 쓴다), 2 보조무기 단추를 직접 누름(언제나 쏜다)
function fire(p,on){if(p.cd>0){p.cd--;return}if(!on)return;p.cd=5;SND.sfx('shot');const L=p.pow,V=1.02*F.sk,g=L>5?1:0,s=(dx,a=0,d=1,w=1)=>G.ms.push({k:0,x:p.x+dx,z:p.z-1,vx:Math.sin(a)*V,vz:-V*Math.cos(a),d,w,g});
  s(.52,0,g?1.4:1);s(-.52,0,g?1.4:1);if(L==2)s(0);if(L>2&&L<6){s(.2);s(-.2)}if(L>3){s(.75,.10);s(-.75,-.10)}if(L>4){s(.9,.2);s(-.9,-.2)}if(g)s(0,0,3.2,2.1);
  for(const x of[-.52,.52])part({x:p.x+x,y:.15,z:p.z-1.05,s:.42,life:3,r:g?2.4:1.3,g:g?1.7:1.6,b:g?.6:2})}
function fireSub(p,on){const S=G.sub,id=S.id,v=S.lv,mx=v>5;if(p.sc>0){p.sc--;return}if(id==2||!on)return; // 달 방패는 단추 없이 언제나 돈다
  if(id==0){if(G.ms.filter(m=>m.k==10).length>=A(v,2,2,3,3,4,5))return;p.sc=A(v,16,15,13,12,11,9);const s=G.side=-(G.side||1),q=F.L/30;G.ms.push({k:10,x:p.x+s*.7,z:p.z-.6,vx:s*rnd(.13,.04),vz:-.60*q,g:.0112*q,d:A(v,1.5,2,2.2,2.7,3,3.4)*SD*1.5,r:(12+v*1.7)*PX*.5,hit:new Set,cut:mx?99:0,lv:v,tr:[],t:0});SND.sfx('spin');return}
  const T=foes(p.x,p.z);if(!T.length&&on<2)return;
  if(id==1){const n=A(v,2,2,3,3,4,5);p.sc=20;for(let i=0;i<n;i++){const o=i-(n-1)/2;G.ms.push({k:1,x:p.x+o*.55,z:p.z+.2,vx:o*.16,vz:.07,t:0,tr:[],d:A(v,1.7,2.1,1.8,2.2,2.1,2.3)*SD,r:.32,cut:mx?2:0,lv:v})}SND.sfx('feather');useAmmo(1)}
  else if(id==3){p.sc=24;const P=[[p.x,.2,p.z-1]],L=[];let c={x:p.x,z:p.z};const d=A(v,3,3.75,4.2,4.8,5.55,6.75)*SD;for(let i=0;i<A(v,2,2,3,4,5,6)&&T.length;i++){T.sort((a,b)=>(a.x-c.x)**2+(a.z-c.z)**2-(b.x-c.x)**2-(b.z-c.z)**2);c=T.shift();P.push([c.x,.2,c.z]);L.push(c)}if(!L.length)P.push([p.x+rnd(1.5,-1.5),.2,F.top]);
    for(const e of L){hurt(e,d);part({x:e.x,y:.3,z:e.z,s:1.7+v*.12,life:9,r:2.6,g:2.2,b:1.1});for(let k=0;k<3;k++){const a=rnd(6.28);part({k:4,x:e.x,z:e.z,vx:Math.cos(a)*.22,vz:Math.sin(a)*.22,s:.05,st:7,life:12,r:3,g:2.4,b:1.2,dr:.9})}}
    if(mx)for(const b of G.eb)for(let i=1;i<P.length;i++)if(!b.dead&&segD(b.x,b.z,P[i-1][0],P[i-1][2],P[i][0],P[i][2])<1.3)wipe(b);G.bolts.push({P,t:13,T:13,lv:v});SND.sfx('zap');useAmmo(1)}
  else if(id==4){p.sc=22;const w=A(v,28,34,40,46,52,58)*PX*.5,d=A(v,3.6,4.6,5.6,6.8,8,9)*SD,W=(x,vx,w,d,c)=>G.ms.push({k:11,x,z:p.z-1.2,vx,vz:-.44*F.sk,w,d,hit:new Set,cut:c?99:0,lv:v,t:0,th:mx?.8:.45});W(p.x,0,w,d,mx);if(mx)for(const s of[-1,1])W(p.x+s*w*.9,s*.085,w*.55,d*.5,1);SND.sfx('wave');useAmmo(1)}
  else if(id==5){p.sc=5;const n=A(v,2,2,3,3,4,5),d=A(v,.64,.8,.72,.84,.82,.86)*SD;for(let i=0;i<n;i++){const a=(n<2?0:i/(n-1)-.5)*(.17+v*.036)+rnd(.05,-.05),V=(.52+v*.012)*F.sk*rnd(1.06,.95);G.ms.push({k:12,x:p.x+Math.sin(a)*.7,z:p.z-1,vx:Math.sin(a)*V,vz:-Math.cos(a)*V,t:0,L:36+4*v,d,hit:new Set,cut:mx?99:0,lv:v,r0:rnd(6),sd:rnd(30)|0})}SND.sfx('flame');useAmmo(.2)}
  else if(id==6){p.sc=A(v,80,76,72,68,64,58);G.rings.push({x:p.x,z:p.z-.4,r:.6,m:A(v,86,100,115,130,148,175)*PX*1.12*F.sk,hit:new Set,d:A(v,5,6,7,8,9,11)*SD,lv:v,t:0});G.shake=Math.max(G.shake,mx?9:3);SND.sfx('bell',v);useAmmo(3)}}
const segD=(x,z,a,b,c,d)=>{const u=c-a,w=d-b,k=clamp(((x-a)*u+(z-b)*w)/(u*u+w*w||1),0,1);return Math.hypot(x-a-u*k,z-b-w*k)};
const wipe=b=>{b.dead=1;G.score+=10;part({x:b.x,z:b.z,s:.6,life:11,r:1.3,g:1.1,b:.7});part({k:2,x:b.x,z:b.z,s:.2,ds:.05,life:12,r:1.1,g:1,b:.7,pr:.2})};

/* ---------- 움직임과 명중 ---------- */
function stepWeapons(p){const T=foes(p.x,p.z),off=F.wk*1.9;
  for(const m of G.ms){m.t=(m.t||0)+1;let rx=.12,rz=.4;
    if(m.k==1){const e=near1(T,m);if(e){const a=Math.atan2(e.z-m.z,e.x-m.x),v=Math.min(.62,.12+m.t*.022)*F.sk;m.vx+=(Math.cos(a)*v-m.vx)*.14;m.vz+=(Math.sin(a)*v-m.vz)*.14}else{m.vz-=.03;m.vx*=.96}m.tr.unshift([m.x,.1,m.z]);if(m.tr.length>12)m.tr.pop();if(m.t>130)m.dead=1;rx=rz=m.r}
    else if(m.k==10){const up=m.vz<0;m.vz=Math.min(.52*F.L/30,m.vz+m.g);if(up&&m.vz>=0)m.hit.clear();if(m.vz>=0){m.vx=clamp((p.x-m.x)*.08,-.4,.4);if(!p.dead&&Math.hypot(m.x-p.x,m.z-p.z)<1.3)m.dead=1}m.tr.unshift([m.x,0,m.z]);if(m.tr.length>14)m.tr.pop();rx=rz=m.r}
    else if(m.k==11){rx=m.w;rz=m.th+.3;if(m.t%3==0)part({k:3,x:m.x+rnd(m.w,-m.w),y:-.3,z:m.z+.5,vz:.03,s:rnd(.7,.4),ds:.02,life:18,r:.55,g:.8,b:1.1,a:.5,rot:rnd(6)})}
    else if(m.k==12){m.vx*=.976;m.vz*=.976;if(m.t>=m.L)m.dead=1;rx=rz=.25+.75*m.t/m.L}
    m.x+=m.vx;m.z+=m.vz;if(m.z<F.top-3||m.z>F.bot+4||Math.abs(m.x)>off)m.dead=1;
    if(m.cut)for(const b of G.eb)if(m.cut>0&&!b.dead&&Math.abs(b.x-m.x)<rx+.45&&Math.abs(b.z-m.z)<rz+.45){wipe(b);m.cut--}
    for(const e of T){if(m.dead)break;if(e.dead||e.off||Math.abs(e.x-m.x)>e.rx+rx||Math.abs(e.z-m.z)>e.rz+rz)continue;if(m.hit){if(m.hit.has(e))continue;m.hit.add(e)}else m.dead=1;const big=m.k==11||m.k==12;spark(big?clamp(m.x,e.x-e.rx,e.x+e.rx):m.x,big?e.z+e.rz*.6:m.z,m.k==0?(m.g?[2.8,1.9,.7]:[2.2,1.7,.9]):WG[m.k==1?1:m.k-(m.k==10?10:7)].map(v=>v*1.5));hurt(e,m.d);SND.sfx('hit')}}
  // 달 방패
  p.mo=[];if(G.sub.id==2&&!p.dead&&view.k>=1){const[n,d,r]=MOON[G.sub.lv-1],R=r*PX;for(let i=0;i<n;i++){const a=G.t*.085+i/n*6.283,m={x:p.x+Math.cos(a)*R,z:p.z+Math.sin(a)*R};p.mo.push(m);
      for(const b of G.eb)if(!b.dead&&G.sub.id==2&&Math.hypot(b.x-m.x,b.z-m.z)<1.05){wipe(b);guard(m);useAmmo(1)}
      for(const e of T)if(G.sub.id==2&&!e.dead&&!e.off&&G.t-(e.mc??-99)>=18&&Math.abs(e.x-m.x)<e.rx+.75&&Math.abs(e.z-m.z)<e.rz+.75){e.mc=G.t;guard(m);hurt(e,d*3.6*SD);useAmmo(1)}}}
  // 종소리
  for(const r of G.rings){r.t++;r.r+=(r.m-r.r)*.045+.05;for(const b of G.eb)if(!b.dead&&(b.x-r.x)**2+(b.z-r.z)**2<r.r**2)wipe(b);for(const e of T)if(!e.dead&&!e.off&&!r.hit.has(e)&&Math.hypot(e.x-r.x,e.z-r.z)<r.r+e.rx*.7){r.hit.add(e);hurt(e,r.d*2);spark(e.x,e.z,WG[6])}if(r.t>46)r.dead=1}
  for(const b of G.bolts)if(!--b.t)b.dead=1}
const guard=m=>{SND.sfx('guard');part({x:m.x,z:m.z,s:1.5,life:9,r:1.4,g:1.5,b:2.6});part({k:2,x:m.x,y:.2,z:m.z,s:.4,ds:.09,life:14,r:1.2,g:1.3,b:2.2,pr:.14})};
const near1=(T,m)=>{let b=null,q=1e9;for(const e of T){if(e.dead||e.off)continue;const d=(e.x-m.x)**2+(e.z-m.z)**2;if(d<q){q=d;b=e}}return b};

/* ---------- 그리기 ---------- */
const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
function drawWeapons(t){const p=G.p,sp=GFX.sp;
  for(const m of G.ms){if(m.k==0){if(m.g)sp(1,m.x,.1,m.z,.12*m.w+.03,2.6,1.55,.4,1,5,Math.atan2(m.vz,m.vx),m.w>1?6.5:5.4);else sp(1,m.x,.1,m.z,.13,.45,1.25,2.6,1,5,Math.atan2(m.vz,m.vx),5.4)}
    else if(m.k==1){const c=WG[1],mx=m.lv>5;GFX.ribbon([[m.x,.1,m.z],...m.tr],k=>(mx?.19:.12)*(1-k),k=>[c[0]*(1-k)*(mx?1.4:1),c[1]*(1-k),c[2]*(1-k)*(mx?1.5:1),-1]);GFX.put(FEATH,M4.trs(m.x,.1,m.z,.84+m.lv*.05,-Math.atan2(m.vz,m.vx)-1.571,0,Math.sin(m.t*.35)*.5),0,.35);sp(1,m.x,.1,m.z,mx?1.1:.7,.12,.5,.25,.8,0)}
    else if(m.k==10){const c=WG[0],mx=m.lv>5,s=m.r*1.12;GFX.ribbon([[m.x,0,m.z],...m.tr],k=>m.r*.75*(1-k),k=>[c[0]*.45*(1-k)**2,c[1]*.45*(1-k)**2,c[2]*.4*(1-k)**2,-1]);GFX.put(PINW,M4.trs(m.x,.15,m.z,s,t*.55,.25,0),0,.30);sp(1,m.x,.1,m.z,s*2.1,.18,.30,.08,.8,0);if(mx)sp(1,m.x,.2,m.z,s*1.35,1.3,1.5,.4,.9,2,0,1,.10)}
    else if(m.k==11){const mx=m.lv>5,f=Math.min(1,m.t/6),P=(o,b)=>[...Array(17)].map((_,i)=>{const s=i/8-1;return[m.x+s*m.w*f,.1+(1-s*s)*.35,m.z+o+s*s*b*m.w*.42+Math.sin(i*1.7+t*.35)*.05]}),e=k=>Math.sin(Math.PI*clamp(k,.02,.98))**.6;
      GFX.ribbon(P(.55,1),k=>(mx?1.0:.62)*e(k),k=>[.02,.16*e(k),.62*e(k),-1]);GFX.ribbon(P(.22,1),k=>(mx?.5:.32)*e(k),k=>[.08*e(k),.55*e(k),1.5*e(k),-1]);GFX.ribbon(P(0,1),k=>(mx?.17:.11)*e(k),k=>[1.3*e(k),1.9*e(k),2.4*e(k),-1]);if(mx)GFX.ribbon(P(1.1,1.1),k=>.12*e(k),k=>[.5*e(k),1.2*e(k),1.9*e(k),-1])}
    else if(m.k==12){const k=m.t/m.L,f=1-k,a=Math.atan2(m.vz,m.vx)+Math.sin(m.t*.5+m.r0)*.16*k,w=.26+.62*k;sp(1,m.x,.1,m.z,w*1.35,(1.9-.5*k)*f,(.72-.52*k)*f,(.16-.14*k)*f,1,6,a,2.3-.7*k,m.sd+k);sp(1,m.x,.05,m.z,w*2.2,.20*f,.06*f*f,.01*f,1,0);if(m.sd%2)sp(0,m.x,.05,m.z,.3+.75*k,1.9*f,(.85-.65*k)*f,.16*f,.7*Math.min(1,k*4)*f,3,m.r0+m.t*.05,1,m.sd+Math.min(.98,k));if(m.lv>5&&m.sd%3==0)sp(1,m.x,.2,m.z,.09,3,1.9,.6,f,4,Math.atan2(m.vz,m.vx),5)}}
  // 달 방패 : 궤도의 빛 꼬리와 초승달 빛
  if(p.mo?.length&&!p.dead&&G.sub.id==2){const[n,,r]=MOON[G.sub.lv-1],R=r*PX,mx=G.sub.lv>5,T0=(G.t-1+(t%1||1))*.085,low=G.sub.am<8?.55+.45*Math.sin(t*.4):1;for(let i=0;i<n;i++){const a=T0+i/n*6.283,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R,s=1.02+G.sub.lv*.05;GFX.put(MOONB,M4.trs(x,.1,z,s,t*.03+i,.3),0,.02);sp(1,x,.1,z,s*1.55,.12*low,.15*low,.32*low,.9,0);sp(1,x,.2,z,s*.62,.5*low,.6*low,1.3*low,1,2,0,1,.10);
        GFX.ribbon([...Array(12)].map((_,k)=>{const b=a-k*(mx?.085:.06);return[p.x+Math.cos(b)*R,.05,p.z+Math.sin(b)*R]}),k=>.3*(1-k),k=>[.55*(1-k)**2*low,.62*(1-k)**2*low,1.2*(1-k)**2*low,-1])}if(mx)sp(1,p.x,.05,p.z,R,.30,.34,.7,.8,2,0,1,.05)}
  for(const b of G.bolts){const a=Math.min(1,b.t/7),mx=b.lv>5;b.P[0][0]=p.x;b.P[0][2]=p.z-1;for(let r=0;r<(mx?5:3);r++){const P=[];b.P.forEach((q,i)=>{if(!i){P.push(q);return}const o=b.P[i-1],n=7;for(let k=1;k<=n;k++){const j=k<n?(r?.62:.3)*(mx?1.3:1):0;P.push([mix(o[0],q[0],k/n)+rnd(j,-j),.25,mix(o[2],q[2],k/n)+rnd(j,-j)])}});GFX.ribbon(P,()=>r?.045:mx?.2:.12+b.lv*.008,()=>r?[1.1*a,.8*a,1.6*a,-1]:[3.4*a,2.7*a,1.1*a,-1])}}
  // 종소리 : 퍼지는 음파와 종의 환영
  for(const r of G.rings){const k=r.t/46,f=1-k,c=WG[6],mx=r.lv>5;for(let i=0;i<(mx?5:3);i++){const R=r.r*(1-i*.13);if(R<.3)continue;const q=mx?mul(FIVE[i%4],1.5):c;sp(1,r.x,.1,r.z,R,q[0]*f*(1-i*.15),q[1]*f*(1-i*.15),q[2]*f*(1-i*.15),1,2,0,1,mx?.075:.055)}sp(1,r.x,.0,r.z,r.r*1.1,c[0]*.18*f,c[1]*.18*f,c[2]*.18*f,1,0);
    const s=(mx?1.75:1.0)+ease(k*1.6)*(mx?.9:.35),h=f>.25?1:f*4;GFX.put(BELL,M4.trs(r.x,2.4,r.z-.4,s*h,0,.95,Math.sin(r.t*.32)*.30*f),0,.45);if(mx)for(let i=0;i<10;i++){const a=i*.628+k*.5,q=FIVE[i%4],l=r.r*.8;GFX.ribbon([[r.x+Math.cos(a)*1.2,.3,r.z+Math.sin(a)*1.2],[r.x+Math.cos(a)*l,.3,r.z+Math.sin(a)*l]],k=>.05+.5*k,k=>[...mul(q,.55*f*(1-k)),-1])}}}
