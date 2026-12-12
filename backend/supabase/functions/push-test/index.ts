import {handlePush} from './handler.mjs';
Deno.serve((request: Request) => handlePush(request, {
  SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
  SUPABASE_ANON_KEY: Deno.env.get('SUPABASE_ANON_KEY'),
  EXPO_ACCESS_TOKEN: Deno.env.get('EXPO_ACCESS_TOKEN'),
}));
