/** Render the same offline stage shipped inside Trainer.tsx to a review contact sheet. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {routines} from '../mobile/src/trainer/routines.ts';
import {stage} from '../mobile/src/trainer/stage.ts';
import {pickableRegions} from '../mobile/src/trainer/regions.ts';
import {controls} from '../mobile/src/trainer/controls.ts';

const browser=process.env.CHROME_PATH;
assert(browser,'Set CHROME_PATH to a Chromium executable.');
const atlas=process.argv.includes('--regions');
const out=process.argv.slice(2).find(a=>!a.startsWith('--'))??fileURLToPath(new URL(atlas?'../docs/trainer-regions.jpg':'../docs/trainer-preview.jpg',import.meta.url));
const temp=mkdtempSync(join(tmpdir(),'gymflow-contact-'));
const rows=[
  ['squat',1,.93,'Lowered'],['barbell-squat',.28,2.58,'Descent'],['kettlebell-deadlift',1,1.10,'Hinge'],['calf-raise',1,-2.15,'Raised heels'],
  ['dumbbell-curl',1,.43,'Flexion'],['hammer-curl',.53,1.04,'Neutral grip'],['band-curl',.60,-.24,'Mid curl'],['cable-curl',.88,1.09,'Flexion'],
  ['lateral-raise',1,.48,'Arms raised'],['front-raise',.80,-.98,'Elevation'],['dumbbell-chest-press',0,1.03,'Lowered'],['barbell-bench-press',1,-.76,'Extended'],
  ['leg-press',.77,.98,'Extension'],['glute-bridge',1,1.05,'Lifted'],['dead-hang',.42,.60,'Isometric hold'],['map',0,-2.75,'Rear view · Upper back']
];
const script=`
cancelAnimationFrame(frame);
const width=atlas?272:420,height=atlas?236:324,margin=18,gap=10,cardH=height+66,columns=atlas?6:4,rowCount=atlas?3:4;
const sheet=document.createElement('canvas');sheet.width=margin*2+width*columns+gap*(columns-1);sheet.height=120+cardH*rowCount+gap*(rowCount-1)+margin;
const ctx=sheet.getContext('2d');
ctx.fillStyle='#0b0f10';ctx.fillRect(0,0,sheet.width,sheet.height);
ctx.fillStyle='#b9ea69';ctx.font='bold 17px sans-serif';ctx.fillText('GYMFLOW 3D   /   MOVEMENT STUDIO',margin,37);
ctx.font='bold 37px sans-serif';ctx.fillStyle='#edeFEA';ctx.fillText(atlas?'Muscle atlas':'Trainer pose review',margin,88);
ctx.font='17px sans-serif';ctx.fillStyle='#adb9ae';ctx.textAlign='right';ctx.fillText('Offline WebGL render   ·   25-joint skinned athlete',sheet.width-margin,85);ctx.textAlign='left';
canvas.style.width=width+'px';canvas.style.height=height+'px';quality=1;
rows.forEach(([key,t,angle,label],i)=>{
  id=key;const record=catalog.find(r=>r[0]===key);
  primary=record?.[2]||'';secondary=record?.[3]||'';selected=key==='map'?'Upper back':'';
  anatomy=['dumbbell-curl','map','dumbbell-chest-press'].includes(key);
  reset();yaw=angle;pitch=key.includes('press')||key==='glute-bridge'?.28:.10;
  if(key==='glute-bridge')target[1]=.26;
  if(key==='barbell-bench-press'||key==='dumbbell-chest-press')target[1]=.52;
  if(key==='map')target[1]=.89;
  if(key==='dead-hang')target[1]=1.03;
  build(t);if(atlas){selected=label;anatomy=true;command('focus',label);zoom=2.02}draw();
  const x=margin+(i%columns)*(width+gap),y=120+Math.floor(i/columns)*(cardH+gap);
  ctx.drawImage(canvas,x,y,width,height);
  ctx.fillStyle='#1d2524';ctx.fillRect(x,y+height,width,66);
  ctx.fillStyle='#f2f6f0';ctx.font='bold 20px sans-serif';ctx.fillText(atlas?label:(record?.[1]||'Muscle explorer'),x+14,y+height+27);
  ctx.fillStyle='#afbaae';ctx.font='16px sans-serif';ctx.fillText(atlas?'Selected region':label,x+14,y+height+51);
});
canvas.remove();document.body.append(sheet);document.documentElement.dataset.ready='yes';
`;
const page=join(temp,'render.html');
writeFileSync(page,'<html><meta charset=utf-8><style>*{margin:0}</style><body><canvas></canvas><script>try{const cfg={id:"map",explorer:false,primary:"",secondary:""};const rows='+JSON.stringify(atlas?pickableRegions.map(region=>['map',0,0,region]):rows)+';const atlas='+JSON.stringify(atlas)+';const catalog='+JSON.stringify(routines)+';'+stage+controls+script+'}catch(e){document.body.textContent=String(e)}</script></body></html>');
const screenshot=join(temp,'preview.png');
const args=['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--force-device-scale-factor=1','--window-size=1746,1790','--user-data-dir='+join(temp,'profile'),'--screenshot='+screenshot,'--virtual-time-budget=300',pathToFileURL(page).href];
const run=spawnSync(browser,args,{encoding:'utf8',timeout:90000});
assert(existsSync(screenshot),'Rendering failed: '+JSON.stringify({status:run.status,error:run.error,signal:run.signal,stderr:run.stderr?.slice(-600)}));
mkdirSync(dirname(out),{recursive:true});
const convert=spawnSync('python',['-c','from PIL import Image;import sys;im=Image.open(sys.argv[1]);assert im.getpixel((19,120))[:3] != (255,255,255);im.crop((0,0,int(sys.argv[3]),int(sys.argv[4]))).convert("RGB").save(sys.argv[2],quality=94)',screenshot,out,atlas?'1718':'1746',atlas?'1064':'1728'],{encoding:'utf8'});
assert.equal(convert.status,0,convert.stderr);console.log(out);
if(!atlas&&!process.argv[2]){
  const previous=fileURLToPath(new URL('../docs/trainer-before.jpg',import.meta.url));
  const comparison=fileURLToPath(new URL('../docs/trainer-before-after.jpg',import.meta.url));
  if(existsSync(previous)){
    const compare=String.raw`
import sys
from PIL import Image,ImageDraw,ImageFont
sheet=Image.new("RGB",(1310,705),"#101617")
draw=ImageDraw.Draw(sheet)
def font(size):
    for name in ("segoeuib.ttf","DejaVuSans-Bold.ttf"):
        try:return ImageFont.truetype(name,size)
        except OSError:pass
    return ImageFont.load_default()
draw.text((18,10),"GYMFLOW 3D  /  TRAINER RENDER COMPARISON",fill="#c3e792",font=font(22))
for row,label in enumerate(("Previous articulated model","Connected skinned model")):
    im=Image.open(sys.argv[row+1])
    top=62+row*320
    draw.text((18,top-9),label,fill="#ecf0ea",font=font(17))
    for column,k in enumerate((0,4,11,15)):
        x=18+(k%4)*430
        y=120+(k//4)*400
        tile=im.crop((x,y,x+420,y+390)).resize((316,293),Image.Resampling.LANCZOS)
        sheet.paste(tile,(18+column*324,top+16))
sheet.save(sys.argv[3],quality=92)
`;
    const result=spawnSync('python',['-c',compare,previous,out,comparison],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);console.log(comparison);
  }
}
