// 摄像头与手势。所有画面只在本机识别，不上传。
const HandTracker=(()=>{
let hands,stream,video,running=false,busy=false,facing='environment',mirrored=false,boot,session=0;
function timeout(p,ms,code){let t;return Promise.race([p,new Promise((_,reject)=>t=setTimeout(()=>{const e=new Error(code);e.name=code;reject(e)},ms))]).finally(()=>clearTimeout(t))}
const cb={};const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// One Euro 滤波：手不动时稳，动起来跟得紧
class Euro{constructor(min,beta){this.min=min;this.beta=beta;this.x=null;this.dx=0}
  f(v,t){if(this.x===null){this.x=v;this.t=t;return v}const dt=Math.max(.008,Math.min(.2,t-this.t));this.t=t;const al=c=>1/(1+1/(2*Math.PI*c*dt));
    this.dx+=((v-this.x)/dt-this.dx)*al(1);this.x+=(v-this.x)*al(this.min+this.beta*Math.abs(this.dx));return this.x}}
let F,open=0,miss=0,armed=false,rel=0,closed=0;
const reset=()=>{F={x:new Euro(1.3,.012),y:new Euro(1.3,.012),s:new Euro(.7,.006),r:new Euro(.6,.5)};open=miss=rel=closed=0;armed=false};reset();
function toScreen(l){
  const w=innerWidth,h=innerHeight,vw=video.videoWidth,vh=video.videoHeight,s=Math.max(w/vw,h/vh);
  const x=l.x*vw*s-(vw*s-w)/2;return{x:mirrored?w-x:x,y:l.y*vh*s-(vh*s-h)/2};
}
function process(list){
  if(!video?.videoWidth)return; // 镜头切换的瞬间没有画面尺寸，跳过，避免位置算坏
  const t=performance.now()/1000;
  if(!list||!list.length){miss++;open=0;closed=0;if(miss>=3){armed=false;rel=0;cb.lost?.()}else cb.pinch?.(null);return}
  miss=0;const p=list[0].map(toScreen),palm=Math.max(24,d(p[5],p[17])*1.12,d(p[0],p[9])*.86);
  let straight=0;for(const[m,j,e]of[[5,6,8],[9,10,12],[13,14,16],[17,18,20]])if(d(p[0],p[e])>d(p[0],p[j])*1.06&&d(p[m],p[e])>d(p[m],p[j])*1.35)straight++;
  open=straight>=3?open+1:0;
  // 脚踩在掌心偏下的位置
  const c={x:(p[0].x+p[5].x+p[9].x+p[13].x+p[17].x)/5,y:(p[0].y+p[5].y+p[9].y+p[13].y+p[17].y)/5};
  const gx=c.x*.72+p[0].x*.28,gy=c.y*.72+p[0].y*.28;
  let roll=Math.atan2(p[9].x-p[0].x,p[0].y-p[9].y);if(Math.abs(roll)>1.3)roll=0;
  cb.palm?.({x:F.x.f(gx,t),y:F.y.f(gy,t),size:F.s.f(palm,t),roll:F.r.f(Math.max(-.16,Math.min(.16,roll*.3)),t),open:open>=3});
  const ratio=d(p[4],p[8])/palm;
  if(ratio>.5){rel++;closed=0;if(rel>=2)armed=true}else if(ratio<.34){rel=0;closed++}
  const on=armed&&closed>=1&&ratio<.42;cb.pinch?.(on,()=>{armed=false;rel=closed=0});
}
const modelStatus={state:'idle',progress:0};
const report=(state,progress=modelStatus.progress)=>{modelStatus.state=state;modelStatus.progress=progress;cb.modelStatus?.({...modelStatus})};
/* 手势文件下载：先走国内镜像，5 秒没下完再同时走本站，谁先完整到达用谁。
   每个文件都核对 SHA-256，内容不对一律不用。 */
const NPM='@mediapipe/hands',VER='0.4.1675469240';
const MIRRORS=['https://registry.npmmirror.com/'+NPM+'/'+VER+'/files/','https://cdn.jsdelivr.net/npm/'+NPM+'@'+VER+'/'];
const SHA={"hands_solution_simd_wasm_bin.wasm": "78ef7eb86ebc6424ac06b13f89b9a1fc01ff35e07520e37de98887cf88c06653", "hands_solution_wasm_bin.wasm": "4e70eaf8063e0e9ac10e682d9d6b55c08d0788f0a8d49925e2e484636526e157", "palm-lite.data": "501ac97402e67d98decb4bc1450aaa8fa323b05ddd4a625789245a920434b13f", "hand_landmark_lite.tflite": "d7fde8ac11f8ce03f8663775bfc323f4fc9f2a38062b4f4efa142874ef5b2a48"};
const got={},want={},wait=ms=>new Promise(r=>setTimeout(r,ms));
const tick=()=>{let a=0,b=0;for(const k in want){a+=Math.min(got[k]||0,want[k]);b+=want[k]}if(modelStatus.state!=='ready')report('download',b?Math.min(99,Math.round(a/b*100)):0)};
async function pull(url,key,size,signal){ // 只有连续 15 秒没有新数据才算断线，慢网不会被中途掐掉
  const ac=new AbortController();let clock;const alive=(ms=15000)=>{clearTimeout(clock);clock=setTimeout(()=>ac.abort(),ms)},stop=()=>ac.abort();
  if(signal.aborted)throw Error('stopped');signal.addEventListener('abort',stop);alive(url.startsWith('http')?12000:45000);
  try{const r=await fetch(url,{signal:ac.signal,referrerPolicy:'no-referrer'});if(!r.ok)throw Error('http '+r.status);
    if(!r.body?.getReader)return new Uint8Array(await r.arrayBuffer());
    const rd=r.body.getReader(),parts=[];let n=0;for(;;){const p=await rd.read();if(p.done)break;parts.push(p.value);n+=p.value.length;alive();got[key]=Math.max(got[key]||0,n/size*want[key]);tick()}
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }finally{clearTimeout(clock);signal.removeEventListener('abort',stop)}
}
const hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const blobs={};
async function asset(key,remote,size,remoteSize=size,cut=x=>x){
  if(blobs[key])return blobs[key];want[key]=size;let store;
  try{store=await caches.open('heli-hands-1');const c=await store.match('/'+key);if(c){const b=await c.arrayBuffer();if(await hex(b)===SHA[key]){got[key]=size;tick();return blobs[key]=URL.createObjectURL(new Blob([b]))}}}catch{}
  const all=new AbortController(),check=async p=>{const b=cut(await p);if(await hex(b)!==SHA[key])throw Error('bad file');return b};
  const local=async()=>{for(let i=0;;i++)try{return await check(pull('hands/'+key,key,size,all.signal))}catch(e){if(i>=2||all.signal.aborted)throw e;await wait(1200)}};
  const mirror=async()=>{let err;for(const m of MIRRORS)try{return await check(pull(m+remote,key,remoteSize,all.signal))}catch(e){err=e}throw err};
  let bytes;const m=mirror(),l=Promise.race([wait(5000),m.then(()=>wait(1e9),()=>0)]).then(local);
  try{bytes=await Promise.any([m,l])}finally{all.abort()}
  got[key]=size;tick();try{await store?.put('/'+key,new Response(bytes))}catch{}
  return blobs[key]=URL.createObjectURL(new Blob([bytes],{type:key.endsWith('.wasm')?'application/wasm':'application/octet-stream'}));
}
if(!Promise.any)Promise.any=ps=>new Promise((ok,no)=>{let n=0;for(const p of ps)Promise.resolve(p).then(ok,e=>{if(++n===ps.length)no(e)})});
async function init(){
  if(hands)return;if(boot)return boot;
  boot=(async()=>{
    report('download',0);
    const simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,9,1,7,0,65,0,253,15,26,11]));
    const wasm='hands_solution_'+(simd?'simd_':'')+'wasm_bin.wasm';
    fetch('hands/'+wasm.replace('.wasm','.js')).catch(()=>{});
    const [w,p,k]=await Promise.all([asset(wasm,wasm,simd?6026259:5917209),asset('palm-lite.data','hands_solution_packed_assets.data',1985451,4326731,b=>{if(b.length!==4326731)return b;const o=new Uint8Array(1985451);o.set(b.subarray(0,11));o.set(b.subarray(2341291),11);return o}),asset('hand_landmark_lite.tflite','hand_landmark_lite.tflite',2071408)]);
    const map={[wasm]:w,'hands_solution_packed_assets.data':p,'hand_landmark_lite.tflite':k,'hands_solution_packed_assets_loader.js':'hands/palm-lite-loader.js'};
    report('initialize',99);
    const h=new Hands({locateFile:f=>map[f]||'hands/'+f});h.setOptions({maxNumHands:1,modelComplexity:0,minDetectionConfidence:.55,minTrackingConfidence:.5});h.onResults(r=>running&&process(r.multiHandLandmarks));
    await timeout(h.initialize(),60000,'ModelTimeout');hands=h;report('ready',100);
  })();
  try{await boot}catch(e){boot=null;report('error');throw e}
}
function release(){stream?.getTracks().forEach(t=>t.stop());stream=null;if(video)video.srcObject=null}
async function camera(){
  release();const v={width:{ideal:1280},height:{ideal:720}};
  const token=session;
  async function request(constraints){
    let late=false;
    const promise=navigator.mediaDevices.getUserMedia(constraints).then(s=>{if(late||token!==session){s.getTracks().forEach(t=>t.stop());throw Object.assign(new Error('Cancelled'),{name:'AbortError'})}return s});
    try{return await timeout(promise,60000,'CameraTimeout')}catch(e){late=true;throw e}
  }
  try{stream=await request({audio:false,video:{...v,facingMode:{ideal:facing}}})}
  catch(e){if(!['OverconstrainedError','NotFoundError','TypeError'].includes(e.name))throw e;stream=await request({audio:false,video:true})}
  const k=stream.getVideoTracks()[0],m=k.getSettings().facingMode;mirrored=m?m==='user':!/back|rear|environment|后/i.test(k.label);
  video.classList.toggle('mirror',mirrored);video.srcObject=stream;await timeout(video.play(),10000,'VideoTimeout');
}
let loops=0;
async function loop(){
  const me=++loops;
  while(running&&me===loops){
    if(hands&&video.readyState>=2&&video.videoWidth&&!document.hidden){busy=true;try{await hands.send({image:video})}catch(e){running=false;cb.fail?.(e)}busy=false}
    await new Promise(r=>requestAnimationFrame(r));
  }
}
return{
  on:o=>Object.assign(cb,o),init,process,get status(){return {...modelStatus}},
  supported:()=>isSecureContext&&!!navigator.mediaDevices?.getUserMedia,
  // 镜头一好就返回；手势模型在后台继续加载，失败自动再试
  async start(v){const token=++session;video=v;await camera();if(token!==session)throw Object.assign(new Error('Cancelled'),{name:'AbortError'});reset();running=true;loop();
    (async()=>{for(let i=0;i<3&&token===session;i++)try{return await init()}catch(e){console.error('手势模型',e.name);await wait(2500)}})()},
  stop(){session++;running=false;release()},
  async flip(){running=false;while(busy)await new Promise(r=>setTimeout(r,20));const old=facing;facing=facing==='user'?'environment':'user';try{await camera()}catch(e){facing=old;await camera()}reset();running=true;loop()}
};
})();
