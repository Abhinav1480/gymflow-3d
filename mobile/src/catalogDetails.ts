import {exercises, slug, type Exercise} from './exerciseCatalog.ts';
import {hasTrainerAnimation} from './trainer/routines.ts';

const alternativeNames:Record<string,string[]>={
 'barbell-bench-press':['Bench press','Flat bench press'],'squat':['Bodyweight squat','Air squat'],
 'push-up':['Press-up'],'wall-push-up':['Wall press-up'],'incline-push-up':['Elevated press-up'],
 'chin-up':['Supinated pull-up'],'pull-up':['Overhand pull-up'],'inverted-row':['Australian row'],
 'rear-foot-elevated-split-squat':['Bulgarian split squat'],'side-lying-hip-abduction':['Side leg lift'],
 'dumbbell-romanian-deadlift':['Dumbbell RDL'],'barbell-romanian-deadlift':['Barbell RDL'],
 'glute-bridge':['Hip bridge'],'prone-band-leg-curl':['Lying band hamstring curl'],
 'pallof-press':['Standing anti-rotation press'],'forearm-plank':['Low plank'],
 'high-plank':['Straight-arm plank'],'abdominal-curl-up':['Crunch'],'low-impact-step-jack':['Step jack'],
 'easy-walk':['Walking'],'goblet-squat':['Kettlebell goblet squat'],'dead-hang':['Bar hang'],
 'barbell-squat':['Back squat'],'leg-curl':['Lying machine leg curl'],'lying-ez-bar-triceps-extension':['EZ-bar skull crusher'],
 'leg-extension':['Machine knee extension'],'farmer-carry':["Farmer's walk"],'trap-bar-deadlift':['Hex bar deadlift'],
};
export function aliasesFor(e:Exercise){
  const alternate = e.name.replace(/dumbbell/ig,'DB').replace(/barbell/ig,'BB').replace(/kettlebell/ig,'KB').replace(/-/g,' ');
  return [...new Set([...(alternativeNames[e.id]??[]),...(alternate!==e.name?[alternate]:[])])];
}
const regionRules:Record<string,(e:Exercise)=>boolean>={
 'Neck':e=>/shrug|prone w raise/i.test(e.name),
 'Adductors':e=>/adductor|lateral lunge|sumo/i.test(e.name),
 'Upper chest':e=>e.muscle==='Chest'&&/incline.*press|incline.*fly|low-to-high cable fly|decline push-up/i.test(e.name),
 'Front deltoids':e=>/overhead press|horizontal press/i.test(e.pattern)||/front raise|landmine press|scaption/i.test(e.name),
 'Side deltoids':e=>e.muscle==='Shoulders'&&/press|lateral raise|scaption/i.test(e.name),
 'Rear deltoids':e=>/reverse fly|face pull|reverse pec deck|pull-apart|prone [wy] raise|wide-grip.*row/i.test(e.name),
 'Trapezius':e=>/shrug|row|prone [wy] raise|farmer carry/i.test(e.name),
 'Latissimus dorsi':e=>/pulldown|pull-up|chin-up|pullover| row$/i.test(e.name),
 'Abdominals':e=>e.muscle==='Core',
 'Obliques':e=>/pallof|side plank|chop|cable lift|suitcase|rotation|bear hover/i.test(e.name),
 'Lower back':e=>/hip hinge|trunk stability/i.test(e.pattern)||/back extension|deadlift/i.test(e.name),
};
export function matchesMuscle(e:Exercise,muscle:string){
  if(muscle==='Abs')muscle='Abdominals';
 if(muscle==='Lats')muscle='Latissimus dorsi';
 if(muscle==='Traps')muscle='Trapezius';
 if(muscle==='Back')return e.muscle==='Upper back'||e.muscle==='Lower back';
  return e.muscle===muscle||e.secondary.includes(muscle)||Boolean(regionRules[muscle]?.(e));
}
export const detailedRegions=Object.keys(regionRules);
const referenceCache=new Map<string,string[]>();
export function exerciseDetails(e:Exercise){
 let alternatives=referenceCache.get(e.id);
 if(!alternatives){
   alternatives=exercises.filter(x=>x.id!==e.id&&x.muscle===e.muscle)
    .sort((a,b)=>Number(b.pattern===e.pattern)-Number(a.pattern===e.pattern)||a.equipment.length-b.equipment.length)
    .slice(0,4).map(x=>x.id);
   if(exercises.includes(e))referenceCache.set(e.id,alternatives);
 }
 const animated=hasTrainerAnimation(e.id);
 return {id:e.id,aliases:aliasesFor(e),description:e.cue,technique:e.cue,alternatives,
   regions:detailedRegions.filter(r=>matchesMuscle(e,r)),equipmentReferences:e.equipment.map(slug),
   animationReference:animated?e.id:null,animationStatus:animated?'implemented':'written-guide',externallyReviewed:false};
}
