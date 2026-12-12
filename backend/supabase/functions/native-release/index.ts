import {nativeRelease} from './handler.mjs';
Deno.serve((req:Request)=>nativeRelease(req,{
 SUPABASE_URL:Deno.env.get('SUPABASE_URL'),
 SUPABASE_ANON_KEY:Deno.env.get('SUPABASE_ANON_KEY'),
 GYMFLOW_RELEASE_REPO:Deno.env.get('GYMFLOW_RELEASE_REPO'),
 GYMFLOW_RELEASE_READER:Deno.env.get('GYMFLOW_RELEASE_READER')
}));
