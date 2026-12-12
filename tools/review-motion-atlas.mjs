/** Render every catalog clip from the same WebGL and skinned mesh used on the phone. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {routines} from '../mobile/src/trainer/routines.ts';
import {stage} from '../mobile/src/trainer/stage.ts';
import {controls} from '../mobile/src/trainer/controls.ts';
const browser=process.env.CHROME_PATH;
assert(browser,'Set CHROME_PATH to an installed Chromium browser.');
const temporary=mkdtempSync(join(tmpdir(),'gymflow-motion-review-'));
const output=process.argv[2]||fileURLToPath(new URL('../docs/motion-review',import.meta.url));
mkdirSync(output,{recursive:true});
const content=`
cancelAnimationFrame(frame);playing=false;quality=1;
const tileW=206,tileH=190,footer=37,cols=6,rows=7;
const sheet=document.createElement('canvas');
sheet.width=tileW*cols;sheet.height=(tileH+footer)*rows;
const ctx=sheet.getContext('2d');
canvas.style.width=tileW+'px';canvas.style.height=tileH+'px';
for(let page=0;page<Math.ceil(catalog.length/(cols*rows));page++){
  ctx.fillStyle='#172020';ctx.fillRect(0,0,sheet.width,sheet.height);
  const clips=catalog.slice(page*cols*rows,(page+1)*cols*rows);
  clips.forEach((r,i)=>{
    id=r[0];primary=r[2];secondary=r[3];selected='';anatomy=false;reset();
    const cycle=.33,t=(1-cos(cycle*2*pi))/2;
    build(t,cycle);draw();const x=(i%cols)*tileW,y=Math.floor(i/cols)*(tileH+footer);
    ctx.drawImage(canvas,x,y,tileW,tileH);
    ctx.fillStyle='#161f21';ctx.fillRect(x,y+tileH,tileW,footer);
    ctx.fillStyle='#ebf3ee';ctx.font='bold 12px sans-serif';const words=r[1].split(' ');let line='',lineY=y+tileH+14;
    for(const word of words){const next=line?line+' '+word:word;if(next.length>27){ctx.fillText(line,x+6,lineY);lineY+=13;line=word;}else line=next;}ctx.fillText(line,x+6,lineY);
    ctx.strokeStyle='#43504b';ctx.strokeRect(x+.5,y+.5,tileW-1,tileH+footer-1);
  });
  const img=document.createElement('img');img.id='batch-'+page;img.src=sheet.toDataURL('image/jpeg',.82);document.body.append(img);
}
canvas.remove();document.querySelector('script').remove();document.documentElement.dataset.ready='true';
`;
const html=join(temporary,'review.html');
writeFileSync(html,'<html><body><canvas></canvas><script>try{const cfg={id:"map",primary:"",secondary:"",explorer:false};const catalog='+JSON.stringify(routines)+';'+stage+controls+content+'}catch(err){document.documentElement.dataset.error=String(err)}</script></body></html>');
const result=spawnSync(browser,['--headless','--no-first-run','--disable-background-networking','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--force-device-scale-factor=1','--user-data-dir='+join(temporary,'profile'),'--dump-dom',pathToFileURL(html).href],{encoding:'utf8',timeout:360000,maxBuffer:22e6});
assert.ok(result.stdout?.includes('data-ready="true"'),String(result.stdout?.slice(0,300)||result.error||result.stderr?.slice(-300)));
const pages=[...result.stdout.matchAll(/id="batch-(\d+)" src="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/g)];
assert.equal(pages.length,Math.ceil(routines.length/42));
for(const [,index,data] of pages)writeFileSync(join(output,'exercises-'+String(+index+1).padStart(2,'0')+'.jpg'),Buffer.from(data,'base64'));
console.log('Rendered '+routines.length+' exercise IDs across '+pages.length+' contact sheets into '+output);

