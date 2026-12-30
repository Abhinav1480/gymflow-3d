import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const dir=mkdtempSync(join(tmpdir(),'forge-offline-'));
const testPage=join(dir,'offline.html');
const html=readFileSync('docs/Forge-explorer.html','utf8');
const check=`frame.onload=()=>{
 try{
 const doc=frame.contentDocument;
 const click=q=>doc.querySelector(q).click();
 click('.name');
 if(!doc.querySelector('dialog[open]')||doc.querySelectorAll('section button').length!==16)throw Error('index');
 click('section button:nth-child(2)');
 if(doc.querySelector('#label').innerText!=='Shoulders')throw Error('index selection');
 click('.cta');
 if(!doc.querySelector('dialog[open]')||!doc.querySelector('section button'))throw Error('list');
 click('section button');
 if(doc.getElementById('demo').hidden)throw Error('start');
 click('#play');click('#return');
 if(!doc.getElementById('demo').hidden)throw Error('back');
 document.documentElement.dataset.test='passed';
 }catch(e){document.documentElement.dataset.error=String(e)}
};`;
writeFileSync(testPage,html.replace('frame.srcdoc=',check+'frame.srcdoc='));
const run=spawnSync(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless','--disable-background-networking','--no-first-run','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=740,780','--user-data-dir='+join(dir,'profile'),'--dump-dom','--virtual-time-budget=1000',pathToFileURL(testPage).href],
 {timeout:120000,windowsHide:true,encoding:'utf8',maxBuffer:30000000});
assert.match(run.stdout?.match(/<html[^>]*>/)?.[0]||String(run.error||run.stderr).slice(-350),/data-test="passed"/);
console.log('Offline file loaded. Index, shoulder selection, exercise list, demo, playback and return passed.');
