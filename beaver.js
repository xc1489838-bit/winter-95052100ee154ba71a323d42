// 河狸始终是一整张原图，只做整体的弹、弯、压扁，不拆零件。坐标沿用原图像素（脚底 y=1448，中线 x=590）。
const Beaver=(()=>{
const img={},FOOT=1448,CX=590,IW=1038,IH=1515,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)},out=t=>1-Math.pow(1-clamp(t),3);
const spring=t=>t<=0?0:t>=1.6?1:1-Math.exp(-6.2*t)*Math.cos(11*t);
const seg=(t,a,d)=>clamp((t-a)/d);
const load=(k)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{img[k]=i;ok()};i.onerror=()=>no(Error(k));i.src='img/'+(k==='beaver'?'beaver2':k)+'.webp'});
const Q=.6;let buf,bx,dg,dx;
const ready=()=>Promise.all(['beaver','dough','flake','env-front','env-flap','env-in','env-flapback','seal'].map(load));
/* dy 竖直位移  sq 高度比例  wide 宽度比例  bend 顶部弯曲像素  lean 倾斜  bake 0=生面团 1=烤好 */
function draw(c,{dy=0,sq=1,wide=1/Math.sqrt(sq),bend=0,lean=0,bake=1}={}){
  if(!buf){[buf,dg]=[0,0].map(()=>document.createElement('canvas'));buf.width=(IW+400)*Q;dg.width=IW*Q;buf.height=dg.height=IH*Q;bx=buf.getContext('2d');dx=dg.getContext('2d');bx.scale(Q,Q);dx.scale(Q,Q);bx.imageSmoothingQuality=dx.imageSmoothingQuality='high'}
  let src=img.beaver;
  if(bake<1){ // 从脚到头一点点烤成金黄
    const y=mix(FOOT+160,-160,bake),g=dx.createLinearGradient(0,y-130,0,y+130);g.addColorStop(0,'#0000');g.addColorStop(1,'#000');
    dx.globalCompositeOperation='copy';dx.fillStyle=g;dx.fillRect(0,0,IW,IH);dx.globalCompositeOperation='source-in';dx.drawImage(img.beaver,0,0,IW,IH);
    dx.globalCompositeOperation='destination-over';dx.drawImage(img.dough,0,0,IW,IH);
    if(bake>0){dx.globalCompositeOperation='source-atop';const h=dx.createLinearGradient(0,y-190,0,y+190);h.addColorStop(0,'#ff9a2e00');h.addColorStop(.5,'#ffb24ab0');h.addColorStop(1,'#ff9a2e00');dx.fillStyle=h;dx.fillRect(0,0,IW,IH)}
    src=dg;
  }
  c.save();c.translate(CX,FOOT+dy);c.rotate(lean);c.scale(wide,sq);
  // 先在原尺寸画布上按行弯曲，再整张画出，避免接缝
  bx.clearRect(0,0,IW+400,IH);for(let y=0;y<IH;y+=15){const h=Math.min(15,IH-y),k=clamp((FOOT-y-7)/1394,0,1.1);const q=src===dg?Q:src.width/IW;bx.drawImage(src,0,y*q,IW*q,h*q,200+bend*k*k,y,IW,h)}
  c.imageSmoothingQuality='high';c.drawImage(buf,-CX-200,-FOOT,IW+400,IH);c.restore();
}
// 刚落下的面团（还没有形状）
function lump(c,w,h,al){if(al<=0||w<=2)return;c.save();c.globalAlpha*=al;c.translate(CX,FOOT+8);c.beginPath();c.moveTo(-w,-h*.22);c.bezierCurveTo(-w*1.02,-h*.86,-w*.52,-h,0,-h);c.bezierCurveTo(w*.56,-h,w*1.04,-h*.8,w,-h*.2);c.bezierCurveTo(w*.94,h*.04,-w*.94,h*.04,-w,-h*.22);
  const g=c.createRadialGradient(-w*.3,-h*.72,0,-w*.1,-h*.5,w*1.25);g.addColorStop(0,'#fffaf0');g.addColorStop(.55,'#fbe9cb');g.addColorStop(1,'#dcbc8c');c.fillStyle=g;c.fill();c.strokeStyle='#cfa87266';c.lineWidth=8;c.stroke();
  c.lineCap='round';c.strokeStyle='#d9b88699';c.lineWidth=11;for(const x of[-.34,.02,.38]){c.beginPath();c.moveTo(w*x,-h*.84);c.quadraticCurveTo(w*(x+.12),-h*.66,w*(x+.13),-h*.44);c.stroke()}c.restore()}
/* 信封：局部坐标宽1000 高625。o: seal(0-1飞走) flap(0-1) letter(0-1) charge(0-1) hideLetter page */
function envelope(c,o){
  const a=(o.flap||0)*Math.PI,cs=Math.cos(a);
  const top=k=>{c.save();c.scale(1,Math.abs(cs)<.02?.02:cs);c.drawImage(img[k],0,0,1000,461);
    c.restore()};
  if(cs<0)top('env-flapback');
  c.drawImage(img['env-in'],0,0,1000,625);
  if(o.page&&!o.hideLetter){c.save();c.beginPath();c.rect(-100,-1500,1200,2110);c.clip();const y=mix(46,-400,o.letter||0);
    c.shadowColor='#0005';c.shadowBlur=14;c.fillStyle='#fdf6f1';c.fillRect(58,y,884,1249);c.shadowBlur=0;c.drawImage(o.page,58,y,884,1249);o.onLetter?.(c,y);c.restore()}
  c.drawImage(img['env-front'],0,0,1000,625);
  if(cs>=0){c.save();c.shadowColor='#5b3a1477';c.shadowBlur=12;c.shadowOffsetY=3;top('env-flap');c.restore()}
  const s=o.seal||0,ch=o.charge||0;
  if(s<1){c.save();c.translate(499+s*210,441-Math.sin(s*2.5)*330+s*s*300);c.rotate(s*5+(ch?Math.sin(o.time*52)*.05*ch:0));const z=1+ch*.13;c.scale(z,z);c.globalAlpha*=1-ease((s-.55)/.45);
    c.shadowColor='#4a2a0a99';c.shadowBlur=10;c.shadowOffsetY=4;c.drawImage(img.seal,-79,-79,158,158);c.restore();
    if(ch>0&&s===0){c.save();c.lineWidth=15;c.lineCap='round';c.strokeStyle='#fff8';c.beginPath();c.arc(499,441,104,0,TAU);c.stroke();c.strokeStyle='#ffd98a';c.beginPath();c.arc(499,441,104,-TAU/4,-TAU/4+TAU*ch);c.stroke();c.restore()}}
}
return{img,lump,ready,draw,envelope,clamp,mix,ease,out,spring,seg,CX,FOOT};
})();
