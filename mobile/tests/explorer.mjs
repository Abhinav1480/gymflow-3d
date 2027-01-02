import { strict as assert } from 'node:assert';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { explorerPage } from '../src/trainer/explorer.ts';
import { explorerNames } from '../src/trainer/regions.ts';
import { exercises } from '../src/exerciseCatalog.ts';
import { matchesMuscle } from '../src/catalogDetails.ts';
import { hasTrainerAnimation } from '../src/trainer/routines.ts';

assert.equal(explorerNames.length,16);
for (const group of explorerNames) {
 const list=exercises.filter(e=>matchesMuscle(e,group)&&hasTrainerAnimation(e.id));
 assert.ok(list.length,group+' has no demonstration');
 console.log(group,list.length);
}
const test=String.raw`
 const verify=(ok,label)=>{if(!ok)throw Error(label)};
 const events=[];
 window.ReactNativeWebView={postMessage:v=>events.push(JSON.parse(v))};
 const names=Object.keys(explorerGroups);
 verify(selected==='Chest','default selection');
 verify(atlasRanges.reduce((sum,r)=>sum+r[1],0)===indices.length,'mesh ranges');
 for(const name of names){
  const pair=athlete.meshes.filter(m=>m.extras?.group===name);
  verify(pair.length===2&&pair[0].name.endsWith('.L')&&pair[1].name.endsWith('.R'),name+' pair');
 }
 cancelAnimationFrame(frame);frame=0;build(0);
 command('camera','side');verify(transition&&yaw===pi/2,'transition');
 command('suspend',true);verify(frame===0,'suspended renderer');
 command('suspend',false);verify(frame!==0,'resumed renderer');
 command('reduced',true);
 const seen=new Set();
 const hasLime=data=>{
   for(let k=0;k<data.length;k+=4)if(data[k+1]>70&&data[k+1]>data[k+2]*1.6&&data[k+1]>data[k]*1.1)return true;
   return false;
 };
 canvas.setPointerCapture=()=>{};
 const point=(x,y,pointerId=1)=>({clientX:x,clientY:y,pointerId});
 for(const button of buttons){
   button.click();
   verify(!transition&&button.getAttribute('aria-pressed')==='true','camera selection');
   draw(true);
   const rect=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height;
   const pixels=new Uint8Array(w*h*4);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   for(const name of names){
    if(seen.has(name))continue;
    const hits=[];
    for(let i=0;i<w*h;i++)if(explorerGroups[name].includes(groups[pixels[i*4]-1]))hits.push(i);
    if(hits.length<10)continue;
    const index=hits[Math.floor(hits.length/2)];
    const p=point(rect.left+((index%w)+.5)*rect.width/w,rect.bottom-(Math.floor(index/w)+.5)*rect.height/h);
    canvas.onpointerdown(p);canvas.onpointerup(p);
    verify(selected===name&&byId('label').textContent===name,name+' touch');
    draw();
    const mini=byId('mini');
    verify(hasLime(mini.getContext('2d').getImageData(0,0,mini.width,mini.height).data),name+' thumbnail');
    document.querySelector('.cta').click();
    verify(events.at(-1).type==='exercises'&&events.at(-1).value===name,name+' CTA');
    verify(zoom>1,name+' close-up');
    button.click(); // Restore the view used to sample this set of picking coordinates.
    seen.add(name);
   }
 }
 verify(seen.size===16,'missing '+names.filter(n=>!seen.has(n)));
 const count=events.length,old=yaw;
 canvas.onpointerdown(point(120,160));canvas.onpointermove(point(200,160));canvas.onpointerup(point(120,160));
 verify(events.length===count&&yaw!==old,'drag');
 canvas.onpointerdown(point(80,200));canvas.onpointerdown(point(140,200,2));
 canvas.onpointermove(point(300,200,2));canvas.onpointerup(point(300,200,2));canvas.onpointerup(point(80,200));
 verify(events.length===count&&zoom>1&&zoom<=3.4,'pinch');
 verify(!gl.getError(),'WebGL error');
 document.documentElement.dataset.explorer='passed';
`;
const html=explorerPage({id:'map',explorer:true,primary:'',secondary:''})
 .replace('}catch(e){if(window.ReactNativeWebView)',test+'}catch(e){document.documentElement.dataset.error=String(e);if(window.ReactNativeWebView)');
const temp=mkdtempSync(join(tmpdir(),'forge-explorer-')),file=join(temp,'test.html');
writeFileSync(file,html);
const run=spawnSync(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=510,680','--user-data-dir='+join(temp,'profile'),'--dump-dom',pathToFileURL(file).href],
 {timeout:150000,windowsHide:true,encoding:'utf8',maxBuffer:12000000});
assert.match(run.stdout?.match(/<html[^>]*>/)?.[0]||String(run.error||run.stderr).slice(-350),/data-explorer="passed"/);
console.log('All 16 bilateral groups, camera, gesture, thumbnail and exercise actions passed.');
