'use strict';
/* 개발자 모드 : 무기와 보스 시험장. 내 PC와 집 와이파이에서만 보이고 공개 주소에서는 숨는다. ?release 를 붙이면 공개판 모습으로 볼 수 있다 */
const DEV=(location.protocol=='file:'||/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname))&&!/[?&]release\b/.test(location.search);
const DV={w:0,lv:1,tg:'one',shots:0,inf:1,god:1,rage:0,auto:1,open:innerHeight<480?0:1};
const DTG={one:'고정 표적',six:'여러 적',move:'움직이는 적',ray:'보스 · 가오리연',king:'보스 · 대왕 방패연',scare:'보스 · 허수아비',bell:'보스 · 울음 범종',goblin:'보스 · 도깨비 기와',turtle:'보스 · 철갑 거북',totem:'보스 · 쌍장승',queen:'보스 · 단풍 나방 여왕',rabbit:'보스 · 달토끼',eclipse:'보스 · 일식',s1:'1-1 처음부터',s2:'1-2 처음부터',s3:'2-1 처음부터',s4:'2-2 처음부터',s5:'3-1 처음부터',s6:'3-2 처음부터',s7:'4-1 처음부터',s8:'4-2 처음부터',s9:'5-1 처음부터',s10:'5-2 처음부터',win:'승리 연출'},DSONG={'':'음악 : 장면대로',title:'처음 화면',B:'1-1',mid:'가오리연',B2:'1-2',boss:'대왕 방패연',D:'2-1',scare:'허수아비',D2:'2-2',bell:'울음 범종',E:'3-1',goblin:'도깨비 기와',E2:'3-2',turtle:'철갑 거북',F:'4-1',totem:'쌍장승',F2:'4-2',queen:'단풍 나방 여왕',H:'5-1',rabbit:'달토끼',H2:'5-2',eclipse:'일식',win:'승리',off:'끄기'};
function devFoe(k,x,z,mv,inf){const d=KIND[k];G.es.push({k,d,rx:d.r,rz:d.r*1.15,hp:inf?1e9:d.hp*3,inf,mv:'dev',dv:mv,bx:x,bz:z,i:1,n:1,s:1,t:0,x,y:0,z,vx:0,fl:0,cd:1e9,v:rnd(2)|0,ph:rnd(6.28)})}
function devTargets(){G.es=[];G.eb=[];G.lz=[];G.boss=null;G.warn=0;G.clear=0;G.mates=[];G.warp=1;view.c=0;$('warn').classList.remove('on');const t=DV.tg,W=F.hw;
  if(t=='one')devFoe('b',0,Z(.26),0,1);if(t=='six')for(let i=0;i<6;i++)devFoe(i&1?'l':'k',(i%3-1)*W*.62,Z(.16+.17*(i/3|0)),0);if(t=='move')for(let i=0;i<5;i++)devFoe('m',0,Z(.28),1+i*1.256);
  if(BOSSES[t]){const n=STAGES.findIndex(s=>s.mid==t||s.boss==t);if(n!=G.stage){G.stage=n;scenery(1)}G.ph=G.mx=STAGES[n].boss==t?1:0;G.gw=G.ph?1:.3;bossIn(t)}else if(!DSN&&SND.now!=SND.SONG[ST().songs[0]])SND.play(ST().songs[0])}
let DSN='';
function devMove(e){const px=e.x;if(e.dv){const a=e.t*.022+e.dv;e.x=Math.cos(a)*F.hw*.7;e.z=e.bz+Math.sin(a)*F.L*.14}else{e.x=e.bx+Math.sin(e.t*.02)*.2;e.z=e.bz}e.vx=e.x-px}
function devApply(){const p=G.p;if(DV.w==7){p.pow=DV.lv;G.sub={id:0,lv:1,am:0}}else{p.pow=1;G.sub={id:DV.w,lv:DV.lv,am:99}}G.ms=[];G.rings=[];G.bolts=[];G.dh=[];G.dm=0;p.cd=p.sc=0;const f=formId();if(f>=0)transform(f);hud();devUI()}
function devStep(){const p=G.p;if(DV.god)p.inv=Math.max(p.inv,2);if(DV.w<7&&DV.inf)G.sub={id:DV.w,lv:DV.lv,am:99};if(!G.es.length&&!G.boss&&!G.clear&&++G.rs>50){G.rs=0;devTargets()}
  if(G.boss)G.boss.rage=DV.rage;if(DV.shots&&!G.boss&&G.t%45==0)for(let i=-2;i<3;i++)shoot(0,Z(.06),aim(0,Z(.06))+i*.2,.10,i&1);
  if(G.t%30==0){G.dh.push(G.dm);G.dm=0;if(G.dh.length>10)G.dh.shift();$('dps').textContent=(G.dh.reduce((a,b)=>a+b,0)/G.dh.length*2).toFixed(1)}}
function startDev(){if(!DEV)return;SND.init();newGame();G.dev=1;G.dm=0;G.dh=[];G.rs=0;view.k=1;G.p.z=F.bot-F.L*(F.asp<1?.36:.2);msgT=1;$('dev').hidden=false;devTargets();devApply()}
function devOff(){$('dev').hidden=true}
function devStage(n,ph){const g=G.sub,w=G.p.pow;newGame(n,ph);view.k=1;G.p.z=F.bot-F.L*.2;G.sub=g;G.p.pow=w;devOff();if(!n)scenery(1);hud()}
function devUI(){const B=(a,v,on,t)=>`<button type="button" data-d="${a}" data-v="${v}" class="${on?'on':''}">${t}</button>`,S=(a,o,v)=>`<select data-s="${a}">${Object.entries(o).map(([k,t])=>`<option value="${k}"${k==v?' selected':''}>${t}</option>`).join('')}</select>`;
  $('dev').innerHTML=`<div class="r"><b>${DV.w==7?'주포':DV.w+' '+WN[DV.w]} ${DV.lv}단계</b><span>초당 피해 <i id="dps">0.0</i></span>${B('open',0,0,DV.open?'접기':'펴기')}</div>`+(DV.open?`<div class="r g8">${B('w',7,DV.w==7,'주포')}${WN.map((n,i)=>B('w',i,DV.w==i,i)).join('')}</div><div class="r g6">${[1,2,3,4,5,6].map(l=>B('lv',l,DV.lv==l,l+'단계')).join('')}</div>
<div class="r">${S('tg',DTG,DV.tg)}${S('song',DSONG,DSN)}</div><div class="r">${B('shots',0,DV.shots,'적탄')}${B('god',0,DV.god,'무적')}${B('inf',0,DV.inf,'탄 무한')}${B('rage',0,DV.rage,'격노')}${B('auto',0,DV.auto,'자동')}${B('exit',0,0,'나가기')}</div>${TOUCH?'':'<small>0~6 무기 · 7 주포 · Q/E 단계 · 「자동」을 끄면 Z·X로 발사</small>'}`:'')}
document.getElementById('dev').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.blur();const d=b.dataset;if(d.d=='exit'){title();return}if(d.d=='w'||d.d=='lv'){DV[d.d]=+d.v;devApply()}else{DV[d.d]=DV[d.d]?0:1;devUI()}});
document.getElementById('dev').addEventListener('change',e=>{const s=e.target,v=s.value;s.blur();if(s.dataset.s=='song'){DSN=v;if(v=='off')SND.play('off');else SND.play(v||ST().songs[G.boss?G.boss.id==ST().mid?1:3:0]);return}if(/^s\d+$/.test(v)){const n=v.slice(1)-1;devStage(n>>1,n&1);return}DV.tg=v;G.dh=[];devTargets();if(v=='win'){G.p.x=F.hw*.4;startClear()}});
function devKey(c){if(!G?.dev)return;if(/^(Digit|Numpad)[0-7]$/.test(c)){DV.w=+c.slice(-1);devApply()}else if(c=='KeyQ'||c=='KeyE'){DV.lv=clamp(DV.lv+(c=='KeyE'?1:-1),1,6);devApply()}}
