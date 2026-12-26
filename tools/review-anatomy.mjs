// Render the actual offline scene with the same poses and camera as the app.
import {stage} from '../mobile/src/trainer/stage.ts';
import {controls} from '../mobile/src/trainer/controls.ts';
import {mkdtempSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const temp=mkdtempSync(join(tmpdir(),'gymflow-angles-'));
const folder=resolve('docs/anatomy-qa');
mkdirSync(folder,{recursive:true});
const name=process.argv[2]||'angles',poses=process.argv[3]==='poses',detail=process.argv[3]==='detail';
const width=detail?720:poses?610:610,height=detail?860:poses?650:1040;
const page=join(temp,'scene.html'),output=join(folder,name+'.png');
writeFileSync(page,`<!doctype html><style>*{margin:0}canvas{display:block;width:${width}px;height:${height}px}</style><body><canvas></canvas><script>
try{
const cfg={id:'map',explorer:true,primary:'',secondary:''};
${stage}${controls}
cancelAnimationFrame(frame);quality=1;
const sheet=document.createElement('canvas');sheet.width=${width*4};sheet.height=${height};
for(let i=0;i<4;i++){
 if(${poses}){id=i<2?'squat':'dumbbell-curl';exploring=false;primary=i<2?'Quadriceps':'Biceps';secondary=i<2?'Glutes':'Forearms';reset();build(i%2)}
 else{reset();if(i)yaw=[0,0,Math.PI/2,Math.PI][i];selected=i===3?'Trapezius':'Chest';build(0)}
 if(${detail}){zoom=2.15;target=[0,1.37,0]}
 draw();sheet.getContext('2d').drawImage(canvas,i*${width},0);
 if(gl.getError())throw Error("WebGL failed")
}
canvas.remove();sheet.style.cssText="width:auto;height:auto";document.body.append(sheet)
}catch(err){document.body.textContent=err.stack}
</script>`);
execFileSync(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--force-device-scale-factor=1','--window-size='+width*4+','+height,'--user-data-dir='+join(temp,'profile'),'--screenshot='+output,'--virtual-time-budget=300',pathToFileURL(page).href],{timeout:60000,stdio:'ignore'});
if(!existsSync(output))throw Error('Missing render');
