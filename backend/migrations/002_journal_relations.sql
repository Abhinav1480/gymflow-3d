begin;

-- Shared reference data is supplied with the app and readable without an account.
create table public.muscle_groups (name text primary key);
create table public.gym_equipment (name text primary key);
create table public.exercises (
  id text primary key, name text not null, muscle text not null references public.muscle_groups,
  difficulty text not null, pattern text not null, guidance jsonb not null
);
create index exercises_muscle on public.exercises(muscle);
create table public.exercise_equipment (
  exercise_id text references public.exercises on delete cascade, equipment text references public.gym_equipment,
  primary key(exercise_id,equipment)
);
create table public.exercise_secondary_muscles (
  exercise_id text references public.exercises on delete cascade, muscle text references public.muscle_groups,
  primary key(exercise_id,muscle)
);
create table public.exercise_animations (
  exercise_id text primary key references public.exercises on delete cascade,
  engine text not null, externally_reviewed boolean not null default false
);
create temporary table catalog_seed on commit drop as
select value as e from jsonb_array_elements($catalog$[
  {"id": "barbell-bench-press", "name": "Barbell bench press", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "Use a spotter. Lie on a flat bench, lower the bar toward mid-chest and press up. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": ["Barbell", "Bench", "Rack"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "incline-dumbbell-press", "name": "Incline dumbbell press", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "Lie on an incline bench and press the dumbbells up from beside your upper chest. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": ["Dumbbells", "Bench"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "decline-bench-press", "name": "Decline bench press", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "With a spotter and feet secured, lower the bar toward the lower chest and press up. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": ["Barbell", "Decline bench", "Rack"], "difficulty": "Advanced", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "dumbbell-chest-press", "name": "Dumbbell chest press", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "Lie on a flat bench. Press both dumbbells up and lower them beside your chest. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": ["Dumbbells", "Bench"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "cable-crossover", "name": "Cable crossover", "muscle": "Chest", "secondary": ["Shoulders"], "pattern": "Chest fly", "cue": "Stand between high pulleys with staggered feet. Bring handles together in front of your chest. Keep a soft elbow bend as your arms trace an arc.", "mistake": "Avoid reaching behind your comfortable range.", "equipment": ["Cable machine"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "pec-deck-fly", "name": "Pec deck fly", "muscle": "Chest", "secondary": ["Shoulders"], "pattern": "Chest fly", "cue": "Adjust the seat so handles align with your chest. Bring the pads together and return slowly. Keep a soft elbow bend as your arms trace an arc.", "mistake": "Avoid reaching behind your comfortable range.", "equipment": ["Pec deck"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "push-up", "name": "Push-up", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "Place hands slightly outside shoulders, hold a straight line through the hips, lower and push away. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": [], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "wall-push-up", "name": "Wall push-up", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "Place hands at chest height on a stable wall. Bend your elbows to approach it, then push away. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": ["Wall"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "machine-chest-press", "name": "Machine chest press", "muscle": "Chest", "secondary": ["Triceps", "Shoulders"], "pattern": "Horizontal press", "cue": "Set handles at mid-chest height and press forward with your back supported. Keep your shoulder blades supported and wrists above elbows.", "mistake": "Avoid bouncing at the bottom.", "equipment": ["Chest press machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "lat-pulldown", "name": "Lat pulldown", "muscle": "Upper back", "secondary": ["Biceps"], "pattern": "Vertical pull", "cue": "Secure the thigh pad and draw the bar toward your upper chest, then let it rise slowly. Draw elbows toward your ribs with relaxed shoulders.", "mistake": "Avoid swinging or pulling behind your neck.", "equipment": ["Cable machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "pull-up", "name": "Pull-up", "muscle": "Upper back", "secondary": ["Biceps"], "pattern": "Vertical pull", "cue": "From a supported start, grip the bar and pull your chest toward it, then lower with control. Draw elbows toward your ribs with relaxed shoulders.", "mistake": "Avoid swinging or pulling behind your neck.", "equipment": ["Pull-up bar"], "difficulty": "Advanced", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "seated-cable-row", "name": "Seated cable row", "muscle": "Upper back", "secondary": ["Biceps", "Shoulders"], "pattern": "Row", "cue": "Sit upright with feet braced. Draw the handle toward your lower ribs. Draw elbows back and pause before returning slowly.", "mistake": "Avoid twisting your torso.", "equipment": ["Cable machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "bent-over-row", "name": "Bent-over row", "muscle": "Upper back", "secondary": ["Biceps", "Shoulders"], "pattern": "Row", "cue": "Hinge at the hips. Pull the bar toward your lower ribs with a steady trunk. Draw elbows back and pause before returning slowly.", "mistake": "Avoid twisting your torso.", "equipment": ["Barbell"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "single-arm-dumbbell-row", "name": "Single-arm dumbbell row", "muscle": "Upper back", "secondary": ["Biceps", "Shoulders"], "pattern": "Row", "cue": "Support one hand on a bench, hinge forward and pull the dumbbell toward your hip. Draw elbows back and pause before returning slowly.", "mistake": "Avoid twisting your torso.", "equipment": ["Dumbbells", "Bench"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "machine-row", "name": "Machine row", "muscle": "Upper back", "secondary": ["Biceps", "Shoulders"], "pattern": "Row", "cue": "Set the seat and chest support. Pull handles toward your ribs. Draw elbows back and pause before returning slowly.", "mistake": "Avoid twisting your torso.", "equipment": ["Row machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "straight-arm-pulldown", "name": "Straight-arm pulldown", "muscle": "Upper back", "secondary": ["Biceps"], "pattern": "Vertical pull", "cue": "Face a high pulley and sweep the bar down toward your thighs with a slight elbow bend. Draw elbows toward your ribs with relaxed shoulders.", "mistake": "Avoid swinging or pulling behind your neck.", "equipment": ["Cable machine"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "barbell-curl", "name": "Barbell curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Stand tall with palms forward and curl the bar toward your shoulders. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Barbell"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "dumbbell-curl", "name": "Dumbbell curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Stand with a dumbbell in each hand. Turn palms forward and curl upward. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Dumbbells"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "hammer-curl", "name": "Hammer curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Curl the dumbbells with thumbs pointing up throughout. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Dumbbells"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "preacher-curl", "name": "Preacher curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Rest the back of the upper arm on the pad. Curl without lifting it from the support. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Preacher bench", "Dumbbells"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "concentration-curl", "name": "Concentration curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Sit, brace your upper arm against the inner thigh and curl one dumbbell. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Dumbbells", "Bench"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "cable-curl", "name": "Cable curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Face a low pulley and curl the handle upward with elbows near your sides. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Cable machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "band-curl", "name": "Band curl", "muscle": "Biceps", "secondary": ["Forearms"], "pattern": "Elbow flexion", "cue": "Stand on the middle of an intact band. Curl both ends with palms forward. Keep upper arms steady as you bend and straighten elbows.", "mistake": "Avoid swinging the weight.", "equipment": ["Resistance band"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "rope-pushdown", "name": "Rope pushdown", "muscle": "Triceps", "secondary": [], "pattern": "Elbow extension", "cue": "Face a high pulley, grip the rope ends and extend your elbows toward your thighs. Keep upper arms quiet as you straighten your elbows.", "mistake": "Avoid snapping the elbows straight.", "equipment": ["Cable machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "cable-pushdown", "name": "Cable pushdown", "muscle": "Triceps", "secondary": [], "pattern": "Elbow extension", "cue": "Grip a high-pulley bar, tuck elbows near your ribs and press downward. Keep upper arms quiet as you straighten your elbows.", "mistake": "Avoid snapping the elbows straight.", "equipment": ["Cable machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "overhead-extension", "name": "Overhead extension", "muscle": "Triceps", "secondary": [], "pattern": "Elbow extension", "cue": "Face away from the pulley. With upper arms beside your head, straighten your elbows. Keep upper arms quiet as you straighten your elbows.", "mistake": "Avoid snapping the elbows straight.", "equipment": ["Cable machine"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "dumbbell-extension", "name": "Dumbbell extension", "muscle": "Triceps", "secondary": [], "pattern": "Elbow extension", "cue": "Hold a light dumbbell securely overhead with two hands and bend and extend the elbows. Keep upper arms quiet as you straighten your elbows.", "mistake": "Avoid snapping the elbows straight.", "equipment": ["Dumbbells"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "close-grip-push-up", "name": "Close-grip push-up", "muscle": "Triceps", "secondary": [], "pattern": "Elbow extension", "cue": "Place hands beneath shoulders, keep elbows near your sides and lower and press your body. Keep upper arms quiet as you straighten your elbows.", "mistake": "Avoid snapping the elbows straight.", "equipment": [], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "shoulder-press", "name": "Shoulder press", "muscle": "Shoulders", "secondary": ["Triceps"], "pattern": "Overhead press", "cue": "Start with dumbbells beside shoulders. Press them overhead and return. Keep ribs stacked over hips as you press upward.", "mistake": "Avoid arching the lower back.", "equipment": ["Dumbbells"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "lateral-raise", "name": "Lateral raise", "muscle": "Shoulders", "secondary": ["Upper back"], "pattern": "Shoulder raise", "cue": "Raise dumbbells outward slightly in front of the body up to a comfortable height. Keep elbows soft and lift with control.", "mistake": "Avoid shrugging or leaning back.", "equipment": ["Dumbbells"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "front-raise", "name": "Front raise", "muscle": "Shoulders", "secondary": ["Upper back"], "pattern": "Shoulder raise", "cue": "Raise one or both dumbbells in front to about shoulder height, then lower slowly. Keep elbows soft and lift with control.", "mistake": "Avoid shrugging or leaning back.", "equipment": ["Dumbbells"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "reverse-fly", "name": "Reverse fly", "muscle": "Shoulders", "secondary": ["Upper back"], "pattern": "Shoulder raise", "cue": "Hinge forward with a steady spine and open arms outward. Keep elbows soft and lift with control.", "mistake": "Avoid shrugging or leaning back.", "equipment": ["Dumbbells"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "face-pull", "name": "Face pull", "muscle": "Upper back", "secondary": ["Biceps", "Shoulders"], "pattern": "Row", "cue": "Set a rope near face height and pull its ends apart toward your temples. Draw elbows back and pause before returning slowly.", "mistake": "Avoid twisting your torso.", "equipment": ["Cable machine"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "arnold-press", "name": "Arnold press", "muscle": "Shoulders", "secondary": ["Triceps"], "pattern": "Overhead press", "cue": "Begin palms facing in. Rotate gradually as you press and reverse the path to lower. Keep ribs stacked over hips as you press upward.", "mistake": "Avoid arching the lower back.", "equipment": ["Dumbbells"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "squat", "name": "Squat", "muscle": "Quadriceps", "secondary": ["Glutes", "Core"], "pattern": "Knee dominant", "cue": "Stand at a comfortable width, sit down between your hips and stand back up. Keep feet planted and knees tracking in the direction of your toes.", "mistake": "Avoid letting knees buckle inward.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "barbell-squat", "name": "Barbell squat", "muscle": "Quadriceps", "secondary": ["Glutes", "Core"], "pattern": "Knee dominant", "cue": "With a trained spotter and rack safeties, support the bar across the upper back and squat. Keep feet planted and knees tracking in the direction of your toes.", "mistake": "Avoid letting knees buckle inward.", "equipment": ["Barbell", "Rack"], "difficulty": "Advanced", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "leg-press", "name": "Leg press", "muscle": "Quadriceps", "secondary": ["Glutes", "Core"], "pattern": "Knee dominant", "cue": "Sit against the pad. Press the platform away and bring it back without lifting your hips. Keep feet planted and knees tracking in the direction of your toes.", "mistake": "Avoid letting knees buckle inward.", "equipment": ["Leg press machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "reverse-lunge", "name": "Reverse lunge", "muscle": "Quadriceps", "secondary": ["Glutes", "Core"], "pattern": "Knee dominant", "cue": "Step one foot back, bend both knees, then press through the front foot to stand. Keep feet planted and knees tracking in the direction of your toes.", "mistake": "Avoid letting knees buckle inward.", "equipment": [], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "leg-extension", "name": "Leg extension", "muscle": "Quadriceps", "secondary": ["Glutes", "Core"], "pattern": "Knee dominant", "cue": "Align knees with the machine pivot. Extend your knees against the shin pad and lower. Keep feet planted and knees tracking in the direction of your toes.", "mistake": "Avoid letting knees buckle inward.", "equipment": ["Leg extension machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "leg-curl", "name": "Leg curl", "muscle": "Hamstrings", "secondary": ["Calves"], "pattern": "Knee flexion", "cue": "Align knees with the machine pivot and bend them to pull the ankle pad back. Keep hips steady while bending your knees.", "mistake": "Avoid lifting the hips to move the pad.", "equipment": ["Leg curl machine"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "calf-raise", "name": "Calf raise", "muscle": "Calves", "secondary": [], "pattern": "Ankle extension", "cue": "Use a stable support for balance, rise onto your toes and lower both heels. Rise through the balls of your feet and lower slowly.", "mistake": "Avoid bouncing.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "step-up", "name": "Step-up", "muscle": "Quadriceps", "secondary": ["Glutes", "Core"], "pattern": "Knee dominant", "cue": "Place one whole foot on a stable low step and stand up through that leg. Step down slowly. Keep feet planted and knees tracking in the direction of your toes.", "mistake": "Avoid letting knees buckle inward.", "equipment": ["Step"], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "glute-bridge", "name": "Glute bridge", "muscle": "Glutes", "secondary": ["Hamstrings", "Lower back"], "pattern": "Hip hinge", "cue": "Lie on your back, knees bent. Press through your feet to lift the hips and lower gently. Move from your hips and keep your back comfortable and steady.", "mistake": "Avoid rounding or overextending your back.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "kettlebell-deadlift", "name": "Kettlebell deadlift", "muscle": "Glutes", "secondary": ["Hamstrings", "Lower back"], "pattern": "Hip hinge", "cue": "Set the bell between your feet, hinge to grip it and stand tall with arms straight. Move from your hips and keep your back comfortable and steady.", "mistake": "Avoid rounding or overextending your back.", "equipment": ["Kettlebell"], "difficulty": "Intermediate", "unit": "reps", "breathing": "Breathe out through the effort and in as you return.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "bird-dog", "name": "Bird dog", "muscle": "Core", "secondary": ["Lower back"], "pattern": "Trunk stability", "cue": "From hands and knees, extend opposite arm and leg, return and alternate sides. Maintain steady breathing with a quiet torso.", "mistake": "Avoid holding your breath.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "dead-bug", "name": "Dead bug", "muscle": "Core", "secondary": ["Lower back"], "pattern": "Trunk stability", "cue": "Lie on your back, hips and knees bent. Reach opposite arm and leg away and return. Maintain steady breathing with a quiet torso.", "mistake": "Avoid holding your breath.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "farmer-carry", "name": "Farmer carry", "muscle": "Forearms", "secondary": ["Core"], "pattern": "Grip", "cue": "Hold weights at your sides and walk slowly over a clear, level surface. Stand tall and keep wrists in a comfortable neutral position.", "mistake": "Avoid bending sideways.", "equipment": ["Dumbbells"], "difficulty": "Beginner", "unit": "sec", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "dead-hang", "name": "Dead hang", "muscle": "Forearms", "secondary": ["Core"], "pattern": "Grip", "cue": "Use a step to grip the bar and gradually take weight through the hands. Step down to finish. Stand tall and keep wrists in a comfortable neutral position.", "mistake": "Avoid bending sideways.", "equipment": ["Pull-up bar"], "difficulty": "Intermediate", "unit": "sec", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "easy-walk", "name": "Easy walk", "muscle": "Cardio", "secondary": ["Quadriceps", "Calves"], "pattern": "Aerobic", "cue": "Walk upright with relaxed arms and a pace that allows comfortable conversation. Move at a comfortable pace on a clear surface.", "mistake": "Avoid rushing on uneven ground.", "equipment": [], "difficulty": "Beginner", "unit": "sec", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "march-in-place", "name": "March in place", "muscle": "Cardio", "secondary": ["Quadriceps", "Calves"], "pattern": "Aerobic", "cue": "Stand tall and alternate lifting the knees gently while swinging the opposite arm. Move at a comfortable pace on a clear surface.", "mistake": "Avoid rushing on uneven ground.", "equipment": [], "difficulty": "Beginner", "unit": "sec", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "shoulder-circles", "name": "Shoulder circles", "muscle": "Mobility", "secondary": [], "pattern": "Mobility", "cue": "Stand comfortably and trace slow circles with your shoulders in both directions. Move slowly within an easy range.", "mistake": "Avoid forcing a stretch.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "cat-cow", "name": "Cat-cow", "muscle": "Mobility", "secondary": [], "pattern": "Mobility", "cue": "On hands and knees, gently round and extend your back within a comfortable range. Move slowly within an easy range.", "mistake": "Avoid forcing a stretch.", "equipment": [], "difficulty": "Beginner", "unit": "reps", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "calf-stretch", "name": "Calf stretch", "muscle": "Mobility", "secondary": [], "pattern": "Mobility", "cue": "Place hands on a wall and step one foot back. Keep its heel down and ease forward. Move slowly within an easy range.", "mistake": "Avoid forcing a stretch.", "equipment": ["Wall"], "difficulty": "Beginner", "unit": "sec", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."},
  {"id": "seated-hamstring-stretch", "name": "Seated hamstring stretch", "muscle": "Mobility", "secondary": [], "pattern": "Mobility", "cue": "Sit near the front of a stable chair, extend one leg and gently hinge forward. Move slowly within an easy range.", "mistake": "Avoid forcing a stretch.", "equipment": ["Chair"], "difficulty": "Beginner", "unit": "sec", "breathing": "Breathe comfortably throughout.", "safety": "Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach."}
]$catalog$::jsonb);
insert into public.muscle_groups select e->>'muscle' from catalog_seed union select jsonb_array_elements_text(e->'secondary') from catalog_seed;
insert into public.gym_equipment select distinct jsonb_array_elements_text(e->'equipment') from catalog_seed;
insert into public.exercises select e->>'id', e->>'name',e->>'muscle',e->>'difficulty',e->>'pattern',e-'equipment'-'secondary' from catalog_seed;
insert into public.exercise_equipment select e->>'id',jsonb_array_elements_text(e->'equipment') from catalog_seed;
insert into public.exercise_secondary_muscles select e->>'id',jsonb_array_elements_text(e->'secondary') from catalog_seed;
insert into public.exercise_animations select id,'offline-webgl',false from public.exercises where id=any(array['squat','barbell-squat','dumbbell-curl','hammer-curl','lateral-raise','front-raise','calf-raise','dumbbell-chest-press','barbell-bench-press','kettlebell-deadlift','band-curl','cable-curl','leg-press','dead-hang','glute-bridge']);
create table public.user_preferences (
  owner uuid primary key references public.journals(owner) on delete cascade,
  display_name text not null, profile jsonb not null
);
create table public.user_settings (
  owner uuid primary key references public.user_preferences on delete cascade,
  light_mode boolean not null, language text, playlist text, quiet_start time, quiet_end time
);
-- The reference row survives the removal of a custom exercise from the active catalog
-- when that ID is still present in an old session or a saved routine.
create table public.user_exercises (
  owner uuid references public.user_preferences on delete cascade, id text not null,
  catalog_id text references public.exercises, custom_definition jsonb, favorite boolean not null default false,
  primary key(owner,id)
);
create table public.workout_plans (
  owner uuid references public.user_preferences on delete cascade,
  plan_key text not null, kind text not null check(kind in ('week','template','exception')),
  primary key(owner,plan_key)
);
create table public.workout_days (
  owner uuid not null, plan_key text not null, slot text not null, name text not null,
  weekday smallint check(weekday between 0 and 6), scheduled_date date,
  primary key(owner,plan_key,slot),
  foreign key(owner,plan_key) references public.workout_plans on delete cascade
);
create table public.workout_exercises (
  owner uuid, plan_key text, slot text, position int check(position>0), exercise_id text not null,
  sets int not null check(sets>0), reps int not null check(reps>0), primary key(owner,plan_key,slot,position),
  foreign key(owner,plan_key,slot) references public.workout_days on delete cascade,
  foreign key(owner,exercise_id) references public.user_exercises on delete cascade
);
create table public.workout_sessions (
  owner uuid references public.user_preferences on delete cascade, id text not null, name text not null,
  started_at timestamptz not null, ended_at timestamptz, elapsed_ms bigint not null check(elapsed_ms>=0),
  active boolean not null, note text, timer_state jsonb not null, primary key(owner,id)
);
create unique index one_active_session on public.workout_sessions(owner) where active;
create index session_dates on public.workout_sessions(owner,started_at);
create table public.exercise_logs (
  owner uuid, session_id text, position int, exercise_id text not null, skipped boolean not null,
  planned_sets int not null check(planned_sets>0), planned_reps int not null check(planned_reps>0),
  primary key(owner,session_id,position),
  foreign key(owner,session_id) references public.workout_sessions on delete cascade,
  foreign key(owner,exercise_id) references public.user_exercises on delete cascade
);
create index log_exercise on public.exercise_logs(owner,exercise_id);
create table public.set_records (
  owner uuid, session_id text, exercise_position int, set_number int check(set_number>0),
  reps int not null check(reps>0), kg numeric not null check(kg>=0), recorded_at timestamptz not null,
  primary key(owner,session_id,exercise_position,set_number),
  foreign key(owner,session_id,exercise_position) references public.exercise_logs on delete cascade
);
create table public.food_items (
  owner uuid references public.user_preferences on delete cascade, id text not null, name text not null,
  nutrients_per_100g jsonb not null, source text, definition jsonb not null, primary key(owner,id)
);
create table public.meal_entries (
  owner uuid references public.user_preferences on delete cascade, id text not null, meal_date date not null,
  meal text not null check(meal in ('Breakfast','Lunch','Snacks','Dinner','Other')),
  food_id text not null, grams numeric not null check(grams>0), primary key(owner,id),
  foreign key(owner,food_id) references public.food_items on delete cascade
);
create index meal_day on public.meal_entries(owner,meal_date);
create table public.nutrition_records (
  owner uuid, meal_entry text, nutrient text, amount numeric not null check(amount>=0),
  primary key(owner,meal_entry,nutrient), foreign key(owner,meal_entry) references public.meal_entries on delete cascade
);
create table public.saved_meals (
  owner uuid references public.user_preferences on delete cascade, id text not null, name text not null,
  portions jsonb not null, primary key(owner,id)
);
create table public.recovery_logs (
  owner uuid references public.user_preferences on delete cascade, day date not null,
  sleep_hours numeric check(sleep_hours between 0 and 24), water numeric check(water>=0),
  energy text, soreness text, note text, activity text, primary key(owner,day)
);
create table public.notifications (
  owner uuid references public.user_preferences on delete cascade,
  category text not null, enabled boolean not null, reminder_time time, primary key(owner,category)
);
create table public.achievements (
  owner uuid references public.user_preferences on delete cascade, achievement text not null,
  primary key(owner,achievement)
);

do $policies$
declare tab text;
begin
  foreach tab in array array['muscle_groups','gym_equipment','exercises','exercise_equipment','exercise_secondary_muscles','exercise_animations'] loop
    execute format('alter table public.%I enable row level security',tab);
    execute format('revoke all on public.%I from public,anon,authenticated',tab);
    execute format('grant select on public.%I to anon,authenticated',tab);
    execute format('create policy catalog_read on public.%I for select to anon,authenticated using(true)',tab);
  end loop;
  foreach tab in array array['user_preferences','user_settings','user_exercises','workout_plans','workout_days','workout_exercises','workout_sessions','exercise_logs','set_records','food_items','meal_entries','nutrition_records','saved_meals','recovery_logs','notifications','achievements'] loop
    execute format('alter table public.%I enable row level security',tab);
    execute format('revoke all on public.%I from public,anon,authenticated',tab);
    execute format('grant select on public.%I to authenticated',tab);
    execute format('create policy owner_read on public.%I for select to authenticated using(owner=(select auth.uid()))',tab);
  end loop;
end $policies$;

-- Called only by the journal trigger or by this migration for a preexisting journal.
create function public.project_journal(u uuid, doc jsonb) returns void
language plpgsql security definer set search_path='' as $project$
declare tr jsonb=doc->'training'; w jsonb=doc->'wellness'; reminders jsonb=w->'reminders';
begin
 delete from public.user_preferences where owner=u;
 insert into public.user_preferences values(u,doc#>>'{profile,name}',doc->'profile');
 insert into public.user_settings values(u,coalesce((doc->>'light')::boolean,false),doc->>'language',doc->>'playlist',
    (reminders->>'quietStart')::time,(reminders->>'quietEnd')::time);
 insert into public.user_exercises(owner,id,catalog_id,custom_definition,favorite)
 with refs(id) as (
    select x->>'id' from jsonb_array_elements(tr->'custom') x
    union select jsonb_array_elements_text(tr->'favorites')
    union select value#>>'{}' from jsonb_path_query(tr,'$.week[*].items[*].exerciseId') as r(value)
    union select value#>>'{}' from jsonb_path_query(tr,'$.templates[*].items[*].exerciseId') as r(value)
    union select value#>>'{}' from jsonb_path_query(tr,'$.exceptions.*.items[*].exerciseId') as r(value)
    union select value#>>'{}' from jsonb_path_query(tr,'$.history[*].items[*].exerciseId') as r(value)
    union select value#>>'{}' from jsonb_path_query(tr,'$.active.items[*].exerciseId') as r(value)
 ) select u,r.id,e.id,c.val,coalesce((tr->'favorites') ? r.id,false) from refs r
   left join public.exercises e on e.id=r.id
   left join jsonb_array_elements(tr->'custom') c(val) on c.val->>'id'=r.id;
 insert into public.workout_plans values(u,'week','week'),(u,'exception','exception');
 insert into public.workout_plans select u,'template-'||i,'template' from jsonb_array_elements(tr->'templates') with ordinality a(v,i);
 insert into public.workout_days
 select u,'week',(i-1)::text,v->>'name',(i-1)::smallint,null::date from jsonb_array_elements(tr->'week') with ordinality a(v,i)
 union all select u,'template-'||i,'0',v->>'name',null,null from jsonb_array_elements(tr->'templates') with ordinality a(v,i)
 union all select u,'exception',k,v->>'name',null,k::date from jsonb_each(tr->'exceptions') a(k,v);
 insert into public.workout_exercises
 select u,d.plan_key,d.slot,i,v->>'exerciseId',(v->>'sets')::int,(v->>'reps')::int from public.workout_days d
 cross join lateral jsonb_array_elements(case d.plan_key when 'week' then tr->'week'->(d.slot::int)->'items'
 when 'exception' then tr->'exceptions'->d.slot->'items'
 else tr->'templates'->(substr(d.plan_key,10)::int-1)->'items' end) with ordinality a(v,i) where d.owner=u;
 insert into public.workout_sessions
 select u,v->>'id',v->>'name',to_timestamp((v->>'started')::float8/1000),to_timestamp((v->>'ended')::float8/1000),
   (v->>'elapsedMs')::bigint,v->>'ended' is null,v->>'note',v-'items'-'note'-'name'-'id'
 from jsonb_array_elements(coalesce(tr->'history','[]') || case when jsonb_typeof(tr->'active')='object' then jsonb_build_array(tr->'active') else '[]'::jsonb end) a(v);
 with sessions as (select v from jsonb_array_elements(coalesce(tr->'history','[]') || case when jsonb_typeof(tr->'active')='object' then jsonb_build_array(tr->'active') else '[]'::jsonb end) a(v)),
 logs as (select v->>'id' as id,i,item from sessions cross join lateral jsonb_array_elements(v->'items') with ordinality a(item,i)),
 logged as (insert into public.exercise_logs select u,id,i,item->>'exerciseId',coalesce((item->>'skipped')::boolean,false),(item->>'sets')::int,(item->>'reps')::int from logs returning owner)
 insert into public.set_records select u,id,i,j,(s->>'reps')::int,(s->>'kg')::numeric,to_timestamp((s->>'at')::float8/1000)
 from logs cross join lateral jsonb_array_elements(item->'records') with ordinality a(s,j);
 insert into public.food_items
 select distinct on (v->>'id') u,v->>'id',v->>'name',v->'per100',v->>'source',v
 from (select v,1 as priority from jsonb_array_elements(w->'foods') a(v)
 union all select v->'food',2 from jsonb_array_elements(w->'entries') a(v)
 union all select v->'food',3 from jsonb_path_query(w,'$.savedMeals[*].portions[*]') a(v)) foods
 order by v->>'id',priority;
 insert into public.meal_entries select u,v->>'id',(v->>'date')::date,v->>'meal',v#>>'{food,id}',(v->>'grams')::numeric
 from jsonb_array_elements(w->'entries') a(v);
 insert into public.nutrition_records select u,v->>'id',k,(n::text)::numeric*(v->>'grams')::numeric/100
 from jsonb_array_elements(w->'entries') a(v) cross join lateral jsonb_each(v#>'{food,per100}') nutrients(k,n) where jsonb_typeof(n)='number';
 insert into public.saved_meals select u,v->>'id',v->>'name',v->'portions' from jsonb_array_elements(w->'savedMeals') a(v);
 insert into public.recovery_logs select u,k::date,(v->>'sleep')::numeric,(v->>'water')::numeric,v->>'energy',v->>'soreness',v->>'note',v->>'activity' from jsonb_each(w->'recovery') a(k,v);
 insert into public.notifications select u,k,coalesce((reminders->'enabled'->>k)::boolean,false),(reminders->'times'->>k)::time
 from unnest(array['workout','rest','hydration','meal','summary','timer']) categories(k);
 insert into public.achievements select u,'first-workout' where exists(select 1 from public.workout_sessions s join public.set_records r on r.owner=s.owner and r.session_id=s.id where s.owner=u and not s.active);
end $project$;
revoke all on function public.project_journal(uuid,jsonb) from public,anon,authenticated;
create function public.project_journal_change() returns trigger language plpgsql security definer set search_path='' as $$
begin perform public.project_journal(new.owner,new.content); return new; end $$;
revoke all on function public.project_journal_change() from public,anon,authenticated;
create trigger journal_projection after insert or update of content on public.journals for each row execute function public.project_journal_change();
select public.project_journal(owner,content) from public.journals;
commit;
