import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,next){
 if(specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier))return next(specifier+'.ts',context);
 return next(specifier,context);
}});
const {translate}=await import('../src/language.ts');
const {legacyExercises:exercises}=await import('../src/exerciseCatalog.ts');
const {catalog}=await import('../src/wellness/catalog.ts');
const {routines}=await import('../src/trainer/routines.ts');
for(const [lang,script] of [['हिन्दी',/\p{Script=Devanagari}/u],['తెలుగు',/\p{Script=Telugu}/u]]){
 test(lang+' preserves original exercise names, coaching cues, food names and trainer controls',()=>{
  const fields=exercises.flatMap(e=>[e.name,e.muscle,e.pattern,e.cue,e.safety,e.breathing,e.mistake,e.difficulty,...e.secondary,...e.equipment]);
  for(const key of [...fields,...catalog.map(f=>f.name),...routines.filter(r=>['squat','barbell-squat','dumbbell-curl','hammer-curl','lateral-raise','front-raise','calf-raise','dumbbell-chest-press','barbell-bench-press','kettlebell-deadlift','band-curl','cable-curl','leg-press','dead-hang','glute-bridge'].includes(r[0])).flatMap(r=>r.slice(1))])assert.match(translate(key,lang),script,key);
  for(const label of ['Confirm food entry','Food portion','Scan barcode','Workout templates','Start session','Drag to reorder','Muscle map','Front','Side','Rear','Loop','Record a set','Save changes','End session?'])assert.match(translate(label,lang),script,label);
  assert.equal(translate('  My private note  ',lang),'  My private note  ');
  assert.equal(translate('Squat','English'),'Squat');
 });
}
