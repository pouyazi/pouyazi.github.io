(() => {
'use strict';
const button=document.querySelector('#sound-toggle');
if(!button)return;
const Audio=window.AudioContext||window.webkitAudioContext;
if(!Audio){button.hidden=true;return}
const palette={
 home:{offset:0,high:0,low:0,volume:.50},
 commercial:{offset:9,high:1.2,low:-.5,volume:.48},
 personal:{offset:18,high:-1.7,low:.8,volume:.49},
 about:{offset:27,high:-2.2,low:1.1,volume:.46},
 contact:{offset:4.5,high:.7,low:-.7,volume:.47}
};
let theme='home',enabled=false,loading=false,ctx=null,source=null,clickBuffer=null,
    musicGain=null,clickGain=null,low=null,high=null,loadData=null,prepare=null,suspendTimer=0,attempt=0,failed=false,clickPrepare=null;
function updateButton(){
 button.setAttribute('aria-pressed',String(enabled));
 const label=loading?'Loading sound. Click to cancel':enabled?'Mute sound':failed?'Sound unavailable. Click to retry':'Enable sound';
 button.setAttribute('aria-label',label);button.title=label;
 button.classList.toggle('is-loading',loading);
}
// Use original binary audio rather than downloading a large base64 script.
function audioBytes(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 return fetch(url,{signal:controller.signal,cache:'default'}).then(r=>{
  if(!r.ok)throw Error('Audio download failed');
  return r.arrayBuffer();
 }).finally(()=>clearTimeout(timer));
}
function data(){
 if(!loadData)loadData=audioBytes('assets/audio/ambient-loop.mp3').catch(e=>{loadData=null;throw e;});
 return loadData;
}
// Warm only on explicit pointer intent, never compete with the initial gallery.
let warmTimer=0;
button.addEventListener('pointerenter',()=>{
 if(navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)||navigator.onLine===false)return;
 warmTimer=setTimeout(()=>data().catch(()=>{}),250);
});
button.addEventListener('pointerleave',()=>clearTimeout(warmTimer));
function playingVideo(){return [...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended)}
function ramp(param,value,seconds=.35){
 const t=ctx.currentTime;
 if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
 else{const old=param.value;param.cancelScheduledValues(t);param.setValueAtTime(old,t)}
 param.linearRampToValueAtTime(value,t+seconds);
}
function mix(duration=.6){
 if(!musicGain)return;
 const p=palette[theme]||palette.home,silent=!enabled||document.hidden||playingVideo();
 ramp(musicGain.gain,silent?0:p.volume,duration);
 ramp(clickGain.gain,silent?0:.65,.1);
 ramp(high.gain,p.high,1.35);ramp(low.gain,p.low,1.35);
}
async function start(){
 if(!ctx){
  ctx=new Audio();
  musicGain=ctx.createGain();musicGain.gain.value=0;
  clickGain=ctx.createGain();clickGain.gain.value=0;
  low=ctx.createBiquadFilter();low.type='lowshelf';low.frequency.value=250;
  high=ctx.createBiquadFilter();high.type='highshelf';high.frequency.value=1100;
  low.connect(high);high.connect(musicGain);musicGain.connect(ctx.destination);clickGain.connect(ctx.destination);
 }
 // Call resume within the user gesture, before asynchronous asset loading.
 const resume=ctx.resume();
 if(!clickPrepare)clickPrepare=audioBytes('assets/audio/ambient-click.wav').then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{clickBuffer=buffer;}).catch(()=>{clickPrepare=null;});
 if(!prepare)prepare=data().then(bytes=>ctx.decodeAudioData(bytes.slice(0))).catch(e=>{prepare=null;loadData=null;throw e;});
 const [,buffer]=await Promise.all([resume,prepare]);
 if(!enabled)return;
 if(!source){
  source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
  source.loopStart=0;source.loopEnd=Math.min(36,buffer.duration);
  source.connect(low);source.start(0,(palette[theme]||palette.home).offset%source.loopEnd);
 }
 mix(.8);
}
async function toggle(){
 const current=++attempt;
 if(enabled){
  enabled=false;loading=false;clearTimeout(suspendTimer);mix(.25);updateButton();
  suspendTimer=setTimeout(()=>{if(!enabled&&ctx?.state==='running')ctx.suspend().catch(()=>{})},320);
  return;
 }
 enabled=true;failed=false;loading=!source;clearTimeout(suspendTimer);updateButton();
 try{await start();if(current===attempt){loading=false;updateButton();}}
 catch(err){if(current!==attempt)return;enabled=false;failed=true;loading=false;mix(.12);updateButton();console.warn('Sound unavailable:',err)}
}
function click(){
 if(!enabled||!clickBuffer||!ctx||ctx.state!=='running'||document.hidden||playingVideo())return;
 const tap=ctx.createBufferSource();tap.buffer=clickBuffer;tap.connect(clickGain);tap.start();
}
button.addEventListener('click',toggle);
document.addEventListener('click',e=>{
 const control=e.target.closest?.('a[href],button');
 if(!control||control===button||control.disabled||e.button!==0)return;
 click();
},true);
window.addEventListener('portfolio:navigate',e=>{
 theme=palette[e.detail.theme]?e.detail.theme:(palette[e.detail.route]?e.detail.route:'home');
 mix(1.2);
});
window.addEventListener('portfolio:video-play',()=>mix(.22));
window.addEventListener('portfolio:video-pause',()=>setTimeout(()=>mix(.75),80));
document.addEventListener('visibilitychange',()=>mix(document.hidden ? .2 : .8));
window.addEventListener('pagehide',()=>{if(musicGain)musicGain.gain.value=0;if(clickGain)clickGain.gain.value=0});
window.addEventListener('pageshow',()=>mix(.8));
updateButton();
})();
