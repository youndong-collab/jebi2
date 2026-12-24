'use strict';
/* 들판 : 평지에 네모반듯한 논이 이어지고 가운데로 냇물이 굽이친다. 땅의 모양은 냇물과 둑뿐이고, 논과 길과 수로는 gl.js의 land가 칠한다
   앞뒤 끝 모양이 같은 땅 조각 세 가지를 번갈아 이어 붙이고, 마을과 나무와 허수아비는 붙일 때마다 새로 놓는다 */
const LAND=(()=>{const TL=80,N=3,GY=.5,AM=[8.6,-7.8,5.6],FR=[1,1.35,.72],PH=[.6,2.1,4.0],CA=.978031,SA=.208460,BX=30,BY=24,MX=1.05,MY=.85,L={TL,N,CA,SA,BX,BY,GY,A:.21,tiles:[],side:null,far:null};
  const rcC=z=>3.4*Math.sin(z*.085),river=(t,z)=>{const a=1-ease(z/24),b=ease((z-56)/24);return a*rcC(z)+b*rcC(z-TL)+(1-a-b)*AM[t]*Math.sin(z*.0785*FR[t]+PH[t])},half=(t,z)=>1.55+.35*Math.sin(z/TL*12.566)*(t-1),
    slope=(t,z)=>(river(t,z+.3)-river(t,z-.3))/.6;
  Object.assign(L,{river,slope,dist:(t,x,z)=>(Math.abs(x-river(t,z))-half(t,z))/Math.hypot(1,slope(t,z)),bank:(t,z,s,d)=>river(t,z)+s*(half(t,z)+d*Math.hypot(1,slope(t,z)))});
  // 냇물 바닥 → 물가 → 둑 → 논
  const PR=[[-.8,-1.2],[0,.35],[.55,.85],[1.6,.85],[2.5,GY]];
  L.finish=()=>{if(L.tiles.length)return;for(let t=0;t<N;t++){const v=[],n=100;for(let j=0;j<n;j++)for(const s of[-1,1])for(let i=0;i<PR.length;i++){const P=[];for(const z of[j*TL/n,(j+1)*TL/n]){const c=slope(t,z),q=Math.hypot(1,c);for(const e of[i,i+1]){const end=e==PR.length,[d,y]=end?[0,GY]:PR[e],x=end?s*64:L.bank(t,z,s,d),m=i+1<PR.length?(PR[i+1][1]-PR[i][1])/(PR[i+1][0]-PR[i][0]):0,N=norm3([-m*s/q,1,m*s*c/q]);P.push([x,y,z,...N,end?L.dist(t,x,z):d,0])}}for(const k of[0,1,2,1,3,2])v.push(...P[k])}L.tiles.push(GFX.ground(new Float32Array(v)))}
    const flat=(x0,x1,z0,z1)=>GFX.ground(new Float32Array([[x0,z0],[x1,z0],[x0,z1],[x1,z0],[x1,z1],[x0,z1]].flatMap(([x,z])=>[x,GY,z,0,1,0,999,0])));L.side=flat(64,900,-1300,200);L.far=flat(-64,64,-900,0)};
  // 한 구역(길과 수로로 둘러싸인 30×24)의 논을 모두 구한다. gl.js의 land와 똑같이 나눈다. 좌표는 스크롤을 뺀 [x, z]
  const hs=L.hs=(a,b,c)=>{let x=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1274126177)|0;x=Math.imul(x^x>>>13,1103515245);return((x^x>>>16)&65535)/65535};
  L.at=(rx,ry)=>[rx*CA+ry*SA,ry*CA-rx*SA];L.to=(x,z)=>[x*CA-z*SA,x*SA+z*CA];
  L.fields=(i,j)=>{const f0=hs(i,j,1)<.62,U=f0?BX-2*MX:BY-2*MY,V=f0?BY-2*MY:BX-2*MX,n=f0?5:4,w=U/n,hv=V/2,R=[],bd=(k,c)=>c<=0?0:c>=n?U:(c+(hs(i*32+c,j,k+2)-.5)*.5)*w,pt=(u,v)=>f0?L.at(i*BX+MX+u,j*BY+MY+v):L.at(i*BX+MX+v,j*BY+MY+u);
    for(let k=0;k<2;k++)for(let c=0;c<n;c++){const id=i*32+c+k*8,sp=hs(id,j,7)>.62;for(let s=0;s<(sp?2:1);s++){const a=id+s*16;R.push({i,j,k,c,s,f0,pt,u0:bd(k,c),u1:bd(k,c+1),v0:k*hv+(s?hv/2:0),v1:k*hv+(sp&&!s?hv/2:hv),h1:hs(a,j,11),h2:hs(a,j,13),h3:hs(a,j,17)})}}return Object.assign(R,{f0,n,hv,bd,pt})};
  L.grow=(g,h1)=>clamp(g*1.75-.32+(h1-.5)*.55,0,1);return L})();

/* ---------- 들판의 것들 ---------- */
const FARM=(()=>{const straw=ATLAS.tile(128,128,(x,w,h)=>{x.fillStyle='#8f7446';x.fillRect(0,0,w,h);for(let i=0;i<700;i++){x.strokeStyle=['#6e5630','#a68a56','#bda06a','#5f4a28'][i&3];x.beginPath();const u=rnd(w),v=rnd(h);x.moveTo(u,v);x.lineTo(u+rnd(3,-3),v+rnd(26,10));x.stroke()}x.strokeStyle='#6a4c24';x.lineWidth=1.6;for(let i=1;i<5;i++){x.beginPath();x.moveTo(0,h*i/5);x.lineTo(w,h*i/5);x.stroke()}},'#200000'),
    clay=ATLAS.tile(128,64,(x,w,h)=>{x.fillStyle='#d9c49a';x.fillRect(0,0,w,h);for(let i=0;i<160;i++){x.fillStyle=i&1?'#c4ab7e':'#e6d6b2';x.fillRect(rnd(w),rnd(h),rnd(9,2),2)}x.fillStyle='#5a3a22';for(const u of[0,.24,.5,.76,.965])x.fillRect(w*u,0,w*.035,h);x.fillRect(0,0,w,h*.08);x.fillStyle='#f0e6cc';x.fillRect(w*.30,h*.2,w*.17,h*.8);x.fillRect(w*.56,h*.25,w*.17,h*.45);x.strokeStyle='#5a3a22';x.lineWidth=2;for(let i=0;i<4;i++){x.strokeRect(w*(.30+i*.0425),h*.2,w*.0425,h*.8);x.strokeRect(w*(.56+i*.0425),h*.25,w*.0425,h*.45)}},'#280000'),
    dirt=ATLAS.tile(64,64,(x,w,h)=>{x.fillStyle='#a08458';x.fillRect(0,0,w,h);for(let i=0;i<220;i++){x.fillStyle=['#8c7048','#b49a6c','#6f7a3a'][i%3];x.fillRect(rnd(w),rnd(h),rnd(5,1),rnd(4,1))}},'#200000'),stone=ATLAS.tile(64,64,(x,w,h)=>{x.fillStyle='#5e564c';x.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<5;i++){x.fillStyle=['#8d8474','#7a7264','#a09684'][(i*3+j)%3];x.beginPath();x.ellipse((i+.5+(j&1)*.4)*w/5,(j+.5)*h/4,w/11,h/9.5,0,0,7);x.fill()}},'#300000'),
    jar=ATLAS.tile(64,32,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8a4a2a');g.addColorStop(.5,'#5a2c1a');g.addColorStop(1,'#3a1c12');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#a8683c';x.fillRect(0,h*.3,w,1.5)},'#b00000'),
    leafA=ATLAS.tile(64,64,(x,w,h)=>{x.fillStyle='#8a9a6a';x.fillRect(0,0,w,h);for(let i=0;i<300;i++){x.fillStyle=['#6f8050','#a8b884','#7d8f5c'][i%3];x.fillRect(rnd(w),rnd(h),rnd(6,2),rnd(5,2))}},'#200000'),leafP=ATLAS.tile(64,64,(x,w,h)=>{x.fillStyle='#1f4a2c';x.fillRect(0,0,w,h);for(let i=0;i<300;i++){x.fillStyle=['#173a24','#2c6038','#24522f'][i%3];x.fillRect(rnd(w),rnd(h),rnd(6,2),rnd(5,2))}},'#200000');
  let sd=11;const sr=(a=1,b=0)=>{sd=(sd*16807)%2147483647;return b+(a-b)*sd/2147483647};
  const puff=(M,x,y,z,r,sy,tl)=>{const p=sr(6.28),q=sr(6.28);M.surf(6,9,(u,v)=>{const a=.06+u*2.44,b=v*6.28318,k=r*(1+.13*Math.sin(b*3+p)*Math.sin(a*2)+.08*Math.sin(b*5+q+a*3));return[x+Math.sin(a)*Math.sin(b)*k,y+Math.cos(a)*k*sy,z+Math.sin(a)*Math.cos(b)*k]},tl)};
  const pine=[0,1].map(()=>{const M=new Mesh(150);for(let i=0;i<3;i++){const a=i*2.09+sr(.8),d=i?sr(1.5,.8):.1,x=Math.cos(a)*d,z=Math.sin(a)*d,h=sr(1.9,1.2);M.box(x,h*.35-.5,z,.13,h+.8,.13,wood);puff(M,x,h,z,sr(.95,.7),.55,leafP);puff(M,x+sr(.5,-.5),h*.62,z+sr(.5,-.5),sr(.75,.5),.5,leafP)}return M});
  const tree=(()=>{const M=new Mesh(120);M.box(0,.3,0,.2,1.8,.2,wood);puff(M,0,1.5,0,1.05,.85,leafA);puff(M,.62,1.15,.3,.68,.8,leafA);puff(M,-.55,1.1,-.25,.7,.8,leafA);return M})();
  const roofM=(M,x,y,z,a,b,h,tl,ry=0)=>{const c=Math.cos(ry),s=Math.sin(ry);M.surf(9,26,(w,v)=>{const u=.03+w*.97,t=v*6.28318,e=.62,X=Math.sign(Math.sin(t))*Math.abs(Math.sin(t))**e*a*u,Z=Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**e*b*u,Y=y+h*(1-u**2.6)-(u>.95?.10:0)+.05*Math.sin(t*13)*u;return[x+X*c+Z*s,Y,z-X*s+Z*c]},tl,(u,v)=>[v*4%1,u])};
  const house=(()=>{const M=new Mesh(24);M.box(0,-.75,.35,5.2,1.7,3.9,dirt);M.box(0,.14,-.3,3.2,.18,1.75,stone);M.box(0,.68,-.35,2.8,1.0,1.35,clay);roofM(M,0,1.08,-.35,1.95,1.22,.72,straw);M.box(1.75,.5,1.15,1.1,.72,1.0,clay);roofM(M,1.75,.80,1.15,.92,.84,.45,straw);
    for(const[x,z,w,d]of[[0,-1.5,5.2,.22],[-2.5,.35,.22,3.8],[2.5,.35,.22,3.8],[-1.6,2.2,2,.22],[1.6,2.2,2,.22]])M.box(x,.28,z,w,.42,d,stone);for(const[x,z,r]of[[-2,-.9,.19],[-2,-.45,.16],[-1.98,-.05,.20],[-1.65,-1.1,.15]])M.lathe(x,.09,z,[[r*.7,0],[r*1.15,r*.9],[r*.8,r*1.9],[r*.95,r*2],[.02,r*2.2]],9,jar);M.box(-1.55,1.35,-.95,.22,.9,.22,stone);return M})();
  const stack=(()=>{const M=new Mesh(130);M.lathe(0,0,0,[[.42,-.3],[.50,.25],[.46,.6],[.30,.95],[.04,1.25]],12,straw);return M})();
  const scare=(()=>{const M=new Mesh(50);M.box(0,.55,0,.07,1.7,.07,wood);M.box(0,.95,0,1.35,.07,.07,wood);M.lathe(0,.5,0,[[.30,-.05],[.22,.35],[.12,.55]],8,ATLAS.flat('#d8d0bc','#200000'));for(const s of[-1,1])M.box(s*.42,.95,0,.5,.22,.16,ATLAS.flat(s>0?'#c8303c':'#2a5ab0','#200000'));M.lathe(0,1.15,0,[[.13,-.1],[.14,.05],[.10,.14]],8,ATLAS.flat('#e8d2a0','#200000'));M.lathe(0,1.25,0,[[.42,-.06],[.2,.12],[.02,.27]],10,straw);return M})();
  const bridge=(()=>{const M=new Mesh(6);for(let i=0;i<14;i++)M.box(-3.1+i*.477,.32+.16*Math.sin(i/13*3.14),0,.42,.09,1.05,wood);for(const x of[-2,0,2])for(const z of[-.42,.42])M.box(x,-.4,z,.12,1.5,.12,wood);return M})();
  // 미루나무, 느티나무와 평상, 원두막, 황소, 모내기하는 사람
  const poplar=(()=>{const M=new Mesh(170);M.box(0,.6,0,.16,2.2,.16,wood);puff(M,0,2.6,0,.62,2.5,leafA);puff(M,.18,1.9,.1,.52,1.9,leafA);puff(M,-.16,3.3,-.06,.40,2.4,leafA);return M})();
  const elm=(()=>{const M=new Mesh(16);M.box(0,.7,0,.5,2.2,.5,wood);for(let i=0;i<8;i++){const a=i*.785,r=i%2?1.25:1.6;puff(M,Math.cos(a)*r,2.0+(i%3)*.28,Math.sin(a)*r,sr(1.15,.9),.72,leafA)}puff(M,0,2.9,0,1.5,.7,leafA);M.box(2.7,.28,1.5,1.6,.10,1.1,wood);for(const x of[2.05,3.35])for(const z of[1.08,1.92])M.box(x,.1,z,.10,.4,.10,wood);return M})();
  const hut=(()=>{const M=new Mesh(16);for(const x of[-.7,.7])for(const z of[-.55,.55])M.box(x,.75,z,.10,1.7,.10,wood);M.box(0,.72,0,1.7,.10,1.35,wood);roofM(M,0,1.55,0,1.25,1.05,.62,straw);M.box(.95,.3,.75,.08,1.0,.08,wood,.3);return M})();
  const ox=(()=>{const M=new Mesh(12),b=ATLAS.flat('#a4622e','#380000'),d=ATLAS.flat('#6e3c1c','#300000');const el=(x,y,z,a,h,c,tl)=>M.surf(8,10,(u,v)=>{const p=u*3.14159,q=v*6.283;return[x+Math.sin(p)*Math.sin(q)*a,y+Math.cos(p)*h,z+Math.sin(p)*Math.cos(q)*c]},tl);el(0,.62,0,.30,.30,.62,b);el(0,.74,-.38,.26,.26,.30,b);el(0,.78,-.80,.16,.17,.26,b);el(0,.70,-1.02,.11,.10,.12,d);for(const s of[-1,1]){M.box(s*.18,.25,-.38,.11,.55,.11,d);M.box(s*.18,.25,.40,.11,.55,.11,d);M.box(s*.20,.97,-.80,.16,.05,.05,white);M.box(s*.27,1.03,-.84,.05,.14,.05,white)}M.box(0,.55,.66,.05,.5,.05,d);return M})();
  const man=(()=>{const M=new Mesh(90),w=ATLAS.flat('#f0ebdc','#200000'),k=ATLAS.flat('#e0b48a','#200000');M.surf(7,8,(u,v)=>{const p=u*3.14159,q=v*6.283;return[Math.sin(p)*Math.sin(q)*.17,.46+Math.cos(p)*.16-.10*Math.cos(q)*Math.sin(p),Math.sin(p)*Math.cos(q)*.30]},w);for(const s of[-1,1]){M.box(s*.09,.18,.16,.10,.5,.11,w);M.box(s*.17,.26,-.30,.07,.36,.07,k)}M.lathe(0,.46,-.36,[[.27,-.02],[.15,.10],[.02,.20]],10,straw);return M})();
  // 날개를 V자로 들어 둔 새. 그릴 때 위아래 크기(sy)를 바꿔 날갯짓한다
  const heron=(()=>{const M=new Mesh(16),w=ATLAS.flat('#f4f2ea','#300800'),k=ATLAS.flat('#4a5058','#300000');M.surf(8,8,(u,v)=>{const a=u*3.14159,b=v*6.283;return[Math.sin(a)*Math.sin(b)*.15,Math.sin(a)*Math.cos(b)*.13,-Math.cos(a)*.62]},w);M.box(0,.02,-.85,.07,.07,.5,w);M.box(0,.0,-1.18,.04,.04,.28,gold);M.box(0,0,.95,.05,.04,.75,k);for(const s of[-1,1])M.plate([[0,-.25],[s*.75,-.42],[s*1.55,-.05],[s*1.2,.12],[s*.6,.22],[0,.25]],(x)=>Math.abs(x)*.42,.03,w,k);return M})();
  return{pine,tree,poplar,elm,hut,ox,man,house,stack,scare,bridge,heron,straw,stone,jar,clay,puff,roofM}})();

/* ---------- 풍경 : 바다 대신 땅 조각을 흘려보낸다 ---------- */
let lands=[],farm=[],vill=[],lastT=-1,flock=0;
function addLand(z){const L=LAND,TL=L.TL,t=lastT=(lastT+1+Math.random()*(L.N-1)|0)%L.N,S=E.scroll,W=Math.min(60,F.wk*1.75+6),A=L.A,hs=L.hs;lands.push({t,z});
  const wet=(x,wz)=>L.dist(t,x,wz-z),inV=(x,wz,m=0)=>vill.some(o=>{const[a,b]=L.to(x-o.x,wz-o.z);return Math.abs(a)<o.a+m&&Math.abs(b)<o.b+m});
  // 이 조각 안에 드는 것만 놓는다. wz는 화면에서의 z
  const put=(m,x,wz,s,k,o={})=>{if(wz<z||wz>=z+TL||Math.abs(x)>W+5||wet(x,wz)<(o.rv??3))return;farm.push({m,x,y:SEA+L.GY+(o.dy||0),z:wz,s,ry:rnd(6.28),k,...o})};
  let i0=1e9,i1=-1e9,j0=1e9,j1=-1e9;for(const x of[-W,W])for(const q of[z-S,z-S+TL]){const[a,b]=L.to(x,q);i0=Math.min(i0,Math.floor(a/L.BX));i1=Math.max(i1,Math.floor(a/L.BX));j0=Math.min(j0,Math.floor(b/L.BY));j1=Math.max(j1,Math.floor(b/L.BY))}
  const blocks=[];for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)blocks.push(L.fields(i,j));
  // 마을 : 이웃한 논 세 칸 자리에 집 네댓 채와 느티나무
  const lim=F.asp<1?Math.min(W-6,12.5):Math.min(W-9,34),near=vill.at(-1);let nv=0;const spots=[];for(const b of blocks)for(let k=0;k<2;k++)for(let c=0;c<b.n-2;c++)spots.push([b,k,c]);spots.sort(()=>Math.random()-.5);
  for(const[b,k,c]of spots){if(nv>=(F.asp<1?1:2))break;const u0=b.bd(k,c),u1=b.bd(k,c+3),[x,q]=b.pt((u0+u1)/2,(k+.5)*b.hv),wz=q+S,p=(u1-u0)/2,h=b.hv/2,a=b.f0?p:h,d=b.f0?h:p,dz=a*L.SA+d*L.CA;if(Math.abs(x)>lim||Math.abs(x)<4||wz-dz<z+1||wz+dz>z+TL-1||near&&Math.abs(near.z-wz)<34||vill.some(o=>Math.hypot(o.x-x,o.z-wz)<30))continue;
    let ok=1;for(let i=-4;i<=4&&ok;i++)for(let j=-4;j<=4;j++){const[X,Y]=L.at(i/4*a,j/4*d);if(wet(x+X,wz+Y)<2.8){ok=0;break}}if(!ok)continue;vill.push({x,z:wz,a,b:d});nv++;
    const P=(m,rx,ry,s,k,o)=>{const[X,Y]=L.at(rx,ry);put(m,x+X,wz+Y,s,k,o)},nx=Math.max(2,Math.round(2*a/5.7)),ny=Math.max(2,Math.round((2*d-1)/5.0)),sl=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)sl.push([(i+.5)/nx*2*a-a,(j+.5)/ny*(2*d-1.2)-d+1.2,j]);sl.sort(()=>Math.random()-.5);
    sl.forEach(([rx,ry],i)=>{if(!i)P(FARM.elm,rx,ry,rnd(1.05,.92),'t',{c:.7,ry:A});else if(i<=(sl.length>6?6:4))P(FARM.house,rx+rnd(.25,-.25),ry+rnd(.25,-.25),rnd(1.0,.92),'h',{ry:A+rnd(.10,-.10)+(Math.random()<.3?1.571:0)});else{P(FARM.stack,rx-1,ry,1.5,'y',{});P(FARM.stack,rx+.4,ry+.5,1.25,'y',{});P(FARM.tree,rx+1.6,ry-.8,.9,'t',{c:.2})}});
    for(let i=-a+.6;i<a;i+=rnd(1.5,1.0))if(Math.random()<.8)P(FARM.pine[Math.random()*2|0],i,-d+.45+rnd(.3,-.3),rnd(1.15,.8),'p');for(let i=0;i<4;i++)P(FARM.tree,(i&1?1:-1)*(a-.5),rnd(d-1,-d+2),rnd(.85,.65),'t',{c:rnd()})}
  // 논마다 : 볏가리, 허수아비, 모내기하는 사람들, 밭의 원두막
  for(const b of blocks){for(const f of b){const mid=f.pt((f.u0+f.u1)/2,(f.v0+f.v1)/2);if(inV(mid[0],mid[1]+S,1))continue;const at=(u,v)=>{const[x,q]=f.pt(mix(f.u0,f.u1,u),mix(f.v0,f.v1,v));return[x,q+S]},P=(m,u,v,s,k,o)=>put(m,...at(u,v),s,k,o),ln=f.v1-f.v0,c=Math.random();
      if(f.h3>.93){if(c<.45)P(FARM.hut,.5,c<.22?.2:.8,1,'o',{ry:A})}
      else if(f.h2>.86){for(let i=0,n=Math.floor(ln/1.5);i<n;i++)for(const u of[.27,.73])if(Math.random()<.85)P(FARM.stack,u,(i+.5)/n,rnd(.95,.8),'g',{h1:f.h1})}
      else if(c<.13)P(FARM.scare,rnd(.7,.3),rnd(.7,.3),1.25,'s',{ry:A+rnd(.5,-.5)});
      else if(c<.24&&f.h1<.62){const v=rnd(.75,.25),n=5+(Math.random()*2|0);for(let i=0;i<n;i++)P(FARM.man,(i+.6)/(n+.2),v+rnd(.012,-.012),1.15,'m',{ry:A+(f.f0?0:-1.571),h1:f.h1,ph:rnd(6)})}
      else if(c<.265)P(FARM.ox,.5,.5,1.1,'x',{h1:f.h1})}
    // 길가의 미루나무와 길 위의 황소
    const{i,j}=b[0];if(hs(i,j,21)<.5){const s=hs(i,j,22)<.5?-1:1;for(let y=1.6;y<L.BY-1;y+=2.45){const[x,q]=L.at(i*L.BX+s*.86,j*L.BY+y+rnd(.3,-.3));if(!inV(x,q+S,.3))put(FARM.poplar,x,q+S,rnd(1.08,.82),'t',{c:rnd(1,.5)})}}
    if(Math.random()<.22){const[x,q]=L.at(i*L.BX+.1,j*L.BY+rnd(20,4));put(FARM.ox,x,q+S,1.1,'o',{ry:A})}}
  // 냇둑의 버드나무와 다리
  for(let y=rnd(5);y<TL;y+=rnd(9,3.5)){const s=Math.random()<.5?-1:1;put(FARM.tree,L.bank(t,y,s,2.0),z+y,rnd(1.15,.8),'t',{c:rnd(1,.5),rv:1,dy:.2})}
  {const y=rnd(62,18);put(FARM.bridge,L.river(t,y),z+y,1.12,'r',{ry:Math.atan(L.slope(t,y)),rv:-9})}}
function landScape(init){if(init){LAND.finish();lands=[];farm=[];vill=[];lastT=-1;let z=F.bot+30;while(z>-LAND.TL*(G?.intro?4.2:1.9)){z-=LAND.TL;addLand(z)}}
  const v=scr();if(!init){for(const a of[lands,vill])for(const o of a)o.z+=v;for(const o of farm)o.z+=v+(o.v||0)}const end=F.bot+34;lands=lands.filter(o=>o.z<end);vill=vill.filter(o=>o.z<end);farm=farm.filter(o=>o.z<end&&Math.abs(o.x)<70);const far=G?.clear>=CL.cam?-330:-LAND.TL*1.2;for(let m;(m=Math.min(...lands.map(o=>o.z)))>far;)addLand(m-LAND.TL);
  if(--flock<0){flock=rnd(620,380)|0;const s=Math.random()<.5?-1:1,z=rnd(Z(.5),Z(-.2)),n=rnd(6,3)|0;for(let i=0;i<n;i++)farm.push({m:FARM.heron,x:-s*(F.wk*1.45+4+(i+1>>1)*2.3),y:-9.5-(i&1)*.3,z:z+(i&1?-1:1)*(i+1>>1)*2.1,vx:s*rnd(.066,.06),v:-.02,s:1.15,ry:-s*1.35,k:'w',ph:i*.9})}
  for(const o of farm){if(o.vx)o.x+=o.vx;if(o.k=='h'&&time%14==0&&o.z>Z(-.3)&&o.z<Z(1.2)&&parts.length<900)part({k:3,x:o.x-1.5*o.s*Math.cos(o.ry),y:o.y+2.1,z:o.z-1*o.s+1.5*o.s*Math.sin(o.ry),vy:.028,vx:.012,vz:v,dr:1,s:.32,ds:.011,life:120,r:.62,g:.64,b:.68,a:.34,rot:rnd(6),vr:.006,sd:rnd(30)|0})}}
function drawLand(t){const g=E.grow,L=LAND;E.isl=vill.map(o=>[o.x,o.z,o.a,o.b]).sort((a,b)=>Math.abs(a[1]-GFX.tz)-Math.abs(b[1]-GFX.tz)).slice(0,12);for(const o of lands)GFX.tiles.push([L.tiles[o.t],0,SEA,o.z,1]);for(const s of[-1,1])GFX.tiles.push([L.side,0,SEA,0,s]);GFX.tiles.push([L.far,0,SEA,Math.min(...lands.map(o=>o.z)),1]);
  const far=view.c>.02||G?.intro?-190:F.top-26;for(const o of farm){if(o.z<far)continue;const T=M4.trs;if(o.k=='w'){GFX.put(o.m,T(o.x,o.y,o.z,o.s,o.ry,0,0,o.s*(.25+.95*Math.sin(t*.11+o.ph))),0,0,.60,.64,.70);continue}
    if(o.k=='g'&&L.grow(g,o.h1)<.80||(o.k=='m'||o.k=='x')&&L.grow(g,o.h1)>.42)continue;
    if(o.k=='t'){const k=ease((g-.45)/.5),c=o.c;GFX.put(o.m,T(o.x,o.y,o.z,o.s,o.ry),0,0,mix(.40,c<.5?1.25:1.05,k),mix(.62,c<.5?.36:.62,k),mix(.26,.13,k))}
    else GFX.put(o.m,T(o.x,o.y,o.z,o.s,o.ry+(o.k=='s'?Math.sin(t*.04+o.x)*.08:0),o.k=='m'?.16*Math.max(0,Math.sin(t*.05+o.ph)):0))}}
