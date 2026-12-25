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
const report=(state,progress=0)=>{modelStatus.state=state;modelStatus.progress=progress;cb.modelStatus?.({...modelStatus})};
async function compactWasm(){
  if(typeof DecompressionStream!=='function')return null;
  const simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,9,1,7,0,65,0,253,15,26,11]));
  const name='hands_solution_'+(simd?'simd_':'')+'wasm_bin.wasm';
  const ac=new AbortController(),clock=setTimeout(()=>ac.abort(),35000);
  try{
    const r=await fetch('hands/'+name+'.gz',{signal:ac.signal,cache:'force-cache'});
    if(!r.ok)throw Error('compressed asset unavailable');
    const length=Number(r.headers.get('content-length'))||1820000,parts=[];let n=0;
    if(r.body&&r.body.getReader){const reader=r.body.getReader();while(true){const part=await reader.read();if(part.done)break;parts.push(part.value);n+=part.value.length;report('download',Math.min(99,Math.round(n/length*100)))}}
    else parts.push(new Uint8Array(await r.arrayBuffer()));
    const packed=new Blob(parts),prefix=new Uint8Array(await packed.slice(0,2).arrayBuffer());
    const plain=prefix[0]===0x1f&&prefix[1]===0x8b?await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():await packed.arrayBuffer();
    if(!WebAssembly.validate(plain))throw Error('invalid wasm');
    return {name,url:URL.createObjectURL(new Blob([plain],{type:'application/wasm'}))};
  }catch(e){return null}finally{clearTimeout(clock)}
}
async function init(){
  if(hands)return;if(boot)return boot;
  boot=(async()=>{
    report('download');const compact=await compactWasm();let h;
    async function load(compressed){h=new Hands({locateFile:f=>compressed&&f===compressed.name?compressed.url:'hands/'+f});h.setOptions({maxNumHands:1,modelComplexity:0,minDetectionConfidence:.55,minTrackingConfidence:.5});h.onResults(r=>running&&process(r.multiHandLandmarks));await timeout(h.initialize(),90000,'ModelTimeout');return h}
    try{
      report('initialize');
      try{hands=await load(compact)}catch(e){if(!compact||e.name==='ModelTimeout')throw e;try{await h.close()}catch{};hands=await load(null)}
      report('ready',100)
    }finally{if(compact)URL.revokeObjectURL(compact.url)}
  })();
  try{await boot}catch(e){boot=null;report('error');throw e}
}
function release(){stream?.getTracks().forEach(t=>t.stop());stream=null;if(video)video.srcObject=null}
async function camera(){
  release();const v={width:{ideal:640},height:{ideal:480}};
  const token=session;
  async function request(constraints){
    let late=false;
    const promise=navigator.mediaDevices.getUserMedia(constraints).then(s=>{if(late||token!==session){s.getTracks().forEach(t=>t.stop());throw Object.assign(new Error('Cancelled'),{name:'AbortError'})}return s});
    try{return await timeout(promise,15000,'CameraTimeout')}catch(e){late=true;throw e}
  }
  try{stream=await request({audio:false,video:{...v,facingMode:{ideal:facing}}})}
  catch(e){if(!['OverconstrainedError','NotFoundError','TypeError'].includes(e.name))throw e;stream=await request({audio:false,video:true})}
  const k=stream.getVideoTracks()[0],m=k.getSettings().facingMode;mirrored=m?m==='user':!/back|rear|environment|后/i.test(k.label);
  video.classList.toggle('mirror',mirrored);video.srcObject=stream;await timeout(video.play(),10000,'VideoTimeout');
}
async function loop(){
  while(running){
    if(video.readyState>=2&&video.videoWidth&&!document.hidden){busy=true;try{await hands.send({image:video})}catch(e){running=false;cb.fail?.(e)}busy=false}
    await new Promise(r=>requestAnimationFrame(r));
  }
}
return{
  on:o=>Object.assign(cb,o),init,process,get status(){return {...modelStatus}},
  supported:()=>isSecureContext&&!!navigator.mediaDevices?.getUserMedia,
  async start(v,onStatus){const token=++session;video=v;onStatus?.('camera');await camera();if(token!==session)throw Object.assign(new Error('Cancelled'),{name:'AbortError'});onStatus?.('model');try{await init()}catch(e){if(token===session)release();throw e}if(token!==session)throw Object.assign(new Error('Cancelled'),{name:'AbortError'});reset();running=true;loop()},
  stop(){session++;running=false;release()},
  async flip(){running=false;while(busy)await new Promise(r=>setTimeout(r,20));const old=facing;facing=facing==='user'?'environment':'user';try{await camera()}catch(e){facing=old;await camera()}reset();running=true;loop()}
};
})();
