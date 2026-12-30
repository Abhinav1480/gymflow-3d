import { explorerPage } from '../mobile/src/trainer/explorer.ts';
import { mkdirSync,mkdtempSync,writeFileSync,existsSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const [name='front',angle='front',muscle='Chest',w='512',h='768',scale='1']=process.argv.slice(2);
const temp=mkdtempSync(join(tmpdir(),'forge-review-'));
const folder=resolve('docs/explorer-qa');
mkdirSync(folder,{recursive:true});
const file=join(temp,'preview.html'),output=join(folder,name+'.png');
const html=explorerPage({id:'map',explorer:true,primary:'',secondary:''});
writeFileSync(file,html.replace('}catch(e){if(window.ReactNativeWebView)',`
command('reduced',true);
command('camera',${JSON.stringify(angle)});
command('select',${JSON.stringify(muscle)});
${process.argv[8] === 'face' ? "target=[0,1.52,.005];zoom=3.37;" : process.argv[8] === 'torso' ? "target=[0,1.186,.005];zoom=2.06;" : ""}
cancelAnimationFrame(frame);frame=0;tick(2000);
if(gl.getError())throw Error('GL error');
}catch(e){if(window.ReactNativeWebView)`));
// A headless desktop window may impose a 500px minimum width. Constrain the
// embedded document (as Android WebView does), then capture the requested pixels.
const shell=join(temp,'frame.html');
writeFileSync(shell,'<!doctype html><style>*{margin:0;border:0}iframe{display:block}</style><iframe src="preview.html" width="'+Number(w)+'" height="'+Number(h)+'"></iframe>');
const run=spawnSync(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--force-device-scale-factor='+scale,'--window-size='+w+','+h,'--user-data-dir='+join(temp,'profile'),'--screenshot='+output,'--virtual-time-budget=900',pathToFileURL(shell).href],{timeout:80000,windowsHide:true});
if(run.status!==0||!existsSync(output))throw Error(String(run.error||run.stderr).slice(-550));
console.log(output);
