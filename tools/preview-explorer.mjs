// Build a portable review page. Reuse the production WebView, replacing only
// the RN message bridge and sheets when there is no native host.
import {readFileSync,writeFileSync} from 'node:fs';
import {explorerPage} from '../mobile/src/trainer/explorer.ts';
import {explorerNames} from '../mobile/src/trainer/regions.ts';
import {matchesMuscle} from '../mobile/src/catalogDetails.ts';
import {exercises} from '../mobile/src/exerciseCatalog.ts';
import {routines} from '../mobile/src/trainer/routines.ts';

const exerciseById=new Map(exercises.map(e=>[e.id,e]));
const rows=routines.map(([id,name,primary,secondary])=>{
 const e=exerciseById.get(id);
 return {id,name,primary,secondary,cue:e.cue,groups:explorerNames.filter(g=>matchesMuscle(e,g))};
});
const viewer=explorerPage({id:'map',primary:'',secondary:'',explorer:true});
const bridge=`
<style>
 dialog{margin:auto;color:#fff;background:#141720;border:1px solid #393e48;border-radius:22px;padding:16px;width:min(450px,94vw);max-height:79vh;overflow:auto}
 dialog::backdrop{background:#060810bc}
 dialog button{border-radius:13px;display:block;width:100%;margin:6px 0;padding:12px 14px;background:#222631;text-align:left}
 dialog button:hover{background:#363d4c}
 dialog h2{font-size:20px}
 dialog .dismiss{background:var(--lime);color:#0b0d12;text-align:center;position:sticky;bottom:0}
 #demo{position:fixed;bottom:1.6vh;left:50%;transform:translateX(-50%);width:min(550px,95%);background:#171a22;border:1px solid #40434b;padding:12px;border-radius:18px;text-align:center;line-height:1.4;font-size:14px}
 #demo button{padding:0 15px;border-radius:30px;background:var(--lime);color:#08090a;margin:8px 3px 0}
 body.moving #figure{grid-area:1/1/-1/-1;height:calc(100vh - 150px)}
 body.moving :is(header,nav,.card){display:none}
</style>
<dialog><h2></h2><section></section><button class="dismiss">Close</button></dialog>
<div id="demo" hidden><strong></strong><p></p><button id="return">Muscle explorer</button><button id="play">Pause</button></div>
<script>
const dialog=document.querySelector('dialog'),section=document.querySelector('section'),demo=document.getElementById('demo');
const catalog=${JSON.stringify(rows).replace(/</g,'\\u003c')},names=${JSON.stringify(explorerNames)};
let muscle='Chest',running=false;
document.querySelector('.dismiss').onclick=()=>dialog.close();
function setPlaying(state){
 running=state;command('play',state);
 document.getElementById('play').textContent=state?'Pause':'Play';
}
function list(title,items,choose){
 dialog.querySelector('h2').textContent=title;section.replaceChildren();
 for(const item of items){
  const b=document.createElement('button');b.textContent=item.name||item;
  b.onclick=()=>{dialog.close();choose(item)};section.appendChild(b);
 }
 dialog.showModal();dialog.scrollTop=0;
}
function selectGroup(name){
 muscle=name;command('select',name);
 command('camera',['Traps','Lats','Triceps','Lower back','Glutes','Calves','Hamstrings'].includes(name)?'rear':'front');
}
document.getElementById('play').onclick=()=>setPlaying(!running);
document.getElementById('return').onclick=()=>{
 document.body.classList.remove('moving');demo.hidden=true;
 command('scene',{id:'map',explorer:true,primary:'',secondary:''});selectGroup(muscle);
};
window.ReactNativeWebView={postMessage(raw){
 const {type,value}=JSON.parse(raw);
 if(type==='error')document.body.textContent=value;
 if(type==='ready')setTimeout(()=>command('reduced',matchMedia('(prefers-reduced-motion: reduce)').matches),0);
 if(type==='muscle')muscle=value;
 if(type==='expand')parent.postMessage('resize-forge','*');
 if(type==='index')list('Muscle index',names,selectGroup);
 if(type==='exercises'){
  muscle=value;
  list(value,catalog.filter(e=>e.groups.includes(value)),e=>{
   demo.hidden=false;document.body.classList.add('moving');
   demo.querySelector('strong').textContent=e.name;demo.querySelector('p').textContent=e.cue;
   command('scene',{...e,explorer:false});setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  });
 }
}};
</script>`;
const content=viewer.replace('<body>','<body>'+bridge);
const license=readFileSync('mobile/assets/Inter-OFL.txt','utf8');
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Forge · Muscle explorer</title>
<style>*{margin:0;border:0}body{background:#06070a;display:grid;place-items:center;height:100dvh}iframe{background:#0b0d12;width:min(100%,66.67dvh);height:100dvh}iframe.wide{width:100vw}@media(max-width:740px){iframe{width:100vw}}</style>
<iframe allow="fullscreen" title="Forge muscle explorer"></iframe>
<script>const frame=document.querySelector('iframe');onmessage=e=>{if(e.source===frame.contentWindow&&e.data==='resize-forge')frame.classList.toggle('wide')};
frame.srcdoc=${JSON.stringify(content).replace(/</g,'\\u003c')};</script>
<!-- ${license} --></html>`;
writeFileSync('docs/Forge-explorer.html',page);
