(()=>{
const $=id=>document.getElementById(id),body=document.body,B=Beaver,{clamp,mix,ease,out,spring,seg}=B;
const cv=$('stage'),c=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,D;const size=()=>{D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;fit()};
const now=()=>performance.now()/1000;
let mode='cover',phase='cover',T=0,first=now(),page=null,letterOK=false;
// 手心位置：目标值由识别给出，画面里再平滑追赶
let target=null,pos=null,lostAt=0,seen=false,pinned=false,charge=0,charging=false,consume=null,letterBox=null,hopAt=-9,readAt=0,entered=0;
const go=p=>{phase=p;T=now()};
/* ---------- 声音：八音盒 ---------- */
let ac,muted=false;
function note(f,at=0,v=.09,len=1.1,type='sine'){if(!ac||muted)return;const t=ac.currentTime+at,o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();o.type=type;o.frequency.value=f;o2.frequency.value=f*4;g2.gain.value=.18;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);o2.connect(g2).connect(g);g.connect(ac.destination);o.start(t);o2.start(t);o.stop(t+len);o2.stop(t+len)}
const tune=(a,gap=.09,v)=>a.forEach((f,i)=>note(f,i*gap,v));
/* ---------- 粒子 ---------- */
let bits=[];
const star=(x,y,n,r,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,s=r*(.4+Math.random());bits.push({k:'star',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-r*.5,g:r*1.1,life:.7+Math.random()*.7,t:0,z:4+Math.random()*7,...o})}};
const steam=(x,y,u)=>{for(let i=0;i<5;i++)bits.push({k:'puff',x:x+(Math.random()-.5)*340*u,y:y-Math.random()*200*u,vx:(Math.random()-.5)*14,vy:-(26+Math.random()*30),g:0,life:1.1+Math.random()*.5,t:-Math.random()*.4,z:80*u})};
const flakes=Array.from({length:calm?18:60},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*2.4,s:.025+Math.random()*.05,p:Math.random()*6}));
function drawBits(dt){
  bits=bits.filter(b=>b.t<b.life);
  for(const b of bits){b.t+=dt;if(b.t<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;const q=b.t/b.life;c.save();c.translate(b.x,b.y);
    if(b.k==='star'){const z=b.z*Math.sin(Math.PI*Math.min(1,q+.15));c.fillStyle=b.c||'#ffe39a';c.shadowColor='#ffb84d';c.shadowBlur=6;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?z*.24:z;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.fill()}
    else{const z=b.z*(.5+q),g=c.createRadialGradient(0,0,0,0,0,z);g.addColorStop(0,`rgba(255,250,240,${.5*Math.sin(Math.PI*q)})`);g.addColorStop(1,'rgba(255,250,240,0)');c.fillStyle=g;c.fillRect(-z,-z,z*2,z*2)}
    c.restore()}
}
function snow(t,a){if(a<=0)return;c.fillStyle='#fff';for(const f of flakes){const y=(f.y+t*f.s)%1.05,x=f.x+Math.sin(t*.7+f.p)*.018;c.globalAlpha=a*(.45+f.r*.2);c.beginPath();c.arc(x*W,y*H-8,f.r,0,6.28);c.fill()}c.globalAlpha=1}
/* ---------- 拍立得 ---------- */
const SHOT0=1.5,SHOTD=1.35;let shots=[],shotFail=false,wantShots=false,shotsSeen=false,shotAt=[],flashAt=-9,slot=null,albumAt=0,fired=new Set;
const once=k=>fired.has(k)?false:(fired.add(k),true);
function hang(i,t){const w=Math.min(W*.196,132),sp=Math.min(W*.193,w*1.16),q=i-2;return{w,x:W/2+q*sp,y:138+(4-q*q)*4.5,r:[-.06,.04,-.03,.045,-.05][i]+Math.sin(t*1.3+i*1.7)*.022}}
function drawShots(t){
  const g=clamp((t-(shotAt[0]??t))/.5),a=hang(0,t),b=hang(4,t);if(g>0){c.save();c.globalAlpha=g;c.beginPath();c.moveTo(-10,a.y-26);c.quadraticCurveTo(W/2,a.y+40,W+10,b.y-26);c.lineWidth=2.6;c.strokeStyle='#e8c99a';c.shadowColor='#0008';c.shadowBlur=3;c.stroke();c.restore()}
  shots.forEach((im,i)=>{if(!shotAt[i])return;const e=t-shotAt[i],p=hang(i,t),dev=ease((e-.9)/2.6);
    const w0=370*slot.u,out0=ease(seg(e,.12,.5));if(e<.62){c.save();c.beginPath();c.rect(0,-50,W,slot.y+50);c.clip();Decor.photo(c,im,slot.x,slot.y-w0*1.593*out0,w0,.04,0,t);c.restore();return}
    const f=ease(seg(e,.62,.62)),y0=slot.y-w0*1.593;Decor.photo(c,im,mix(slot.x,p.x,f),mix(y0,p.y,f)-Math.sin(Math.PI*f)*40,mix(w0,p.w,f),mix(.04,p.r,f)+Math.sin(Math.PI*f)*.35,dev,t,f>=1)});
  const fl=(calm?.3:.92)*Math.exp(-(t-flashAt)*6.5);if(fl>.01){c.save();c.globalAlpha=fl;c.fillStyle='#fffdf5';c.fillRect(0,0,W,H);c.restore()}
}
function snap(){if(!shots.length){if(shotFail)return read();wantShots=true;return}wantShots=false;fired.clear();shotAt=[];shotsSeen=true;$('finale').hidden=true;go('snap')}
const shotEls=()=>[...$('shots').children],curShot=()=>Math.round($('shots').scrollLeft/Math.max(1,$('shots').clientWidth));
function shotCount(){$('albumCount').textContent=`第 ${curShot()+1} 张，共 5 张`}
function openAlbum(i){phase='viewing';albumAt=now();body.classList.add('reading');$('album').hidden=false;$('shots').scrollTo({left:i*$('shots').clientWidth,behavior:'instant'});shotCount();note(784);note(1175,.08);
  const el=shotEls()[i].firstElementChild,r=el.getBoundingClientRect(),h=hang(i,now());el.animate([{transform:`translate(${h.x-r.left-r.width/2}px,${h.y-r.top}px) rotate(${h.r}rad) scale(${h.w/r.width})`,transformOrigin:'50% 0'},{transform:'none',transformOrigin:'50% 0'}],{duration:calm?1:480,easing:'cubic-bezier(.2,.9,.25,1)'})}
function nextShot(){const i=curShot();if(i>=4)return closeAlbum();albumAt=now();$('shots').scrollTo({left:(i+1)*$('shots').clientWidth,behavior:calm?'auto':'smooth'});note(1047)}
function closeAlbum(){if(phase!=='viewing')return;$('album').hidden=true;body.classList.remove('reading');phase='photos';albumAt=now();note(784)}
/* ---------- 每一帧 ---------- */
const cues=[[.05,262],[.62,294],[.98,330],[1.5,392],[1.8,494],[2.35,523],[2.6,587],[2.85,659],[3.25,880],[3.55,988],[3.75,1047],[3.95,1175],[4.75,392]];
let cue=0,last=now();
function anchor(dt){
  let a;
  if(mode==='cover')a={x:W/2,y:H*.79,h:Math.min(H*.44,W*1.02),roll:0};
  else if(mode==='plain'||pinned)a={x:W/2,y:H*(mode==='plain'?.785:.76),h:Math.min(H*.42,W*.74),roll:0};
  else if(target)a={x:target.x,y:target.y,h:clamp(target.size*2.25,150,Math.min(H*.46,W*.76)),roll:target.roll};
  if(!a)return null;
  if(mode!=='cover'&&phase!=='wait'){const u=a.h/1400,l=845*u,r=W-900*u;a.x=l<r?clamp(a.x,l,r):(l+r)/2;a.y=clamp(a.y,H*.3,H*.93)}
  if(phase==='snap'||phase==='photos')a.h=Math.max(a.h*.62,Math.min(a.h,(a.y-292)*1.02));
  if(!pos)pos={...a};else{const k=1-Math.exp(-dt*(mode==='ar'&&!pinned?26:9));for(const i in a)pos[i]+=(a[i]-pos[i])*k}
  return pos;
}
function frame(){
  requestAnimationFrame(frame);const t=now(),dt=Math.min(.05,t-last);last=t;
  c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
  snow(t,mode==='ar'?(phase==='wait'?.35:.85):.9);
  if(mode!=='cover'&&phase!=='reading')Decor.garland(c,t,W,clamp((t-entered)/.8));
  if(phase==='reading'||phase==='viewing'){drawBits(dt);return}
  const a=anchor(dt);if(!a||phase==='wait'){drawBits(dt);return}
  const e=t-T,u=a.h/1400,lost=mode==='ar'&&!pinned&&lostAt?clamp((t-lostAt-1)/.4):0;
  const ph={build:0,ready:1,opening:2,peek:3,flying:4,end:5}[phase]??0;
  let o={bend:Math.sin(t*2.1)*16,sq:1+Math.sin(t*4.2)*.008},ev={time:t,page},dl=1,ey=0,er=0,show=1;
  let born=99,trees=99,ring=99;
  if(phase==='build'){
    while(cue<cues.length&&e>cues[cue][0]){note(cues[cue][1]);if(cue===0)steam(a.x,a.y,u);if(cue===8){star(a.x,a.y-900*u,16,240);steam(a.x,a.y-700*u,u);steam(a.x,a.y-1000*u,u)}cue++}
    // 一团面落下 → 揉两下 → 发起来 → 从脚到头烤黄 → 蹦一下 → 信封飘下来
    born=e;trees=e-3.45;ring=e-3.9;
    const plop=spring(seg(e,0,.6)*1.3),knead=e>.5&&e<1.5?Math.sin((e-.5)*Math.PI*4)*(1-(e-.5)*.4):0,rise=seg(e,1.45,.95),up=rise<1?ease(rise)*1.05:1+.05*Math.exp(-(e-2.4)*5)*Math.cos((e-2.4)*16);
    o.sq=mix(.2*plop+knead*.035,1,up);o.wide=mix(mix(.3,1.12,plop)-knead*.09,1,Math.min(1,up));o.bend=e<2.4?Math.sin(e*7)*40*ease(rise):Math.sin(t*2.1)*16;
    o.bake=ease(seg(e,2.25,1));if(o.bake>0&&o.bake<1)o.bend+=Math.sin(e*46)*5;
    if(e>3.25&&e<3.95){const q=(e-3.25)/.7;o.dy=-Math.sin(Math.PI*q)*230;o.sq=1+.07*Math.sin(Math.PI*q);o.wide=undefined}
    const la=e-3.95;if(la>0){const k=Math.exp(-5*la);o.sq=1-.17*k*Math.cos(la*17);o.wide=undefined;o.bend=-60*k*Math.sin(la*13)+Math.sin(t*2.1)*16+75*ease(seg(e,4.25,.3))*(1-ease(seg(e,4.95,.4)))}
    dl=ease(seg(e,3.9,.6));const f=seg(e,4.2,.55);ey=-(1-f*f)*2400-(e>4.75?Math.abs(Math.sin((e-4.75)*10))*Math.exp(-(e-4.75)*7)*80:0);er=(1-f)*Math.sin(e*7)*.3;show=f;
    if(e>4.75&&e<5.05)o.dy=-Math.sin((e-4.75)/.3*Math.PI)*60;
    if(e>5.6){go('ready');star(a.x+470*u,a.y-560*u,7,120);tune([784,988,1175])}
  }
  const joy=(x,n,z)=>{const q=(x*n)%1;return x>=1?{dy:0,sq:1}:{dy:-Math.sin(Math.PI*q)*z*(1-x*.55),sq:1+(q<.14||q>.88?-.09:.05)}};
  if(phase==='ready'){ev.charge=charge;o.bend+=charge*70;o.sq-=charge*.05}
  if(phase==='opening'){ev.seal=clamp(e/.75);ev.flap=ease(seg(e,.28,.6));ev.letter=spring(seg(e,.75,1)*1.2)*.52;Object.assign(o,joy(seg(e,.1,1.5),3,210));if(e>1.8)go('peek')}
  if(ph>=3){ev.seal=1;ev.flap=1;ev.letter=.52+Math.sin(t*2)*.012}
  if(phase==='flying')ev.hideLetter=true;
  // 拍立得：信封收走，相机弹出来，连拍四张
  let camS=0,camY=0,camR=0;const shoot=phase==='snap'||phase==='photos';
  if(shoot){ev.seal=ev.flap=1;ev.letter=.52*(1-ease(e/.35));
    if(phase==='snap'){camS=spring(seg(e,.45,.8)*1.3);const i=Math.floor((e-SHOT0)/SHOTD),k=(e-SHOT0)-i*SHOTD;
      if(e>.45&&once('camin')){note(587);note(880,.1)}
      if(e<SHOT0){o.dy=e>.5&&e<1?-Math.sin((e-.5)*2*Math.PI)*150:0}
      else if(i<5){if(once('shot'+i)){flashAt=t;shotAt[i]=t;note(2400,0,.05,.05,'square');note(1700,.07,.05,.06,'square');star(a.x+470*u,a.y-520*u,8,150);navigator.vibrate?.(20)}
        const kick=Math.exp(-k*9);camY=26*kick;camR=-.07*kick*Math.cos(k*22);const next=clamp((k-.9)/.3);
        const pose=[[90,-.05],[-110,.06],[60,-.09],[-80,.05],[0,0]],P0=pose[i],P1=pose[Math.min(4,i+1)];o.bend=mix(P0[0],P1[0],ease(next));o.lean=mix(P0[1],P1[1],ease(next));o.dy=i===1&&k<.5?-Math.sin(k*2*Math.PI)*120:0}
      if(e>SHOT0+5*SHOTD+.3)go('photos')}
    else{camS=1;const q=(e%3.2)/.9;if(q<1)Object.assign(o,joy(q,2,90));o.bend=Math.sin(t*2.4)*26}
  }
  if(phase==='end'){ev.letter=.52;const q=(e%2.4)/1.0;if(q<1)Object.assign(o,joy(q,2,130));o.bend=Math.sin(t*5)*34;if(Math.random()<dt*1.6)star(Math.random()*W,H*.3*Math.random()+40,1,20)}
  c.save();c.globalAlpha=1-lost;
  const shift=(phase==='cover'?25:318*.95*Math.min(dl,1))*u;c.translate(a.x,a.y);c.rotate(a.roll||0);c.translate(-shift,0);
  // 掌心接触阴影
  const shadow=(x,w,k)=>{c.save();c.translate(x,0);c.scale(w,w*.17);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(58,18,8,${k})`);g.addColorStop(.55,`rgba(58,18,8,${k*.5})`);g.addColorStop(1,'rgba(58,18,8,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()};
  const air=clamp(Math.abs(Math.min(0,o.dy||0))/700),cover=phase==='cover',EX=cover?850:1330,EY=(cover?1255:1180)+ey,ES=cover?.62:.86;
  shadow(-30*u,(430-120*air)*u*(phase==='build'?ease(e/.4):1),.52*(1-air*.7));
  shadow((EX-B.CX)*u,520*ES*u*show,.45*show);
  c.scale(u,u);c.translate(-B.CX,-B.FOOT);
  const env=()=>{c.save();c.translate(EX,EY+312*ES);c.rotate((cover?-.05:.045)+er);c.scale(ES,ES);c.translate(-500,-625);ev.onLetter=(k,y)=>{const m=k.getTransform(),p=m.transformPoint(new DOMPoint(500,y));letterBox={x:p.x/D,y:p.y/D,w:884*Math.hypot(m.a,m.b)/D,r:Math.atan2(m.b,m.a)}};B.envelope(c,ev);c.restore()};
  if(!cover){Decor.trees(c,t,trees);Decor.ring(c,t,ring,false)}
  if(born<3.4&&born>2.2){const k=Math.sin(Math.PI*clamp((born-2.2)/1.2)),g=c.createRadialGradient(590,900,0,590,900,1000);g.addColorStop(0,`rgba(255,170,60,${.55*k})`);g.addColorStop(1,'rgba(255,150,40,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(-410,-100,2000,2000);c.restore()}
  const ball=born<2.4?1-ease(seg(born,1.5,.45)):0;
  if(ball<1){c.save();c.globalAlpha*=clamp((1-ball)*2.5);B.draw(c,o);c.restore()}
  if(ball>0)B.lump(c,(300+(o.wide-1.1)*260)*clamp(born/.12),1448*o.sq*.95+60*(1-ball),clamp(ball*2.2));
  if(shoot){const k=phase==='snap'?1-ease(seg(e,.05,.4)):0;if(k>0){c.save();c.globalAlpha*=k;c.translate(0,260*(1-k));env();c.restore()}
    if(camS>0){c.save();c.translate(1330,1448+camY);c.rotate(.04+camR);c.scale(1.28*camS,1.28*camS);c.drawImage(Decor.S.cam,-310,-532);c.restore()}
    const m=c.getTransform().transformPoint(new DOMPoint(1322,820));slot={x:m.x/D,y:m.y/D,u}}
  else if(phase!=='build'||e>4.2)env();
  if(!cover)Decor.ring(c,t,ring,true);
  c.restore();
  if(shoot)drawShots(t);
  if(phase==='ready'&&charging){charge=Math.min(1,charge+dt/.42);if(charge>=1){consume?.();fire()}}else if(phase!=='opening')charge=Math.max(0,charge-dt*4);
  drawBits(dt);
}
/* ---------- 流程 ---------- */
const ICON={palm:'M8 12V5.5a1.5 1.5 0 013 0V11M11 10V4a1.5 1.5 0 013 0v7M14 5.5a1.5 1.5 0 013 0V13c0 5-2 8-6 8-3 0-4.500-1.500-6-4l-2-3.500c-1-2 1-3 2.300-1.500L8 14',pinch:'M10 13L6.500 9.500a1.600 1.600 0 012.300-2.300L14 12M14 12l1-4a1.600 1.600 0 013 .8L17 15c-1 4-3 6-6.500 6S6 19 4 16M12 2v2.500M7 3l1 2M17 3l-1 2'};
let hintKey='';
function hint(text,icon='pinch'){const k=text+icon;if(k===hintKey)return;hintKey=k;$('hint').hidden=!text;$('hint').lastElementChild.textContent=text;$('hintIcon').setAttribute('d',ICON[icon])}
function ui(){
  const t=now(),ar=mode==='ar'&&!pinned,act=ar?'拇指和食指轻捏一下':'点一下屏幕';
  if(mode==='cover'){hint('');$('pin').hidden=true;return}
  const gone=ar&&lostAt&&t-lostAt>1;
  if(phase==='reading'){const p2=curPage()===1;hint(t-readAt<1?'':ar?(p2?'再次轻捏，收起信':'轻捏一下，翻到第二页'):(t-readAt<6&&!p2?'左右滑动翻页，双击放大':''),'pinch')}
  else if(phase==='wait'&&HandTracker.status.state!=='ready'){const st=HandTracker.status;if(t-entered>12||st.state==='error'&&t-entered>4)return pinNow();hint('点一下屏幕，小河狸马上来'+(st.progress>0&&st.progress<99?'（手势识别 '+st.progress+'%）':''),'palm')}
  else if(phase==='wait')hint(target?'手指张开一点，掌心朝上':'摊开手掌，对准镜头','palm');
  else if(gone)hint('把手掌放回镜头里','palm');
  else if(phase==='build')hint(t-T<1.5?(mode==='ar'?'手心里多了一团面':'落下来一团面'):t-T<2.3?'正在慢慢发起来…':t-T<3.3?'叮，进烤箱':t-T<4.3?'小河狸，新鲜出炉':'它带来了一封信','palm');
  else if(phase==='ready')hint(charge>0?'别松手…':act+'，帮河狸拆开火漆');
  else if(phase==='peek'&&wantLetter)hint('信正在路上，马上就到');
  else if(phase==='peek')hint(act+'，展开信');
  else if(phase==='end')hint(wantShots?'照片正在冲洗，马上就好':act+'，还有一份小惊喜');
  else if(phase==='snap')hint(t-T<1.6?'小河狸掏出了一台相机':'咔嚓！');
  else if(phase==='photos')hint(ar?'轻捏一下，或点照片放大看':'点一张照片，放大看看');
  else if(phase==='viewing')hint(t-albumAt>5?'':ar?(curShot()===4?'再次轻捏，收起照片':'轻捏一下，看下一张'):'左右滑动，看下一张');
  else hint('');
  $('again').hidden=phase!=='photos';
  $('pin').hidden=!(ar&&(phase==='wait'&&t-entered>9||gone&&t-lostAt>5));
}
setInterval(ui,120);
function fire(){
  if(phase==='ready'){go('opening');const a=pos;tune([523,659,784,1047,1319],.07);if(a){const u=a.h/1400;star(a.x+440*u,a.y-420*u,22,260)}navigator.vibrate?.(30)}
  else if(phase==='peek')read();else if(phase==='end')snap();else if(phase==='photos')openAlbum(0);
}
const curPage=()=>Math.round($('pages').scrollLeft/Math.max(1,$('pages').clientWidth));
function turn(n){$('pages').scrollTo({left:n*$('pages').clientWidth,behavior:calm?'auto':'smooth'})}
function flyFrame(paper){const b=letterBox,r=paper.getBoundingClientRect();if(!b)return{transform:'translateY(60vh) scale(.4)',opacity:0};const s=b.w/r.width;return{transform:`translate(${b.x-(r.left+r.width/2)}px,${b.y-r.top}px) rotate(${b.r}rad) scale(${s})`,transformOrigin:'50% 0',clipPath:'inset(0 0 62% 0)'}}
function read(){
  if(!letterOK){wantLetter=true;return}wantLetter=false;
  $('finale').hidden=true;zoom(1);$('reader').hidden=false;$('pages').scrollLeft=0;pager();
  const p=$('page1').closest('.paper');go('flying');tune([659,784,988],.08);
  p.animate([flyFrame(p),{transform:'none',transformOrigin:'50% 0',clipPath:'inset(0 0 0 0)'}],{duration:calm?1:850,easing:'cubic-bezier(.2,.8,.2,1)'});
  readAt=now();body.classList.add('reading');$('close').focus({preventScroll:true});setTimeout(()=>{if(phase==='flying')go('reading')},calm?10:820);
}
function shut(){
  if(phase!=='reading')return;zoom(1);const p=document.querySelectorAll('.paper')[curPage()];phase='flying';$('reader').classList.add('closing');tune([988,784,659],.08);
  const an=p.animate([{transform:'none',transformOrigin:'50% 0',clipPath:'inset(0 0 0 0)'},flyFrame(p)],{duration:calm?1:560,easing:'cubic-bezier(.5,0,.7,.3)',fill:'forwards'});
  an.onfinish=()=>{an.cancel();$('reader').hidden=true;$('reader').classList.remove('closing');body.classList.remove('reading');if(mode==='cover')return;if(shotsSeen){go('photos');return}go('end');$('finale').hidden=false;tune([659,659,659,0,659,659,659,0,659,784,523,587,659].map(f=>f||1),.2,.06)};
}
/* 手势 */
let autoPin=false,wantLetter=false;
const pinNow=()=>{pinned=autoPin=true;pos=null;lostAt=0;if(phase==='wait')start()};
const start=()=>{seen=true;cue=0;go('build')};
HandTracker.on({
  palm(p){if(autoPin&&p.open&&phase!=='reading'&&phase!=='flying'&&phase!=='viewing'){autoPin=pinned=false}const back=lostAt;target=p;lostAt=0;if(back&&now()-back>1&&pos&&!pinned)pos=null;if(phase==='wait'&&p.open)start()},
  lost(){if(!lostAt)lostAt=now();charging=false;if(phase==='wait')target=null},
  pinch(on,done){
    if(on===null)return;charging=on;consume=done;if(!on)return;
    if(phase==='peek'&&now()-T>.4){done();fire()}else if(phase==='end'&&now()-T>2.5){done();fire()}
    else if(phase==='photos'&&now()-T>.8&&now()-albumAt>1.2){done();openAlbum(0)}else if(phase==='viewing'&&now()-albumAt>1.5){done();nextShot()}
    else if(phase==='reading'&&now()-readAt>2){done();readAt=now()-1;curPage()===0?turn(1):shut()}
  },
  fail(){toPlain('手势识别中断了，点屏幕也能继续收信。')}
});
function enter(m){mode=m;body.classList.remove('cover');body.classList.add('play');body.classList.toggle('ar',m==='ar');$('tools').hidden=false;entered=now();target=null;lostAt=0;pinned=autoPin=wantLetter=false}
function toPlain(){HandTracker.stop();const keep=mode==='ar'&&!['wait','cover'].includes(phase);enter('plain');if(!keep){pos=null;start()}}
function home(){HandTracker.stop();mode='cover';phase='cover';pos=null;target=null;charge=0;charging=false;bits=[];shotsSeen=wantShots=false;shotAt=[];$('album').hidden=$('again').hidden=true;$('finale').hidden=true;$('tools').hidden=true;$('reader').hidden=true;$('msg').textContent='';body.className='cover'}
const wake=()=>{try{ac??=new(window.AudioContext||webkitAudioContext);ac.resume()}catch{}};
$('open').onclick=async()=>{
  wake();const b=$('open'),m=$('msg');m.textContent='';
  if(!HandTracker.supported()){m.textContent='这个浏览器用不了相机。可以换 Safari 或 Chrome 打开，也可以点下面直接收信。';return}
  b.disabled=true;b.textContent='正在打开镜头…';m.textContent='弹出提示时，请选“允许”使用相机。';
  try{await HandTracker.start($('cam'));m.textContent='';pos=null;go('wait');enter('ar')}
  catch(e){HandTracker.stop();if(mode==='cover'){m.textContent=e.name==='NotAllowedError'?'相机权限没有打开。允许后再点一次，或者点上面直接收信。':e.name==='NotFoundError'?'没有找到相机，可以点上面直接收信。':'镜头没能启动。可以点上面直接收信，或点右上角 ··· 用浏览器打开。';$('copyLink').hidden=false}console.error(e.name)}
  b.disabled=$('plain').disabled=false;b.textContent='打开镜头收信';
};
$('plain').onclick=()=>{HandTracker.stop();wake();enter('plain');start()};
$('copyLink').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('msg').textContent='完整链接已复制，请打开系统浏览器粘贴访问。'}catch{$('msg').textContent='请使用右上角 ··· 的在浏览器打开功能。'}};
$('exit').onclick=home;$('pin').onclick=()=>{pinNow();autoPin=false};
$('mute').onclick=()=>{muted=!muted;$('mute').classList.toggle('muted',muted);$('mute').setAttribute('aria-label',muted?'打开声音':'关闭声音')};
$('flip').onclick=async()=>{const b=$('flip');b.disabled=true;try{await HandTracker.flip();target=null;pos=null}catch{toPlain()}b.disabled=false};
$('albumClose').onclick=closeAlbum;$('again').onclick=()=>read();$('shots').addEventListener('scroll',shotCount,{passive:true});
$('shots').addEventListener('click',e=>{if(!e.target.closest('.pola'))closeAlbum()});
cv.addEventListener('click',ev=>{if(phase==='photos'){const t=now();for(let i=4;i>=0;i--){const p=hang(i,t);if(shotAt[i]&&Math.abs(ev.clientX-p.x)<p.w/2+4&&ev.clientY>p.y-10&&ev.clientY<p.y+p.w*1.6+12)return openAlbum(i)}return}
  if(phase==='wait'&&HandTracker.status.state!=='ready')pinNow();else if(['ready','peek','end'].includes(phase))fire()});
/* 读信：滑动、双击、双指缩放 */
let z=1;
const pagesEl=$('pages');
function fit(){const w=innerWidth-16,h=innerHeight-200;document.documentElement.style.setProperty('--fit',Math.max(Math.min(w,460),Math.min(w,h*1055/1491,820))+'px')}
function zoom(v,cx,cy){
  v=clamp(v,1,3.2);if(v<1.04)v=1;const s=pagesEl.children[curPage()]||pagesEl.children[0],old=z;let px=(cx??innerWidth/2),py=(cy??innerHeight/2);
  const sx=s.scrollLeft+px,sy=s.scrollTop+py;z=v;for(const p of document.querySelectorAll('.paper'))p.style.setProperty('--z',v);pagesEl.classList.toggle('zoomed',v>1);
  if(old!==v){s.scrollLeft=sx*v/old-px;s.scrollTop=sy*v/old-py}
}
function pager(){const i=curPage();$('count').textContent=`第 ${i+1} 页，共 2 页`;$('prev').disabled=i===0;$('next').disabled=i===1}
pagesEl.addEventListener('scroll',pager,{passive:true});
$('prev').onclick=()=>{zoom(1);turn(0)};$('next').onclick=()=>{zoom(1);turn(1)};$('close').onclick=shut;
let g=null,tapT=0;
pagesEl.addEventListener('touchstart',e=>{if(e.touches.length===2)g={d:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY),z}},{passive:true});
pagesEl.addEventListener('touchmove',e=>{if(g&&e.touches.length===2){e.preventDefault();const[a,b]=e.touches;zoom(g.z*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/g.d,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)}},{passive:false});
pagesEl.addEventListener('touchend',()=>g=null);
pagesEl.addEventListener('click',e=>{const t=now();if(t-tapT<.32){zoom(z>1?1:2,e.clientX,e.clientY);tapT=0}else tapT=t});
addEventListener('keydown',e=>{if(phase==='viewing'){if(e.key==='Escape')closeAlbum();if(e.key==='ArrowRight')nextShot()}else if(phase==='reading'){if(e.key==='Escape')shut();if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(0)}else if(e.key===' '&&body.classList.contains('play')&&e.target===body)fire()});
addEventListener('resize',size);addEventListener('pagehide',()=>HandTracker.stop());
/* 信是加密的，钥匙在链接 # 后面 */
async function unlock(){
  if(!window.__access)return;
  const a=await window.__access;
  if(window.__directReading)return;
  $('privateTitle').src=a.title;
  await $('privateTitle').decode().catch(()=>{});
  if(window.__directReading)return;
  // 封面先出来，信在后台下载
  body.classList.remove('locked');$('open').disabled=$('plain').disabled=false;
  const imgs=await Promise.all((await a.pages).map(async(src,i)=>{const m=$('page'+(i+1));m.src=src;await m.decode();return m}));
  page=imgs[0];letterOK=true;if(wantLetter&&phase==='peek')read();
  if(HandTracker.supported())HandTracker.init().catch(()=>{});
  a.photos.then(async urls=>{const big=await Promise.all(urls.map(async(src,i)=>{const d=document.createElement('div'),q=document.createElement('div'),m=new Image,b=document.createElement('b');d.className='shot';q.className='pola';m.src=src;m.alt='我们的合照 '+(i+1);b.textContent='2026.12.25';q.append(m,b);d.append(q);$('shots').append(d);await m.decode();return m}));
    shots=big.map(m=>{const k=document.createElement('canvas');k.width=330;k.height=444;const g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(m,0,0,330,444);return k});if(wantShots&&phase==='end')snap()}).catch(()=>{shotFail=true;if(wantShots&&phase==='end')read()});
}
size();
unlock().catch(e=>{console.error('Letter unlock failed');$('msg').textContent='信没有下载完，请检查网络后刷新页面。'});
B.ready().then(()=>{Decor.make();last=now();frame();});
if(/^(localhost|127\.)/.test(location.hostname))fetch('__qr.svg').then(r=>r.ok&&r.headers.get('content-type').includes('svg')?r.blob():null).then(b=>{if(b){$('scan').firstElementChild.src=URL.createObjectURL(b);$('scan').hidden=false}}).catch(()=>{});
window.__ar={get s(){return{mode,phase,target,pos,charge,letterBox,curPage:curPage()}}};
})();
