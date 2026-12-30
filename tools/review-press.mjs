import {stage} from '../mobile/src/trainer/stage.ts';
import {controls} from '../mobile/src/trainer/controls.ts';
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const temp=mkdtempSync(join(tmpdir(),'forge-press-'));
const folder=resolve('docs/explorer-qa');
mkdirSync(folder,{recursive:true});
const mode=process.argv[2]||'hands';
const wide=mode==='press',rear=mode==='knuckles';
const cols=wide?1:2,width=wide?760:566,height=wide?420:390;
const page=join(temp,'scene.html'),output=join(folder,mode+'.png');
writeFileSync(page,`<!doctype html><style>*{margin:0}canvas{display:block;width:${width}px;height:${height}px}</style><body><canvas></canvas><script>
try{
const cfg={id:'dumbbell-chest-press',explorer:false,primary:'Chest',secondary:'Triceps'};
${stage}${controls}
cancelAnimationFrame(frame);frame=0;quality=1;playing=false;command('reduced',true);
const sheet=document.createElement('canvas');sheet.width=${width*cols};sheet.height=${height*3};
const ctx=sheet.getContext('2d');
function verify(test,info){if(!test)throw Error(info)}
for(let j=0;j<=40;j++){
 build(j/40);
 for(const [i,node] of pressChildren.entries()){
   const l=rigPose.limbs[i],p=pt(node.weightWorld,[0,0,0]),w=pt(node.world,[0,0,0]);
   verify(len(sub(w,l.hand))<.00001&&len(sub(sub(w,l.elbow),[0,.264,0]))<.00001,'stack');
   verify(len(sub(sub(p,w),[0,.068,0]))<.00001&&Math.abs(node.weightWorld[0])>.999,'socket');
   verify(Math.abs(p[0])>.128,'weights touch');
 }
 const [l,r]=pressChildren.map(n=>pt(n.weightWorld,[0,0,0]));
 verify(len(sub(l,[-r[0],r[1],r[2]]))<.000001,'mirror');
}
const scalp=[];
for(let i=0;i<restVertices.length;i+=3)if(restVertices[i+1]>.57)scalp.push(pt(skinMatrices[4],Array.from(restVertices.subarray(i,i+3)))[1]);
verify(Math.min(...scalp)>=.4199,'head clips into bench '+Math.min(...scalp));
for(let row=0;row<3;row++){
 build(row/2);
 for(let col=0;col<${cols};col++){
 const wrist=pressChildren[1-col].world;
 target=${wide}?[0,.594,-.14]:pt(wrist,[0,.045,0]);yaw=${wide}?-.73:(${rear}?pi:0)+(col?.19:-.19);pitch=${wide}?.39:${rear}?.39:.36;
 zoom=baseDistance/(${wide}?3.34:.443);draw();
 ctx.drawImage(canvas,col*${width},row*${height});
 ctx.font='bold 17px Arial';ctx.fillStyle='#c2f751';ctx.fillText(['BOTTOM','MIDDLE','TOP'][row]+(${wide}?'':col===0?'   /   LEFT HAND':'   /   RIGHT HAND'),col*${width}+18,row*${height}+31);
 verify(!gl.getError(),'GL error');
 }
}
canvas.remove();sheet.style.cssText="width:auto;height:auto";document.body.append(sheet);
document.documentElement.dataset.check='passed';
}catch(err){document.documentElement.dataset.error=String(err);document.body.textContent=err.stack}
</script>`);
const run=spawnSync(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--force-device-scale-factor=1','--window-size='+width*cols+','+height*3,'--user-data-dir='+join(temp,'profile'),'--screenshot='+output,'--dump-dom','--virtual-time-budget=400',pathToFileURL(page).href],{timeout:90000,windowsHide:true,encoding:'utf8',maxBuffer:16000000});
if(!run.stdout?.includes('<html data-check="passed"'))throw Error(run.stdout?.match(/<html[^>]*>/)?.[0]||String(run.error||run.stderr).slice(-280));
console.log('41 wrist, handle and mirror samples and bench clearance passed.',output);
