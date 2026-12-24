'use strict';
/* 소리 : 모두 WebAudio로 합성한다. 곡은 1편에서 새로 쓴 선율을 가야금, 태평소, 북, 꽹과리 음색과 잔향으로 다시 편곡한 것 */
const SND=(()=>{let ac,out,dry,wet,nb,duck,vol=1,T=0,I=0,song=null,tr=0,pl={},gongOut=null;
  const NN={c:0,d:2,e:4,f:5,g:7,a:9,b:11},mf=m=>440*2**((m-69)/12);
  const mml=s=>{const r=[];let o=5,p=0;for(const m of s.matchAll(/([a-gr])([+-]?)(\d*)(\.?)|([<>])/g)){if(m[5]){o+=m[5]=='>'?1:-1;continue}let l=16/(+m[3]||8);if(m[4])l*=1.5;if(m[1]!='r')r.push([p,12*o+NN[m[1]]+(m[2]=='+'?1:m[2]=='-'?-1:0),l]);p+=l}r.len=p;return r};
  // st 편곡 : s 가야금 선율, r 태평소 선율, p 바탕 화음, a 잔가락, x 북 세기, q 꽹과리
  const SPEC={
   title:{bpm:92,ch:'Dm C Bb A Dm F C Dm',lead:'a2g4f4 g2e4c4 d4f4b-4a4 a1 a4>d4c4<a4 >c4.<a4.f4 g4e4c4e4 d1',dr:'k...............',st:{s:.42,p:1,a:.10,x:.35}},
   B:{bpm:136,ch:'G D Em C G D C D Em Bm C G Em Bm Am D',lead:'g4>d4<bag4 a4.f+4.d4 egb>e4d<b4 >c4.<g4.ab >d4<b4gab4 a4.f+4.a4 g4e4ceg4 a2.r4 b4.g4.e4 f+b>d<bf+4d4 g4.e4.c4 dgbgd2 egb>e<b4g4 f+4.b4.a4 cea>c<a4e4 f+4a4>d4<a4',dr:'k.h.s.k.h.k.s.hh',st:{s:.42,p:1,a:.085,x:1}},
   B2:{bpm:144,tr:2,from:'B',dr:'k.hhs.k.khk.s.hq',st:{s:.42,r:.050,p:1,a:.095,x:1.1,q:.05}},
   mid:{bpm:152,ch:'Am Bb Am G Am Bb F E',lead:'aa>c<a>e4<a4 b-b->d<b->f4<b-4 a>cec<a4e4 g4.d4.g4 aa>c<a>e4c4< >d4<b-4f4b-4 a4.f4.c4 e4g+4b4>e4<',dr:'k.hks.hkk.hks.kk',st:{s:.34,r:.055,p:.8,a:.07,x:1.25,q:.05}},
   boss:{bpm:164,ch:'Em F Em F G F Em B',lead:'eerefere ffrfafrf egbge4b4 a4f4cfa4 b4.g4.d4 a4.f4.c4 efgb>e4<b4 b4a4f+4d+4',dr:'k.kks.hkk.kks.ss',st:{s:.32,r:.065,p:.9,a:.07,x:1.4,q:.06}},
   // 2스테이지 : 한 마디가 열두 칸인 자진모리풍
   D:{bpm:168,bar:12,ch:'Am Am G Am C G Am Am F C G Am Dm Am Em Am',lead:'a4.>c4<a g4ae4. d4eg4. a2. >c4dc4<a g4.a4g e4ga4g a2. >c4.d4c e4dc4<g d4g>d4<b a4.e4. f4a>d4c< a4ge4. g4eg4b a2.',dr:'k..h..s.hk.h',st:{s:.42,p:1,a:.085,x:1}},
   D2:{bpm:176,tr:2,from:'D',dr:'k.hs.kk.hs.q',st:{s:.42,r:.050,p:1,a:.095,x:1.1,q:.05}},
   scare:{bpm:186,bar:12,ch:'Dm Dm C Dm Bb C Dm A Dm F C Dm Gm Bb A Dm',lead:'d4.a4. >d4c<a4. g4eg4. a4fd4. b-4.>d4.< >c4<b-g4. afdfa>c< a2. >d4.d4c< >c4<ab-4. g4a>c4.< a4fd4. g4.b-4. >d4fd4.< >c+4<ae4. d2.',dr:'k.hs.kk.hsqs',st:{s:.34,r:.055,p:.8,a:.075,x:1.2,q:.05}},
   bell:{bpm:150,ch:'Cm Cm Ab Bb Cm Fm G G Cm Eb Ab G',lead:'c4.g4.e-4 >c4.<b-4.g4 a-4.>c4.<a-4 b-4.f4.d4 e-4.g4.>c4< a-gfa->c4<a-4 b4.g4.d4 g1 >c4.d4.e-4< >e-dc<b->e-4<b-4 >c4.<a-4.e-4 gfgb>d4<b4',dr:'k..kk.s.k.hks.ss',st:{s:.32,r:.065,p:1,a:.07,x:1.35,q:.05,o:.17}},
   win:{bpm:146,once:1,ch:'C F G Ab Bb C',lead:'cegg>c4<g4 a4.>c4.<a4 b4>d4g4d4< >c4.e-4.c4< >d4.f4.d4< >e4g4>c2<<',dr:'k.hhs.hqk.k.s.sq',st:{s:.45,r:.07,p:1.2,a:.09,x:1.1,q:.07}}};
  const SONG={};for(const k in SPEC){const s={...(SPEC[k].from?SPEC[SPEC[k].from]:{}),...SPEC[k]},ch=s.ch.split(' '),L=mml(s.lead),ev=[],st=s.st,N=s.bar||16;for(const[p,m,l]of L){if(st.s)ev.push([p,'l',m,l]);if(st.r)ev.push([p,'r',m,l])}
    ch.forEach((c,b)=>{const r=NN[c[0].toLowerCase()]+(c[1]=='b'?-1:c[1]=='#'?1:0),n=[r,r+(c.endsWith('m')?3:4),r+7],p=b*N;ev.push([p,'p',n,N]);if(st.o&&b%2==0)ev.push([p,'o',48+n[0],0]);if(k=='title')ev.push([p,'b',36+n[0],14]);else for(const[i,q]of N==12?[[0,0],[3,7],[6,12],[9,7],[11,0]]:[[0,0],[3,0],[6,7],[8,12],[11,0],[14,7]])ev.push([p+i,'b',36+n[0]+q,2]);
      for(let i=0;i<N;i+=k=='title'?4:2)ev.push([p+i,'a',72+n[(N==12?[0,1,2]:[0,1,2,1])[i/2%(N==12?3:4)]]+(i>N/2?12:0),1]);for(let i=0;i<N;i++){const d=s.dr[i];if(d!='.')ev.push([p+i,d,i?.75:1,0]);if(k!='title'&&d!='h')ev.push([p+i,'h',.4,0])}if(b%4==3&&k!='title')for(const i of[1,2,3])ev.push([p+N-4+i,'j',i,0])});
    SONG[k]={ev:ev.sort((a,b)=>a[0]-b[0]),len:ch.length*N,ok:L.len==ch.length*N,bpm:s.bpm,once:s.once,tr:s.tr||0,st}}
  // 줄을 뜯는 소리 : 짧은 잡음을 되먹여 만든다 (카플러스-스트롱)
  const pluck=m=>{const k=Math.round(m);if(pl[k])return pl[k];const sr=ac.sampleRate,f=mf(k),N=Math.max(2,Math.round(sr/f-.5)),L=Math.floor(sr*1.5),b=ac.createBuffer(1,L,sr),d=b.getChannelData(0);let lp=0;for(let i=0;i<N;i++){lp+=(Math.random()*2-1-lp)*.62;d[i]=lp}let mean=0;for(let i=0;i<N;i++)mean+=d[i]/N;for(let i=0;i<N;i++)d[i]-=mean;const dc=.9965-.0000028*f;for(let i=N+1;i<L;i++)d[i]=(d[i-N]*.52+d[i-N-1]*.48)*dc;for(let i=0;i<L;i++)d[i]*=Math.min(1,i/40)*Math.min(1,(L-i)/2000);return pl[k]=b};
  const env=(t,a,v,d,to=dry)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0006,t+a+d);g.connect(to);return g};
  const osc=(ty,f,t,d,g,f2)=>{const o=ac.createOscillator();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(g);o.start(t);o.stop(t+d+.05)};
  const noise=(t,d,v,f,ty='lowpass',f2,to)=>{const s=ac.createBufferSource(),q=ac.createBiquadFilter();s.buffer=nb;q.type=ty;q.Q.value=ty=='bandpass'?1.4:.5;q.frequency.setValueAtTime(f,t);if(f2)q.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(q).connect(env(t,.003,v,d,to));s.start(t,Math.random());s.stop(t+d+.05)};
  const string=(m,t,v,to,bend)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=pluck(m);g.gain.value=v;if(bend){s.playbackRate.setValueAtTime(.965,t);s.playbackRate.linearRampToValueAtTime(1,t+.09)}s.connect(g);g.connect(to||duck);g.connect(wet);s.start(t)};
  // 태평소 : 톱니파를 콧소리 나는 대역으로 거르고 떨림을 준다
  const reed=(m,t,d,v)=>{const o=ac.createOscillator(),a=ac.createBiquadFilter(),b=ac.createBiquadFilter(),g=ac.createGain(),lf=ac.createOscillator(),lg=ac.createGain(),f=mf(m);o.type='sawtooth';o.frequency.setValueAtTime(f*.955,t);o.frequency.linearRampToValueAtTime(f,t+.06);lf.frequency.value=5.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.011,t+Math.min(.3,d));lf.connect(lg).connect(o.frequency);
    a.type='bandpass';a.frequency.value=1350;a.Q.value=.9;b.type='peaking';b.frequency.value=2700;b.gain.value=9;b.Q.value=1.5;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*2.4,t+.025);g.gain.setValueAtTime(v*2,t+d*.8);g.gain.linearRampToValueAtTime(0,t+d*.98);o.connect(a).connect(b).connect(g);g.connect(duck);g.connect(wet);o.start(t);lf.start(t);o.stop(t+d+.05);lf.stop(t+d+.05)};
  // 꽹과리 : 어긋난 배음 몇 개를 짧게
  const metal=(t,v)=>{for(const[q,a,d]of[[1,1,.24],[1.51,.7,.18],[2.13,.6,.13],[2.93,.45,.09],[4.1,.3,.06]])osc('square',612*q,t,d,env(t,.001,v*a*.5,d,duck));noise(t,.03,v*.8,6000,'highpass',0,duck)};
  // 종 : 1편에서 확정한 '데엥~' 그대로. [배음비, 세기, 여운, 맥놀이 Hz]
  const gong=(t,f,v,len)=>{if(gongOut){gongOut.gain.cancelScheduledValues(t);gongOut.gain.setTargetAtTime(0,t,.22)}const o0=ac.createGain();o0.gain.value=1;o0.connect(dry);gongOut=o0;
    for(const[q,a,l,bt]of[[.5,.5,1,.8],[1,1,.95,1.6],[1.2,.5,.6,1.2],[1.5,.28,.45,0],[2,.62,.5,2.2],[2.52,.3,.26,0],[3.01,.32,.22,2.8],[4.12,.24,.12,0],[5.4,.16,.07,0],[6.8,.1,.04,0]])for(const d of bt?[-bt/2,bt/2]:[0]){const o=ac.createOscillator(),e=ac.createGain(),A=v*a*(bt?.5:1)*.6;o.frequency.value=f*q+d;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(A,t+(q<1?.03:.004));e.gain.setTargetAtTime(0,t+.03,len*l/3.6);o.connect(e).connect(o0);o.start(t);o.stop(t+len*l*1.5+.1)}
    noise(t,.05,v*.3,2600,'bandpass');noise(t,.08,v*.3,700,'lowpass')};
  const init=()=>{if(ac){if(ac.state!='running')ac.resume();return}try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
    out=ac.createGain();out.gain.value=vol*.9;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out.connect(c).connect(ac.destination);dry=ac.createGain();dry.connect(out);duck=ac.createGain();duck.connect(out);
    nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const rv=ac.createConvolver(),L=Math.floor(ac.sampleRate*1.9),ir=ac.createBuffer(2,L,ac.sampleRate);for(let k=0;k<2;k++){const a=ir.getChannelData(k);let lp=0;for(let i=0;i<L;i++){lp+=((Math.random()*2-1)-lp)*(.7-.5*i/L);a[i]=lp*(1-i/L)**2.6}}rv.buffer=ir;wet=ac.createGain();wet.gain.value=.34;wet.connect(rv).connect(out);T=ac.currentTime+.1;I=0};
  const pump=()=>{if(!song||!ac||ac.state!='running')return;const s=song,V=s.st,st=15/s.bpm,now=ac.currentTime,slow=s==SONG.title;tr=s.tr;if(T+s.len*st<now-1){if(s.once){song=null;return}T=now+.05;I=0}
    for(let n=0;n<240;n++){const e=s.ev[I],t=T+e[0]*st;if(t>now+.18)break;if(t>now-.06){const[,k,m,l]=e,q=Math.max(t,now);
      if(k=='l'){string(m+tr,q,V.s,duck,1);if(!slow)string(m+tr-12,q,V.s*.45)}
      else if(k=='r')reed(m+tr+12,q,l*st,V.r);
      else if(k=='p')for(const x of m)for(const dt of[-.06,.06]){const g=ac.createGain(),f=ac.createBiquadFilter(),o=ac.createOscillator(),d=l*st,v=.030*V.p;f.type='lowpass';f.frequency.setValueAtTime(500,q);f.frequency.linearRampToValueAtTime(slow?900:1300,q+d*.5);f.frequency.linearRampToValueAtTime(500,q+d);g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(v,q+d*.25);g.gain.setValueAtTime(v,q+d*.75);g.gain.linearRampToValueAtTime(0,q+d*1.08);o.type='sawtooth';o.frequency.value=mf(60+x+tr+dt);o.connect(f).connect(g);g.connect(duck);g.connect(wet);o.start(q);o.stop(q+d*1.1)}
      else if(k=='a')string(m+tr,q,V.a);
      else if(k=='b'){osc('sine',mf(m+tr),q,l*st,env(q,.004,slow?.2:.26,l*st,duck));if(!slow)osc('triangle',mf(m+12+tr),q,.14,env(q,.003,.07,.13,duck))}
      else if(k=='k'){osc('sine',150,q,.2,env(q,.002,.5*m*V.x,.24,duck),44);noise(q,.03,.1*m*V.x,900,'lowpass',0,duck)}
      else if(k=='s'){noise(q,.16,.15*V.x,1500,'bandpass',900,duck);osc('triangle',240,q,.08,env(q,.002,.12*V.x,.09,duck),150);noise(q,.1,.05,5200,'highpass',0,wet)}
      else if(k=='j'){osc('sine',240-m*30,q,.14,env(q,.002,.24*V.x,.16,duck),110);noise(q,.03,.06,2400,'bandpass',0,duck)}
      else if(k=='q'){if(V.q)metal(q,V.q)}else if(k=='o')for(const[x,a,d]of[[1,1,2.6],[1.19,.4,1.4],[2,.55,1.5],[2.74,.32,.8],[4.1,.2,.4]]){const g=env(q,.004,V.o*a,d,duck);g.connect(wet);osc('sine',mf(m+tr+12)*x,q,d,g)}else noise(q,.035,.028*m,8500,'highpass',0,duck)}
      if(++I>=s.ev.length){if(s.once){song=null;return}I=0;T+=s.len*st}}};
  const last={};
  const fx={shot:t=>{osc('square',1150,t,.06,env(t,.002,.018,.06),420);noise(t,.03,.03,3800,'bandpass')},hit:t=>noise(t,.035,.045,3400,'bandpass'),feather:t=>noise(t,.22,.06,900,'bandpass',3600),
    spin:t=>{noise(t,.16,.05,700,'bandpass',2100);osc('triangle',520,t,.12,env(t,.004,.03,.12),880)},zap:t=>{noise(t,.16,.13,5200,'bandpass',900);osc('sawtooth',1900,t,.13,env(t,.002,.045,.13),110)},
    wave:t=>{noise(t,.42,.10,500,'bandpass',1900);osc('sine',210,t,.3,env(t,.02,.10,.3),420)},flame:t=>noise(t,.13,.06,1300,'bandpass',500),bell:(t,lv=1)=>gong(t,345-lv*13,.42,4.5),bong:t=>gong(t,430,.2,1.6),
    laser:t=>{osc('sawtooth',90,t,.7,env(t,.01,.12,.7),180);noise(t,.7,.12,2400,'bandpass',1400)},gust:t=>noise(t,2.2,.16,400,'bandpass',1500),
    boom:t=>{noise(t,.42,.30,1500,'lowpass',160);osc('sine',130,t,.26,env(t,.002,.32,.28),38);noise(t,.2,.06,3000,'bandpass',900,wet)},
    big:t=>{noise(t,1.6,.55,1300,'lowpass',70);noise(t,.9,.2,2600,'bandpass',300,wet);osc('sine',105,t,1.1,env(t,.003,.6,1.2),24);duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.25,t);duck.gain.linearRampToValueAtTime(1,t+1.5)},
    splash:t=>{noise(t,.7,.2,900,'lowpass',240);noise(t,.8,.08,3200,'bandpass',900,wet)},item:t=>[79,83,86,91].forEach((m,i)=>string(m,t+i*.055,.34,dry)),down:t=>[74,69,62].forEach((m,i)=>string(m,t+i*.09,.3,dry)),
    max:t=>{[62,69,74,78,81,86].forEach((m,i)=>string(m,t+i*.05,.4,dry));metal(t,.09);metal(t+.16,.07);osc('sine',120,t,.5,env(t,.002,.4,.5),46)},life:t=>[79,83,86,91,86,91].forEach((m,i)=>string(m,t+i*.075,.36,dry)),
    warn:t=>{for(let i=0;i<3;i++){osc('sine',98,t+i*.55,.5,env(t+i*.55,.004,.55,.6),62);noise(t+i*.55,.08,.12,700,'lowpass')}},go:t=>{noise(t,1.4,.2,300,'bandpass',2600);[67,74,79].forEach((m,i)=>string(m,t+i*.07,.4,dry))},guard:t=>osc('triangle',900,t,.07,env(t,.002,.05,.08),1400),pop:t=>{noise(t,.5,.12,2600,'bandpass',500,wet);osc('sine',300,t,.12,env(t,.002,.12,.14),70)}};
  return{init,pump,SONG,get ac(){return ac},get now(){return song},play(n){song=SONG[n]||null;if(ac){T=ac.currentTime+.08;I=0}},sfx(n,a){if(!ac||ac.state!='running')return;const t=ac.currentTime;if(t-(last[n]||0)<(n=='shot'?.07:.05))return;last[n]=t;fx[n](t,a)},vol(v){if(v!=null){vol=v;if(out)out.gain.value=v*.9}return vol},suspend(){ac&&ac.state=='running'&&ac.suspend()}}})();
