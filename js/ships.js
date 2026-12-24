'use strict';
/* 제비호 : 1편 타이틀의 입체 모형을 이어받은 기본형과, 무기가 6단계일 때의 특별 형태 8종
   모형 원본 좌표 : +x 기체의 왼쪽, +y 위, +z 앞. W()가 게임 좌표로 바꾼다 */
const SHIPS=(()=>{const S=.074,W=(x,y,z)=>[-x*S,y*S,-(z+1)*S],flat=ATLAS.flat;
  const F=[[0,15,.12,.12,.12,-.5],[.07,13.4,.75,.6,.6,-.45],[.17,11,1.75,1.6,1.4,-.2],[.3,7.8,2.7,2.4,2.1,0],[.48,3,3.4,2.9,2.5,0],[.68,-2.5,3.2,2.7,2.3,.1],[.84,-6.8,2.4,2.1,1.7,.3],[1,-10.8,1.5,1.4,1.2,.5]];
  const lt=q=>{let i=0;while(i<F.length-2&&q>F[i+1][0])i++;const A=F[i],B=F[i+1],k=(q-A[0])/(B[0]-A[0]);return A.map((v,j)=>v+(B[j]-v)*k)},FS=u=>{let r=F[0].map(()=>0);for(const d of[-.03,0,.03]){const q=lt(clamp(u+d,0,1));r=r.map((v,i)=>v+q[i]/3)}return r};
  const fire=flat('#7fe8ff','#20ff00'),met=flat('#5c6880','#c000e0');
  // 색 : 0 몸, 1 날개 앞, 2 짙은 색, 3 배, 4 조종석, 5 금속, 6 선, 7 금장식, 8 9 띠
  const BASE=['#1f63e6','#25cfc4','#122a70','#d6caac','#d01a2c','#7d8aa2','#0a0e1e','#f2b632','#d8343a','#2f9e5c'],GLS=['#c81038','#c01030','#a01040','#80000a','#ff1420','#c000d8','#900040','#b810a0','#a81020','#a00020'];
  // o : pal 색, big 무늬 해상도, wing(u,t)=[밖으로, 위로, 앞뒤], tail 꼬리 길이 배율, add 덧붙일 부품, k 전체 크기
  const make=o=>{const M=new Mesh(o.big?8:3),R=o.big||.5,P=BASE.map((c,i)=>[o.pal?.[i]||c,GLS[i]]),em=o.em;if(em)for(const i of em)P[i]=[P[i][0],'#804800'];const k=o.k||1,X=(x,y,z)=>W(x*k,y*k,z*k);
    M.surf(44,36,(u,v)=>{const q=FS(u),a=v*6.28318,c=Math.cos(a);return X(q[2]*Math.sin(a),q[5]+c*(c>0?q[3]:q[4]),q[1])},ATLAS.byFn(512*R,384*R,(u,v)=>{const d=Math.min(v,1-v),e=R<1?1.7:1;
      if(u<.075)return 5;if(((u-.225)/.028)**2+((d-.2)/.045)**2<1)return((u-.215)/.009)**2+((d-.182)/.016)**2<1?3:6;if(d>.3&&u<.36)return 4;if(d>.34)return 3;if(Math.abs(u-.385)<.003*e&&d>.1||Math.abs(u-.8)<.004*e||Math.abs(u-.56)<.002*e)return 6;
      if(u>.80&&u<.875)return u<.815?7:u<.838?8:u<.86?3:7;if(d<.105&&u>.56&&u<.8)return d>.092||u<.572?7:3;if(u>.93)return 5;return d>.29?2:0},P));
    M.surf(22,24,(u,v)=>{const a=u*3.14159,b=v*6.28318;return X(1.75*Math.sin(a)*Math.sin(b),1.95+1.95*Math.sin(a)*Math.cos(b),5.2+3.9*Math.cos(a))},ATLAS.byFn(256*R,128*R,(u,v)=>Math.abs(u-.42)<.018||Math.abs(u-.7)<.02?7:4,P));
    const wing=ATLAS.byFn(512*R,512*R,(u,v)=>{const t=Math.abs(2*v-1),e=R<1?1.6:1;if(v<.5)return t<.55?3:2;if(t<.06)return 1;if(u>.74&&u<.885){const k=(u-.74)/.145*5;return k%1<.1*e?7:[8,3,9,3,7][k|0]}
        if(t>.62){const q=(u*10+t*1.4)%1;return q<.07*e?6:2}if(Math.abs(t-.6)<.012*e)return 7;if(u>.9)return 3;return t<.44&&u>.2&&u<.74?(Math.abs(u-.5)<.004*e||Math.abs(t-.43)<.006*e?6:1):Math.abs(u-.2)<.004*e?6:0},P),
      gun=ATLAS.byFn(64,16,u=>u>.9?6:u>.6?5:u>.52?7:2,P),tail=ATLAS.byFn(256*R,128*R,(u,v)=>{const d=Math.min(v,1-v);return d>.3?2:u>.86?1:u>.8?7:d<.2&&u>.1?0:2},P);
    const wg=o.wing||((u,t)=>{const zl=8-1.5*u-15*u*u,zt=-5+3.5*u-8*u*u;return[1.4+19*u,.2+5.2*u-3.4*u*u,zl+(zt-zl)*t]}),tl=o.tail??1;
    for(const s of[1,-1]){
      M.surf(30,28,(u,v)=>{const t=Math.abs(2*v-1),q=wg(u,t),th=(1.25*(1-u)+.1)*2.4*Math.sqrt(t)*(1-t);return X(s*q[0],q[1]+(v>.5?th:-th*.6),q[2])},wing);
      for(const[gx,gy,gz]of o.guns||[[8.2,2.15,2]])M.surf(8,12,(u,v)=>{const a=v*6.28318,r=u<.62?.66:u<.7?.44:.38;return X(s*(gx+r*Math.sin(a)),gy+r*Math.cos(a),gz+7.4*u)},gun);
      M.surf(20,16,(u,v)=>{const a=v*6.28318,w=1.35*(1-u)**.8+.16;return X(s*(1.2+2.2*u+6*u*u)+w*Math.sin(a),.6+2.2*u+.34*(1-u*.7)*Math.cos(a),-8.6-12*u*tl+w*.35*s*Math.sin(a))},tail);
      M.surf(6,14,(u,v)=>{const a=v*6.28318,r=[.5,.95,1.05,1.05,.95,.8,.8][Math.round(u*6)]||.8;return X(s*3.9+r*Math.sin(a),1.1+r*.8*Math.cos(a),1.5-8.2*u)},met);
      M.surf(1,14,(u,v)=>{const a=v*6.28318;return X(s*3.9+.72*u*Math.sin(a),1.1+.58*u*Math.cos(a),-6.55)},fire);
      // 판과 깃 : 원본 좌표 [바깥, 앞뒤]
      const pl=(p,y,th,c,e)=>M.plate(p.map(q=>{const w=X(s*q[0],0,q[1]);return[w[0],w[2]]}),typeof y=='function'?(x,z)=>y(Math.abs(x)/S/k)*S*k:y*S*k,th*S*k,c,e),
        feather=(x,y,z,L,w,an,c,up=.12)=>M.surf(10,8,(u,v)=>{const g=(v*2-1)*w*Math.sin(Math.PI*clamp(u*.92+.06,0,1))**.6,d=u*L;return X(s*(x+Math.sin(an)*d+Math.cos(an)*g),y+up*d+.35*(1-(v*2-1)**2)-u*u*L*.05,z-Math.cos(an)*d+Math.sin(an)*g)},c);
      o.add?.({M,X,s,pl,feather,first:s>0})}
    M.surf(1,14,(u,v)=>{const a=v*6.28318;return X(1.2*u*Math.sin(a),.5+1.05*u*Math.cos(a),-10.85)},fire);
    const T=wg(1,.55),Q=(x,y,z)=>[X(x,y,z),X(-x,y,z)];M.jets=[...Q(3.9,1.1,-6.6),X(0,.5,-10.9)];M.tips=[...Q(T[0],T[1],T[2]),...Q(9.2,2.8,-8.6-11.8*tl)];M.hubs=o.hubs?Q(...o.hubs):null;return M};
  const ft=(a,b,m='#604000')=>ATLAS.tile(64,32,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#fff5';x.fillRect(0,h/2-1,w,2)},m);
  const base=make({big:1});
  const forms=[
    // 0 바람개비 : 날개 끝에서 바람개비가 돈다
    make({k:1.06,pal:['#2f9e4c','#94cc50','#17502c','#e6e2c0','#ffb020',,,,'#f08a30','#ffe060'],hubs:[15.5,4.4,-3.5],wing:(u,t)=>{const zl=7-2*u-9*u*u,zt=-5+2*u-4*u*u;return[1.4+15.5*u,.2+5.2*u-2.4*u*u,zl+(zt-zl)*t]}}),
    // 1 깃털 : 층층이 펼친 날개깃
    make({k:1.04,pal:['#1f9a58','#8fdca0','#0c4a30','#f0eed8','#e03038'],wing:(u,t)=>{const zl=8-1.5*u-9*u*u,zt=-3+2*u-5*u*u;return[1.4+13*u,.2+4.6*u-2.4*u*u,zl+(zt-zl)*t]},add:(()=>{const A=ft('#178a4c','#a8e8b0','#481000'),B=ft('#0c6a40','#62cf82','#481000');return({feather})=>{for(let i=0;i<7;i++)feather(4.6+i*1.75,1.5+i*.34,1.6-i*.28,10.5+Math.sin(i*.62)*4.2,1.55,.10+i*.185,i&1?A:B,.10)}})()}),
    // 2 달 : 등 뒤의 초승달
    make({k:1.02,tail:.8,pal:['#b4bce0','#8294dc','#4c5690','#d8dcf0','#8a4ad8',,,'#cfd8ff','#8a9ae0','#ffe890'],wing:(u,t)=>{const zl=7.5-1*u-12*u*u,zt=-4+3*u-7*u*u;return[1.4+13.5*u,.2+4.4*u-2.6*u*u,zl+(zt-zl)*t]},add:(()=>{const c=ATLAS.flat('#e8d9a8','#502400'),e=ATLAS.flat('#98a6e8','#703040');return({M,X,s,pl,first})=>{if(first)M.surf(48,12,(u,v)=>{const a=(u*2-1)*2.35,b=v*6.283,w=2.5*Math.cos((u*2-1)*1.5)**.8+.05,R=15.5;return X(Math.sin(a)*(R-w*.6+Math.cos(b)*w),2.6+Math.sin(b)*w*.34,-4.2-Math.cos(a)*(R-w*.6+Math.cos(b)*w)*.86+3)},c);pl([[13.5,-1],[17.5,1.8],[15.6,-2.4]],4.6,.6,e)}})()}),
    // 3 번개 : 앞으로 꺾인 칼날
    make({k:1.04,pal:['#f0b80c','#f0d870','#2a2470','#e8dcb0','#6a3ae0',,,'#fff0a0','#6a3ae0','#ffffff'],wing:(u,t)=>{const zl=6-6*u+2*u*u,zt=-5-1*u+1*u*u;return[1.4+11*u,.2+4*u-2*u*u,zl+(zt-zl)*t]},add:(()=>{const y=ATLAS.flat('#f0b80c','#780c20'),n=ATLAS.flat('#2a2470','#b01060'),w=ATLAS.flat('#ffe98a','#503000');return({pl})=>{const h=x=>1.2+x*.22;pl([[7,5.5],[13,1],[12.2,4.8],[22.5,10.5],[17,1.2],[18.4,.2],[13.6,-9.5],[13.8,-3.2],[8,-4.5]],h,.8,y,n);pl([[10,2.6],[13.4,.6],[13,3.4],[19,7],[15,.4],[15.6,-.6],[13.9,-4.2],[13.6,-1.4],[10,-1.6]],x=>h(x)+.62,.5,w);pl([[3,-6],[7.5,-9],[6,-10],[10.5,-17],[4,-11.5],[5,-10.4]],1.8,.6,y,n)}})()}),
    // 4 물결 : 가오리처럼 넓게 일렁이는 날개
    make({k:1.02,pal:['#1f9fd0','#86d8f0','#123a9c','#cfe6ee','#2454d8',,,'#bff4ff','#ffffff','#1f7ae0'],wing:(u,t)=>{const zl=9-1*u-8*u**3-4*u*u,zt=-6.5-1.6*Math.sin(u*9.4)-3*u*u+1.5*u;return[1.4+20*u,.2+6.6*Math.sin(u*1.9)-3.4*u*u,zl+(zt-zl)*t]},add:(()=>{const c=ft('#1f6ae0','#9fdcf4','#481000');return({feather})=>{for(let i=0;i<3;i++)feather(7+i*4.2,3.2+i*.6,-5-i*.8,6.5-i,1.5,.35+i*.22,c,.05)}})()}),
    // 5 불꽃 : 불새
    make({k:1.04,em:[1],pal:['#d8261c','#ffb52e','#6a0c18','#ffe9b0','#ffe04a',,,'#ffd23c','#ff7a1e','#ffe04a'],wing:(u,t)=>{const zl=8-1*u-7*u*u,zt=-3+1*u-4*u*u;return[1.4+13*u,.2+5.6*u-2.2*u*u,zl+(zt-zl)*t]},add:(()=>{const A=ft('#b81410','#f0a020','#502800'),B=ft('#e04a10','#f6c850','#502c00');return({feather})=>{for(let i=0;i<6;i++)feather(5+i*2.1,1.8+i*.55,2-i*.1,9.5+(i%2?4.5:0)+i*.7,1.35,.16+i*.21,i&1?B:A,.18);for(let i=0;i<3;i++)feather(.4+i*1.1,1.2+i*.3,-8.5,11.5-i*2.4,1.2,.06+i*.2,i&1?A:B,.06)}})()}),
    // 6 범종 : 등에 종을 지고 청동 띠를 둘렀다
    make({k:1.04,tail:.7,pal:['#1d8f80','#5cc8b6','#0e3f40','#e8d8a8','#f0a030',,,'#e8b040','#e8b040','#c86a28'],wing:(u,t)=>{const zl=8-3*u-4*u*u,zt=-6-1*u;return[1.4+15.5*u,.2+4.4*u-2*u*u,zl+(zt-zl)*t]},add:(()=>{const g=ATLAS.flat('#d09a34','#7008a0'),o=ATLAS.flat('#a86424','#700890');return({M,X,s,pl,first})=>{pl([[4,-6.6],[17,-7.2],[18.6,-3.5],[20.4,-9.6],[4.6,-9.2]],x=>1.2+x*.14,.9,g,o);for(const z of[1.5,-2.5])M.surf(6,12,(u,v)=>{const a=v*6.283,r=[1.15,1.2,.9,.5,.2,0,0][Math.round(u*6)]||0;return X(s*11.5+Math.sin(a)*r,4.2+u*.9,z+Math.cos(a)*r)},g);if(first)M.surf(10,20,(u,v)=>{const a=v*6.283,r=[0,1.1,1.6,1.8,1.95,2.05,2.15,2.3,2.5,2.6,2.45][Math.round(u*10)];return X(Math.sin(a)*r,2.9+Math.cos(a)*r*.75,-3.2-(u-.5)*7.4)},g)}})()}),
    // 7 황금 제비 : 주포 최고 단계
    make({k:1.05,pal:['#e89c14','#f0d088','#8a3a10','#efe4cc','#e02434',,,'#ffffff','#e02434','#fff0c0'],guns:[[6.6,1.9,3],[10.8,2.9,.5]],add:(()=>{const r=ATLAS.flat('#e02434','#801020'),g=ATLAS.flat('#e8a828','#7008a0');return({pl})=>{pl([[15,-2.4],[21.8,-5.2],[23,-12],[18.6,-8.6]],3.6,.7,g,r);pl([[2.4,-5],[5.6,-8],[8.6,-15.5],[4,-11]],2.6,.6,r,g)}})()})];
  return{base,forms}})(),SHIP=SHIPS.base;
