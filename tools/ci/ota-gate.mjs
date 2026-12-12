import {execFileSync} from 'node:child_process';
import {appendFileSync, mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const env = process.env;
const channel = env.GYMFLOW_UPDATE_CHANNEL;
const gh = (...args) => execFileSync('gh',args,{encoding:'utf8'}).trim();
const summary = message => appendFileSync(env.GITHUB_STEP_SUMMARY, message+'\n');
const repo = env.GITHUB_REPOSITORY;
const api = path => JSON.parse(gh('api', 'repos/'+repo+'/'+path));
if (!['production','preview'].includes(channel)) throw Error('Invalid channel');
if (channel==='production' && env.GITHUB_EVENT_NAME!=='workflow_dispatch') {
  const prs=api('commits/'+env.GITHUB_SHA+'/pulls').filter(pr=>pr.merged_at && pr.base.ref==='main');
  const approved=prs.some(pr=>gh('pr','view',String(pr.number),'--repo',repo,'--json','reviewDecision,reviews').length && (() => {
    const reviews=api('pulls/'+pr.number+'/reviews?per_page=100');
    const latest=new Map(reviews.filter(r=>['APPROVED','DISMISSED','CHANGES_REQUESTED'].includes(r.state)).map(r=>[r.user.login,r]));
    return [...latest.values()].some(r=>r.state==='APPROVED' && r.commit_id===pr.head.sha && ['OWNER','MEMBER','COLLABORATOR'].includes(r.author_association));
  })());
  if(!approved){summary('Production awaits an approved merged pull request or an explicit maintainer workflow dispatch.');process.exit(0);}
}
const releases=api('releases?per_page=100');
const latest=releases.find(r=>!r.draft && (channel==='production' ? !r.prerelease : r.prerelease && r.tag_name.startsWith('preview-')) && r.assets.some(a=>a.name==='gymflow-release.json'));
const runtime=JSON.parse(execFileSync(process.execPath,['node_modules/expo-updates/bin/cli.js','runtimeversion:resolve','--platform','android','--workflow','managed'],{cwd:'mobile',encoding:'utf8'})).runtimeVersion;
if(!runtime)throw Error('Expo could not resolve the native runtime');
let baseline;
if(latest){
  const dir=mkdtempSync(join(tmpdir(),'gymflow-release-'));
  gh('release','download',latest.tag_name,'--repo',repo,'--pattern','gymflow-release.json','--dir',dir);
  baseline=JSON.parse(readFileSync(join(dir,'gymflow-release.json')));
}
if(!baseline || baseline.projectId!==env.EAS_PROJECT_ID || baseline.runtimeVersion!==runtime || baseline.channel!==channel || baseline.certificateSha256?.toLowerCase().replaceAll(':','')!=='61f265af6eefbafc524936acb53a4c5791ee717c0bd949b4d76d576b5a7b4a32'){
  const title='Native Android build required for '+channel+' '+runtime;
  const open=JSON.parse(gh('issue','list','--repo',repo,'--search',title+' in:title','--json','title'));
  if(!open.some(i=>i.title===title))gh('issue','create','--repo',repo,'--title',title,'--body','Run the Signed Android release workflow for this channel using the original signing certificate. Commit '+env.GITHUB_SHA);
  summary(title+'. OTA publication paused.');process.exit(0);
}
appendFileSync(env.GITHUB_OUTPUT,'publish=yes\n');
summary('Matched signed '+latest.tag_name+' for '+channel+' with runtime '+runtime);
