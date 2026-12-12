import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {createRequire} from 'node:module';

const require=createRequire(new URL('../../mobile/package.json',import.meta.url));
const {AuthClient}=require('@supabase/auth-js');
const tag='gymflow-auth-test-'+randomBytes(5).toString('hex');
const pg=tag+'-db',auth=tag+'-api',rest=tag+'-rest';
const jwt=randomBytes(48).toString('hex');
const password=randomBytes(24).toString('hex');
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:300000}).trim();
let network=false,dbCreated=false,authCreated=false,restCreated=false;
try{
 docker('network','create',tag);network=true;
 docker('run','-d','--name',pg,'--network',tag,'-e','POSTGRES_PASSWORD='+password,'postgres:16-alpine');dbCreated=true;
 let ready=false;
 for(let i=0;i<60&&!ready;i++){try{docker('exec',pg,'pg_isready','-h','127.0.0.1','-U','postgres');ready=true}catch{await delay(1000)}}
 assert.ok(ready,'PostgreSQL startup');
 docker('exec',pg,'psql','-U','postgres','-c','CREATE SCHEMA auth; ALTER ROLE postgres SET search_path = auth, public;');
 docker('run','-d','--name',auth,'--network',tag,'-p','127.0.0.1::9999',
  '-e','GOTRUE_API_HOST=0.0.0.0','-e','GOTRUE_API_PORT=9999','-e','API_EXTERNAL_URL=http://localhost:9999',
  '-e','GOTRUE_DB_DRIVER=postgres','-e','GOTRUE_DB_DATABASE_URL=postgres://postgres:'+password+'@'+pg+':5432/postgres?sslmode=disable',
  '-e','GOTRUE_SITE_URL=http://localhost','-e','GOTRUE_JWT_SECRET='+jwt,'-e','GOTRUE_EXTERNAL_EMAIL_ENABLED=true',
  '-e','GOTRUE_MAILER_AUTOCONFIRM=true','-e','GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated','supabase/gotrue:v2.199.0');authCreated=true;
 const url='http://'+docker('port',auth,'9999/tcp');ready=false;
 for(let i=0;i<30&&!ready;i++){try{ready=(await fetch(url+'/health')).ok}catch{}if(!ready)await delay(1000)}
 assert.ok(ready,'Supabase Auth startup');
 const client=new AuthClient({url,autoRefreshToken:false,persistSession:false,detectSessionInUrl:false});
 const credentials={email:'test-'+tag+'@example.com',password:randomBytes(24).toString('hex')};
 const created=await client.signUp(credentials);assert.ifError(created.error);assert.ok(created.data.session);
 const id=created.data.user.id;assert.ifError((await client.signOut()).error);
 assert.ok((await client.signInWithPassword({...credentials,password:'incorrect'})).error);
 const login=await client.signInWithPassword(credentials);assert.ifError(login.error);assert.equal(login.data.user.id,id);
 assert.ifError((await client.refreshSession()).error);
 assert.equal((await client.getUser()).data.user.id,id);
 const sql=statement=>execFileSync('docker',['exec','-i',pg,'psql','-v','ON_ERROR_STOP=1','-U','postgres'],{input:statement,stdio:['pipe','pipe','pipe'],windowsHide:true});
 sql(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE authenticator LOGIN PASSWORD '${password}';
 GRANT anon,authenticated TO authenticator;
 CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;`);
 sql('grant usage on schema auth to authenticated,anon;');
 for(const name of ['001_journals.sql','002_journal_relations.sql','003_push_devices.sql','004_expanded_catalog.sql'])sql(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
 docker('run','-d','--name',rest,'--network',tag,'-p','127.0.0.1::3000','-e','PGRST_DB_URI=postgres://authenticator:'+password+'@'+pg+':5432/postgres','-e','PGRST_DB_ANON_ROLE=anon','-e','PGRST_JWT_SECRET='+jwt,'postgrest/postgrest:v14.18');restCreated=true;
 const endpoint='http://'+docker('port',rest,'3000/tcp');
 for(let i=0;i<40;i++){try{if((await fetch(endpoint)).ok)break}catch{}await delay(500)}
 const {PostgrestClient}=require('@supabase/postgrest-js');
 const api=token=>new PostgrestClient(endpoint,{fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(10000)}),headers:{Authorization:'Bearer '+token}});
 const alice=api((await client.getSession()).data.session.access_token);
 const doc={version:1,profile:{name:'Test'},training:{week:Array.from({length:7},()=>({name:'Rest',items:[]})),exceptions:{},templates:[],custom:[],history:[],active:null,favorites:[]},wellness:{entries:[],foods:[],savedMeals:[],recovery:{},reminders:{quietStart:'21:00',quietEnd:'08:00',times:{},enabled:{}}},light:false,language:'English',playlist:''};
 const write=await alice.rpc('commit_journal',{expected_revision:0,document:doc});assert.ifError(write.error);assert.equal(write.data,1);
 const read=await alice.from('journals').select('revision,content').eq('owner',id).single();assert.ifError(read.error);assert.deepEqual(read.data.content,doc);
 const other=await client.signUp({...credentials,email:'second-'+credentials.email});assert.ifError(other.error);
 const bob=api(other.data.session.access_token);const scoped=await bob.from('journals').select('*');assert.ifError(scoped.error);assert.equal(scoped.data.length,0);
 assert.equal((await alice.rpc('commit_journal',{expected_revision:0,document:doc})).error.code,'PT409');
 assert.ifError((await alice.rpc('delete_my_account')).error);assert.ifError((await bob.rpc('delete_my_account')).error);
 console.log('PASS: Auth JWTs authorize journal backup, restore and deletion; two live accounts remain isolated; stale revision rejected.');
 assert.ifError((await client.signOut()).error);
 console.log('PASS: Supabase Auth signup, sign-out, invalid password rejection, password sign-in, token refresh and user lookup.');
}finally{
 if(restCreated)docker('rm','-f',rest);
 if(authCreated)docker('rm','-f',auth);
 if(dbCreated)docker('rm','-f','-v',pg);
 if(network)docker('network','rm',tag);
}

