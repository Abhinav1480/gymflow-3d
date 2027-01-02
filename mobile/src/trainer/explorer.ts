import { inter } from './inter.ts';
import { stage } from './stage.ts';
import { controls } from './controls.ts';

const cameraIcon = `<svg viewBox="0 0 64 41" aria-hidden="true">
<path fill="currentColor" fill-rule="evenodd" d="M20 7q0-3 3-3h4l2-3h7l2 3h3q3 0 3 3v12q0 3-3 3H23q-3 0-3-3z M32 7a6.1 6.1 0 1 0 .01 0 M32 10a3.1 3.1 0 1 0 .01 0"/>
<path stroke="currentColor" stroke-width="1.9" fill="none" d="M15 16C-5 21-2 33 31 33M49 16C70 21 63 31 40 33"/>
<path fill="currentColor" d="M29 28l6 5-6 5z"/></svg>`;

export function explorerPage(cfg: object, labels: Record<string,string> = {}) {
 const options = JSON.stringify({...cfg, labels}).replace(/</g, '\\u003c');
 return `<!doctype html><html><head><meta charset="utf-8"/>
 <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
 <style>
 @font-face{font-family:Inter;src:url(data:font/woff;base64,${inter}) format('woff');font-weight:600}
 *{margin:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 :root{color-scheme:dark;--lime:#C1FA52;--panel:min(100vw,66.667vh,700px)}
 body{height:100vh;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:clamp(39px,5.1vh,70px) minmax(0,1fr) clamp(61px,8.6vh,112px) auto;
 background:#0b0d12;color:#f6f6f8;font:600 16px Inter,system-ui,sans-serif;overflow:hidden;user-select:none}
 button{cursor:pointer;font:inherit;color:inherit;background:none;border:0;padding:0;min-height:44px;touch-action:manipulation}
 button:active{opacity:.63}button:focus-visible{outline:2px solid var(--lime);outline-offset:-2px}
 header,header h1,nav,nav button,.card,.name,.cta{display:flex;align-items:center;justify-content:center}
 header{position:relative}
 h1{font-size:clamp(18px,calc(var(--panel)*.049),34px);letter-spacing:-.02em;gap:.24em}
 h1 svg{width:1.42em;fill:var(--lime)}
 #expand{position:absolute;right:2%;width:44px;color:#a4a7b2}
 #expand svg{height:16px;width:16px}
 #figure{background:radial-gradient(ellipse 48% 53% at 50% 49%,#151922,#0b0d12);width:100%;height:100%;touch-action:none;display:block;min-width:0;min-height:0}
 nav{gap:calc(var(--panel)*.05);align-items:flex-start;padding-top:.42vh}
 nav button{flex-direction:column;width:max(66px,calc(var(--panel)*.116));gap:6px;color:#d1d2d7;font-size:clamp(12px,calc(var(--panel)*.023),18px)}
 nav svg{width:clamp(30px,calc(var(--panel)*.065),56px)}
 nav button[aria-pressed=true]{color:var(--lime)}
 .card{align-self:end;justify-self:center;margin-bottom:max(9px,2vh);width:min(93%,660px);min-height:clamp(62px,9.3vh,102px);
 padding:8px 3.1%;border-radius:clamp(22px,4.6vw,35px);background:linear-gradient(160deg,#181b23,#0d0f15);border:1px solid #41454f;gap:2%;box-shadow:0 7px 16px #0005}
 .name{flex:1;min-width:0;justify-content:flex-start;font-size:clamp(15px,calc(var(--panel)*.043),29px);text-align:left;letter-spacing:-.04em}
 #mini{width:26%;max-width:90px;aspect-ratio:1.35;object-fit:contain}
 #label{margin-left:5%;border-left:1px solid #696d77;padding:4px 0 4px 7%;overflow-wrap:anywhere;line-height:1.12}
 .cta{background:var(--lime);color:#101308;font-size:clamp(12px,calc(var(--panel)*.029),21px);letter-spacing:-.035em;gap:.4em;min-width:41%;padding:0 .64em;border-radius:100px;min-height:clamp(42px,5vh,64px);max-width:50%}
 @media(min-width:900px) and (orientation:portrait){.card{padding-inline:26px}}
 .cta svg{width:.6em;flex-shrink:0}
 @media(min-width:430px){nav{gap:calc(var(--panel)*.034)}}
 @media(max-width:365px){.card{width:96%;padding:6px 8px}.cta{padding:0 .6em}.name{font-size:15px}#label{margin-left:4%;padding-left:4%}}
 @media(orientation:landscape){body{grid-template-columns:minmax(0,1fr) min(42%,395px);grid-template-rows:1fr auto 1fr;padding-right:1.6vw}
 #figure{grid-row:1/4;grid-column:1}header,nav,.card{grid-column:2}header{align-self:end;min-height:50px}
 h1{font-size:clamp(16px,2.6vw,23px)}#expand{position:fixed;top:0;left:0}nav{margin:3vh 0 5vh}
 .card{align-self:start;flex-wrap:wrap;gap:4px;padding:6px 10px 9px}.cta,.name{width:100%;flex:auto;max-width:100%;justify-content:center}#mini{width:55px}}
 </style></head><body>
 <header><h1><svg viewBox="0 0 70 36" aria-hidden="true"><path d="M1 34C14 17 20 3 34 3c9 0 12 7 18 12-9 12-13-3-22-2C21 14 11 27 1 34M22 21C32 10 35 26 45 23 54 21 61 11 69 6 61 21 55 34 43 34 34 34 29 24 22 21"/></svg><span id="title">Muscle explorer</span></h1>
 <button id="expand" aria-label="Fullscreen"><svg fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></header>
 <canvas id="figure" aria-label="3D anatomy. Drag to turn, pinch to zoom or use the muscle index." tabindex="0"></canvas>
 <nav aria-label="Camera">${['Front','Side','Back'].map((label,i)=>`<button aria-pressed="${i===0}">${cameraIcon}<span>${label}</span></button>`).join('')}</nav>
 <div class="card"><button class="name" aria-label="Muscle index"><canvas id="mini" width="216" height="160" aria-hidden="true"></canvas><span id="label" aria-live="polite">Chest</span></button>
 <button class="cta"><span>Explore exercises</span><svg viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 1l7 7-7 7"/></svg></button></div>
 <script>try{const cfg=${options};
 ${stage}
 ${controls}
 ${interfaceScript}
 }catch(e){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',value:'The anatomy viewer could not start.'}));else document.body.textContent=e.stack}</script></body></html>`;
}

const interfaceScript=String.raw`
const byId=id=>document.getElementById(id);
const views=['front','side','rear'],buttons=[...document.querySelectorAll('nav button')];
const translateLabel=key=>cfg.labels[key]||key;
for(const node of document.querySelectorAll('span'))node.textContent=translateLabel(node.textContent);
function indicate(value){buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(views[i]===value)))}
buttons.forEach((button,i)=>button.onclick=()=>{command('camera',views[i]);message('angle',views[i])});
byId('expand').onclick=()=>message('expand',true);
document.querySelector('.name').onclick=()=>message('index',true);
document.querySelector('.cta').onclick=()=>message('exercises',selected);
// Render the same rig into a small viewport only on selection changes.
// Copy it before the normal pass clears the framebuffer.
let previewKey='';
function updatePreview(width,height){
 const key=selected+anatomy;
 if(!rigPose||key===previewKey||width<2||height<2)return;
 const mini=byId('mini'),w=Math.min(width,mini.width),h=Math.min(height,mini.height);
 const rear=['Traps','Lower back','Glutes','Lats','Hamstrings','Triceps','Calves'].includes(selected);
 const z=rear?-1:1;
 const [cx,cy,half]=({
  Forearms:[.31,.97,.21],Biceps:[.25,1.18,.136],Triceps:[.25,1.18,.136],
  Glutes:[0,.865,.167],Quadriceps:[0,.677,.178],Adductors:[0,.69,.16],Traps:[0,1.31,.21],Lats:[0,1.17,.225],
  Hamstrings:[0,.677,.178],Calves:[0,.314,.185],Neck:[0,1.39,.116],
  Abs:[0,1.123,.2],Obliques:[0,1.123,.2],'Lower back':[0,1.06,.2]
 })[selected]||[0,1.274,.169];
 const k=1/half;
 gl.viewport(0,0,w,h);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);
 gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 const previousGlow=glow;glow=1;
 drawSkin([z*k*h/w,0,0,0,0,k,0,0,0,0,-z,0,-z*cx*k*h/w,-cy*k,0,1],[cx,cy,z*4],false,rear?pi:0);
 glow=previousGlow;
 const ctx=mini.getContext('2d');
 ctx.drawImage(canvas,0,height-h,w,h,0,0,mini.width,mini.height);
 const result=ctx.getImageData(0,0,mini.width,mini.height),data=result.data;
 for(let i=0;i<data.length;i+=4)if(!(data[i]|data[i+1]|data[i+2]))data[i+3]=0;
 ctx.putImageData(result,0,0);gl.disable(gl.SCISSOR_TEST);
 previewKey=key;
}
const runCommand=window.command;
window.command=(key,value)=>{
 runCommand(key,value);
 if(key==='select'&&explorerGroups[value]){
  const label=byId('label');
  if(!reducedMotion&&label.textContent!==translateLabel(value)){
    const card=document.querySelector('.card');
    card.getAnimations?.().forEach(a=>a.cancel());
    card.animate?.([{transform:'translateY(16px)',opacity:.6},{transform:'translateY(0)',opacity:1}],{duration:260,easing:'ease-out'});
  }
  label.textContent=translateLabel(value);
  label.style.fontSize=label.textContent.length>8?'.8em':'';
  document.querySelector('.name').setAttribute('aria-label',label.textContent+', muscle index');
 }
 if(key==='camera')indicate(value==='reset'?'front':value);
 if(key==='full') {
  byId('expand').setAttribute('aria-label',value?'Exit fullscreen':'Fullscreen');
  byId('expand').querySelector('path').setAttribute('d',value?'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
 }
};
canvas.addEventListener('pointermove',()=>{if(pointers.size&&moved)indicate('')});
canvas.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();spin=0;transition=null;yaw+=e.key==='ArrowLeft'?-.16:.16;indicate('');wake();
 }else if(e.key==='+'||e.key==='-'){zoom=clamp(zoom*(e.key==='+'?1.2:.83),1,3.4);wake()}
 else if(e.key==='Home')buttons[0].click();
 else if(e.key==='Enter')message('index',true);
};
window.command('select','Chest');
`;
