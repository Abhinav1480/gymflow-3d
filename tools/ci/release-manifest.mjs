/**
 * Read the compatibility and signing facts from the binary that users install.
 * Requires the Android SDK, JDK 17 and unzip (Windows includes bsdtar).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({options:{
  apk:{type:'string'},channel:{type:'string'},tag:{type:'string'},notes:{type:'string'},out:{type:'string'},
}});
for (const key of ['apk','channel','tag','notes','out']) assert(values[key], 'Missing --' + key);
assert(['preview','production','development'].includes(values.channel), 'Unknown release channel.');
assert(/^[a-z0-9][a-z0-9_.-]{0,126}$/i.test(values.tag), 'Invalid release tag.');
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
assert(sdk, 'Set ANDROID_HOME to the Android SDK.');
const windows = process.platform === 'win32';
const suffix = windows ? '.exe' : '';
const tools = path.join(sdk,'build-tools');
const versions = readdirSync(tools).filter(s=>/^\d+\.\d+\.\d+$/.test(s))
  .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).reverse();
const version = versions.find(v=>existsSync(path.join(tools,v,'aapt'+suffix)));
assert(version,'Android build tools missing.');
const binaries = path.join(tools,version);
const apk = path.resolve(values.apk);
function run(program,args) {
  const result=spawnSync(program,args,{encoding:'utf8',maxBuffer:96*1024*1024,windowsHide:true});
  if(result.error) throw result.error;
  assert.equal(result.status,0, path.basename(program)+' verification failed: '+result.stderr.slice(-2000));
  return result.stdout.replace(/\r/g,'');
}
function readAsset(file) {
  return windows ? run('tar.exe',['-xOf',apk,file]) : run('unzip',['-p',apk,file]);
}
const java=process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME,'bin','java'+suffix) : 'java';
const verification=run(java,['-jar',path.join(binaries,'lib','apksigner.jar'),'verify','--verbose','--print-certs',apk]);
assert.match(verification,/Verified using v2 scheme.*: true/);
const signer=verification.match(/Signer #1 certificate SHA-256 digest:\s*([a-f\d]{64})/i)?.[1].toLowerCase();
assert.equal(signer,'61f265af6eefbafc524936acb53a4c5791ee717c0bd949b4d76d576b5a7b4a32','Release certificate mismatch.');
assert.match(verification,/Number of signers: 1\b/);
run(path.join(binaries,'zipalign'+suffix),['-c','-P','16','4',apk]);
const aapt=path.join(binaries,'aapt'+suffix);
const badging=run(aapt,['dump','badging',apk]);
assert(!badging.includes('application-debuggable'),'A debuggable APK cannot serve as a release baseline.');
const app=badging.match(/^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/m);
assert(app,'APK package/version missing.');
assert.equal(app[1],'app.gymflow.training');
assert(Number.isSafeInteger(Number(app[2])) && Number(app[2])>0,'Invalid Android version code.');
assert.match(app[3],/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/);
const native=run(aapt,['dump','xmltree',apk,'AndroidManifest.xml']);
function meta(name) {
  const lines=native.split('\n'); const at=lines.findIndex(s=>s.includes('android:name(')&&s.includes('"expo.modules.updates.'+name+'"'));
  assert(at>=0,'APK is missing Expo Updates metadata '+name);
  const value=lines[at+1]?.match(/A: android:value\(0x[\da-f]+\)=(.*?)(?: \(Raw:.*)?$/i)?.[1]?.trim();
  assert(value,'Missing compiled value for '+name);
  return value;
}
assert.match(meta('ENABLED'),/^(?:\(type 0x12\)0xffffffff|"true")$/);
assert.equal(meta('EXPO_UPDATES_CHECK_ON_LAUNCH'),'"ALWAYS"');
const updateURL=meta('EXPO_UPDATE_URL').replace(/^"|"$/g,'');
const projectId=updateURL.match(/^https:\/\/u\.expo\.dev\/([a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})$/i)?.[1];
assert(projectId,'Invalid native EAS URL.');
const config=JSON.parse(readFileSync(new URL('../../mobile/app.json',import.meta.url),'utf8')).expo;
const expectedProject=process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
assert(expectedProject,'Missing expected project ID.');
assert.equal(projectId,expectedProject);
const headers=meta('UPDATES_CONFIGURATION_REQUEST_HEADERS_KEY').replace(/^"|"$/g,'').replaceAll('\\"','"');
assert.equal(JSON.parse(headers)['expo-channel-name'],values.channel,'APK channel differs from requested channel.');
const nativeRuntime=meta('EXPO_RUNTIME_VERSION');
assert.match(nativeRuntime,/^@0x[a-f\d]+$/i);
const resources=run(aapt,['dump','--values','resources',apk]);
const resourceId=nativeRuntime.slice(1);
const runtimeLines=resources.split('\n');
const runtimeAt=runtimeLines.findIndex(s=>s.includes('resource '+resourceId+' ') && s.includes(':string/expo_runtime_version:') && !s.includes('spec resource'));
assert(runtimeAt>=0 && runtimeLines.slice(runtimeAt,runtimeAt+4).some(s=>s.includes('file:fingerprint')),'Native runtime does not point to the embedded fingerprint.');
const runtimeVersion=readAsset('assets/fingerprint').trim();
assert.match(runtimeVersion,/^[a-f\d]{40,64}$/i,'Missing embedded native fingerprint.');
const embedded=JSON.parse(readAsset('assets/app.manifest'));
assert(embedded.id && Array.isArray(embedded.assets),'Embedded update manifest missing.');
const notes=readFileSync(values.notes,'utf8').trim();
assert(notes.length>0 && notes.length<=32768,'Release notes must contain 1–32768 characters.');
const hash=createHash('sha256');
let bytes=0;
for await(const chunk of createReadStream(apk)){hash.update(chunk);bytes+=chunk.length;}
const release={bytes,version:app[3],versionCode:Number(app[2]),notes,publishedAt:new Date().toISOString(),tag:values.tag,apkName:'GYMFLOW-3D.apk',sha256:hash.digest('hex'),platform:'android',applicationId:app[1],channel:values.channel,projectId,certificateSha256:signer,runtimeVersion};
writeFileSync(values.out,JSON.stringify(release,null,2)+'\n');
console.log('Verified '+release.applicationId+' '+release.version+' build '+release.versionCode+' · '+release.channel+' runtime '+runtimeVersion);

