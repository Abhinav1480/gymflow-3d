import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeRelease,trustedAsset} from '../supabase/functions/native-release/handler.mjs';
test('private release access requires a verified server-managed entitlement',async()=>{
 const env={GYMFLOW_RELEASE_REPO:'owner/repo',GYMFLOW_RELEASE_READER:'test',SUPABASE_URL:'https://example.test',SUPABASE_ANON_KEY:'test'};
 const req=(auth)=>new Request('https://example.test',{method:'POST',headers:auth?{Authorization:'Bearer test'}:{},body:'{"action":"latest"}'});
 assert.equal((await nativeRelease(req(false),env)).status,401);
 const called=[];
 const res=await nativeRelease(req(true),env,async url=>{called.push(url);return Response.json({user_metadata:{gymflow_release_access:true}})});
 assert.equal(res.status,403); assert.equal(called.length,1);
 assert.ok(trustedAsset('https://release-assets.githubusercontent.com/download'));
 for(const url of ['http://release-assets.githubusercontent.com/x','https://release-assets.githubusercontent.com.evil.example/x','https://example.test'])assert.equal(trustedAsset(url),false);
});
