import {expansionRows, lowerBodyRows, movementRows, movementPatterns} from './expansion.ts';
export type Exercise = {
  id: string;
  name: string;
  muscle: string;
  secondary: string[];
  equipment: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  pattern: string;
  cue: string;
  mistake: string;
  breathing: string;
  safety: string;
  unit: 'reps' | 'sec';
};

type Family = [string, string[], string, string, string];
const families: Record<string, Family> = {
  press: [
    'Chest',
    ['Triceps', 'Shoulders'],
    'Horizontal press',
    'Keep your shoulder blades supported and wrists above elbows.',
    'Avoid bouncing at the bottom.',
  ],
  fly: [
    'Chest',
    ['Shoulders'],
    'Chest fly',
    'Keep a soft elbow bend as your arms trace an arc.',
    'Avoid reaching behind your comfortable range.',
  ],
  vertical: [
    'Upper back',
    ['Biceps'],
    'Vertical pull',
    'Draw elbows toward your ribs with relaxed shoulders.',
    'Avoid swinging or pulling behind your neck.',
  ],
  row: [
    'Upper back',
    ['Biceps', 'Shoulders'],
    'Row',
    'Draw elbows back and pause before returning slowly.',
    'Avoid twisting your torso.',
  ],
  curl: [
    'Biceps',
    ['Forearms'],
    'Elbow flexion',
    'Keep upper arms steady as you bend and straighten elbows.',
    'Avoid swinging the weight.',
  ],
  extension: [
    'Triceps',
    [],
    'Elbow extension',
    'Keep upper arms quiet as you straighten your elbows.',
    'Avoid snapping the elbows straight.',
  ],
  overhead: [
    'Shoulders',
    ['Triceps'],
    'Overhead press',
    'Keep ribs stacked over hips as you press upward.',
    'Avoid arching the lower back.',
  ],
  raise: [
    'Shoulders',
    ['Upper back'],
    'Shoulder raise',
    'Keep elbows soft and lift with control.',
    'Avoid shrugging or leaning back.',
  ],
  knee: [
    'Quadriceps',
    ['Glutes', 'Core'],
    'Knee dominant',
    'Keep feet planted and knees tracking in the direction of your toes.',
    'Avoid letting knees buckle inward.',
  ],
  hinge: [
    'Glutes',
    ['Hamstrings', 'Lower back'],
    'Hip hinge',
    'Move from your hips and keep your back comfortable and steady.',
    'Avoid rounding or overextending your back.',
  ],
  kneeFlex: [
    'Hamstrings',
    ['Calves'],
    'Knee flexion',
    'Keep hips steady while bending your knees.',
    'Avoid lifting the hips to move the pad.',
  ],
  calves: [
    'Calves',
    [],
    'Ankle extension',
    'Rise through the balls of your feet and lower slowly.',
    'Avoid bouncing.',
  ],
  core: [
    'Core',
    ['Lower back'],
    'Trunk stability',
    'Maintain steady breathing with a quiet torso.',
    'Avoid holding your breath.',
  ],
  carry: [
    'Forearms',
    ['Core'],
    'Grip',
    'Stand tall and keep wrists in a comfortable neutral position.',
    'Avoid bending sideways.',
  ],
  cardio: [
    'Cardio',
    ['Quadriceps', 'Calves'],
    'Aerobic',
    'Move at a comfortable pace on a clear surface.',
    'Avoid rushing on uneven ground.',
  ],
  mobility: [
    'Mobility',
    [],
    'Mobility',
    'Move slowly within an easy range.',
    'Avoid forcing a stretch.',
  ],
};

// Each row adds setup and movement details specific to the exercise.
const rows = `
Barbell bench press|press|Barbell,Bench,Rack|2|Use a spotter. Lie on a flat bench, lower the bar toward mid-chest and press up.
Incline dumbbell press|press|Dumbbells,Bench|2|Lie on an incline bench and press the dumbbells up from beside your upper chest.
Decline bench press|press|Barbell,Decline bench,Rack|3|With a spotter and feet secured, lower the bar toward the lower chest and press up.
Dumbbell chest press|press|Dumbbells,Bench|2|Lie on a flat bench. Press both dumbbells up and lower them beside your chest.
Cable crossover|fly|Cable machine|2|Stand between high pulleys with staggered feet. Bring handles together in front of your chest.
Pec deck fly|fly|Pec deck|1|Adjust the seat so handles align with your chest. Bring the pads together and return slowly.
Push-up|press||2|Place hands slightly outside shoulders, hold a straight line through the hips, lower and push away.
Wall push-up|press|Wall|1|Place hands at chest height on a stable wall. Bend your elbows to approach it, then push away.
Machine chest press|press|Chest press machine|1|Set handles at mid-chest height and press forward with your back supported.
Lat pulldown|vertical|Cable machine|1|Secure the thigh pad and draw the bar toward your upper chest, then let it rise slowly.
Pull-up|vertical|Pull-up bar|3|From a supported start, grip the bar and pull your chest toward it, then lower with control.
Seated cable row|row|Cable machine|1|Sit upright with feet braced. Draw the handle toward your lower ribs.
Bent-over row|row|Barbell|2|Hinge at the hips. Pull the bar toward your lower ribs with a steady trunk.
Single-arm dumbbell row|row|Dumbbells,Bench|2|Support one hand on a bench, hinge forward and pull the dumbbell toward your hip.
Machine row|row|Row machine|1|Set the seat and chest support. Pull handles toward your ribs.
Straight-arm pulldown|vertical|Cable machine|2|Face a high pulley and sweep the bar down toward your thighs with a slight elbow bend.
Barbell curl|curl|Barbell|2|Stand tall with palms forward and curl the bar toward your shoulders.
Dumbbell curl|curl|Dumbbells|1|Stand with a dumbbell in each hand. Turn palms forward and curl upward.
Hammer curl|curl|Dumbbells|1|Curl the dumbbells with thumbs pointing up throughout.
Preacher curl|curl|Preacher bench,Dumbbells|2|Rest the back of the upper arm on the pad. Curl without lifting it from the support.
Concentration curl|curl|Dumbbells,Bench|1|Sit, brace your upper arm against the inner thigh and curl one dumbbell.
Cable curl|curl|Cable machine|1|Face a low pulley and curl the handle upward with elbows near your sides.
Band curl|curl|Resistance band|1|Stand on the middle of an intact band. Curl both ends with palms forward.
Rope pushdown|extension|Cable machine|1|Face a high pulley, grip the rope ends and extend your elbows toward your thighs.
Cable pushdown|extension|Cable machine|1|Grip a high-pulley bar, tuck elbows near your ribs and press downward.
Overhead extension|extension|Cable machine|2|Face away from the pulley. With upper arms beside your head, straighten your elbows.
Dumbbell extension|extension|Dumbbells|2|Hold a light dumbbell securely overhead with two hands and bend and extend the elbows.
Close-grip push-up|extension||2|Place hands beneath shoulders, keep elbows near your sides and lower and press your body.
Shoulder press|overhead|Dumbbells|2|Start with dumbbells beside shoulders. Press them overhead and return.
Lateral raise|raise|Dumbbells|1|Raise dumbbells outward slightly in front of the body up to a comfortable height.
Front raise|raise|Dumbbells|1|Raise one or both dumbbells in front to about shoulder height, then lower slowly.
Reverse fly|raise|Dumbbells|2|Hinge forward with a steady spine and open arms outward.
Face pull|row|Cable machine|2|Set a rope near face height and pull its ends apart toward your temples.
Arnold press|overhead|Dumbbells|2|Begin palms facing in. Rotate gradually as you press and reverse the path to lower.
Squat|knee||1|Stand at a comfortable width, sit down between your hips and stand back up.
Barbell squat|knee|Barbell,Rack|3|With a trained spotter and rack safeties, support the bar across the upper back and squat.
Leg press|knee|Leg press machine|1|Sit against the pad. Press the platform away and bring it back without lifting your hips.
Reverse lunge|knee||2|Step one foot back, bend both knees, then press through the front foot to stand.
Leg extension|knee|Leg extension machine|1|Align knees with the machine pivot. Extend your knees against the shin pad and lower.
Leg curl|kneeFlex|Leg curl machine|1|Align knees with the machine pivot and bend them to pull the ankle pad back.
Calf raise|calves||1|Use a stable support for balance, rise onto your toes and lower both heels.
Step-up|knee|Step|1|Place one whole foot on a stable low step and stand up through that leg. Step down slowly.
Glute bridge|hinge||1|Lie on your back, knees bent. Press through your feet to lift the hips and lower gently.
Kettlebell deadlift|hinge|Kettlebell|2|Set the bell between your feet, hinge to grip it and stand tall with arms straight.
Bird dog|core||1|From hands and knees, extend opposite arm and leg, return and alternate sides.
Dead bug|core||1|Lie on your back, hips and knees bent. Reach opposite arm and leg away and return.
Farmer carry|carry|Dumbbells|1|Hold weights at your sides and walk slowly over a clear, level surface.|sec
Dead hang|carry|Pull-up bar|2|Use a step to grip the bar and gradually take weight through the hands. Step down to finish.|sec
Easy walk|cardio||1|Walk upright with relaxed arms and a pace that allows comfortable conversation.|sec
March in place|cardio||1|Stand tall and alternate lifting the knees gently while swinging the opposite arm.|sec
Shoulder circles|mobility||1|Stand comfortably and trace slow circles with your shoulders in both directions.
Cat-cow|mobility||1|On hands and knees, gently round and extend your back within a comfortable range.
Calf stretch|mobility|Wall|1|Place hands on a wall and step one foot back. Keep its heel down and ease forward.|sec
Seated hamstring stretch|mobility|Chair|1|Sit near the front of a stable chair, extend one leg and gently hinge forward.|sec
`;
export const slug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const legacyExercises: Exercise[] = rows
  .trim()
  .split('\n')
  .map((row) => {
    const [name, family, equipment, level, setup, unit] = row.split('|');
    const [muscle, secondary, pattern, cue, mistake] = families[family];
    return {
      id: slug(name),
      name,
      muscle,
      secondary,
      pattern,
      cue: setup + ' ' + cue,
      mistake,
      equipment: equipment ? equipment.split(',') : [],
      difficulty:
        level === '1'
          ? 'Beginner'
          : level === '2'
            ? 'Intermediate'
            : 'Advanced',
      unit: unit === 'sec' ? 'sec' : 'reps',
      breathing: ['mobility', 'core', 'carry', 'cardio'].includes(family)
        ? 'Breathe comfortably throughout.'
        : 'Breathe out through the effort and in as you return.',
      safety:
        'Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach.',
    };
  });

const added: Exercise[] = [];
let group = '';
for (const line of [expansionRows, lowerBodyRows, movementRows].join('\n').split('\n').map(s=>s.trim()).filter(Boolean)) {
  if (line.startsWith('# ')) {group=line.slice(2);continue;}
  const [name,family,gear,level,cue,unit]=line.split('|');
  const [pattern,secondary,mistake]=movementPatterns[family];
  const equipment=gear?gear.split(','):[];
  const difficulty:Exercise['difficulty']=level==='1'?'Beginner':level==='2'?'Intermediate':'Advanced';
  added.push({id:slug(name),name,muscle:group,secondary:secondary.filter(m=>m!==group),equipment,difficulty,pattern,cue,mistake,
    breathing:group==='Mobility'||unit==='sec'?'Breathe comfortably throughout.':'Breathe out through the effort and in as you return.',
    safety:level==='3'?'Learn this movement with a qualified coach. Stop for pain or dizziness.':'Start with a comfortable range and light resistance where applicable. Stop for pain or dizziness.',
    unit:unit==='sec'?'sec':'reps'});
}
export const exercises=[...legacyExercises,...added];
