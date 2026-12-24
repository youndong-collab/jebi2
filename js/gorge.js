'use strict';
/* 단풍 협곡 : 맑은 계곡물이 바위 사이로 굽이치고 양옆 비탈은 단풍 숲이다. 뒤 구간에는 산사가 나온다
   땅은 물가에서 비탈까지 높낮이가 있는 조각 다섯 가지(0~3 골짜기, 4 산사)이고, 앞뒤 끝 모양이 같아 아무 순서로나 이어진다
   색은 gl.js의 gorge가 칠한다. 꼭짓점마다 물가까지의 거리(rv)와, 물에서는 바위까지, 뭍에서는 등산로까지의 거리(rk)를 넣어 둔다 */
const GORGE=(()=>{const TL=80,GY=.35,L={TL,GY,N:5,tiles:[],YD:[-3.15,40,8.35,21]};
  const w=z=>Math.sin(clamp(z/TL,0,1)*Math.PI)**2,mid=z=>ease(z/22)*(1-ease((z-58)/22)),
    river=(t,z)=>[5.0*w(z),-6.4*w(z)*Math.sin(z*.0785),4.8*w(z)*Math.sin(z*.1178+.6),-4.6*w(z),8.9*mid(z)][t],half=(t,z)=>2.05+(t==4?-.45*w(z):.5*Math.sin(z*.157)*(t-1.5)*.7),
    slope=(t,z)=>(river(t,z+.3)-river(t,z-.3))/.6,hy=(t,z)=>Math.hypot(1,slope(t,z)),
    dist=(t,x,z)=>(Math.abs(x-river(t,z))-half(t,z))/hy(t,z),bank=(t,z,s,d)=>river(t,z)+s*(half(t,z)+d*hy(t,z)),
    // 등산로 : 늘 물 왼쪽을 따라가고, 산사에서는 마당 가운데로 지난다
    path=(t,z)=>mix(bank(t,z,-1,3.3),-3.15,t==4?ease(z/17)*(1-ease((z-63)/17)):0),
    yard=(x,z)=>{const[a,b,c,d]=L.YD;return Math.max(Math.abs(x-a)-c,Math.abs(z-b)-d)},
    // 화면 밖 양옆은 높은 산줄기 : 낮게 나는 장면에서만 보인다
    ridge=(x,z)=>{const a=Math.abs(x);return a<33?0:26*ease((a-33)/31)*(1+.26*Math.sin(z*.0785*2+(x>0?1:3))*w(z)*ease((64-a)/12))},
    high=(t,x,z)=>{const d=dist(t,x,z);if(d<=0)return 0;let y=.45*ease(d/.9)+.55*ease((d-1.4)/2.2);if(d>4.4)y+=10*(1-Math.exp(-(d-4.4)*.085))*(1+.24*Math.sin(z*.236+t*2.1+(x>0?0:1.7))*w(z)*(1-ease((d-22)/16)));if(t==4){const o=yard(x,z);y=mix(y,z<36?2.55:1.65,1-ease(o/3))}return y+ridge(x,z)};
  Object.assign(L,{river,half,slope,dist,bank,path,yard,high});
  // 바위 : 조각마다 자리가 정해져 있고, 물에 닿은 바위 둘레에는 거품이 인다. [x, z, 반지름, 모양, 방향]
  let sd=77;const sr=(a=1,b=0)=>{sd=(sd*16807)%2147483647;return b+(a-b)*sd/2147483647};
  L.rocks=[...Array(5)].map((_,t)=>{const R=[];for(let i=0;i<26;i++){const wet=i<12,z=sr(78,2),s=sr()<.5?-1:1,r=wet?sr(1.15,.45):sr(1.5,.4),d=wet?sr(.3,-1.7):sr(2.6,.2),x=bank(t,z,s,d);if(!wet&&Math.abs(x-path(t,z))<r+.8||t==4&&yard(x,z)<r+.4||R.some(o=>Math.hypot(o[0]-x,o[1]-z)<(o[2]+r)*.8))continue;R.push([x,z,r,sr(3)|0,sr(6.28)])}return R});
  L.finish=()=>{if(L.tiles.length)return;const OUT=[0,.45,.95,1.6,2.5,3.6,4.8,6.4,8.4,11,14,18,24,31,39,48,-1],n=64;
    for(let t=0;t<L.N;t++){const v=[],rk=(x,z)=>{let m=9;for(const[a,b,r]of L.rocks[t]){const dz=z-b;m=Math.min(m,Math.hypot(x-a,dz>0?dz*.5:dz)-r)}return m},
        at=(x,z)=>{const e=.2,y=high(t,x,z),d=dist(t,x,z);return[x,y,z,...(d<=0?[0,1,0]:norm3([high(t,x-e,z)-high(t,x+e,z),2*e,high(t,x,z-e)-high(t,x,z+e)])),d]},quad=(P,f)=>{for(const k of[0,1,2,1,3,2])v.push(...P[k],f(P[k][0],P[k][2]))},pd=(x,z)=>Math.abs(x-path(t,z));
      for(let j=0;j<n;j++){const Z=[j*TL/n,(j+1)*TL/n];for(let i=0;i<8;i++){const P=[];for(const z of Z)for(const e of[i,i+1]){const c=river(t,z)+(e/4-1)*half(t,z);const p=at(c,z);p[6]=Math.min(0,p[6]);P.push(p)}quad(P,rk)}
        for(const s of[-1,1])for(let i=0;i<OUT.length-1;i++){const P=[];for(const z of Z)for(const e of[i,i+1])P.push(at(OUT[e]<0?s*64:bank(t,z,s,OUT[e]),z));quad(P,pd)}}
      L.tiles.push(GFX.ground(new Float32Array(v)))}
    const flat=(x0,x1,z0,z1)=>GFX.ground(new Float32Array([[x0,z0],[x1,z0],[x0,z1],[x1,z0],[x1,z1],[x0,z1]].flatMap(([x,z])=>[x,Math.abs(x)<30?9:36.4,z,...(Math.abs(x)<30||Math.abs(x)>64?[0,1,0]:norm3([x>0?-.7:.7,1,0])),60,99])));L.side=[flat(-900,-64,-1300,200),flat(64,900,-1300,200)];L.ahead=[flat(-64,-24,-900,0),flat(-24,24,-900,0),flat(24,64,-900,0)]};

  /* ---------- 놓을 것들 ---------- */
  const H=(c,m)=>ATLAS.flat(c,m),{roof,walls,gran}=CITY,stone=FARM.stone;
  // 단풍나무 : 색은 놓을 때 입힌다
  const leaf=ATLAS.tile(128,128,(x,w,h)=>{x.fillStyle='#5d5245';x.fillRect(0,0,w,h);for(let i=0;i<330;i++){const u=rnd(w),v=rnd(h),r=rnd(11,5),g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,i&1?'rgba(255,246,228,.85)':'rgba(214,200,178,.85)');g.addColorStop(.55,'rgba(170,154,134,.6)');g.addColorStop(1,'rgba(80,70,58,0)');x.fillStyle=g;x.fillRect(u-r,v-r,2*r,2*r)}for(let i=0;i<900;i++){x.fillStyle=['#8a7b6a','#fff6e4','#6f6254'][i%3];x.globalAlpha=.5;x.fillRect(rnd(w),rnd(h),rnd(2.4,1),rnd(2.4,1))}},'#200000');
  const crown=(M,x,y,z,r,sy,n=4,m=9)=>{const p=sr(6.28),q=sr(.3,.05),e=sr(.3,.05);M.surf(n,m,(u,v)=>{const a=.03+u*1.9,b=v*6.28318,k=r*(1+.09*Math.sin(b*3+p)*Math.sin(a*1.6));return[x+Math.sin(a)*Math.sin(b)*k,y+Math.cos(a)*k*sy,z+Math.sin(a)*Math.cos(b)*k]},leaf,(u,v,P)=>{const k=(1-(P[1]-y-r*sy)/(2*r)*1.1)*.42/(2*r);return[clamp(q+.33+(P[0]-x)*k,0,1),clamp(e+.33+(P[2]-z)*k,0,1)]})};
  L.tree=[0,1,2].map(i=>{const M=new Mesh(560);M.box(0,.6,0,.16,2.2,.16,wood);const S=[[[0,1.8,0,1.12,.85],[.88,1.35,.42,.78,.85],[-.78,1.30,.55,.80,.85],[.05,1.25,-.92,.80,.85]],[[-.42,1.75,.1,1.0,.9],[.62,1.95,-.30,.88,.9],[.30,1.30,.90,.76,.85],[-.35,1.2,-.85,.72,.85]],[[0,2.3,0,.92,1.35],[-.55,1.45,.52,.74,1],[.60,1.55,.28,.70,1],[.05,1.4,-.66,.70,1]]][i];S.forEach((a,j)=>crown(M,...a,3,j?6:8));return M});
  // 멀리 있는 나무는 덩어리 하나로
  L.tree.forEach((m,i)=>m.lod=(()=>{const M=new Mesh(900);crown(M,0,[1.35,1.4,1.6][i],0,[1.75,1.55,1.3][i],[.85,.95,1.4][i],3,6);return M})());
  L.big=(()=>{const M=new Mesh(6);M.box(0,.9,0,.7,2.6,.7,wood);for(let i=0;i<9;i++){const a=i*.698,r=i%2?1.7:2.2;crown(M,Math.cos(a)*r,2.6+(i%3)*.4,Math.sin(a)*r,sr(1.5,1.2),.8)}crown(M,0,4.0,0,2.0,.8);return M})();
  // 화강암 : 바위와 벼랑
  const rockT=ATLAS.tile(256,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c9c1b2');g.addColorStop(1,'#8f877a');x.fillStyle=g;x.fillRect(0,0,w,h);x.globalAlpha=.4;for(let i=0;i<700;i++){x.fillStyle=['#a89f90','#e2dccf','#7b7468'][i%3];x.fillRect(rnd(w),rnd(h),rnd(9,2),rnd(5,1))}x.globalAlpha=.5;for(let i=0;i<34;i++){x.strokeStyle=i%3?'#6a6258':'#4a443c';x.lineWidth=rnd(3,1);x.beginPath();let u=rnd(w),v=0;x.moveTo(u,v);while(v<h){v+=rnd(30,10);u+=rnd(9,-9);x.lineTo(u,v)}x.stroke()}x.globalAlpha=.35;for(let i=0;i<40;i++){x.fillStyle=i&1?'#59683a':'#3f3a34';x.beginPath();x.ellipse(rnd(w),rnd(h),rnd(12,3),rnd(8,2),0,0,7);x.fill()}},'#300000');
  const lump=(M,x,y,z,a,b,c,n=6,m=9)=>{const p=sr(6.28),q=sr(6.28);M.surf(n,m,(u,v)=>{const t=.05+u*2.3,f=v*6.28318,k=1+.16*Math.sin(f*2+p)+.12*Math.sin(f*3+q+t*2),e=Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**.75;return[x+Math.sin(t)*Math.sin(f)*a*k,y+e*b,z+Math.sin(t)*Math.cos(f)*c*k]},rockT)};
  L.rock=[0,1,2].map(i=>{const M=new Mesh(90);lump(M,0,0,0,1,.72+.12*i,.82+.1*i);if(i)lump(M,.62,-.15,.35,.55,.45,.5,5,7);return M});
  const spire=(M,x,z,r,h,lean=0)=>{const p=sr(6.28);M.surf(7,9,(u,v)=>{const f=v*6.28318,k=r*(1-.55*u**1.6)*(1+.16*Math.sin(f*2+p)+.10*Math.sin(f*4+u*7))*(u>.985?.02:1),y=h*Math.min(1,u*1.12)-.6;return[x+Math.sin(f)*k+lean*u,y+(u>.9?0:.18*Math.sin(f*3+u*9)),z+Math.cos(f)*k*.85]},rockT,(u,v)=>[v,1-u])};
  L.crag=[0,1].map(i=>{const M=new Mesh(46);if(i){spire(M,0,0,1.9,6.2,.3);spire(M,1.7,.6,1.3,4.2,.4);spire(M,-1.5,.5,1.2,3.6,-.3);spire(M,.2,1.6,1.1,2.4)}else{spire(M,-.6,0,1.6,5.0,-.3);spire(M,1.2,-.3,1.5,6.6,.2);spire(M,.4,1.4,1.3,3.0);spire(M,-1.9,.9,1.0,2.2)}return M});
  // 폭포 : 바위 벼랑 한가운데로 물이 떨어진다. 앞면은 +z
  L.fall=(()=>{const M=new Mesh(6),wt=ATLAS.tile(64,256,(x,w,h)=>{x.fillStyle='#cfe6ee';x.fillRect(0,0,w,h);for(let i=0;i<80;i++){x.fillStyle=['#ffffff','#9cc4d2','#e8f6fa'][i%3];x.fillRect(rnd(w),rnd(h),rnd(4,1),rnd(110,30))}},'#500800');
    for(const[x,z,r,h]of[[-2.3,-.6,1.7,7.2],[2.3,-.7,1.8,7.8],[-3.9,-.2,1.4,5.0],[3.9,-.2,1.5,4.6],[0,-2.0,2.1,7.0],[-1.7,.7,.9,3.2],[1.8,.8,.9,2.6]])spire(M,x,z,r,h);
    M.surf(12,4,(u,v)=>{const q=v*2-1,s=u*1.03,st=.30*Math.sin(Math.min(1,s)*12.5);return[q*(.62+.30*u)+.06*Math.sin(u*9),6.3*(1-s)+.04,-.25+1.75*s+st*.5-(q*q)*.22]},wt,(u,v)=>[v,u]);return M})();
  // 구름다리 : 골짜기를 가로지르는 붉은 출렁다리
  L.sag=x=>6.9-1.5*(1-(x/17)**2);
  L.sbr=(()=>{const M=new Mesh(3),r=H('#c23a22','#500000'),pl=H('#9a7650','#200000'),st=H('#6d7480','#900000');for(let i=0;i<64;i++){const x=-17+(i+.5)*.531;M.box(x,L.sag(x),0,.44,.07,1.25,pl)}for(const s of[-1,1]){const P=(o,k)=>[...Array(13)].map((_,i)=>{const x=-17+i*34/12;return[x,L.sag(x)+o+k*(x/17)**2,s*.68]});tube(M,P(.02,0),.07,r,5);tube(M,P(.72,1.5),.05,st,5);for(let i=0;i<30;i++){const x=-16.5+i*1.138;M.box(x,L.sag(x)+.36+.75*(x/17)**2,s*.68,.045,.72+1.5*(x/17)**2,.045,r)}for(const e of[-1,1])M.box(e*17,7.0,s*.8,.45,5,.45,r)}for(const e of[-1,1])M.box(e*17,9.3,0,.4,.35,1.9,r);return M})();
  // 돌탑, 솟대, 길가의 장승, 등산객
  L.cairn=(()=>{const M=new Mesh(70);let y=0;for(let i=0;i<6;i++){const r=.52-.075*i;lump(M,sr(.05,-.05),y+r*.3,sr(.05,-.05),r,r*.42,r*.9,3,7);y+=r*.62}return M})();
  L.sot=(()=>{const M=new Mesh(12);M.box(0,1.6,0,.11,3.6,.11,wood);ball(M,0,3.55,0,.13,.12,.34,wood,5,7);tube(M,[[0,3.6,-.28],[0,3.85,-.42],[0,3.86,-.62]],.05,wood,5);return M})();
  L.post=['#b8382c','#2f7d5a'].map((c,k)=>{const M=new Mesh(8),T=ATLAS.tile(64,128,(x,w,h)=>{x.fillStyle='#8a5e38';x.fillRect(0,0,w,h);x.fillStyle=c;x.fillRect(0,0,w,h*.44);for(const s of[-1,1]){x.fillStyle='#fff6dc';x.beginPath();x.arc(w/2+s*7,h*.17,5.5,0,7);x.fill();x.fillStyle='#1a1014';x.beginPath();x.arc(w/2+s*7,h*.175,2.6,0,7);x.fill()}x.fillStyle='#1a1014';x.fillRect(w/2-10,h*.31,20,8);x.fillStyle='#fff6dc';for(let i=0;i<5;i++)x.fillRect(w/2-9+i*4,h*.31,3,4);x.fillStyle='#f4ead0';x.fillRect(w/2-6,h*.50,12,h*.42)},'#300000');M.surf(7,10,(u,v)=>{const a=(v-.5)*6.28318,r=.34*(1-.08*u);return[Math.sin(a)*r,2.5*(1-u),Math.cos(a)*r]},T,(u,v)=>[v,u]);M.lathe(0,2.45,0,k?[[.02,.34],[.30,.22],[.36,0]]:[[.02,.42],[.20,.40],[.24,.12],[.54,.10],[.54,.02]],10,dark);return M});
  L.man=(()=>{const M=new Mesh(60),k=H('#e0b48a','#200000');M.lathe(0,0,0,[[.03,.98],[.17,.90],[.21,.55],[.16,.42],[.14,.0]],8,H('#e8e8e8','#200000'));ball(M,0,1.08,0,.12,.13,.12,k,5,7);M.lathe(0,1.12,0,[[.02,.14],[.12,.10],[.21,.02]],8,H('#d8d8d8','#200000'));M.box(0,.72,.20,.26,.36,.17,H('#5a6470','#200000'));return M})();
  /* 산사 */
  const door=ATLAS.tile(256,64,(x,w,h)=>{x.fillStyle='#1f6a58';x.fillRect(0,0,w,h);for(let i=0;i<5;i++){const X=(i+.12)*w/5,W=w/5*.76;x.fillStyle='#c89858';x.fillRect(X,h*.16,W,h*.66);x.strokeStyle='#7a3a22';x.lineWidth=1.2;for(let k=-6;k<12;k++){x.save();x.beginPath();x.rect(X,h*.16,W,h*.66);x.clip();x.beginPath();x.moveTo(X+k*7,h*.16);x.lineTo(X+k*7+h*.66,h*.82);x.moveTo(X+k*7+h*.66,h*.16);x.lineTo(X+k*7,h*.82);x.stroke();x.restore()}}x.fillStyle='#a8342a';for(let i=0;i<=5;i++)x.fillRect(Math.min(w-7,i*w/5-3.5),0,7,h);x.fillRect(0,h*.88,w,h*.12);x.fillStyle='#e8b448';x.fillRect(0,h*.08,w,3)},'#200000'),
    plas=ATLAS.tile(256,64,(x,w,h)=>{x.fillStyle='#e4d8be';x.fillRect(0,0,w,h);x.fillStyle='#6a4426';for(let i=0;i<=5;i++)x.fillRect(Math.min(w-6,i*w/5-3),0,6,h);x.fillRect(0,0,w,h*.1);x.fillStyle='#c4a878';for(const i of[1,3]){x.fillRect((i+.15)*w/5,h*.22,w/5*.7,h*.62);x.fillStyle='#6a4426';for(let k=1;k<4;k++)x.fillRect((i+.15+.7*k/4)*w/5-1,h*.22,2,h*.62);x.fillStyle='#c4a878'}x.fillStyle='#8a8478';x.fillRect(0,h*.9,w,h*.1)},'#200000');
  const base=(M,x,z,a,b,h)=>M.box(x,h/2-.3,z,2*a,h+.6,2*b,gran);
  L.hall=(()=>{const M=new Mesh(4);base(M,0,0,6.0,4.4,.75);M.box(0,.25,4.9,2.6,.55,1.1,gran);walls(M,0,.75,0,4.7,1.75,3.1,0,door);roof(M,0,2.4,0,6.3,4.5,2.35,0,{pal:1,D:7,n:12});return M})();
  L.dorm=(()=>{const M=new Mesh(8);base(M,0,0,4.1,1.7,.4);walls(M,0,.4,0,3.7,1.15,1.35,0,plas);roof(M,0,1.5,0,4.5,2.15,1.2,0,{D:5,n:8});return M})();
  L.bell=(()=>{const M=new Mesh(4);base(M,0,0,2.0,2.0,.5);for(const x of[-1.4,1.4])for(const z of[-1.4,1.4])M.box(x,1.4,z,.24,2.2,.24,H('#a8342a','#300000'));M.lathe(0,.75,0,[[.02,1.2],[.42,1.12],[.55,.6],[.62,0]],12,H('#4f8a72','#b000b0'));roof(M,0,2.3,0,2.8,2.6,1.5,0,{pal:1,D:4,n:8});return M})();
  L.gate=(()=>{const M=new Mesh(4),rd=H('#a8342a','#300000');for(const x of[-2,2])M.lathe(x,-.3,0,[[.32,2.5],[.34,.8],[.5,.75],[.5,0]],10,(u,v)=>(u<.6?rd:gran)(0,0));M.box(0,2.0,0,5.0,.5,.35,CITY.danT);roof(M,0,2.3,0,3.9,1.9,1.35,0,{pal:1,D:5,n:8});return M})();
  L.pagoda=(()=>{const M=new Mesh(4);M.box(0,.2,0,2.7,.8,2.7,gran);M.box(0,.85,0,2.0,.6,2.0,gran);let y=1.15;for(let i=0;i<3;i++){const a=1.42-.27*i,h=.86-.18*i;M.box(0,y+h/2,0,a,h,a,gran);y+=h;M.surf(3,4,(u,v)=>{const q=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],k=clamp(v,0,1)*4,j=Math.min(3,k|0),f=k-j,r=mix(.42,.98-.17*i,u);return[mix(q[j][0],q[j+1][0],f)*r,y+.30*(1-u)+.05*u*u,mix(q[j][1],q[j+1][1],f)*r]},gran);M.box(0,y,0,2*(.98-.17*i),.14,2*(.98-.17*i),gran);y+=.26}M.lathe(0,y,0,[[.02,1.0],[.10,.8],[.22,.6],[.10,.45],[.26,.25],[.12,.1],[.3,0]],9,gran);return M})();
  L.slab=new Mesh(20).box(0,0,0,1,1,1,stone);
  // 무지개다리
  L.arch=(()=>{const M=new Mesh(6),Y=x=>1.5*(1-(x/3.6)**2);M.surf(12,2,(u,v)=>{const x=(u*2-1)*3.6;return[x,Y(x)+.42,(1-v*2)*.95]},gran,(u,v)=>[u*3%1,v]);for(const s of[-1,1]){M.surf(12,1,(u,v)=>{const x=(u*2-1)*3.6;return[x,Y(x)+.42-v*Math.min(Y(x)+.6,.75),s*(.95+.001*v)]},stone,(u,v)=>[u*4%1,v]);for(let i=0;i<9;i++){const x=-3.2+i*.8;M.box(x,Y(x)+.62,s*.88,.7,.36,.16,gran)}}return M})();
  // 흩날리는 단풍잎
  const out=(s=1,n=7)=>{const P=[];const R=[1,.42,.86,.40,.66,.34,.42];for(let i=0;i<R.length;i++){const a=i*.40;P.push([Math.sin(a)*R[i]*s,-Math.cos(a)*R[i]*s])}const Q=P.slice(1).reverse().map(p=>[-p[0],p[1]]);return[...P,[.05*s,.30*s],[.04*s,.85*s],[-.04*s,.85*s],[-.05*s,.30*s],...Q]};L.out=out;
  L.fly=(()=>{const M=new Mesh(90);M.plate(out(1),x=>.18*Math.abs(x),.01,H('#fff0dc','#300800'));return M})();
  return L})();

/* ---------- 풍경 ---------- */
let gorT=-1,gorN=0;
// 단풍 빛깔(곱하는 값) : 진홍, 다홍, 주황, 호박, 노랑, 올리브, 갈색
const MAPLE=[[.66,.050,.022],[.84,.13,.03],[.90,.30,.04],[.92,.47,.06],[.96,.68,.10],[.36,.36,.08],[.46,.21,.08]];
function addGorge(z){const L=GORGE,tm=G?.stage==3&&G.ph&&++gorN%2,t=tm?4:gorT=(gorT+1+Math.random()*3|0)%4,W=Math.min(60,F.wk*1.75+7),o={t,x:0,y:0,z};lands.push(o);const any=a=>a[Math.random()*a.length|0],block=[];
  const put=(m,x,s,sc,ry=0,e={})=>{if(Math.abs(x)<W+6||e.far)farm.push({m,x,y:SEA+L.GY+L.high(t,x,s)+(e.dy||0),z:z+s,s:sc,ry,...e})},free=(x,s,r)=>L.dist(t,x,s)>r&&Math.abs(x-L.path(t,s))>r+.5&&!(t==4&&L.yard(x,s)<r)&&!block.some(b=>Math.hypot(b[0]-x,b[1]-s)<b[2]+r*.6);
  for(const[x,s,r,k,ry]of L.rocks[t])put(L.rock[k],x,s,r,ry,{dy:-.12*r,c:[1,.98,.95]});
  // 벼랑과 폭포, 구름다리
  if(t==1||t==3){const s=t==1?26:47,x=L.bank(t,s,1,2.6);put(L.fall,x,s,1,-.62,{g:1,dy:-.7,fx:rnd(9)});block.push([x,s-1,4.2])}
  for(let i=0;i<(t==4?3:5);i++){const s=rnd(76,4),sd=Math.random()<.5?-1:1,x=L.bank(t,s,sd,rnd(Math.max(9,W-4),6.5));if(!free(x,s,2.2))continue;const k=rnd(1.05,.7);put(any(L.crag),x,s,k,rnd(6.28),{dy:-.6});block.push([x,s,2.5*k]);for(let j=0;j<3;j++){const a=rnd(6.28);put(any(FARM.pine),x+Math.cos(a)*1.2*k,s+Math.sin(a)*1.0*k,rnd(.95,.7),rnd(6),{dy:rnd(4.2,2.6)*k,c:[.62,.80,.60]})}}
  for(const sd of[-1,1])if(Math.random()<.8)put(any(L.crag),sd*rnd(62,46),rnd(76,4),rnd(5.2,3),rnd(6),{far:1,dy:-4});
  if(t==0||t==2){const s=t?58:30;farm.push({m:L.sbr,x:L.river(t,s),y:SEA+L.GY,z:z+s,s:1,ry:0});for(let i=0,n=rnd(5,2)|0;i<n;i++){const u=rnd(8,-8);farm.push({m:L.man,x:L.river(t,s)+u,y:SEA+L.GY+L.sag(u)+.04,z:z+s+rnd(.25,-.25),s:1,ry:Math.random()<.5?1.57:-1.57,c:any(HIKE),vb:rnd(.010,.006)*(Math.random()<.5?-1:1),bx:L.river(t,s),by:SEA+L.GY+.04})}}
  // 산사
  if(t==4){const c=-3.15;put(L.hall,c,27,1,0,{g:2});put(L.pagoda,c,42.5,.95);put(L.dorm,-9.1,43,.95,1.5708);put(L.dorm,2.7,25.5,.70,-1.5708);put(L.bell,2.3,45,.95);put(L.gate,c,64.5,1);for(const sd of[-1,1]){put(CITY.lamp,c+sd*2.7,47.5,1.0);farm.push({m:L.slab,x:c+sd*5.05,y:SEA+L.GY+1.9,z:z+36,s:1,sc3:[6.7,1.5,.7]},{m:L.slab,x:c+sd*5.05,y:SEA+L.GY+1.0,z:z+61,s:1,sc3:[6.7,1.5,.7]})}for(let i=0;i<4;i++)farm.push({m:L.slab,x:c,y:SEA+L.GY+2.3-i*.22,z:z+36.2+i*.42,s:1,sc3:[3.2,.5,.5]},{m:L.slab,x:c,y:SEA+L.GY+1.4-i*.22,z:z+61.2+i*.42,s:1,sc3:[3.2,.5,.5]});
    put(L.big,-9.0,56,1.05,rnd(6),{c:[1.0,.72,.10]});put(L.arch,L.river(4,71),71,1.12,-Math.atan(L.slope(4,71)),{});farm.at(-1).y=SEA+L.GY+.35;for(let i=0;i<3;i++)put(L.man,c+rnd(5,-4),rnd(58,49),1,rnd(6),{c:[.55,.57,.60]});for(let i=0;i<7;i++)put(FARM.pine[i&1],[-11,-10.6,4.6][i%3]+rnd(.4,-.4),rnd(34,20.5),rnd(1.1,.85),rnd(6),{c:[.62,.80,.60]})}
  else if(Math.random()<.75){const s=t==1?62:14,x=L.path(t,s);for(const k of[0,1])put(L.post[k],x+(k?1.25:-1.25),s,1.05,rnd(.2,-.2));put(L.sot,x+2.0,s-1.2,1,.4);put(L.sot,x-1.9,s-1.6,.9,-.5)}
  for(let i=0,n=t==4?2:3;i<n;i++){const s=rnd(74,6);for(let j=0;j<4;j++){const q=s+rnd(2.4,-2.4),x=L.bank(t,q,Math.random()<.7?-1:1,rnd(2.3,1.0));if(free(x,q,.35))put(L.cairn,x,q,rnd(1.15,.7),rnd(6))}}
  for(let i=0;i<4;i++){const s=rnd(80),v=rnd(.014,.008)*(i&1?-1:1);put(L.man,L.path(t,s),s,1.05,v<0?3.14:0,{c:any(HIKE),wv:v,wz:s,wo:o,off:rnd(.3,-.3)})}
  // 숲 : 물가에는 붉은 단풍, 위로 갈수록 노랑과 갈색, 군데군데 소나무
  const ph=rnd(9);for(const sd of[-1,1])for(let d=4.3,k=0;d<W+3;d+=k<4?2.25:2.7,k++)for(let s=rnd(2);s<80;s+=k<4?2.3:2.8){const q=clamp(s+rnd(.8,-.8),0,79.9),x=L.bank(t,q,sd,d+rnd(.8,-.8));if(Math.abs(x)>W+4||Math.random()<.10||!free(x,q,1.1))continue;const n=Math.sin(x*.23+ph)+Math.sin((q+x)*.17+ph*2)+rnd(1.5,-1.5);if(n>2.1){put(any(FARM.pine),x,q,rnd(1.35,1.0),rnd(6),{c:[.55,.72,.50]});continue}
      const m=n<-1.6?0:n<-.6?1:n<.35?2:n<1.1?3:n<1.6?4:Math.random()<.5?5:6,c=MAPLE[d<8&&m>3&&Math.random()<.6?1:m],l=rnd(1.12,.78);put(L.tree[m==4?2:Math.random()*2|0],x,q,rnd(1.22,.88),rnd(6.28),{c:c.map(v=>v*l)})}}
const HIKE=[[.75,.08,.10],[.08,.22,.62],[.80,.42,.05],[.50,.10,.45],[.10,.45,.35]];
function gorgeScape(init){if(init){GORGE.finish();lands=[];farm=[];vill=[];gorT=Math.random()*4|0;gorN=0;let z=F.bot+30;while(z>-80*(G?.intro?4.2:1.9)){z-=80;addGorge(z)}for(let i=0;i<44;i++)leafFall(1)}
  const v=scr(),L=GORGE;if(!init){for(const o of lands)o.z+=v;for(const o of farm){o.z+=v;if(o.wv){o.wz=clamp(o.wz+o.wv,0,79.9);const x=L.path(o.wo.t,o.wz)+o.off;o.x=x;o.z=o.wo.z+o.wz;o.y=SEA+L.GY+L.high(o.wo.t,x,o.wz)}else if(o.vb){o.x+=o.vb;const u=o.x-o.bx;if(Math.abs(u)>14)o.vb*=-1;o.ry=o.vb>0?1.57:-1.57;o.y=o.by+L.sag(u)}else if(o.lf){o.t++;o.y-=.022;o.x+=.030+.045*Math.sin(o.t*.045+o.h);o.z+=.02*Math.cos(o.t*.038+o.h);if(o.y<SEA+1.2)o.dead=1}}}
  const end=F.bot+34;lands=lands.filter(o=>o.z<end);farm=farm.filter(o=>o.z<end+4&&!o.dead&&Math.abs(o.x)<72);const far=G?.clear>=CL.cam?-330:-96;for(let m;(m=Math.min(...lands.map(o=>o.z)))>far;)addGorge(m-80);
  if(time%5==0)leafFall()}
// 떨어지는 잎은 싸우는 높이보다 아래에서만 날린다
function leafFall(any){farm.push({m:GORGE.fly,x:rnd(F.wk*1.5,-F.wk*1.7),y:any?rnd(-3.5,-14):-3.2,z:rnd(Z(1.1),Z(-.45)),s:rnd(.34,.20),ry:rnd(6),lf:1,t:0,h:rnd(9),c:MAPLE[Math.random()*5|0].map(v=>v*1.1)})}
function drawGorge(t){const L=GORGE,T=M4.trs,y=SEA+L.GY;for(const o of lands)GFX.tiles.push([L.tiles[o.t],o.t==4?1:0,y,o.z,1]);for(const m of L.side)GFX.tiles.push([m,2,y,0,1]);for(const m of L.ahead)GFX.tiles.push([m,2,y,Math.min(...lands.map(o=>o.z)),1]);E.isl=[];
  const low=view.c>.02||G?.intro,far=low?-170:F.top-26,lod=low?F.bot-48:-999;for(const o of farm){if(o.z<far)continue;const c=o.c||[1,1,1];
    // 화면 밖은 그리지 않는다. 그림자가 들어올 만큼은 남긴다
    if(!o.vb&&o.m!=L.sbr&&!o.far){if(o.z>GFX.eye[2]+2)continue;const p=GFX.project(o.x,o.y+1,o.z),m=.15+.05*o.s;if(p[0]<-m||p[0]>1+m||!low&&(p[1]<-m*.8||p[1]>1+m*.8))continue}if(o.sc3){const[a,b,d]=o.sc3;GFX.put(o.m,[a,0,0,0,0,b,0,0,0,0,d,0,o.x,o.y,o.z,1]);continue}
    if(o.lf){GFX.put(o.m,T(o.x,o.y,o.z,o.s,o.ry+o.t*.02,Math.sin(o.t*.06+o.h)*.9,Math.cos(o.t*.05+o.h)*.9),0,.05,...c);continue}
    GFX.put(o.z<lod&&o.m.lod||o.m,T(o.x,o.y,o.z,o.s,o.ry),0,0,...c);
    if(o.g==1){const C=Math.cos(o.ry),S=Math.sin(o.ry),P=(a,b,d)=>[o.x+a*C+d*S,o.y+b,o.z-a*S+d*C];for(let i=0;i<3;i++){const u=(t*.012+i/3+o.fx)%1,a=(i-1)*.34,q=k=>{const s=clamp(u*1.2-.2+k*.32,0,1);return P(a,6.4*(1-s)+.12,-.12+1.75*s)};GFX.ribbon([q(0),q(.5),q(1)],k=>.16,k=>[.75,.85,.9,.75*Math.sin(k*3.14)*Math.sin(u*3.14)])}
      for(let i=0;i<5;i++){const u=(t*.010+i*.2+o.fx)%1,p=P((i-2)*.42,.25+u*1.1,1.9+u*.5);GFX.sp(0,p[0],p[1],p[2],.55+u*1.1,.62,.70,.74,.42*(1-u),3,i,1,i*3+u*.7)}}
    else if(o.g==2)GFX.sp(0,o.x,o.y+1.4,o.z+4.6,3.4,.22,.11,.04,.5,0)}
  // 골짜기로 비껴드는 햇살
  if(!low){const a=1-(G?.mx||0)*.35,d=E.ldir;for(let i=0;i<4;i++){const z=Z(((i*.29+E.scroll*.0045)%1.16)-.10),x=F.wk*(i&1?.55:-.35)+i,w=.5+.5*Math.sin(t*.008+i*2),k=10/d[1];GFX.ribbon([[x+d[0]*k,-5,z+d[2]*k],[x,-15,z]],()=>1.7+.5*i%2,q=>[.040*a*w*Math.sin(q*3.14),.032*a*w*Math.sin(q*3.14),.018*a*w*Math.sin(q*3.14),-1])}}}
