// The caller's bearer token is validated by PostgREST before the private RPC executes.
export async function handlePush(request, env, fetcher=fetch) {
  const response=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
  if(request.method!=='POST')return response(405,{error:'Use POST.'});
  const auth=request.headers.get('authorization')??'';
  if(!/^Bearer [^\s]+$/i.test(auth))return response(401,{error:'Sign in first.'});
  if(!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY)return response(503,{error:'Push service is not configured.'});
  let body;
  try{body=await request.json()}catch{return response(400,{error:'Invalid request.'})}
  const token=body?.device_token;
  if(typeof token!=='string'||!/^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]{8,180}\]$/.test(token))return response(400,{error:'Invalid device token.'});
  const call=async(name)=>fetcher(env.SUPABASE_URL+'/rest/v1/rpc/'+name,{
    method:'POST',headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:auth,'Content-Type':'application/json'},
    signal:AbortSignal.timeout(10000),body:JSON.stringify({device_token:token}),
  });
  try{
    const permission=await call('claim_test_push');
    if(!permission.ok)return response([401,403].includes(permission.status)?401:503,{error:'Unable to authorize this request.'});
    if(await permission.json()!==true)return response(429,{error:'Register this device and wait one minute between requests.'});
    const delivery=await fetcher('https://exp.host/--/api/v2/push/send',{
      method:'POST',headers:{'Content-Type':'application/json',...(env.EXPO_ACCESS_TOKEN?{Authorization:'Bearer '+env.EXPO_ACCESS_TOKEN}:{})},
      signal:AbortSignal.timeout(10000),
      body:JSON.stringify({to:token,title:'GYMFLOW 3D',body:'Your test notification is ready.',channelId:'gymflow-reminders',ttl:90}),
    });
    if(!delivery.ok)return response(502,{error:'The notification provider is unavailable.'});
    const {data}=await delivery.json();
    if(data?.status!=='ok'||!data?.id){
      if(data?.details?.error==='DeviceNotRegistered')await call('unregister_push_device');
      return response(502,{error:'The notification provider declined this device.'});
    }
    return response(202,{status:'accepted',ticket:data.id});
  }catch{return response(503,{error:'The notification service could not be reached.'})}
}
