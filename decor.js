// 圣诞小装饰：和河狸一样的巧克力描边画风，全部会动。
const Decor=(()=>{
const TAU=Math.PI*2,{clamp,spring,seg,ease}=Beaver,S={};let rope,rnd;
const sheet=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d');g.lineCap=g.lineJoin='round';f(g);return k};
function speckle(base,cs,n,z){return sheet(120,120,g=>{g.fillStyle=base;g.fillRect(0,0,120,120);for(let i=0;i<n;i++){g.strokeStyle=cs[i%cs.length];g.lineWidth=z;const x=rnd()*120,y=rnd()*120,a=rnd()*TAU;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*6,y+Math.sin(a)*6);g.stroke()}})}
function make(){
  let r=7;rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  const T={rope:speckle('#552a10',['#6f3b18','#3d1c09','#4a220c','#7d4620','#d9b48a'],560,2.2),green:speckle('#3f7a3a',['#4c8b45','#356a31','#5a9a50'],420,2.4),red:speckle('#d9302c',['#e6473f','#c42522'],300,2.4),gold:speckle('#e0a23c',['#efbd5c','#cc8d2b'],320,2.4),bread:speckle('#e49a48',['#efb064','#d58734','#f3c88a'],420,2.2),cream:speckle('#fbeedd',['#fff7ec','#f2e0c8'],260,2.4)};
  const P=(g,k)=>g.createPattern(T[k],'repeat');
  const line=(g,w=15)=>{g.lineWidth=w;g.strokeStyle=P(g,'rope');g.stroke()};
  const ball=(g,x,y,z,k)=>{g.beginPath();g.arc(x,y,z,0,TAU);g.fillStyle=P(g,k);g.fill();g.fillStyle='#fff7';g.beginPath();g.arc(x-z*.35,y-z*.35,z*.24,0,TAU);g.fill()};
  S.tree=sheet(420,640,g=>{
    g.beginPath();g.rect(184,540,52,84);g.fillStyle=P(g,'bread');g.fill();line(g);
    const tier=(y,w,h)=>{g.beginPath();g.moveTo(210,y);g.quadraticCurveTo(210+w*.45,y+h*.62,210+w,y+h);g.quadraticCurveTo(210+w*.68,y+h+24,210+w*.42,y+h+2);g.quadraticCurveTo(210,y+h+34,210-w*.42,y+h+2);g.quadraticCurveTo(210-w*.68,y+h+24,210-w,y+h);g.quadraticCurveTo(210-w*.45,y+h*.62,210,y);g.closePath();g.fillStyle=P(g,'green');g.fill();line(g)};
    tier(300,178,230);tier(180,144,200);tier(66,106,170);
    g.beginPath();g.moveTo(210,66);g.quadraticCurveTo(236,112,254,140);g.quadraticCurveTo(230,128,212,148);g.quadraticCurveTo(190,126,166,142);g.quadraticCurveTo(188,108,210,66);g.fillStyle=P(g,'cream');g.fill();
    for(const[x,y,k]of[[168,206,'red'],[252,262,'gold'],[150,330,'gold'],[232,362,'red'],[296,400,'gold'],[120,470,'red'],[206,480,'gold'],[290,498,'red']])ball(g,x,y,15,k);
    star(g,210,56,46,P(g,'gold'));line(g,11)});
  function star(g,x,y,z,f){g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10-TAU/4,q=i%2?z*.52:z;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fillStyle=f;g.fill()}
  S.cookie=sheet(200,200,g=>{g.lineWidth=26;star(g,100,106,74,P(g,'bread'));g.strokeStyle=P(g,'bread');g.stroke();g.lineWidth=7;g.strokeStyle='#fff4e2';star(g,100,106,62,'#0000');g.stroke();ball(g,84,98,6,'rope');ball(g,116,98,6,'rope');g.beginPath();g.arc(100,108,15,.3,2.84);g.lineWidth=6;g.strokeStyle=P(g,'rope');g.stroke()});
  S.cane=sheet(170,240,g=>{const path=()=>{g.beginPath();g.moveTo(110,215);g.lineTo(110,85);g.arc(74,85,36,0,Math.PI,true)};path();line(g,46);path();g.lineWidth=30;g.strokeStyle=P(g,'cream');g.stroke();g.setLineDash([17,21]);path();g.strokeStyle=P(g,'red');g.lineCap='butt';g.stroke()});
  S.bell=sheet(190,210,g=>{ball(g,95,176,17,'rope');g.beginPath();g.moveTo(28,158);g.quadraticCurveTo(52,140,52,96);g.quadraticCurveTo(54,48,95,46);g.quadraticCurveTo(136,48,138,96);g.quadraticCurveTo(138,140,162,158);g.closePath();g.fillStyle=P(g,'gold');g.fill();line(g,12);
    for(const s of[-1,1]){g.beginPath();g.moveTo(95,40);g.quadraticCurveTo(95+s*50,4,95+s*56,34);g.quadraticCurveTo(95+s*50,62,95,40);g.fillStyle=P(g,'red');g.fill();line(g,8)}ball(g,95,40,11,'red')});
  S.bauble=sheet(160,200,g=>{g.beginPath();g.arc(80,30,14,0,TAU);line(g,8);g.beginPath();g.arc(80,112,62,0,TAU);g.fillStyle=P(g,'red');g.fill();g.save();g.clip();g.lineWidth=11;g.strokeStyle='#fff0da';g.beginPath();for(let x=10;x<=150;x+=20)g.lineTo(x,x%40==10?100:126);g.stroke();g.restore();g.beginPath();g.arc(80,112,62,0,TAU);line(g,12);g.fillStyle='#fff8';g.beginPath();g.ellipse(56,84,9,16,.6,0,TAU);g.fill()});
  // 小相机：出片口在顶上
  S.cam=sheet(620,560,g=>{const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
    rr(150,30,320,110,34);g.fillStyle=P(g,'red');g.fill();line(g,16);rr(30,90,560,440,96);g.fillStyle=P(g,'cream');g.fill();g.save();g.clip();g.fillStyle=P(g,'red');g.fillRect(0,392,620,170);g.fillStyle='#b8231f55';g.fillRect(0,392,620,10);g.restore();rr(30,90,560,440,96);line(g,19);
    rr(168,48,284,20,10);g.fillStyle='#2a1206';g.fill();
    ball(g,310,316,146,'rope');ball(g,310,316,122,'gold');g.beginPath();g.arc(310,316,96,0,TAU);const q=g.createRadialGradient(280,280,8,310,316,96);q.addColorStop(0,'#7fa3b8');q.addColorStop(.45,'#2f4a5e');q.addColorStop(1,'#101c26');g.fillStyle=q;g.fill();g.fillStyle='#fffc';g.beginPath();g.ellipse(274,276,24,15,-.7,0,TAU);g.fill();g.fillStyle='#fff7';g.beginPath();g.arc(348,356,9,0,TAU);g.fill();
    rr(424,126,112,74,20);g.fillStyle='#fff8dc';g.fill();line(g,11);rr(88,132,70,56,16);g.fillStyle='#26323a';g.fill();line(g,11);ball(g,104,452,25,'gold')});
  S.flake=Beaver.img.flake;
  S.glow=Object.fromEntries(['#ffcf6b','#ff7a5c','#8fd694','#ffe9c2'].map(k=>[k,sheet(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fffbe8');q.addColorStop(.16,k);q.addColorStop(.4,k+'66');q.addColorStop(1,k+'00');g.fillStyle=q;g.fillRect(0,0,64,64)})]));
}
const COL=['#ffcf6b','#ff7a5c','#8fd694','#ffe9c2'];
function light(c,x,y,z,i,t){c.save();c.globalAlpha*=.35+.65*Math.max(0,Math.sin(t*2.6+i*1.9));c.globalCompositeOperation='lighter';c.drawImage(S.glow[COL[i%4]],x-z,y-z,z*2,z*2);c.restore()}
// 身后的小圣诞树，一棵棵冒出来；坐标同河狸
const TREES=[[60,1395,1.02,0],[985,1370,1.5,.22],[1660,1385,1.18,.44]],BULB=[[168,206],[252,262],[150,330],[232,362],[296,400],[120,470],[206,480],[290,498]];
function trees(c,t,age){for(const[x,y,z,d]of TREES){const p=spring(seg(age,d,.8)*1.35);if(p<=0)continue;c.save();c.translate(x,y);c.rotate(Math.sin(t*1.5+x)*.022);c.scale(z*(2-p>1.5?.6+p*.4:1),z*Math.max(.01,p));c.drawImage(S.tree,-210,-624);if(p>.7)BULB.forEach(([a,b],i)=>light(c,a-210,b-624,44,i+x,t));light(c,0,-568,95,0,t*.7);c.restore()}}
// 绕着河狸转的小物件，转到后面变小、转到前面变大
const RING=['cookie','flake','cane','bauble','flake','bell','flake'];
function ring(c,t,age,front){if(age<=0)return;const n=RING.length,g=ease(age/1.1);RING.forEach((k,i)=>{const a=t*.42+i*TAU/n+(1-g)*2.4,z=Math.sin(a);if((z>0)!==front)return;const R=mixR(g),im=S[k],s=(1.12+z*.2)*g*(k==='flake'?.62:1);
  c.save();c.globalAlpha*=clamp(g*1.5)*(.82+.18*z);c.translate(830+Math.cos(a)*R,640+z*330+Math.sin(t*1.7+i*2)*30-(i%2)*70);c.rotate(Math.sin(t*1.9+i)*.24+(k==='flake'?t*.5:0));c.scale(s,s);c.drawImage(im,-im.width/2,-im.height/2);c.restore()})}
// 夹在绳上的一张拍立得。dev 0=刚吐出来 1=显影完成
function photo(c,im,x,y,w,r,dev,t,clip){const h=w*1.593;c.save();c.translate(x,y);c.rotate(r);c.shadowColor='#0007';c.shadowBlur=w*.09;c.shadowOffsetY=w*.04;c.fillStyle='#fbfaf6';c.fillRect(-w/2,0,w,h);c.shadowColor='transparent';
  const ix=-w*.426,iy=w*.13,iw=w*.852,ih=iw*1.3477;c.fillStyle='#8d9a97';c.fillRect(ix,iy,iw,ih);if(dev>0){c.globalAlpha=dev;c.drawImage(im,ix,iy,iw,ih);if(dev<1){c.globalAlpha=.75*(1-dev);c.fillStyle='#e9eee4';c.fillRect(ix,iy,iw,ih)}c.globalAlpha=1}
  if(clip){c.fillStyle='#b9793a';c.strokeStyle='#552a10';c.lineWidth=w*.018;c.beginPath();c.rect(-w*.045,-w*.1,w*.09,w*.2);c.fill();c.stroke()}c.restore()}
const mixR=g=>300+470*g;
// 屏幕顶上的彩灯串
function garland(c,t,W,a){if(a<=0)return;c.save();c.globalAlpha=a;const n=W>700?4:2,w=W/n;for(let s=0;s<n;s++){const x0=s*w,dip=58+Math.sin(t*1.1+s)*5,sw=Math.sin(t*.9+s*2)*6;c.beginPath();c.moveTo(x0,-4);c.quadraticCurveTo(x0+w/2+sw,dip*2,x0+w,-4);c.lineWidth=2.4;c.strokeStyle='#2f4a26';c.stroke();
  for(let i=1;i<8;i++){const q=i/8,x=x0*(1-q)**2+2*(1-q)*q*(x0+w/2+sw)+q*q*(x0+w),y=-4*(1-q)**2+4*(1-q)*q*dip-4*q*q,j=s*7+i;c.save();c.translate(x,y);c.rotate(Math.sin(t*1.6+j)*.18);c.fillStyle='#2f4a26';c.fillRect(-2.2,0,4.4,5);c.fillStyle=COL[j%4];c.beginPath();c.ellipse(0,10,4.2,6.4,0,0,TAU);c.fill();light(c,0,10,21,j,t);c.restore()}}c.restore()}
return{S,make,trees,ring,garland,photo};
})();
