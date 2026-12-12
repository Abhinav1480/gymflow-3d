import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {exercises} from '../../mobile/src/exerciseCatalog.ts';
import {PGlite} from '@electric-sql/pglite';
const ids=['c5a5d3c0-ca99-4ac5-9111-ccb0f563cec1','e8ab1d29-6df8-494d-8527-764efb5a2742'];
const item={exerciseId:'squat',sets:2,reps:8};
const plan={name:'Lower',items:[item]};
const food={id:'seed',name:'Seeds',per100:{protein:12},source:'Product label'};
function journal(){
  return {version:1,profile:{name:'A'},light:false,language:'English',training:{
    week:Array.from({length:7},(_,i)=>i%2?plan:{name:'Rest',items:[]}),
    custom:[],favorites:['squat'],exceptions:{'2026-12-20':plan},templates:[plan],active:null,
    history:[{id:'a',name:'Lower',started:100000,ended:200000,elapsedMs:100000,note:'test',items:[{...item,skipped:false,records:[{at:180000,kg:0,reps:8}]}]}],
  },wellness:{foods:[food],entries:[{id:'b',date:'2026-12-19',meal:'Lunch',grams:50,food}],
    savedMeals:[{id:'s',name:'Lunch',portions:[{food,grams:50}]}],recovery:{'2026-12-18':{water:1,energy:'Good'}},reminders:{enabled:{hydration:true},times:{hydration:'15:00'},quietStart:'22:00',quietEnd:'06:00'}}};
}
test('journal projection, isolated access, conflict rejection and account deletion',async()=>{
 const db=await PGlite.create();
 try{
 const exec=s=>db.exec(s), query=async(s,p)=>(await db.query(s,p)).rows;
 const count=async(table)=>Number((await query('select count(*) c from public.'+table))[0].c);
 const install=async(file)=>exec(await readFile(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const login=async(id)=>{await exec('reset role; set role authenticated');await query("select set_config('request.jwt.claim.sub',$1,false)",[id]);};
 const commit=(revision,doc)=>query('select public.commit_journal($1,$2::jsonb) as rev',[revision,JSON.stringify(doc)]);
 await exec("create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated,anon;");
 for(const id of ids)await query('insert into auth.users values($1)',[id]);
 await install('001_journals.sql');
 await login(ids[0]);await commit(0,journal());
 await exec('reset role');await install('002_journal_relations.sql');
 await install('003_push_devices.sql'); await install('004_expanded_catalog.sql'); await install('004_expanded_catalog.sql');
 await login(ids[0]);
 const token='ExpoPushToken[abcdefgh12345678]';
 await query('select register_push_device($1,$2)',[token,'UTC']);
 assert.equal((await query('select claim_test_push($1) ok',[token]))[0].ok,true);
 assert.equal((await query('select claim_test_push($1) ok',[token]))[0].ok,false);
 await login(ids[1]);
 assert.equal((await query('select claim_test_push($1) ok',[token]))[0].ok,false);
 await query('select unregister_push_device($1)',[token]);
 await assert.rejects(query('select register_push_device($1,$2)',[token,'UTC']));
 await login(ids[0]);await query('select unregister_push_device($1)',[token]);
 await assert.rejects(query('select * from push_devices'),e=>e.code==='42501');
 assert.equal(await count('workout_days'),9);assert.equal(await count('workout_exercises'),5);assert.equal(await count('set_records'),1);
 assert.equal(await count('exercise_animations'),(await import('../../mobile/src/trainer/routines.ts')).routines.length);assert.equal(await count('achievements'),1);
 assert.equal(Number((await query('select amount from nutrition_records'))[0].amount),6);
 const document=journal();
 const results=await Promise.allSettled([commit(1,document),commit(1,document)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(results.find(r=>r.status==='rejected').reason.code,'PT409');
 document.training.history[0].items[0].records[0].reps=-1;
 await assert.rejects(commit(2,document),e=>e.code==='23514');
 assert.equal((await query('select reps from set_records'))[0].reps,8);
 assert.equal(Number((await query('select revision from journals'))[0].revision),2);
 await assert.rejects(query('delete from workout_sessions'),e=>e.code==='42501');
 await assert.rejects(query('select project_journal($1,$2)',[ids[1],'{}']),e=>e.code==='42501');
 await login(ids[1]);assert.equal(await count('user_preferences'),0);assert.equal(await count('set_records'),0);
 await commit(0,journal());assert.equal(await count('set_records'),1);
 await query('select delete_my_account()');assert.equal(await count('set_records'),0);
 await login(ids[0]);assert.equal(await count('set_records'),1);
 await exec('reset role;set role anon');
 await assert.rejects(query('select * from journals'),e=>e.code==='42501');
 await assert.rejects(commit(2,journal()),e=>e.code==='42501');
 assert.equal(await count('exercises'),exercises.length);
 }finally{await db.close()}
});



