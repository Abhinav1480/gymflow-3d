import assert from 'node:assert/strict';
import {writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {routines} from '../src/trainer/routines.ts';
import {stage} from '../src/trainer/stage.ts';
import {controls} from '../src/trainer/controls.ts';

const clips=process.env.TRAINER_TEST_MODE==='atlas'?[]:routines;
const browser=process.env.CHROME_PATH;
assert(browser,'Set CHROME_PATH to a Chromium executable for this offline WebGL test.');
const dir=mkdtempSync(join(tmpdir(),'gymflow-webgl-'));
const html=join(dir,'stage.html');
const checks=`
  const results=[];
  canvas.style.width='196px';canvas.style.height='224px';
  if(athlete.extras.skinComponents!==1||athlete.skins[0].joints.length!==25)throw Error('Invalid skin hierarchy');
  for(const name of ids){
    id=name;reset();
    let previousMatrices, changed=false;
    for(const cycle of [0,.125,.25,.5,.75]){
      const ramp=1-Math.abs(2*cycle-1);build(ramp*ramp*(3-2*ramp),cycle);
      if(items.some(item=>item[1].some(x=>!Number.isFinite(x))))throw Error(name+' invalid rig transform');
      if(skinMatrices.some(m=>m.some(v=>!Number.isFinite(v))))throw Error(name+' invalid skin palette');
      const matrices=JSON.stringify([skinMatrices,items.map(i=>i[1])]);
      if(previousMatrices&&matrices!==previousMatrices)changed=true;
      previousMatrices=matrices;
      draw(true);
      const pixels=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let visible=0;
      for(let i=0;i<pixels.length;i+=4)if(pixels[i]>0)visible++;
      if(visible<35)throw Error(name+' model missing from pick buffer');
    }
    if(!changed&&!['map','dead-hang'].includes(name))throw Error(name+' has no moving joints');
    results.push(name);
  }
  // Bottom of an oriented ellipsoid is its centre minus its support radius along Y.
  const bottom=m=>m[13]-Math.hypot(m[1],m[5],m[9]);
  id='calf-raise';
  for(const t of [0,.2,.5,.8,1]){
    build(t);
    const y=Math.min(...soleSamples.map(([height,depth])=>pt(rigPose.limbs[0].foot,[0,height,depth])[1]));
    if(Math.abs(y)>.001)throw Error('Calf raise lost toe contact '+y);
  }
  id='kettlebell-deadlift';build(1);
  const bell=items.find(([geometry,matrix,color])=>geometry===ball&&color===rubber);
  if(!bell||Math.abs(bottom(bell[1]))>.012)throw Error('Kettlebell bottom position is off the floor');
  const selectable=new Set();
  id='map';build(0);
  for(const view of ['front','side','rear']){
    command('camera',view);draw(true);const pixels=new Uint8Array(canvas.width*canvas.height*4);
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>0&&pixels[i]<=groups.length)selectable.add(groups[pixels[i]-1]);
  }
  const missing=groups.filter(g=>!selectable.has(g));
  if(missing.length)throw Error('Unselectable muscles '+missing.join(', '));
  // Check the actual colour pass, including selection, aspect fitting and the
  // stable camera after a reduced-motion switch. No screenshots are sampled.
  exploring=true;primary=secondary="";primaryRegions=[];secondaryRegions=[];
  command('reduced',true);command('select','Chest');
  for(const angle of ['front','side','rear']){
    command('camera',angle);build(0);draw();
    const p=new Uint8Array(canvas.width*canvas.height*4);
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);
    let lit=0,lime=0,top=canvas.height,bottom=0;
    for(let i=0;i<p.length;i+=4){
      if(p[i+1]>85){
        const y=Math.floor(i/(canvas.width*4));
        top=Math.min(top,y);bottom=Math.max(bottom,y);lit++;
        if(p[i+1]>p[i+2]*1.7&&p[i+1]>p[i]*1.12)lime++;
      }
    }
    if(lit<300||bottom-top<canvas.height*.76||bottom===canvas.height-1||top===0)throw Error(angle+' framing '+[top,bottom,lit]);
    if(angle==='front'&&lime<60||angle==='rear'&&lime>5)throw Error(angle+' unexpected chest highlight '+lime);
    if(transition||gl.getError()!==0)throw Error('camera or colour error '+angle);
  }
  command('camera','front');command('overlay',false);draw();
  const plain=new Uint8Array(canvas.width*canvas.height*4);
  gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,plain);
  for(let i=0;i<plain.length;i+=4)if(plain[i+1]>85&&plain[i+1]>plain[i+2]*1.7)throw Error('Overlay still visible');
  exploring=false;command('overlay',true);command('reduced',false);selected='';
  id='map';build(0);const neutral=rigPose;
  const opening=neutral.limbs.map(l=>({...l,fingerCurl:0,fingerSpread:0}));
  const closing=neutral.limbs.map(l=>({...l,fingerCurl:1,fingerSpread:.7}));
  applyPose({...neutral,limbs:opening});const fingers=skinMatrices.slice(19).flat();
  applyPose({...neutral,limbs:closing});if(!skinMatrices.slice(19).flat().some((v,i)=>Math.abs(v-fingers[i])>.01))throw Error('Finger controls are static');
  id='squat';phase=.26;build(.5);draw();const glError=gl.getError();
  if(glError!==0)throw Error('WebGL error '+glError);
  command('camera','rear');command('speed',.5);command('loop',false);command('seek',.5);
  if(yaw!==Math.PI||speed!==.5||loop||playing||phase!==.5)throw Error('control state');
  command('camera','reset');command('replay');if(!playing||phase!==0)throw Error('replay');
  if(location.hash==='#capture'){playing=false;phase=.29;anatomy=true;id='dumbbell-curl';primary='Biceps';secondary='Forearms';dirty=true}
  document.documentElement.dataset.testResult='passed '+results.length+' stages';
`;
writeFileSync(html,'<html><meta charset=utf-8><style>*{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas><script>try{const cfg={id:"squat",primary:"Quadriceps",secondary:"Glutes",explorer:false}; const ids='+JSON.stringify([...clips.map(r=>r[0]),'map'])+';'+stage+controls+checks+'}catch(e){document.documentElement.dataset.error=String(e)}</script></html>');
const args=['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=320,360','--user-data-dir='+join(dir,'profile'),'--dump-dom',pathToFileURL(html).href];
const result=spawnSync(browser,args,{encoding:'utf8',timeout:440000,maxBuffer:12000000});
const mark=result.stdout?.match(/<html[^>]*>/)?.[0];
assert.match(mark||String(result.error||result.stderr),new RegExp('data-test-result="passed '+(clips.length+1)+' stages"'));
console.log('Passed '+clips.length+' demonstrations and the muscle map at five phases, 25-joint GPU skinning, 18 pick regions, fingers, outsole contact and camera/playback controls.');
if(process.env.TRAINER_SCREENSHOT){args.splice(-2,2,'--screenshot='+process.env.TRAINER_SCREENSHOT,'--virtual-time-budget=320',pathToFileURL(html).href+'#capture');spawnSync(browser,args,{timeout:440000});}
