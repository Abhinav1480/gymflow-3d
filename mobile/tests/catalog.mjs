import test from 'node:test';
import assert from 'node:assert/strict';
import {exercises,legacyExercises} from '../src/exerciseCatalog.ts';
import {exerciseDetails,aliasesFor,matchesMuscle} from '../src/catalogDetails.ts';
import {routines} from '../src/trainer/routines.ts';
test('expanded library preserves original IDs and resolves guidance and scene references',()=>{
 const ids=new Set(exercises.map(e=>e.id));
 assert.equal(ids.size,exercises.length);
 assert.equal(legacyExercises.length,54);
 assert.ok(exercises.length>=300);
 const clips=new Set(routines.map(r=>r[0]));
 assert.equal(clips.size,routines.length);
 for(const id of clips) assert.ok(ids.has(id),id);
 for(const e of exercises){
   const detail=exerciseDetails(e);
   for(const key of ['cue','mistake','breathing','safety']) assert.ok(e[key]?.trim(),e.id+' '+key);
   assert.equal(detail.animationReference,clips.has(e.id)?e.id:null);
   assert.ok(detail.alternatives.every(id=>id!==e.id && ids.has(id)));
 }
 assert.ok(aliasesFor(exercises.find(e=>e.id==='barbell-bench-press')).includes('Bench press'));
 assert.ok(matchesMuscle(exercises.find(e=>e.id==='chin-up'),'Back'));
});
