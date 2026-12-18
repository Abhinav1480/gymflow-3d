import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nativeRelease} from '../supabase/functions/native-release/handler.mjs';

test('private downloads keep the reader credential on GitHub API requests', async () => {
  const env={
    SUPABASE_URL:'https://auth.example', SUPABASE_ANON_KEY:'public-fixture',
    GYMFLOW_RELEASE_REPO:'team/project', GYMFLOW_RELEASE_READER:'reader-fixture',
  };
  const manifest={tag:'v1.1.0',apkName:'GYMFLOW-3D.apk',sha256:'a'.repeat(64),versionCode:2};
  const release={tag_name:manifest.tag,assets:[
    {id:1,name:'gymflow-release.json',size:1234},{id:2,name:manifest.apkName,size:4000}
  ]};
  const signed='https://release-assets.githubusercontent.com/short-lived-apk';
  const send=async(url,options)=>{
    if(url.startsWith(env.SUPABASE_URL)){
      assert.equal(options.headers.Authorization,'Bearer user-fixture');
      return Response.json({app_metadata:{gymflow_release_access:true}});
    }
    if(url.startsWith('https://api.github.com/')){
      assert.equal(options.headers.Authorization,'Bearer reader-fixture');
      if(url.endsWith('/latest'))return Response.json(release);
      const location=url.endsWith('/1')?'https://release-assets.githubusercontent.com/manifest':signed;
      return new Response(null,{status:302,headers:{location}});
    }
    assert.equal(url,'https://release-assets.githubusercontent.com/manifest');
    assert.equal(options.headers,undefined);
    return Response.json(manifest);
  };
  const request=new Request('https://function.example',{method:'POST',headers:{Authorization:'Bearer user-fixture'},body:JSON.stringify({action:'latest'})});
  const result=await nativeRelease(request,env,send);
  assert.equal(result.status,200);
  assert.deepEqual(await result.json(),{repo:env.GYMFLOW_RELEASE_REPO,release:manifest,apkUrl:signed});
});
