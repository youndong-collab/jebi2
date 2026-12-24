'use strict';
/* 제비호2 그래픽 엔진 : WebGL2만으로 그린다 (외부 라이브러리 없음)
   그리는 순서 : 그림자 → 물체 → 바다 → 하늘 → 띠(리본) → 빛점(스프라이트) → 번짐(블룸) → 색 보정
   좌표 : +x 오른쪽, +y 위, -z 화면 위쪽(앞). 전투는 y=0 평면에서 벌어진다 */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},rnd=(a=1,b=0)=>b+Math.random()*(a-b);
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm3=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const M4={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
  ortho(l,r,b,t,n,f){const o=new Float32Array(16);o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  look(e,t,up=[0,1,0]){const z=norm3(sub3(e,t)),x=norm3(cross3(up,z)),y=cross3(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot3(x,e),-dot3(y,e),-dot3(z,e),1])},
  // 위치, 크기, 좌우 방향(ry), 앞뒤 숙임(rx), 기울임(rz)
  trs(x,y,z,s=1,ry=0,rx=0,rz=0,sy=s){const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
    return[(a*e+b*d*f)*s,c*f*s,(-b*e+a*d*f)*s,0,(-a*f+b*d*e)*sy,c*e*sy,(b*f+a*d*e)*sy,0,b*c*s,-d*s,a*c*s,0,x,y,z,1]}};

const GLSL_FRAME=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
layout(std140) uniform Frame{mat4 VP;mat4 SM;vec4 EYE;vec4 LDIR;vec4 LCOL;vec4 SDIR;vec4 SCOL;vec4 SKHI;vec4 SKLO;vec4 HOR;vec4 PRM;vec4 CLD;vec4 RGT;vec4 UPV;vec4 ISL[12];};
// EYE.w 시간, LDIR 물체에 닿는 빛, SDIR 하늘의 해, PRM=(스크롤, 바다 높이, 구름 높이, 안개), CLD=(구름양, 그림자 화질, 화질, 섬 수)
`;
const GLSL_LIB=`
uniform sampler2D uNoise;uniform sampler2DShadow uShadow;
vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(HOR.rgb,SKLO.rgb,smoothstep(0.,.26,h));c=mix(c,SKHI.rgb,smoothstep(.14,.75,h));float s=max(dot(d,SDIR.xyz),0.);return c+SCOL.rgb*(pow(s,8.)*.035+pow(s,60.)*.09);}
float shadowAt(vec3 p){vec4 q=SM*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;s.z-=.0012;
  if(CLD.y<.5)return texture(uShadow,s);vec2 t=1.1/vec2(textureSize(uShadow,0));
  return(texture(uShadow,s+vec3(-t.x,-t.y*.4,0.))+texture(uShadow,s+vec3(t.x*.4,-t.y,0.))+texture(uShadow,s+vec3(t.x,t.y*.4,0.))+texture(uShadow,s+vec3(-t.x*.4,t.y,0.)))*.25;}
float cloudF(vec2 q){q.y-=PRM.x*1.18;return texture(uNoise,q*.0105+vec2(EYE.w*.0012,0.)).a*.62+texture(uNoise,q*.031+vec2(-EYE.w*.002,.3)).a*.27+texture(uNoise,q*.094).a*.11;}
// 구름층은 따로 그리지 않고, 그 아래의 물체와 바다를 칠할 때 시선이 구름과 만나는 곳을 계산해 덮는다
vec3 underCloud(vec3 col,vec3 wp){if(CLD.x<=0.||wp.y>PRM.z||EYE.y<PRM.z)return col;vec3 r=wp-EYE.xyz;float k=(PRM.z-EYE.y)/r.y;vec3 p=EYE.xyz+r*k;
  float f=cloudF(p.xz),a=smoothstep(.56,.76,f)*CLD.x;if(a<.004)return col;float g=cloudF(p.xz+LDIR.xz*3.2),li=clamp(.5+(f-g)*4.2,0.,1.);
  vec3 c=mix(SKLO.rgb*.55+HOR.rgb*.12,HOR.rgb*.55+LCOL.rgb*.17,li);if(CLD.z>.5)c*=mix(.62,1.,shadowAt(p));float d=length(p.xz-EYE.xz);c=mix(c,HOR.rgb*.9,1.-exp(-d*PRM.w));return mix(col,c,a);}
float cloudShade(vec3 p){return CLD.x<=0.?1.:1.-.5*smoothstep(.56,.74,cloudF(p.xz+LDIR.xz/LDIR.y*(PRM.z-p.y)));}
vec3 fog(vec3 c,vec3 wp){vec3 r=wp-EYE.xyz;float d=length(r);vec3 h=normalize(vec3(r.x,.02*d,r.z));return mix(c,sky(h),1.-exp(-d*PRM.w));}
`;
const SHADERS={
obj:[`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in mat4 aM;layout(location=7) in vec4 aX;layout(location=8) in vec4 aT;
out vec3 wp,wn;out vec2 uv;flat out vec4 ex,tn;void main(){vec4 p=aM*vec4(aP,1.);wp=p.xyz;wn=mat3(aM)*aN;uv=aU;ex=aX;tn=aT;gl_Position=VP*p;}`,
`in vec3 wp,wn;in vec2 uv;flat in vec4 ex,tn;uniform sampler2D uAlb,uMat;out vec4 o;void main(){
  vec4 c=texture(uAlb,uv),m=texture(uMat,uv);vec3 al=c.rgb*tn.rgb,V=normalize(EYE.xyz-wp),N=normalize(wn);if(dot(N,V)<-.12)N=-N;
  float nl=max(dot(N,LDIR.xyz),0.),sh=nl>0.?shadowAt(ex.z>0.?EYE.xyz+(wp+N*.05-EYE.xyz)*ex.z:wp+N*.05):0.,nv=max(dot(N,V),0.),gl=m.r,mt=m.b;if(ex.z>0.&&nl>0.)sh=mix(.55,1.,sh);if(wp.y<PRM.z)sh*=cloudShade(wp);
  vec3 H=normalize(V+LDIR.xyz);float fr=pow(1.-nv,5.),pw=exp2(2.+gl*8.);vec3 F0=mix(vec3(.04),al,mt),R=reflect(-V,N);
  vec3 env=R.y>0.?sky(R):mix(HOR.rgb*.35,vec3(.02,.09,.13),clamp(-R.y*2.,0.,1.));
  vec3 am=mix(vec3(.05,.11,.15)+HOR.rgb*.12,SKLO.rgb*.55+SKHI.rgb*.75,N.y*.5+.5);
  vec3 col=al*(1.-mt*.75)*(LCOL.rgb*nl*sh+am);col+=(F0+(1.-F0)*fr*gl)*env*(.25+.75*gl);col+=F0*LCOL.rgb*sh*nl*pow(max(dot(N,H),0.),pw)*(pw+4.)*.09*gl;
  col+=SCOL.rgb*pow(1.-nv,2.5)*max(dot(N,SDIR.xyz)+.15,0.)*.22; // 해를 등진 가장자리의 금빛 테두리
  col+=al*m.g*(1.5+ex.y*3.);col=mix(col,vec3(3.2,3.,2.7),ex.x);
  o=vec4(fog(underCloud(col,wp),wp),1.);}`],
// ex.z>0 : 땅을 딛는 물체. 눈에서 보이는 방향 그대로 땅까지 밀어 놓은 자리에서 그림자를 만든다
depth:[`layout(location=0) in vec3 aP;layout(location=3) in mat4 aM;layout(location=7) in vec4 aX;void main(){vec4 p=aM*vec4(aP,1.);if(aX.z>0.)p.xyz=EYE.xyz+(p.xyz-EYE.xyz)*aX.z;gl_Position=VP*p;}`,`void main(){}`],
sea:[`const vec2 Q[4]=vec2[4](vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.));out vec3 wp;void main(){wp=vec3(EYE.x+Q[gl_VertexID].x*900.,PRM.y,EYE.z+Q[gl_VertexID].y*900.);gl_Position=VP*vec4(wp,1.);}`,
`in vec3 wp;out vec4 o;void main(){vec2 q=wp.xz-vec2(0.,PRM.x);float t=EYE.w,dist=length(wp-EYE.xyz);
  vec4 a=texture(uNoise,q*.021+vec2(t*.004,t*.006)),b=texture(uNoise,q.yx*.057+vec2(-t*.011,t*.007)),c=texture(uNoise,q*.16+vec2(t*.02,-t*.015));
  vec2 g=(a.rg-.5)*.62+(b.rg-.5)*.5+(c.rg-.5)*.34;float hgt=a.b*.5+b.b*.35+c.b*.15;g*=1./(1.+dist*.004);
  vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(EYE.xyz-wp);float nv=max(dot(N,V),0.),fr=.02+.98*pow(1.-nv,5.);
  float d=1e3;if(SDIR.w<.5)for(int i=0;i<int(CLD.w);i++){vec3 s=ISL[i].xyz;d=min(d,length(wp.xz-s.xy)-s.z);}d+=(b.b-.5)*2.2+(c.b-.5)*.8;
  float sh=shadowAt(wp)*cloudShade(wp),sw=exp(-max(d,0.)*.42);
  vec3 deep=mix(vec3(.004,.030,.062),vec3(.010,.085,.120),smoothstep(.35,.7,hgt));if(SDIR.w>.5)deep=mix(vec3(.010,.060,.058),vec3(.040,.150,.125),smoothstep(.3,.7,hgt)); // 들판의 냇물
 vec3 shal=mix(vec3(.02,.30,.31),vec3(.16,.52,.42),smoothstep(2.6,0.,d));
  vec3 col=mix(deep,shal,sw*.85);col*=.64+.36*sh;col+=vec3(.0,.055,.06)*smoothstep(.52,.74,hgt)*sh;
  vec3 R=reflect(-V,N);R.y=abs(R.y);col=mix(col,sky(R),fr);
  vec3 H=normalize(V+SDIR.xyz);vec2 g2=g*1.5+(c.gr-.5)*.4;vec3 N2=normalize(vec3(-g2.x,1.,-g2.y));float sp=max(dot(N2,H),0.);
  col+=SCOL.rgb*sh*(pow(sp,420.)*.85+pow(sp,46.)*.045)*(1.-.75*min(SDIR.w,1.));
  float ln=sin(d*3.4-t*1.5+b.b*7.)*.5+.5,fo=smoothstep(.62,.95,ln)*smoothstep(3.,.1,d)*.34+smoothstep(.30,-.2,d+c.b*.9-.35)*.6;fo+=smoothstep(.69,.78,hgt)*.22*smoothstep(.45,.62,c.a);
  col=mix(col,(LCOL.rgb*.13+SKLO.rgb*.45+.06)*(.45+.55*sh),clamp(fo,0.,.92));
  o=vec4(fog(underCloud(col,wp),wp),1.);}`],
land:[`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;uniform vec4 uO;out vec3 wp,gn;out float rv;void main(){wp=vec3(aP.x*uO.w,aP.yz)+uO.xyz;gn=vec3(aN.x*uO.w,aN.yz);rv=aU.x;gl_Position=VP*vec4(wp,1.);}`,
// 들판 : 평지를 길과 수로로 나누고, 그 안을 네모 논으로 채운다. rv=냇물 가장자리까지의 거리, LDIR.w=벼가 자란 정도, ISL=마을 터
// 논을 나누는 셈(hs, bd와 아래의 칸 나누기)은 land.js의 fields와 똑같아야 한다
`in vec3 wp,gn;in float rv;out vec4 o;const float CA=.978031,SA=.208460;const vec2 B=vec2(30.,24.),M=vec2(1.05,.85);
float hs(int a,int b,int c){uint x=uint(a)*374761393u+uint(b)*668265263u+uint(c)*1274126177u;x=(x^(x>>13u))*1103515245u;return float((x^(x>>16u))&65535u)/65535.;}
float bd(ivec2 b,int k,int c,int n,float w){return c<=0?0.:c>=n?float(n)*w:(float(c)+(hs(b.x*32+c,b.y,k+2)-.5)*.5)*w;}
void main(){vec2 q=wp.xz-vec2(0.,PRM.x),r=vec2(q.x*CA-q.y*SA,q.x*SA+q.y*CA);float t=EYE.w,gr=LDIR.w,fw=min(length(fwidth(r)),2.),aa=max(.03,fw*.6);vec3 V=normalize(EYE.xyz-wp),N=vec3(0.,1.,0.),add=vec3(0.);
  vec4 n1=texture(uNoise,q*.033),n2=texture(uNoise,q*.23);float sh=shadowAt(wp+vec3(0.,.04,0.))*cloudShade(wp);
  // 어느 논인지 찾기
  ivec2 bk=ivec2(floor(r/B));vec2 l=r-vec2(bk)*B,e=min(l,B-l),I=B-2.*M,p=l-M;bool f0=hs(bk.x,bk.y,1)<.62;vec2 uv=f0?p:p.yx,UV=f0?I:I.yx;int n=f0?5:4,k=uv.y<UV.y*.5?0:1;float w=UV.x/float(n),hv=UV.y*.5,v0=0.,v1=hv,v=uv.y-float(k)*hv;
  int c=int(clamp(floor(uv.x/w),0.,float(n-1)));float lo=bd(bk,k,c,n,w),hi=bd(bk,k,c+1,n,w);if(uv.x<lo&&c>0){c--;hi=lo;lo=bd(bk,k,c,n,w);}else if(uv.x>=hi&&c<n-1){c++;lo=hi;hi=bd(bk,k,c+1,n,w);}
  int id=bk.x*32+c+k*8;if(hs(id,bk.y,7)>.62){if(v<hv*.5)v1=hv*.5;else{v0=hv*.5;id+=16;}}
  float h1=hs(id,bk.y,11),h2=hs(id,bk.y,13),h3=hs(id,bk.y,17),d0=uv.x-lo,d1=hi-uv.x,d2=v-v0,d3=v1-v,dk=min(min(d0,d1),min(d2,d3));
  vec2 dn=dk==d0?vec2(1.,0.):dk==d1?vec2(-1.,0.):dk==d2?vec2(0.,1.):vec2(0.,-1.);if(!f0)dn=dn.yx;dn=vec2(dn.x*CA+dn.y*SA,dn.y*CA-dn.x*SA);
  // 벼 : 줄 맞춰 심은 모에서 푸른 벼, 익은 벼로
  const float W=.16;float bn=smoothstep(W+aa,W-aa,dk),gp=clamp(gr*1.75-.32+(h1-.5)*.55,0.,1.),wet=1.-smoothstep(.16,.46,gp),gw=smoothstep(.2,.6,gp);
  vec2 s=vec2(uv.x-lo,v)*vec2(2.9,4.1)+(n2.rg-.5)*.5,sw=fwidth(vec2(q.x,q.y))*4.;float fd=smoothstep(.8,.25,max(sw.x,sw.y));vec2 cc=fract(s)-.5;
  float dt=mix(.30,smoothstep(.44,.12,length(cc*vec2(1.25,.9))),fd*.8),row=mix(.5,smoothstep(.1,.42,abs(cc.x)),fd),wv=texture(uNoise,q*.017+vec2(t*.021,t*.034)).a*.7+texture(uNoise,q*.06+vec2(t*.05,t*.07)).a*.3;
  vec3 rp=mix(mix(vec3(.260,.250,.042),vec3(.430,.275,.045),smoothstep(.08,.34,h2)),vec3(.400,.205,.036),smoothstep(.60,.90,h2)),pc=mix(mix(vec3(.120,.260,.045),vec3(.045,.165,.034),smoothstep(.15,.55,gp)),rp,smoothstep(.55,.95,gp));
  pc*=(.72+.5*h2)*mix(1.,(.50+.55*n2.a)*(.72+.75*smoothstep(.42,.66,wv))*(1.-.18*row)*(.8+.4*texture(uNoise,q*.71).b),gw);
  float cut=step(.86,h2)*smoothstep(.72,.9,gp);pc=mix(pc,vec3(.165,.115,.062)*(.70+.5*n2.a+.35*row),cut);gw*=1.-cut;
  float cov=mix(dt*(.30+.50*h1)*smoothstep(W+.02,W+.16,dk),1.,smoothstep(.20,.52,gp));vec3 mud=mix(vec3(.060,.048,.030),vec3(.030,.052,.040),h1)*(.8+.4*n2.b);
  vec3 al=mix(mix(vec3(.13,.10,.06),mud,wet),pc,cov);float gl=wet*(1.-cov*.9);
  if(h3>.93){float f=abs(fract(uv.x*1.5)-.5)*2.,y=mix(.5,smoothstep(.25,.75,f),fd);vec2 g=vec2(fract(uv.x*1.5+.5)-.5,fract(v*1.9+floor(uv.x*1.5+.5)*.5)-.5)*vec2(1.33,1.05);float ca=mix(.35,smoothstep(.40,.26,length(g)),fd); // 밭 : 이랑과 배추
    al=mix(vec3(.105,.070,.042),vec3(.185,.125,.075),y)*(.75+.5*n2.b);al=mix(al,mix(vec3(.10,.24,.055),vec3(.21,.30,.10),h2)*(.7+.6*n2.a),ca*(.55+.45*gr));gl=0.;gw=.25;}
  float lv=smoothstep(2.6,2.45,rv),vz=0.;for(int i=0;i<int(CLD.w);i++){vec2 d=wp.xz-ISL[i].xy;d=abs(vec2(d.x*CA-d.y*SA,d.x*SA+d.y*CA))-ISL[i].zw;vz=max(vz,smoothstep(.15,-.10,max(d.x,d.y)+(n1.b-.5)*.7));}
  float s1=dot(dn,LDIR.xz)/LDIR.y,sl=W+.20*max(-s1,0.);sh*=1.-.75*(1.-gw)*smoothstep(sl+.04,sl-.04,dk)*(1.-bn)*step(.05,-s1)*(1.-max(lv,vz)); // 논두렁이 드리우는 그늘
  // 풀 : 논두렁, 길섶, 둑
  vec3 gs=mix(mix(vec3(.060,.125,.028),vec3(.120,.190,.046),n2.a),vec3(.150,.120,.042),smoothstep(.55,1.,gr)*.75);gs*=.75+.5*n2.b;vec3 so=vec3(.245,.180,.110)*(.78+.44*n2.a);
  al=mix(al,mix(gs,so*.8,smoothstep(.56,.70,n1.a)*.6)*mix(1.,.62,gw*smoothstep(-.12,.02,dk)),bn);gl*=1.-bn;float tl=clamp(1.-abs(dk/W-.3),0.,1.)*bn;N=normalize(vec3(dn.x*tl*.5,1.,dn.y*tl*.5));
  // 수로와 길
  float wc=smoothstep(.36+aa,.36-aa,e.y)*step(dk,0.),rd=smoothstep(.60+aa,.60-aa,e.x);al=mix(al,mud*.7,wc);al*=1.-.35*smoothstep(.16,.0,abs(e.y-.42))*step(dk,0.)*(1.-lv);gl=mix(gl,1.,wc);
  vec3 ro=so*mix(1.,1.18,smoothstep(.13,.05,abs(e.x-.32)));ro=mix(ro,gs,smoothstep(.13,.05,e.x+(n2.a-.5)*.12)*.75);al=mix(al,ro,rd);gl*=1.-rd;
  // 냇둑과 마을 터
  if(lv>0.){vec3 g=mix(gs*1.08,so,smoothstep(.34,.24,abs(rv-1.05)+(n2.a-.5)*.12)*.85);g=mix(g,vec3(.30,.245,.165)*(.8+.4*n2.b),smoothstep(.22,.02,rv+(n1.a-.5)*.5));al=mix(al,g,lv);gl*=1.-lv;N=normalize(mix(N,gn,lv));}
  if(vz>0.){vec3 g=mix(so*1.02,gs,smoothstep(.44,.58,texture(uNoise,q*.085).a)*.9);al=mix(al,g,vz);gl*=1.-vz;N=normalize(mix(N,vec3(0.,1.,0.),vz));}
  // 길섶과 둑의 꽃 : 여름에는 흰 개망초, 가을에는 코스모스
  float fz=max(smoothstep(.05,.0,abs(e.x-.86)-.16),max(lv*smoothstep(.55,.35,abs(rv-1.95)),0.))*(1.-vz)*smoothstep(.40,.55,n1.b);if(fz>.0&&fw<.25){vec2 g=r*3.4,i=floor(g);float h=hs(int(i.x),int(i.y),31);vec2 j=fract(g)-.5-vec2(fract(h*17.)-.5,fract(h*41.)-.5)*.5;float a=smoothstep(.24,.12,length(j))*step(.45,h)*fz;vec3 fc=gr>.6?(fract(h*7.)<.6?vec3(.62,.16,.34):vec3(.62,.52,.54)):(fract(h*7.)<.7?vec3(.55,.55,.48):vec3(.60,.44,.08));al=mix(al,fc,a*.85);}
  if(gl>.01){vec3 Nw=normalize(vec3((n2.r-.5)*.10+(n1.r-.5)*.05,1.,(n2.g-.5)*.10)),R=reflect(-V,Nw);float nv=max(dot(Nw,V),0.),fr=(.26+.30*h1)+.36*pow(1.-nv,4.);vec3 sk=sky(R);float cl=texture(uNoise,(wp.xz+R.xz/max(R.y,.2)*34.)*.0125+vec2(t*.002,0.)).a;sk=mix(sk,HOR.rgb*.40+LCOL.rgb*.13,smoothstep(.50,.70,cl)*.55);float sp=max(dot(normalize(V+SDIR.xyz),Nw),0.);
    add=(sk*fr*(.5+.5*sh)+SCOL.rgb*sh*(pow(sp,1400.)*.6+pow(sp,110.)*.05))*gl;al*=1.-gl*fr*.8;}
  vec3 am=mix(vec3(.05,.09,.08)+HOR.rgb*.12,SKLO.rgb*.50+SKHI.rgb*.62,N.y*.5+.5),col=al*(LCOL.rgb*max(dot(N,LDIR.xyz),0.)*sh+am)+add;
  o=vec4(fog(underCloud(col,wp),wp),1.);}`],
city:[`layout(location=0) in vec3 aP;uniform vec4 uO;out vec3 wp;out vec2 lp;void main(){lp=aP.xz;wp=aP+vec3(0.,uO.y,uO.z);gl_Position=VP*vec4(wp,1.);}`,
// 기와 도시의 땅 : uO.w = 0 거리, 1 개천이 흐르는 거리, 2 궁궐 마당, 3 연못, 4 먼 곳. uO.x = 큰길이 휘는 정도. 등불 자리는 city.js와 같아야 한다
`in vec3 wp;in vec2 lp;uniform vec4 uO;out vec4 o;const vec3 WA=vec3(1.,.44,.13);
float hs(int a,int b,int c){uint x=uint(a)*374761393u+uint(b)*668265263u+uint(c)*1274126177u;x=(x^(x>>13u))*1103515245u;return float((x^(x>>16u))&65535u)/65535.;}
float lamp(vec2 d,float h){return(1.15*exp(-dot(d,d)*.50)+.30*exp(-length(d)*.50))*(.86+.14*sin(EYE.w*(3.+h*3.)+h*40.));}
void main(){float t=EYE.w,K=uO.w,s=lp.y,c0=sin(s*.0392699),u=lp.x-uO.x*c0*c0,au=abs(u);vec2 q=wp.xz-vec2(0.,PRM.x);vec3 V=normalize(EYE.xyz-wp),N=vec3(0.,1.,0.),al,add=vec3(0.);
  vec4 n1=texture(uNoise,q*.033),n2=texture(uNoise,q*.23);float sh=shadowAt(wp+vec3(0.,.04,0.))*cloudShade(wp),gl=0.,li=0.,fw=length(fwidth(q));
  vec3 so=mix(vec3(.105,.090,.072),vec3(.175,.150,.115),n2.a)*(.7+.6*n1.a);
  if(K>3.5){vec2 g=vec2(8.6,9.2),i=floor(q/g),f=abs(fract(q/g)-.5);float h=hs(int(i.x),int(i.y),5),a=clamp(fw*.12,.01,.3),rf=smoothstep(.41+a,.41-a,f.x)*smoothstep(.36+a,.36-a,f.y);al=mix(so*.7,vec3(.030,.037,.052)*(.8+.5*h),rf);li=(1.-rf)*(.10+.30*step(.62,h))+smoothstep(.13,.02,length(f-vec2(.44,.40)))*step(.35,h)*1.3;}
  else if(K<1.5){ // 큰길과 골목
    vec2 g=vec2(u,s)*vec2(1.5,1.9);g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);float h=hs(int(floor(g.x)),int(floor(g.y))+int(uO.z)*0,3),j=smoothstep(.40,.47,max(f.x,f.y))*smoothstep(.35,.1,fw);
    al=so*(.75+.35*h)*(1.-.45*j);float av=smoothstep(3.42,3.30,au);vec3 rd=so*1.25*(1.-.22*smoothstep(.16,.05,abs(au-1.15+(n2.b-.5)*.2)));al=mix(al,rd,av);al=mix(al,vec3(.20,.205,.215)*(.7+.5*h),smoothstep(3.30,3.36,au)*smoothstep(3.74,3.68,au));
    float P=6.6666667,k=floor(s/P);li+=lamp(vec2(au-2.75,s-(k+.5)*P),hs(int(k),u>0.?1:0,9));
    if(K>.5){float e=abs(s-40.)-2.75;float br=smoothstep(2.62,2.56,au);vec3 st=vec3(.215,.220,.235)*(.75+.4*hs(int(floor(u*.9+.5*floor(s*2.))),int(floor(s*2.)),4));
      li*=mix(1.,smoothstep(1.,3.,e)+.25,smoothstep(3.,2.6,e));al=mix(al,st,smoothstep(1.0,.94,e));al*=1.-.55*smoothstep(-.05,.12,e)*smoothstep(.34,.2,e);float wa=smoothstep(.03,-.03,e)*(1.-br);
      if(br>0.){vec2 d=abs(fract(vec2(u*.62+.5,s*.55))-.5);al=mix(al,vec3(.24,.245,.26)*(.8+.35*n2.a)*(1.-.5*smoothstep(.44,.49,max(d.x,d.y))),br*smoothstep(1.2,1.1,e));li=mix(li,.55,br*smoothstep(1.2,.8,e));}
      gl=wa;al=mix(al,vec3(.010,.020,.030),wa);sh*=mix(1.,.45,wa*smoothstep(3.3,2.6,au));}}
  else{ // 궁궐 : 박석 마당과 어도, 연못
    float ct=smoothstep(15.0,14.9,au),pe=1e3;if(K>2.5){vec2 d=vec2(au,abs(s-51.))-vec2(11.6,9.2);pe=max(d.x,d.y);}
    vec2 g=vec2(u,s)*vec2(.92,1.22);float ry=floor(g.y);g.x+=hs(int(ry),7,2);g.x+=.22*sin(ry*2.3+g.x*1.7);vec2 f=abs(fract(g)-.5);float h=hs(int(floor(g.x)),int(ry),6),j=smoothstep(.42,.485,max(f.x*1.02,f.y))*smoothstep(.5,.15,fw);
    vec3 st=mix(vec3(.078,.086,.104),vec3(.140,.146,.164),h)*(.72+.55*n2.a)*(1.-.60*j),gs=mix(vec3(.026,.052,.034),vec3(.050,.080,.046),n2.a),ea=so*.80;
    al=mix(mix(ea,gs,smoothstep(.45,.6,n1.a)),st,ct*step(K,2.5));if(K>2.5)al=mix(al,mix(ea*1.1,gs*1.1,smoothstep(.50,.62,n1.a)),ct);
    float ro=smoothstep(1.95,1.88,au)*smoothstep(1.4,1.5,pe);vec2 d=abs(fract(vec2(u*.77+.5,s*.8))-.5);al=mix(al,vec3(.172,.176,.190)*(.8+.35*n2.a)*(1.-.45*smoothstep(.45,.49,max(d.x,d.y)))*(au<.65?1.12:.92),ro);
    float lu=K>2.5?13.4:4.4,k=floor(s/8.);li+=lamp(vec2(au-lu,s-(k+.5)*8.),hs(int(k),u>0.?1:0,9))*1.05;
    al=mix(al,vec3(.24,.245,.26)*(.75+.5*h),smoothstep(.85,.8,pe));gl=smoothstep(.03,-.03,pe);al*=1.-.6*smoothstep(.2,.0,abs(pe-.05));al=mix(al,vec3(.010,.020,.030),gl);}
  if(gl>.01){vec4 a=texture(uNoise,q*.05+vec2(t*.006,t*.004)),b=texture(uNoise,q.yx*.17+vec2(-t*.014,t*.010));vec2 g=(a.rg-.5)*.075+(b.rg-.5)*.06;vec3 Nw=normalize(vec3(-g.x,1.,-g.y)),R=reflect(-V,Nw);float fr=.30+.5*pow(1.-max(dot(Nw,V),0.),4.),m=dot(R,SDIR.xyz);
    add=(sky(R)*fr*1.5+vec3(1.15,1.10,.92)*(smoothstep(.9958,.9976,m)*.26+pow(max(m,0.),90.)*.07)+WA*.10*smoothstep(.50,.72,b.b)*(.4+a.a))*gl*(.55+.45*sh);li*=1.-gl;} // 물에 비친 달
  vec3 am=mix(vec3(.02,.04,.07)+HOR.rgb*.12,SKLO.rgb*.50+SKHI.rgb*.62,N.y*.5+.5),col=al*(LCOL.rgb*max(dot(N,LDIR.xyz),0.)*sh+am+WA*li*2.6)+add;
  o=vec4(fog(underCloud(col,wp),wp),1.);}`],
gorge:[`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;uniform vec4 uO;out vec3 wp,gn;out vec2 lp,rr;void main(){lp=aP.xz;rr=aU;wp=aP+vec3(0.,uO.y,uO.z);gn=aN;gl_Position=VP*vec4(wp,1.);}`,
// 단풍 협곡의 땅 : uO.x = 0 골짜기, 1 산사, 2 먼 곳. rr = (물가까지 거리, 물에서는 바위까지, 뭍에서는 등산로까지). 마당 자리는 gorge.js의 YD와 같아야 한다
`in vec3 wp,gn;in vec2 lp,rr;uniform vec4 uO;out vec4 o;
float hs(int a,int b,int c){uint x=uint(a)*374761393u+uint(b)*668265263u+uint(c)*1274126177u;x=(x^(x>>13u))*1103515245u;return float((x^(x>>16u))&65535u)/65535.;}
vec3 leafC(float h){h=clamp(h,0.,1.);vec3 c=mix(vec3(.40,.035,.016),vec3(.56,.135,.022),smoothstep(.0,.35,h));c=mix(c,vec3(.62,.33,.045),smoothstep(.35,.66,h));c=mix(c,vec3(.26,.125,.045),smoothstep(.70,.80,h));return mix(c,vec3(.085,.125,.038),smoothstep(.86,.92,h));}
void main(){float t=EYE.w,K=uO.x,rv=rr.x,pd=rr.y,gl=0.;vec2 q=wp.xz-vec2(0.,PRM.x);vec3 V=normalize(EYE.xyz-wp),N=normalize(gn),al,add=vec3(0.);
  vec4 n1=texture(uNoise,q*.033),n2=texture(uNoise,q*.23),n3=texture(uNoise,vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6)*.29+.17);float sh=shadowAt(wp+vec3(0.,.05,0.))*cloudShade(wp),fw=length(fwidth(q));
  if(rv<0.&&K<1.5){ // 옥빛 계곡물 : 바위 둘레와 여울에 흰 거품, 떠내려가는 잎
    float d=-rv,rk=rr.y;vec4 a=texture(uNoise,vec2(q.x*.050,(q.y-t*1.5)*.028)),b=texture(uNoise,vec2(q.x*.21,(q.y-t*2.7)*.062)),c=texture(uNoise,vec2(q.x*.47,(q.y-t*3.4)*.17));
    float ra=smoothstep(.42,.60,texture(uNoise,q*vec2(.004,.0115)+.3).a);al=mix(vec3(.115,.235,.165)*(.75+.5*n3.a),vec3(.012,.098,.088),smoothstep(.05,1.35,d+(n2.a-.5)*.5));al=mix(al,vec3(.022,.150,.140),smoothstep(.5,.8,a.b)*.5);al=mix(al,mix(vec3(.16,.15,.11),vec3(.30,.27,.20),n3.b)*vec3(.62,.95,.80),smoothstep(1.0,.1,d+(n2.b-.5)*.6)*.65);
    float fo=smoothstep(.62,.02,rk+(b.a-.5)*1.1+(c.a-.5)*.5)*.85+smoothstep(.56,.74,b.a*.7+c.a*.3)*(.18+.75*ra)+smoothstep(.34,.0,d+(c.a-.5)*.7)*.30;fo=clamp(fo,0.,1.);
    al=mix(al,vec3(.62,.68,.68)*(.75+.35*c.a),fo);vec2 g=vec2(q.x,q.y-t*1.5)*1.9,i=floor(g);float h=hs(int(i.x),int(i.y),7);vec2 e=fract(g)-.5-.55*(vec2(fract(h*37.),fract(h*91.))-.5);float lf=step(.88,h)*smoothstep(.17,.08,length(e*vec2(1.,1.7)))*(1.-fo);al=mix(al,leafC(fract(h*13.)*.6)*.55,lf*.8);
    vec2 s=(a.rg-.5)*.16+(b.rg-.5)*.20;vec3 Nw=normalize(vec3(-s.x,1.,-s.y)),R=reflect(-V,Nw);float fr=(.10+.60*pow(1.-max(dot(Nw,V),0.),4.))*(1.-fo)*(1.-lf),sp=max(dot(normalize(V+SDIR.xyz),Nw),0.);
    add=mix(sky(R),vec3(.34,.10,.030),smoothstep(1.7,.2,d)*.75)*fr*(.45+.55*sh)+SCOL.rgb*sh*(pow(sp,700.)*.55+pow(sp,60.)*.035)*(1.-fo);N=vec3(0.,1.,0.);al*=.62+.38*sh;}
  else{
    // 낙엽 덮인 숲 바닥
    vec2 g=q*4.6+n3.rg*1.4,i=floor(g);float h=hs(int(i.x),int(i.y),5),m=n1.a+(n2.a-.5)*.5;al=mix(vec3(.120,.070,.038),leafC(mix(.5,fract(h*5.),smoothstep(.5,.15,fw))*.45+m*.45-.06)*.55,smoothstep(.34,.66,h*.35+m*.6));al*=.55+.70*n3.a;
    // 물가 자갈밭
    float gr=smoothstep(2.7,1.3,rv+(n2.a-.5)*2.2+(n1.a-.5)*1.6);if(gr>0.){vec2 u=q*1.45+(n2.rg-.5)*1.1,k0=floor(u),f=fract(u);float bs=9.,hh=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(float(x),float(y));float w=hs(int(k0.x+c.x),int(k0.y+c.y),9);vec2 e=c+.5+.95*(vec2(w,fract(w*57.))-.5)-f;float r=dot(e,e)*(1.9-1.5*fract(w*29.));if(r<bs){bs=r;hh=w;}}
      vec3 pb=mix(vec3(.15,.14,.125),vec3(.31,.29,.25),hh*hh)*(.62+.45*smoothstep(.34,.04,bs))*(.60+.8*n3.a);pb=mix(pb,al*1.1,smoothstep(.52,.70,n2.b*.6+n1.b*.4)*.8);pb=mix(pb,leafC(hh*.5)*.7,step(.88,fract(hh*9.))*.8);al=mix(al,pb*mix(.55,1.,smoothstep(.0,.5,rv)),gr);}
    // 등산로 : 다져진 흙길에 돌계단
    float pt=smoothstep(.95,.68,pd+(n2.a-.5)*.35);if(pt>0.&&K<1.5){float st=fract(q.y*.72+n1.r*.3),e=smoothstep(.0,.10,st)*smoothstep(1.,.90,st);vec3 so=vec3(.30,.225,.145)*(.70+.5*n2.a);so=mix(so,vec3(.36,.335,.295)*(.7+.5*n3.a)*mix(.5,1.,e),smoothstep(.50,.62,n1.b));al=mix(al,so,pt);}
    // 비탈 위쪽 : 나무 사이로 보이는 나머지 숲도 둥근 나무 갓으로 칠한다
    float cn=smoothstep(4.6,6.4,rv+(n2.a-.5)*1.5);if(uO.x>.5&&uO.x<1.5)cn*=smoothstep(.6,2.2,max(abs(lp.x+3.15)-8.35,abs(lp.y-40.)-21.));
    if(cn>0.){vec2 u=vec2(q.x+(wp.y+6.)*sign(lp.x)*.7*step(30.,abs(lp.x)),q.y)*.50,k0=floor(u),f=fract(u),db=vec2(0.);float bs=9.,hh=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(float(x),float(y));float w=hs(int(k0.x+c.x),int(k0.y+c.y),3);vec2 e=c+.5+.72*(vec2(w,fract(w*57.))-.5)-f;float r=dot(e,e)*(1.25-.6*fract(w*13.));if(r<bs){bs=r;hh=w;db=e;}}
      float fd=smoothstep(1.1,.35,fw);vec3 c=leafC(mix(.42,fract(hh*7.)*.80,fd)+(n1.a-.5)*1.0+.10);c=mix(c,vec3(dot(c,vec3(.45,.45,.1)))*vec3(.98,.88,.50),.45);float tf=texture(uNoise,vec2(q.x*.6-q.y*.8,q.y*.6+q.x*.8)*.12+.6).a;c*=mix(.46,(.16+.95*smoothstep(.28,.72,n3.a)*smoothstep(.25,.75,tf)+.18*n3.b)*(1.-.88*smoothstep(.10,.46,bs+(n3.b-.5)*.30)),fd);al=mix(al,c,cn);N=normalize(mix(N,normalize(N+vec3(-db.x,0.,-db.y)*1.5+vec3(n3.r-.5,0.,n3.g-.5)*.8),cn));}
    if(K>.5&&K<1.5){ // 산사 마당 : 비질한 마사토, 앞뒤 두 단, 은행잎 깔린 자리
      vec2 y=vec2(abs(lp.x+3.15)-8.35,abs(lp.y-40.)-21.);float e=max(y.x,y.y),yd=smoothstep(.35,-.15,e+(n2.a-.5)*.5);vec3 sd=mix(vec3(.40,.325,.235),vec3(.50,.42,.315),n1.a)*(.82+.30*n3.a);sd*=1.-.10*smoothstep(.3,.0,abs(fract(lp.x*1.6+sin(lp.y*.7)*.35)-.5))*smoothstep(.3,.1,fw);
      float wk=smoothstep(1.35,1.25,abs(lp.x+3.15))*step(36.5,lp.y);vec2 d=abs(fract(vec2(lp.x*.75,lp.y*.8))-.5);sd=mix(sd,vec3(.40,.395,.38)*(.72+.4*n2.a)*(1.-.5*smoothstep(.43,.48,max(d.x,d.y))),wk);
      float gk=length(lp-vec2(-9.,56.));sd=mix(sd,vec3(.68,.43,.050)*(.65+.55*n3.a),smoothstep(5.6,2.6,gk+(n2.a-.5)*3.)*smoothstep(.30,.50,n3.a+.20*smoothstep(5.,2.,gk)));sd=mix(sd,leafC(h*.5)*.9,step(.90,h)*smoothstep(-3.5,-.5,e));al=mix(al,sd,yd);N=normalize(mix(N,vec3(0.,1.,0.),yd));}}
  vec3 am=mix(vec3(.05,.07,.07)+HOR.rgb*.12,SKLO.rgb*.50+SKHI.rgb*.62,N.y*.5+.5),col=al*(LCOL.rgb*max(dot(N,LDIR.xyz),0.)*sh+am)+add;
  o=vec4(fog(underCloud(col,wp),wp),1.);}`],
star:[0,
// 별바다 : 눈에서 나간 빛줄기를 점점 깊은 층에 대어 별과 성운이 서로 다른 빠르기로 흐르게 한다. ISL = 먼 천체(x, z, 반지름, 종류). 은하수의 길은 starsea.js의 river와 같아야 한다
`in vec3 wp;out vec4 o;
float hs(int a,int b,int c){uint x=uint(a)*374761393u+uint(b)*668265263u+uint(c)*1274126177u;x=(x^(x>>13u))*1103515245u;return float((x^(x>>16u))&65535u)/65535.;}
vec3 stars(vec2 p,float sc,float th,int k){vec2 u=p*sc,i=floor(u),f=u-i-.5;float h=hs(int(i.x),int(i.y),k);if(h<th)return vec3(0.);float a=fract(h*917.3),b=fract(h*571.9),s=(h-th)/(1.-th),r=length(f-(vec2(a,b)-.5)*.6),fw=length(fwidth(p))*sc,w=max(.045+.05*s*s,fw*.75),g=exp(-r*r/(w*w))*(.22+1.5*s*s*s*s)+.05*s*s*s*exp(-r*7.);return mix(vec3(.60,.78,1.25),vec3(1.2,.94,.72),step(.74,a))*g*(.74+.26*sin(EYE.w*(1.2+3.*b)+h*90.))*smoothstep(.5,.4,max(abs(f.x),abs(f.y)))*smoothstep(.80,.18,fw);}
float cov=0.;
float crat(vec2 p,vec2 l,int k){vec2 i=floor(p),f=p-i;float v=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(float(x),float(y));float h=hs(int(i.x+c.x),int(i.y+c.y),k),R=.16+.26*fract(h*31.7);if(h<.35)continue;vec2 e=f-c-.5-.5*(vec2(h,fract(h*57.))-.5);float d=length(e)/R;if(d<1.25)v+=(d<.85?dot(e,l)/R*.9-.12:-dot(e,l)/R*.55*smoothstep(1.25,1.,d)+.10*smoothstep(1.25,1.,d));}return v;}
float el(vec2 p,vec2 c,vec2 r,float a){p-=c;p=vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a))/r;return smoothstep(1.18,.82,length(p));}
vec3 orb(vec4 q,vec3 rd,vec3 col){vec3 C=vec3(q.x,-70.,q.y),oc=EYE.xyz-C,L=normalize(vec3(-.60,.62,-.38));float R=q.z,b=dot(oc,rd),d=sqrt(max(dot(oc,oc)-b*b,0.));int ty=int(q.w+.5);if(d>R*2.6||b>0.)return col;
  if(ty==3){float k=(C.y-EYE.y)/rd.y;vec2 p=(EYE.xyz+rd*k-C).xz;p=vec2(p.x*.90+p.y*.43,(p.y*.90-p.x*.43)/.56);float r=length(p)/R*9.;if(r>9.)return col;float n=texture(uNoise,p*.021+.3).a,ph=atan(p.y,p.x)-log(r*1.6+.35)*2.6+(n-.5)*1.5-EYE.w*.004,arm=pow(.5+.5*cos(2.*ph),2.2),fa=exp(-r*.40)*smoothstep(9.,5.5,r),du=pow(.5+.5*cos(2.*ph+1.3),4.)*smoothstep(.8,2.,r),wa=smoothstep(3.4,.6,r);
    return col*(1.-.5*fa)+(mix(vec3(.10,.17,.46),vec3(.55,.36,.22),wa)*fa*(.12+1.25*arm*(.45+n))*(1.-.6*du)+vec3(.75,.56,.36)*(exp(-r*r*2.2)*.9+exp(-r*1.5)*.35))*.62;}
  vec4 rg=vec4(0.);float tr=1e9,th=-b-sqrt(max(R*R-d*d,0.));vec3 n=normalize(vec3(.40,.86,-.31));
  if(ty==0){tr=dot(-oc,n)/dot(rd,n);vec3 p=oc+rd*tr;float rr=length(p)/R,g=.64+.36*sin(rr*47.)*sin(rr*19.+1.),dl=dot(p,L),sh=dl<0.?smoothstep(R*.95,R*1.05,length(p-L*dl)):1.;rg=vec4(vec3(.46,.38,.31)*(.12+.88*sh)*g,smoothstep(1.28,1.34,rr)*smoothstep(2.32,2.22,rr)*(1.-.92*exp(-pow((rr-1.90)/.035,2.)))*(rr<1.5?.40:rr<1.9?.88:.62)*step(0.,tr));}
  if(ty==1)col+=vec3(.20,.24,.36)*exp(-max(d-R,0.)*.16)*.62*smoothstep(R*2.6,R*1.5,d);if(ty==2)col+=vec3(.03,.13,.32)*exp(-max(d-R,0.)*.7);
  if(tr>th)col=mix(col,rg.rgb,rg.a);float a=smoothstep(R,R-.16,d);if(a>0.){vec3 N=(oc+rd*th)/R,al;float li=clamp(dot(N,L)*1.12,0.,1.);
    if(ty==0){float la=dot(N,n),t=texture(uNoise,vec2(dot(N,vec3(.8,0.,.6))*.16+.1,la*.55)).a-.5,s=la*9.+t*3.4;al=mix(mix(vec3(.42,.27,.19),vec3(.60,.46,.33),.5+.5*sin(s*1.9)),vec3(.36,.20,.17),.45*(.5+.5*sin(s*4.3+1.2)));float rs=dot(N,L);vec3 e=N*R,w=e-n*(dot(e,n)/dot(L,n))*0.;al*=1.-.42*exp(-pow((la-.10)/.05,2.));}
    else if(ty==1){vec2 p=N.xz;float m=texture(uNoise,p*.33+.21).a,k=texture(uNoise,p*1.3).a;al=vec3(.50,.51,.54)*(.72+.5*k);vec2 r=p+(vec2(k,texture(uNoise,p*1.1+.4).a)-.5)*.16;
      // 달의 검은 무늬 : 방아 찧는 토끼
      float rb=max(max(max(el(r,vec2(.16,.10),vec2(.27,.20),.35),el(r,vec2(-.13,-.10),vec2(.15,.13),.2)),max(el(r,vec2(-.02,-.36),vec2(.062,.20),.25),el(r,vec2(-.20,-.36),vec2(.062,.20),-.12))),max(max(el(r,vec2(-.50,.24),vec2(.15,.17),0.),el(r,vec2(-.34,.02),vec2(.05,.26),.5)),el(r,vec2(.34,.30),vec2(.17,.11),-.4)));al*=1.-.42*rb;al*=mix(1.,.82,smoothstep(.5,.7,m));vec2 l=-normalize(L.xz);float cr=crat(p*3.2+3.,l,3)*.55+crat(p*7.5,l,4)*.40;al*=1.+cr*(1.-.35*rb);al=mix(al,al*vec3(1.08,1.0,.86),.7);}
    else{float w=texture(uNoise,N.xz*.42+vec2(EYE.w*.0008,.2)).a,l=texture(uNoise,N.xz*.27+.6).a;al=mix(vec3(.02,.09,.26),vec3(.07,.18,.10),smoothstep(.54,.60,l));al=mix(al,vec3(.55,.60,.66),smoothstep(.55,.75,w)*.85);al+=vec3(.05,.16,.34)*pow(1.-max(-dot(N,rd),0.),2.5);}
    col=mix(col,al*(.035+.80*li),a);cov=max(cov,a);}
  if(tr<=th)col=mix(col,rg.rgb,rg.a);return col;}
void main(){vec3 r=wp-EYE.xyz,rd=normalize(r);float t=EYE.w,K=LDIR.w,D=1.-.86*LCOL.w;vec2 S=vec2(0.,PRM.x),q=wp.xz-S,q2=(EYE.xyz+r*1.7).xz-S,q3=(EYE.xyz+r*2.6).xz-S*.9;
  // 성운
  vec2 w=texture(uNoise,q3*.0031).ab-.5;float n=texture(uNoise,q3*.0052+w*.22).a*.66+texture(uNoise,q3*.019+w*.35).a*.34,m=texture(uNoise,q3*.0037+vec2(.4,.1)-w*.2).a,e=smoothstep(.44,.80,n);
  vec3 col=mix(vec3(.0050,.0085,.030),vec3(.0130,.0060,.030),K);col+=e*mix(mix(vec3(.075,.040,.205),vec3(.012,.085,.165),smoothstep(.35,.62,m)),mix(vec3(.128,.040,.150),vec3(.035,.075,.200),smoothstep(.35,.62,m)),K);
  col+=stars(q3,.17,.70,1)+stars(q2,.30,.74,2)*.8;
  for(int i=0;i<int(CLD.w);i++)col=orb(ISL[i],rd,col);
  // 하늘빛(오로라) 두 자락 : 뒷 구간
  if(K>.02){vec2 a=(EYE.xyz+r*1.35).xz-S;for(int i=0;i<2;i++){float f=float(i),c=(f*2.-1.)*9.+8.*sin(a.y*.023+f*2.4+t*.06)+3.*sin(a.y*.061-t*.09+f),d=(a.x-c)*(1.-2.*f),st=texture(uNoise,vec2((a.y+d*.8)*.024+t*.006,f*.37+t*.004)).a*.6+texture(uNoise,vec2((a.y+d*.8)*.085-t*.012,f*.61)).a*.4,b=smoothstep(-2.6,1.8,d)*exp(-max(d,0.)*.17)*(.18+.95*smoothstep(.34,.72,st));col+=mix(vec3(.05,.42,.34),vec3(.34,.10,.44),smoothstep(0.,9.,d))*b*.42*K;}}
  // 은하수 : 별가루가 물살을 이루어 흐른다
  float c=5.2*sin(q.y*.021)+2.6*sin(q.y*.0093+1.),x=q.x-c,W=4.7+1.3*sin(q.y*.037),g=exp(-x*x/(W*W)),f1=texture(uNoise,vec2(x*.050,(q.y-t*.55)*.0165)).a,f2=texture(uNoise,vec2(x*.13+f1*.35,(q.y-t*1.1)*.052)).a,la=smoothstep(.50,.76,texture(uNoise,vec2(x*.060+.5,q.y*.012+.3)).a)*exp(-x*x/9.);
  float b=g*(.22+1.10*smoothstep(.30,.80,f1*.62+f2*.38))*(1.-.72*la)*(1.-.45*K);col=mix(col,col*.55,g*.6);col+=mix(vec3(.10,.155,.36),vec3(.40,.47,.70),b*b)*b*.74+vec3(.20,.10,.20)*la*g*.20;
  col+=(stars(q,.95,.93-.42*g,5)*.55+stars(q*mat2(.8,.6,-.6,.8),1.9,.965-.50*g,6)*.42)*(.35+.65*g)*(1.-.8*cov);
  float fl=smoothstep(.62,.80,texture(uNoise,vec2(x*.20+f2*.12,(q.y-t*2.0)*.040)).a);col+=vec3(.20,.28,.46)*fl*g*.20;
  col*=D;o=vec4(fog(underCloud(col,wp),wp),1.);}`],
sky:[`out vec2 nd;uniform mat4 uInv;out vec3 rd;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);nd=p;vec4 a=uInv*vec4(p,1.,1.);rd=a.xyz/a.w-EYE.xyz;gl_Position=vec4(p,1.,1.);}`,
`in vec2 nd;in vec3 rd;out vec4 o;void main(){vec3 d=normalize(rd),c=sky(d);float az=atan(d.x,d.z),s=dot(d,SDIR.xyz);if(az<-1.5708)az+=6.28318;
  vec2 sp=vec2(az*9.,d.y*22.);vec2 id=floor(sp*7.),f=fract(sp*7.)-.5;float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5);c+=smoothstep(.12,.0,length(f-vec2(h-.5,fract(h*91.)-.5)*.6))*step(.93,h)*smoothstep(.12,.5,d.y)*1.2*(.6+.4*sin(EYE.w*3.+h*90.))*(1.-min(SDIR.w,1.)*smoothstep(.25,.4,SKHI.b));
  if(SDIR.w>3.5){vec2 sq=vec2(az*8.,d.y*17.);for(int i=0;i<3;i++){float k=float(i);vec2 a=sq*(2.6+k*2.7)+k*3.3,j=floor(a),e=fract(a)-.5;float u=fract(sin(dot(j,vec2(41.3,289.1)))*43758.5);c+=mix(vec3(.7,.85,1.3),vec3(1.2,1.,.75),step(.7,fract(u*77.)))*smoothstep(.075+.10*fract(u*71.)*fract(u*71.),.0,length(e-(vec2(fract(u*31.),fract(u*57.))-.5)*.6))*step(.84,u)*smoothstep(.02,.25,d.y)*(.35+.9*fract(u*13.))*(1.-.7*smoothstep(.25,.6,HOR.r));}float mw=exp(-pow((az*.55+d.y*.9-.28)/.20,2.)),mn=texture(uNoise,vec2(az*.8,d.y*1.3)).a;c+=mix(vec3(.10,.13,.32),vec3(.34,.38,.56),mn)*mw*smoothstep(.30,.75,mn)*.55*smoothstep(.02,.25,d.y);}
  vec3 su=mix(vec3(1.5,.42,.13),vec3(1.6,.86,.22),smoothstep(-.02,.17,d.y));if(SCOL.w>.5)su=vec3(1.42,1.34,1.10)*(.72+.42*smoothstep(.62,.36,texture(uNoise,vec2(d.x,d.y)*1.7+.21).a));c=mix(c,su,smoothstep(.98960,.98990,s)); // 해, 밤에는 달
  float cl=texture(uNoise,vec2(az*.32+EYE.w*.0009,d.y*2.1)).a*.6+texture(uNoise,vec2(az*.9,d.y*7.)).a*.4;c=mix(c,HOR.rgb*1.25+SCOL.rgb*.09,smoothstep(.5,.72,cl)*smoothstep(.0,.05,d.y)*smoothstep(.42,.1,d.y)*.6);
  if(SDIR.w<3.5)for(int i=0;i<2;i++){float k=float(i),n=texture(uNoise,vec2(az*(.21+k*.17)+k*.37,.13+k*.4)).a,r=texture(uNoise,vec2(az*(1.3+k*.6),.7)).a,m=(n-.40)*(.42-k*.16)+(r-.5)*.03+.012;c=mix(c,mix(HOR.rgb*vec3(.42,.34,.52),SKLO.rgb*.5,k),smoothstep(-.0015,.0015,m-d.y)*(.72+k*.2));}
  o=vec4(mix(c,HOR.rgb,smoothstep(.012,-.01,d.y)),1.);}`],
rib:[`layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in float aS;out vec4 vc;out float vs;out vec3 wp;void main(){vc=aC;vs=aS;wp=aP;gl_Position=VP*vec4(aP,1.);}`,
`in vec4 vc;in float vs;in vec3 wp;out vec4 o;void main(){float e=max(0.,1.-vs*vs);if(vc.a<0.){float k=pow(e,1.6);o=vec4(vc.rgb*k,0.);}else{float k=smoothstep(0.,.35,e);o=vec4(vc.rgb*k*vc.a,k*vc.a);}}`],
spr:[`const vec2 Q[4]=vec2[4](vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.));layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aK;out vec2 q;out vec4 vc;flat out vec2 kd;
void main(){q=Q[gl_VertexID];vc=aC;kd=vec2(aK.x,aK.w);float c=cos(aK.y),s=sin(aK.y);vec3 X,Y;if((aK.x>3.5&&aK.x<6.5)||aK.x==2.){X=vec3(c,0.,s);Y=vec3(-s,0.,c);}else{X=RGT.xyz*c+UPV.xyz*s;Y=-RGT.xyz*s+UPV.xyz*c;}
  vec3 p=aP.xyz+(X*q.x*aK.z+Y*q.y)*aP.w;gl_Position=VP*vec4(p,1.);}`,
`in vec2 q;in vec4 vc;flat in vec2 kd;out vec4 o;void main(){float r=length(q);int k=int(kd.x+.5);if(k!=4&&r>1.)discard;
  if(k==0){float g=exp(-r*r*5.)-.0067;o=vec4(vc.rgb*g*vc.a,0.);}
  else if(k==1){float co=smoothstep(.40,.27,r),rg=smoothstep(.76,.66,r),ou=smoothstep(.92,.80,r);vec3 c=mix(vc.rgb*.06,vc.rgb,rg);c=mix(c,vec3(1.25,1.16,1.02),co);float gl=exp(-r*r*3.)*.22*smoothstep(1.,.8,r);o=vec4(c*ou+vc.rgb*gl,ou);}
  else if(k==2){float w=max(.02,kd.y),e=smoothstep(w,0.,abs(r-(1.-w)));o=vec4(vc.rgb*e*e*vc.a,0.);}
  else if(k==3){float sd=floor(kd.y),n=texture(uNoise,q*.11+vec2(sd*.37,sd*.19)).a*.62+texture(uNoise,q*.31+vec2(sd*.13,sd*.41)).a*.38,ag=fract(kd.y),a=smoothstep(.30+ag*.36,.62+ag*.3,n+(1.-r)*.42)*smoothstep(1.,.65,r)*vc.a;o=vec4(vc.rgb*(.55+.9*n)*a,a);}
  else if(k==4){float y=q.y*q.y,e=exp(-y*9.)*smoothstep(1.,.2,abs(q.x)),w=exp(-y*46.)*smoothstep(.9,.0,abs(q.x));o=vec4((vc.rgb*e+vec3(1.6)*w*max(vc.r,max(vc.g,vc.b))*.4)*vc.a,0.);}
  else if(k==6){float n=texture(uNoise,q*vec2(.13,.20)+vec2(kd.y*.37-EYE.w*.9,kd.y*.19)).a,h=sqrt(max(0.,1.-q.x*q.x))*mix(.30,.85,smoothstep(-1.,.55,q.x)),d=abs(q.y+(n-.5)*.5*(1.-q.x))/max(h,.01),e=smoothstep(1.05,.05,d+(n-.45)*1.1)*smoothstep(1.,.75,abs(q.x));o=vec4((vc.rgb*e+vec3(.75,.42,.07)*vc.r*pow(e,3.)*smoothstep(-.6,.6,q.x))*vc.a,0.);}
  else if(k==7){float e=smoothstep(1.,.95,r),rim=pow(r,5.)*e,h=exp(-dot(q-vec2(-.42,.46),q-vec2(-.42,.46))*26.),b=smoothstep(.5,1.,sin(q.y*9.+q.x*4.+EYE.w*3.)*.5+.5)*r*r*.25*e;o=vec4(vc.rgb*(rim*1.1+.05*e+b)*vc.a+vec3(1.4)*h*vc.a*.6,0.);}
  else{float y=q.y*q.y*(1.+3.*smoothstep(.0,1.,q.x)),b=smoothstep(1.,.78,y+q.x*q.x),w=smoothstep(.42,.12,y+q.x*q.x*.8);o=vec4((vc.rgb*b*1.2+vec3(2.2)*w)*vc.a,b*.6);}}`],
down:[`out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`,
`in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=texture(uT,uv).rgb*4.;c+=texture(uT,uv+uPx).rgb+texture(uT,uv-uPx).rgb+texture(uT,uv+vec2(uPx.x,-uPx.y)).rgb+texture(uT,uv-vec2(uPx.x,-uPx.y)).rgb;c/=8.;
  if(uTh>0.){float l=max(c.r,max(c.g,c.b));c=min(c,vec3(9.))*smoothstep(uTh,uTh*2.2,l);}o=vec4(c,1.);}`],
up:[0,`in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uTh;void main(){vec2 p=uPx;vec3 c=(texture(uT,uv+vec2(p.x,p.y)).rgb+texture(uT,uv+vec2(-p.x,p.y)).rgb+texture(uT,uv+vec2(p.x,-p.y)).rgb+texture(uT,uv-p).rgb)*2.+texture(uT,uv+vec2(p.x*2.,0.)).rgb+texture(uT,uv-vec2(p.x*2.,0.)).rgb+texture(uT,uv+vec2(0.,p.y*2.)).rgb+texture(uT,uv-vec2(0.,p.y*2.)).rgb;o=vec4(c/12.*uTh,1.);}`],
post:[0,`in vec2 uv;out vec4 o;uniform sampler2D uT,uB;uniform vec4 uW[4];uniform vec4 uP;void main(){vec2 u=uv;
  for(int i=0;i<4;i++){if(uW[i].w<=0.)continue;vec2 d=uv-uW[i].xy;d.x*=uP.x;float r=length(d),k=(r-uW[i].z)/.045;if(abs(k)<1.)u-=d/max(r,1e-3)*vec2(1./uP.x,1.)*(1.-k*k)*k*uW[i].w;}
  vec3 c=texture(uT,u).rgb;if(uP.z>0.){vec2 s=(uv-.5)*uP.z;c.r=texture(uT,u+s).r;c.b=texture(uT,u-s).b;}
  c+=texture(uB,u).rgb*.85;c*=uP.y;vec3 x=c*.82;c=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
  c=pow(c,vec3(1./2.2));vec2 v=uv-.5;c*=1.-dot(v,v)*.52;c=mix(c,c*c*(3.-2.*c),.22);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);o=vec4(mix(c,vec3(1.),uP.w)+(n-.5)/200.,1.);}`]};
SHADERS.up[0]=SHADERS.post[0]=SHADERS.down[0];SHADERS.star[0]=SHADERS.sea[0];

const GFX={q:2,meshes:[],spr:[[],[],[]],nS:0,rib:new Float32Array(9*26000),nR:0,waves:[],tiles:[],flash:0,chroma:0,expo:1,gk:0};
(()=>{let gl,cv,P={},ubo,frame=new Float32Array(16*2+4*12+48),noise,alb,mat,quad,sh,scene,bloom=[],fmt,ribVAO,ribBuf,sprVAO,sprBuf,sprA=new Float32Array(12*5200),W=0,H=0;
  const prog=(n,v,f)=>{const p=gl.createProgram(),lib=/uNoise|uShadow|sky\(|fog\(/.test(f);for(const[t,s]of[[gl.VERTEX_SHADER,GLSL_FRAME+v],[gl.FRAGMENT_SHADER,GLSL_FRAME+(lib?GLSL_LIB:'')+f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(n+': '+gl.getShaderInfoLog(o));gl.attachShader(p,o)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(n+': '+gl.getProgramInfoLog(p));const u={p},b=gl.getUniformBlockIndex(p,'Frame');if(b!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,b,0);gl.useProgram(p);
    for(const[k,i]of[['uNoise',0],['uShadow',1],['uAlb',2],['uMat',3],['uT',4],['uB',5]]){const l=gl.getUniformLocation(p,k);if(l)gl.uniform1i(l,i)}for(const k of['uInv','uPx','uTh','uP','uW','uO'])u[k]=gl.getUniformLocation(p,k);return u};
  const tex=(unit,min,mag,wrap)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);return t};
  // 이어 붙여도 이음새가 없는 잡음 : RG 물결 기울기, B 물결 높이, A 구름
  const makeNoise=()=>{const N=256,lat=(p,s)=>{let x=s*7919+1;const a=new Float32Array(p*p).map(()=>(x=(x*16807)%2147483647)/2147483647);return(u,v)=>{const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,F=f*f*(3-2*f),G=g*g*(3-2*g),q=(a,b)=>((a%p)+p)%p+(((b%p)+p)%p)*p;return mix(mix(a[q(i,j)],a[q(i+1,j)],F),mix(a[q(i,j+1)],a[q(i+1,j+1)],F),G)}},
      fbm=(b,o,s,w)=>{const L=[...Array(o)].map((_,i)=>lat(b<<i,s+i)),h=new Float32Array(N*N);let lo=9,hi=-9;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,k=1;for(let i=0;i<o;i++){const c=b<<i,n=L[i](x/N*c,y/N*c);v+=k*(w?1-Math.abs(n*2-1):n);k*=.5}h[y*N+x]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}return h.map(v=>(v-lo)/(hi-lo))};
    const w=fbm(5,5,3,0),c=fbm(4,6,40,0),d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,g=(a,b)=>w[((b+N)%N)*N+(a+N)%N];d[i*4]=clamp(127.5+(g(x+1,y)-g(x-1,y))*1100,0,255);d[i*4+1]=clamp(127.5+(g(x,y+1)-g(x,y-1))*1100,0,255);d[i*4+2]=w[i]*255;d[i*4+3]=c[i]*255}
    noise=tex(0,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.generateMipmap(gl.TEXTURE_2D)};
  const fbo=(t,at=gl.COLOR_ATTACHMENT0)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,at,gl.TEXTURE_2D,t,0);return f};
  const colorT=(w,h,un)=>{const t=tex(un,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);return t};
  GFX.init=(canvas,atlas)=>{cv=canvas;gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)return false;GFX.gl=gl;
    gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');const an=gl.getExtension('EXT_texture_filter_anisotropic');
    fmt=gl.RGBA8;for(const f of[gl.RGBA16F,gl.R11F_G11F_B10F]){while(gl.getError());const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,8,8);const b=fbo(t),ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)==gl.FRAMEBUFFER_COMPLETE&&!gl.getError();gl.deleteFramebuffer(b);gl.deleteTexture(t);if(ok){fmt=f;break}}
    GFX.hdr=fmt!=gl.RGBA8;ubo=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,frame.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo);
    for(const k in SHADERS)P[k]=prog(k,...SHADERS[k]);makeNoise();quad=gl.createVertexArray();
    alb=tex(2,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,atlas.c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,4);gl.generateMipmap(gl.TEXTURE_2D);if(an)gl.texParameteri(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
    mat=tex(3,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,atlas.m);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,4);gl.generateMipmap(gl.TEXTURE_2D);
    for(const m of GFX.meshes){m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);const v=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.STATIC_DRAW);for(const[l,n,o]of[[0,3,0],[1,3,12],[2,2,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o)}
      const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.t),gl.STATIC_DRAW);m.ib=gl.createBuffer();m.a=new Float32Array(24*m.cap);gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,m.a.byteLength,gl.DYNAMIC_DRAW);
      for(let i=0;i<6;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,96,i*16);gl.vertexAttribDivisor(3+i,1)}m.n=0}
    ribVAO=gl.createVertexArray();gl.bindVertexArray(ribVAO);ribBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ribBuf);gl.bufferData(gl.ARRAY_BUFFER,GFX.rib.byteLength,gl.DYNAMIC_DRAW);for(const[l,n,o]of[[0,3,0],[1,4,12],[2,1,28]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o)}
    sprVAO=gl.createVertexArray();gl.bindVertexArray(sprVAO);sprBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sprBuf);gl.bufferData(gl.ARRAY_BUFFER,sprA.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1)}
    gl.bindVertexArray(null);return true};
  // 화질 : 0 낮음, 1 보통, 2 높음
  GFX.resize=(cw,ch,dpr,q)=>{GFX.q=q;const k=Math.min(dpr,[1,1.5,2][q])*(q?1:.85),px=Math.sqrt(Math.min(1,[.8e6,1.6e6,4.2e6][q]/(cw*ch*k*k))),w=Math.max(2,Math.round(cw*k*px)),h=Math.max(2,Math.round(ch*k*px));if(w==W&&h==H&&scene&&scene.q==q)return;W=cv.width=w;H=cv.height=h;GFX.W=w;GFX.H=h;
    if(scene){for(const f of[scene.f,scene.mf,...bloom.map(b=>b.f)])if(f)gl.deleteFramebuffer(f);for(const t of[scene.t,...bloom.map(b=>b.t)])gl.deleteTexture(t);for(const r of[scene.c,scene.d])if(r)gl.deleteRenderbuffer(r)}
    if(!sh||sh.q!=q){if(sh){gl.deleteFramebuffer(sh.f);gl.deleteTexture(sh.t)}const n=[1024,1536,2048][q],t=tex(1,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,n,n);sh={q,n,t,f:fbo(t,gl.DEPTH_ATTACHMENT)}}
    const s={q};s.t=colorT(w,h,4);s.f=fbo(s.t);const ms=gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)||[],n=[0,2,4][q],sm=n?Math.max(0,...[...ms].filter(v=>v<=n)):0;s.sm=sm;s.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,s.d);
    if(sm){gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,gl.DEPTH_COMPONENT24,w,h);s.c=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,s.c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,fmt,w,h);s.mf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,s.mf);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,s.c)}
    else gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,s.d);GFX.ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)==gl.FRAMEBUFFER_COMPLETE;scene=s;GFX.samples=sm;
    bloom=[];let bw=w,bh=h;for(let i=0;i<[4,5,6][q]&&Math.min(bw,bh)>12;i++){bw=bw>>1;bh=bh>>1;const t=colorT(bw,bh,4);bloom.push({w:bw,h:bh,t,f:fbo(t)})}};
  // 물체 하나 놓기. ex=[번쩍임, 발광], tint=색 곱
  GFX.put=(m,mt,fl=0,em=0,tr=1,tg=1,tb=1)=>{if(m.n>=m.cap)return;const o=m.n++*24,a=m.a;a.set(mt,o);a[o+16]=fl;a[o+17]=em;a[o+18]=GFX.gk;a[o+20]=tr;a[o+21]=tg;a[o+22]=tb;a[o+23]=1};
  // 빛점 : 종류 0 번짐, 1 적탄, 2 충격파, 3 연기, 4 빛줄기, 5 내 탄. layer 0 뒤, 1 중간, 2 맨 위
  GFX.sp=(L,x,y,z,s,r,g,b,a,k,rot=0,st=1,pr=0)=>{if(GFX.nS++<5000)GFX.spr[L].push(x,y,z,s,r,g,b,a,k,rot,st,pr)};
  // 띠 : pts=[[x,y,z],…], 폭과 색은 함수. a<0이면 빛으로 더한다
  GFX.ribbon=(pts,wid,col,eye)=>{const n=pts.length;if(n<2)return;const R=GFX.rib;let o=GFX.nR*8;if(o+(n*2+2)*8>R.length-64)return;const e=eye||GFX.eye;let f=1;
    for(let i=0;i<n;i++){const p=pts[i],a=pts[i?i-1:0],b=pts[i<n-1?i+1:i],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],vx=e[0]-p[0],vy=e[1]-p[1],vz=e[2]-p[2];let sx=dy*vz-dz*vy,sy=dz*vx-dx*vz,sz=dx*vy-dy*vx;const l=Math.hypot(sx,sy,sz)||1,t=i/(n-1),w=wid(t)/l,c=col(t);sx*=w;sy*=w;sz*=w;
      for(let s=-1;s<=1;s+=2){const rep=(i==0&&s<0&&GFX.nR)||(i==n-1&&s>0)?2:1;for(let k=0;k<rep;k++){R[o]=p[0]+sx*s;R[o+1]=p[1]+sy*s;R[o+2]=p[2]+sz*s;R[o+3]=c[0];R[o+4]=c[1];R[o+5]=c[2];R[o+6]=c[3];R[o+7]=s;o+=8;GFX.nR++}}}};
  // 땅 조각 : 만들 때 한 번만 올리고, 그릴 때는 tiles에 [조각, x, y, z, 좌우(1/-1)]를 넣는다
  GFX.ground=v=>{const a=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);for(const[l,n,o]of[[0,3,0],[1,3,12],[2,2,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o)}gl.bindVertexArray(null);return{a,n:v.length/8}};
  GFX.clear=()=>{GFX.tiles.length=0;for(const m of GFX.meshes)m.n=0;for(const a of GFX.spr)a.length=0;GFX.nS=GFX.nR=0};
  const inv4=m=>{const a=Array.from(m),r=[...Array(16)].map((_,i)=>i%5?0:1);for(let c=0;c<4;c++){let p=c;for(let i=c;i<4;i++)if(Math.abs(a[c*4+i])>Math.abs(a[c*4+p]))p=i;for(let j=0;j<4;j++){[a[j*4+c],a[j*4+p]]=[a[j*4+p],a[j*4+c]];[r[j*4+c],r[j*4+p]]=[r[j*4+p],r[j*4+c]]}const d=a[c*4+c];for(let j=0;j<4;j++){a[j*4+c]/=d;r[j*4+c]/=d}for(let i=0;i<4;i++)if(i!=c){const f=a[c*4+i];for(let j=0;j<4;j++){a[j*4+i]-=f*a[j*4+c];r[j*4+i]-=f*r[j*4+c]}}}return new Float32Array(r)};
  GFX.inv=inv4;
  // 카메라 준비. 게임 쪽에서 띠와 화면 좌표를 계산할 때도 쓴다
  GFX.camera=(eye,tgt,fov,asp,roll=0)=>{const up=norm3([Math.sin(roll),Math.cos(roll),-.0001]);const v=M4.look(eye,tgt,up);GFX.eye=eye;GFX.tgt=tgt;GFX.V=v;GFX.VP=M4.mul(M4.persp(fov,asp,1,1400),v);GFX.right=[v[0],v[4],v[8]];GFX.up=[v[1],v[5],v[9]]};
  GFX.project=(x,y,z)=>{const m=GFX.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5,(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5+.5]};
  const setF=(vp,E)=>{const f=frame;let o=0;const s=a=>{f.set(a,o);o+=a.length};s(vp);s(E.sm);s([...GFX.eye,E.time]);s([...E.ldir,E.grow||0]);s([...E.lcol,E.dark||0]);s([...E.sdir,E.land||0]);s([...E.scol,E.night?1:0]);s([...E.hi,0]);s([...E.lo,0]);s([...E.hor,0]);s([E.scroll,E.sea,E.cloudY,E.fog]);s([E.cloud,GFX.q,GFX.q,Math.min(12,E.isl.length)]);s([...GFX.right,0]);s([...GFX.up,0]);for(const i of E.isl.slice(0,12))s(i);gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,f)};
  const meshes=()=>{for(const m of GFX.meshes)if(m.n){gl.bindVertexArray(m.vao);gl.drawElementsInstanced(gl.TRIANGLES,m.t.length,gl.UNSIGNED_INT,0,m.n)}};
  GFX.render=E=>{if(gl.isContextLost()||!bloom.length)return;for(const m of GFX.meshes)if(m.n){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.a,0,m.n*24)}
    if(GFX.nR){gl.bindBuffer(gl.ARRAY_BUFFER,ribBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,GFX.rib,0,GFX.nR*8)}
    let nS=0;const cut=[];for(const a of GFX.spr){sprA.set(a.length+nS*12>sprA.length?a.slice(0,sprA.length-nS*12):a,nS*12);cut.push(nS);nS=Math.min(sprA.length/12,nS+a.length/12)}if(nS){gl.bindBuffer(gl.ARRAY_BUFFER,sprBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,sprA,0,nS*12)}
    // 그림자 : 해가 보는 방향에서 깊이만 그린다
    const c=E.shc,r=E.shr,le=[c[0]+E.ldir[0]*70,c[1]+E.ldir[1]*70,c[2]+E.ldir[2]*70];E.sm=M4.mul(M4.ortho(-r,r,-r,r,10,140),M4.look(le,c,[0,0,-1]));
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);setF(E.sm,E);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,sh.f);gl.viewport(0,0,sh.n,sh.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.useProgram(P.depth.p);meshes();gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindTexture(gl.TEXTURE_2D,sh.t);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,null);setF(GFX.VP,E);
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene.mf||scene.f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.obj.p);meshes();if(GFX.tiles.length){const L=[P.land,P.city,P.gorge][E.land-1];gl.useProgram(L.p);for(const[m,x,y,z,s]of GFX.tiles){gl.uniform4f(L.uO,x,y,z,s);gl.bindVertexArray(m.a);gl.drawArrays(gl.TRIANGLES,0,m.n)}}gl.bindVertexArray(quad);gl.useProgram(E.land==4?P.star.p:P.sea.p);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(E.sky){gl.useProgram(P.sky.p);gl.uniformMatrix4fv(P.sky.uInv,false,inv4(GFX.VP));gl.drawArrays(gl.TRIANGLES,0,3)}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    gl.useProgram(P.spr.p);gl.bindVertexArray(sprVAO);const S=(i)=>{const n=(i<2?cut[i+1]:nS)-cut[i];if(n<=0)return;gl.bindBuffer(gl.ARRAY_BUFFER,sprBuf);for(let k=0;k<3;k++)gl.vertexAttribPointer(k,4,gl.FLOAT,false,48,cut[i]*48+k*16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)};
    S(0);if(GFX.nR){gl.useProgram(P.rib.p);gl.bindVertexArray(ribVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,GFX.nR);gl.useProgram(P.spr.p);gl.bindVertexArray(sprVAO)}S(1);gl.disable(gl.DEPTH_TEST);S(2);gl.disable(gl.BLEND);
    if(scene.mf){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scene.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
    gl.bindVertexArray(quad);gl.activeTexture(gl.TEXTURE4);gl.useProgram(P.down.p);let s={t:scene.t,w:W,h:H};bloom.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,s.t);gl.uniform2f(P.down.uPx,1/s.w,1/s.h);gl.uniform1f(P.down.uTh,i?0:GFX.hdr?1.2:.8);gl.drawArrays(gl.TRIANGLES,0,3);s=b});
    gl.useProgram(P.up.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=bloom.length-1;i>0;i--){const a=bloom[i],b=bloom[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform2f(P.up.uPx,.5/a.w,.5/a.h);gl.uniform1f(P.up.uTh,.72);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.useProgram(P.post.p);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,bloom[0].t);const w=new Float32Array(16);GFX.waves.slice(-4).forEach((v,i)=>w.set(v,i*4));gl.uniform4fv(P.post.uW,w);gl.uniform4f(P.post.uP,W/H,GFX.expo,GFX.chroma,GFX.flash);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindTexture(gl.TEXTURE_2D,null)};
})();
