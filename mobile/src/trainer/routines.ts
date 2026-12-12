import { exercises } from '../exerciseCatalog.ts';
import {atlasClips} from './atlasCatalog.ts';
import { extraClips, phaseNames } from './motionCatalog.ts';

type Routine = readonly [string,string,string,string,string,string,string];
const originals: Routine[] = [
  ['squat','Bodyweight squat','Quadriceps','Glutes','Stand','Lower','Stand'],
  ['barbell-squat','Barbell squat','Quadriceps','Glutes','Stand','Lower','Stand'],
  ['dumbbell-curl','Dumbbell curl','Biceps','Forearms','Extend','Curl','Lower'],
  ['hammer-curl','Hammer curl','Biceps','Forearms','Extend','Curl','Lower'],
  ['lateral-raise','Lateral raise','Shoulders','Upper back','Set','Raise','Lower'],
  ['front-raise','Front raise','Shoulders','Core','Set','Raise','Lower'],
  ['calf-raise','Calf raise','Calves','Core','Stand','Rise','Lower'],
  ['dumbbell-chest-press','Dumbbell chest press','Chest','Triceps','Set','Press','Lower'],
  ['barbell-bench-press','Barbell bench press','Chest','Triceps','Set','Press','Lower'],
  ['kettlebell-deadlift','Kettlebell deadlift','Glutes','Hamstrings','Stand','Hinge','Stand'],
  ['band-curl','Resistance band curl','Biceps','Forearms','Extend','Curl','Lower'],
  ['cable-curl','Cable curl','Biceps','Forearms','Extend','Curl','Lower'],
  ['leg-press','Leg press','Quadriceps','Glutes','Bend','Press','Return'],
  ['dead-hang','Dead hang','Forearms','Upper back','Grip','Hold','Hold'],
  ['glute-bridge','Glute bridge','Glutes','Hamstrings','Set','Lift','Lower'],
];
const newRoutines:Routine[] = exercises.filter(e=>Boolean(extraClips[e.id]||atlasClips[e.id])).map(e=>{
  const [kind] = extraClips[e.id]??atlasClips[e.id];
  const phases = phaseNames[kind] ?? ['Set','Move','Return'];
  return [e.id,e.name,e.muscle,e.secondary[0]??'',...phases] as Routine;
});
export const routines:Routine[] = [...originals,...newRoutines];

export const TRAINER_EXERCISES = routines.map(r => r[0]);
const aliases: Record<string,string> = {
 'squats':'squat','bodyweight-squat':'squat','bodyweight-squats':'squat',
 'calf-raises':'calf-raise','standing-calf-raise':'calf-raise','glute-bridges':'glute-bridge',
 'bench-press':'barbell-bench-press','dumbbell-bench-press':'dumbbell-chest-press',
 'resistance-band-curl':'band-curl','barbell-back-squat':'barbell-squat',
};
export function trainerId(name: string) {
 const key = name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 return aliases[key] || key;
}
export function hasTrainerAnimation(name: string) {
 return routines.some(r=>r[0]===trainerId(name));
}
