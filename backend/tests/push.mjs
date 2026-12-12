import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handlePush} from '../supabase/functions/push-test/handler.mjs';
const env={SUPABASE_URL:'https://example.invalid',SUPABASE_ANON_KEY:'public-key',EXPO_ACCESS_TOKEN:'server-token'};
const token='ExpoPushToken[abcdefgh12345678]';
const request=(auth=true)=>new Request('https://example.invalid/functions/v1/push-test',{method:'POST',headers:auth?{authorization:'Bearer test-session','content-type':'application/json'}:{},body:JSON.stringify({device_token:token})});
test('push accepts an authorized owned-device request and passes a generic fixed payload to Expo',async()=>{
 const calls=[];
 const res=await handlePush(request(),env,async(url,opts)=>{
  calls.push([url,opts]);return Response.json(calls.length===1?true:{data:{status:'ok',id:'ticket-1'}});
 });
 assert.equal(res.status,202);assert.equal((await res.json()).ticket,'ticket-1');
 assert.match(calls[0][0],/claim_test_push$/);assert.equal(calls[0][1].headers.Authorization,'Bearer test-session');
 assert.equal(calls[1][0],'https://exp.host/--/api/v2/push/send');assert.equal(calls[1][1].headers.Authorization,'Bearer server-token');
 assert.equal(JSON.parse(calls[1][1].body).to,token);
});
test('missing session, unregistered token, rate limits and invalid JWT stop delivery',async()=>{
 assert.equal((await handlePush(request(false),env,()=>assert.fail())).status,401);
 for(const [rpcResponse,expected] of [[Response.json(false),429],[Response.json(null,{status:403}),401]]){
  let count=0;const result=await handlePush(request(),env,async()=>{count++;return rpcResponse});
  assert.equal(result.status,expected);assert.equal(count,1);
 }
});
test('provider rejection retires revoked token and reports failure',async()=>{
 const urls=[];const res=await handlePush(request(),env,async(url)=>{
 urls.push(url);return Response.json(urls.length===1?true:urls.length===2?{data:{status:'error',details:{error:'DeviceNotRegistered'}}}:null);
 });assert.equal(res.status,502);assert.match(urls.at(-1),/unregister_push_device$/);
});
