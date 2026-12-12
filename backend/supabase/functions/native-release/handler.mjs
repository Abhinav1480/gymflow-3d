const githubHeaders=token=>({Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','User-Agent':'GymFlow-release-reader'});
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export function trustedAsset(url){
 try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='release-assets.githubusercontent.com'&&!u.username&&!u.password&&!u.port;}catch{return false}
}
export async function nativeRelease(req,env,send=fetch){
 if(req.method!=='POST')return reply(405,{error:'POST required'});
 const auth=req.headers.get('Authorization');
 if(!auth?.startsWith('Bearer '))return reply(401,{error:'Sign in required'});
 const repo=env.GYMFLOW_RELEASE_REPO;
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo??'')||!env.GYMFLOW_RELEASE_READER||!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY)return reply(503,{error:'Release service is not configured'});
 try{
   const userResponse=await send(env.SUPABASE_URL+'/auth/v1/user',{headers:{Authorization:auth,apikey:env.SUPABASE_ANON_KEY}});
   if(!userResponse.ok)return reply(401,{error:'Session expired'});
   const user=await userResponse.json();
   if(user.app_metadata?.gymflow_release_access!==true)return reply(403,{error:'Release access required'});
   if((await req.json()).action!=='latest')return reply(400,{error:'Unknown action'});
   const root='https://api.github.com/repos/'+repo+'/releases';
   const headers=githubHeaders(env.GYMFLOW_RELEASE_READER);
   const latest=await send(root+'/latest',{headers,redirect:'error'});
   if(!latest.ok)return reply(latest.status===404?404:502,{error:'No release available'});
   const release=await latest.json();
   const manifest=release.assets.find(a=>a.name==='gymflow-release.json');
   const apk=release.assets.find(a=>a.name==='GYMFLOW-3D.apk');
   if(!manifest||manifest.size>32768||!apk||![manifest.id,apk.id].every(Number.isSafeInteger))return reply(502,{error:'Incomplete release'});
   const getAsset=id=>send(root+'/assets/'+id,{headers:{...headers,Accept:'application/octet-stream'},redirect:'manual'});
   let info=await getAsset(manifest.id);
   if(info.status===302&&trustedAsset(info.headers.get('location')))info=await send(info.headers.get('location'),{redirect:'error'});
   if(!info.ok)return reply(502,{error:'Manifest is unavailable'});
   const data=await info.json();
   if(data.tag!==release.tag_name||data.apkName!==apk.name||!/^[a-f0-9]{64}$/.test(data.sha256)||!Number.isSafeInteger(data.versionCode))return reply(502,{error:'Manifest validation failed'});
   const download=await getAsset(apk.id);
   const url=download.headers.get('location');
   if(download.status!==302||!trustedAsset(url))return reply(502,{error:'Download URL unavailable'});
   return reply(200,{repo,release:data,apkUrl:url});
 }catch{return reply(502,{error:'Release service unavailable'});}
}
