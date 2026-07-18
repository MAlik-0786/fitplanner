import axios from 'axios';

const WGER_BASE = 'https://wger.de/api/v2';

// Map goal + activity level to workout split
const WORKOUT_SPLITS = {
  lose_weight: {
    sedentary: { days: 3, type: 'Full Body + Cardio', split: ['Full Body', 'Cardio', 'Rest', 'Full Body', 'Cardio', 'Rest', 'Rest'] },
    lightly_active: { days: 4, type: 'Upper/Lower + Cardio', split: ['Upper Body', 'Lower Body', 'Cardio', 'Rest', 'Full Body', 'Cardio', 'Rest'] },
    moderately_active: { days: 5, type: 'PPL + Cardio', split: ['Push', 'Pull', 'Legs', 'Cardio', 'Push/Pull', 'Cardio', 'Rest'] },
    very_active: { days: 5, type: 'PPL + HIIT', split: ['Push', 'Pull', 'Legs', 'HIIT Cardio', 'Full Body', 'LISS Cardio', 'Rest'] },
    extra_active: { days: 6, type: 'PPL × 2', split: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', 'Rest'] },
  },
  gain_weight: {
    sedentary: { days: 3, type: 'Full Body Strength', split: ['Full Body', 'Rest', 'Full Body', 'Rest', 'Full Body', 'Rest', 'Rest'] },
    lightly_active: { days: 4, type: 'Upper/Lower Split', split: ['Upper Body', 'Lower Body', 'Rest', 'Upper Body', 'Lower Body', 'Rest', 'Rest'] },
    moderately_active: { days: 4, type: 'PPL Split', split: ['Push', 'Pull', 'Legs', 'Rest', 'Push + Pull', 'Legs', 'Rest'] },
    very_active: { days: 5, type: 'PPL + Arms', split: ['Push', 'Pull', 'Legs', 'Arms/Shoulders', 'Full Body', 'Light Cardio', 'Rest'] },
    extra_active: { days: 6, type: 'PPL × 2', split: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', 'Rest'] },
  },
  maintain: {
    sedentary: { days: 3, type: 'Full Body', split: ['Full Body', 'Rest', 'Full Body', 'Rest', 'Full Body', 'Rest', 'Rest'] },
    lightly_active: { days: 3, type: 'Full Body + Flexibility', split: ['Full Body', 'Yoga/Flexibility', 'Rest', 'Full Body', 'Yoga/Flexibility', 'Rest', 'Rest'] },
    moderately_active: { days: 4, type: 'Upper/Lower + Cardio', split: ['Upper Body', 'Lower Body', 'Cardio', 'Rest', 'Full Body', 'Flexibility', 'Rest'] },
    very_active: { days: 5, type: 'PPL Split', split: ['Push', 'Pull', 'Legs', 'Cardio', 'Full Body', 'Flexibility', 'Rest'] },
    extra_active: { days: 5, type: 'Athletic Performance', split: ['Strength', 'Cardio', 'Strength', 'HIIT', 'Strength', 'Active Recovery', 'Rest'] },
  },
};

// Curated exercise database (fallback when wger API is unreachable)
const EXERCISE_DB = {
  Push: [
    { name: 'Bench Press', sets: 4, reps: '8-10', rest: '90s', category: 'strength', muscles: 'Chest, Triceps, Shoulders', instructions: 'Lie flat on bench, grip bar slightly wider than shoulder-width, lower to chest, press up' },
    { name: 'Push-ups', sets: 3, reps: '12-15', rest: '60s', category: 'strength', muscles: 'Chest, Triceps', instructions: 'Hands shoulder-width apart, lower chest to ground, push back up' },
    { name: 'Shoulder Press', sets: 3, reps: '10-12', rest: '75s', category: 'strength', muscles: 'Shoulders, Triceps', instructions: 'Press dumbbells from shoulder height overhead, lower slowly' },
    { name: 'Tricep Dips', sets: 3, reps: '10-12', rest: '60s', category: 'strength', muscles: 'Triceps, Chest', instructions: 'Use parallel bars, lower body until elbows at 90°, push back up' },
    { name: 'Incline Push-ups', sets: 3, reps: '12-15', rest: '60s', category: 'strength', muscles: 'Upper Chest', instructions: 'Hands elevated on bench, perform push-ups targeting upper chest' },
  ],
  Pull: [
    { name: 'Pull-ups / Lat Pulldown', sets: 4, reps: '6-10', rest: '90s', category: 'strength', muscles: 'Lats, Biceps, Upper Back', instructions: 'Grip bar wider than shoulders, pull chest to bar, lower with control' },
    { name: 'Bent-over Rows', sets: 4, reps: '8-12', rest: '75s', category: 'strength', muscles: 'Back, Biceps, Rear Delts', instructions: 'Hinge at hips, pull bar to lower chest, squeeze shoulder blades' },
    { name: 'Bicep Curls', sets: 3, reps: '12-15', rest: '60s', category: 'strength', muscles: 'Biceps', instructions: 'Stand with dumbbells at sides, curl up keeping elbows fixed' },
    { name: 'Face Pulls', sets: 3, reps: '15-20', rest: '60s', category: 'strength', muscles: 'Rear Delts, Upper Back', instructions: 'Use cable machine, pull rope to face level, external rotate wrists' },
    { name: 'Seated Row', sets: 3, reps: '10-12', rest: '75s', category: 'strength', muscles: 'Mid Back, Biceps', instructions: 'Sit at cable row, pull handle to belly button, squeeze back' },
  ],
  Legs: [
    { name: 'Squats', sets: 4, reps: '8-12', rest: '90s', category: 'strength', muscles: 'Quads, Glutes, Hamstrings', instructions: 'Feet shoulder-width, squat until thighs parallel to floor, drive through heels' },
    { name: 'Romanian Deadlift', sets: 3, reps: '10-12', rest: '90s', category: 'strength', muscles: 'Hamstrings, Glutes, Lower Back', instructions: 'Hinge at hips with slight knee bend, lower bar along legs, return to standing' },
    { name: 'Lunges', sets: 3, reps: '12 each', rest: '60s', category: 'strength', muscles: 'Quads, Glutes', instructions: 'Step forward, lower rear knee toward floor, return and alternate legs' },
    { name: 'Leg Press', sets: 4, reps: '10-15', rest: '75s', category: 'strength', muscles: 'Quads, Glutes', instructions: 'Press platform away until legs nearly straight, lower with control' },
    { name: 'Calf Raises', sets: 4, reps: '15-20', rest: '45s', category: 'strength', muscles: 'Calves', instructions: 'Stand on edge of step, raise heels as high as possible, lower slowly' },
  ],
  'Full Body': [
    { name: 'Deadlift', sets: 4, reps: '5-8', rest: '120s', category: 'strength', muscles: 'Full Body', instructions: 'Feet hip-width, grip bar outside legs, drive hips forward to stand, lower with control' },
    { name: 'Squat', sets: 4, reps: '8-12', rest: '90s', category: 'strength', muscles: 'Legs, Core', instructions: 'Barbell on upper back, squat to parallel, drive back up through heels' },
    { name: 'Push-ups', sets: 3, reps: '12-15', rest: '60s', category: 'strength', muscles: 'Chest, Triceps', instructions: 'Hands shoulder-width, lower chest to floor, push back up' },
    { name: 'Dumbbell Row', sets: 3, reps: '12 each', rest: '60s', category: 'strength', muscles: 'Back, Biceps', instructions: 'One hand on bench, pull dumbbell to hip, squeeze back at top' },
    { name: 'Plank', sets: 3, duration: '45-60s', rest: '45s', category: 'strength', muscles: 'Core', instructions: 'Hold push-up position, body straight from head to heels' },
  ],
  'Upper Body': [
    { name: 'Bench Press', sets: 4, reps: '8-10', rest: '90s', category: 'strength', muscles: 'Chest, Triceps', instructions: 'Barbell press on flat bench, lower to chest, press explosively' },
    { name: 'Pull-ups', sets: 4, reps: '6-10', rest: '90s', category: 'strength', muscles: 'Back, Biceps', instructions: 'Overhand grip, pull chin above bar, lower with 3s eccentric' },
    { name: 'Shoulder Press', sets: 3, reps: '10-12', rest: '75s', category: 'strength', muscles: 'Shoulders', instructions: 'Press dumbbells overhead, keep core tight' },
    { name: 'Dips', sets: 3, reps: '10-15', rest: '75s', category: 'strength', muscles: 'Triceps, Chest', instructions: 'Lower until elbows at 90°, drive back up to full extension' },
    { name: 'Bicep Curls', sets: 3, reps: '12-15', rest: '60s', category: 'strength', muscles: 'Biceps', instructions: 'Curl dumbbells with controlled movement, squeeze at top' },
  ],
  'Lower Body': [
    { name: 'Back Squats', sets: 4, reps: '6-10', rest: '90s', category: 'strength', muscles: 'Quads, Glutes', instructions: 'Bar on upper traps, squat to parallel, drive through heels' },
    { name: 'Romanian Deadlift', sets: 4, reps: '10-12', rest: '90s', category: 'strength', muscles: 'Hamstrings, Glutes', instructions: 'Hip hinge movement, keep bar close to legs throughout' },
    { name: 'Leg Press', sets: 3, reps: '12-15', rest: '75s', category: 'strength', muscles: 'Quads', instructions: 'Full range of motion, don\'t lock knees at top' },
    { name: 'Walking Lunges', sets: 3, reps: '10 each', rest: '60s', category: 'strength', muscles: 'Quads, Glutes, Balance', instructions: 'Step forward into lunge, push through front heel to stand' },
    { name: 'Hip Thrusts', sets: 4, reps: '12-15', rest: '60s', category: 'strength', muscles: 'Glutes, Hamstrings', instructions: 'Shoulders on bench, drive hips up with barbell, squeeze glutes at top' },
  ],
  Cardio: [
    { name: 'Treadmill Run', duration: '20-30 min', intensity: 'Moderate (65-75% MHR)', category: 'cardio', muscles: 'Full Body, Cardiovascular', instructions: 'Maintain comfortable pace where you can hold a conversation but feel challenged' },
    { name: 'Jump Rope', sets: 5, duration: '3 min on / 1 min rest', category: 'cardio', muscles: 'Full Body', instructions: 'Keep elbows at sides, rotate wrists, land softly on balls of feet' },
    { name: 'Cycling (Stationary)', duration: '25-35 min', intensity: 'Moderate resistance', category: 'cardio', muscles: 'Legs, Cardiovascular', instructions: 'Maintain 80-100 RPM, adjust resistance to stay in aerobic zone' },
    { name: 'Stair Climber', duration: '20 min', intensity: 'Steady pace', category: 'cardio', muscles: 'Glutes, Quads, Calves', instructions: 'Step fully onto each step, stand tall, avoid hanging on handrails' },
  ],
  HIIT: [
    { name: 'Burpees', sets: 4, reps: '10', rest: '30s', category: 'cardio', muscles: 'Full Body', instructions: 'Drop to floor, push up, jump feet to hands, jump with arms overhead' },
    { name: 'Box Jumps', sets: 4, reps: '8', rest: '45s', category: 'cardio', muscles: 'Legs, Power', instructions: 'Jump explosively onto box, step down carefully, reset and repeat' },
    { name: 'Mountain Climbers', sets: 4, duration: '30s', rest: '30s', category: 'cardio', muscles: 'Core, Shoulders', instructions: 'In push-up position, drive knees to chest alternately at speed' },
    { name: 'Sprint Intervals', sets: 8, duration: '20s sprint / 40s walk', category: 'cardio', muscles: 'Full Body', instructions: 'Sprint at 90% effort, recover with slow walk, repeat' },
  ],
  'Yoga/Flexibility': [
    { name: 'Sun Salutations', sets: 3, duration: '5 min', category: 'flexibility', muscles: 'Full Body, Spine', instructions: 'Flow through sequence: Mountain → Forward Fold → Plank → Cobra → Downdog' },
    { name: 'Hip Flexor Stretch', sets: 2, duration: '60s each', category: 'flexibility', muscles: 'Hip Flexors', instructions: 'Lunge position, lower rear knee, push hips forward, hold' },
    { name: 'Hamstring Stretch', sets: 2, duration: '60s each', category: 'flexibility', muscles: 'Hamstrings', instructions: 'Seated or standing, reach for toes with straight legs, hold' },
    { name: 'Foam Rolling', duration: '10-15 min', category: 'flexibility', muscles: 'Multiple muscle groups', instructions: 'Slowly roll over tight areas, pause on tender spots for 20-30s' },
    { name: "Child's Pose", sets: 1, duration: '2-3 min', category: 'flexibility', muscles: 'Back, Hips, Shoulders', instructions: 'Kneel and reach arms forward, rest forehead on mat, breathe deeply' },
  ],
};

/**
 * Generate a weekly workout plan based on user goal and activity level
 */
async function generateWorkoutPlan(goal, activityLevel) {
  const goalKey = goal || 'maintain';
  const actKey = activityLevel || 'moderately_active';

  const splitConfig = WORKOUT_SPLITS[goalKey]?.[actKey] || WORKOUT_SPLITS.maintain.moderately_active;

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const weeklyPlan = days.map((day, idx) => {
    const dayType = splitConfig.split[idx];
    const isRest = dayType === 'Rest';

    if (isRest) {
      return {
        day,
        type: 'Rest Day',
        focus: 'Recovery',
        exercises: [],
        estimatedDuration: 0,
        tips: ['Light walking is fine', 'Stay hydrated', 'Get 7-9 hours of sleep'],
      };
    }

    // Handle compound day types like 'Push + Pull'
    const dayTypes = dayType.includes('/') ? dayType.split('/') : dayType.split(' + ');
    let exercises = [];
    dayTypes.forEach((t) => {
      const t2 = t.trim();
      const exList = EXERCISE_DB[t2] || EXERCISE_DB['Full Body'];
      exercises = [...exercises, ...exList.slice(0, Math.ceil(4 / dayTypes.length))];
    });

    // Deduplicate
    const seen = new Set();
    exercises = exercises.filter((e) => {
      if (seen.has(e.name)) return false;
      seen.add(e.name);
      return true;
    });

    const isCardio = ['Cardio', 'HIIT', 'LISS Cardio'].includes(dayType);
    const estimatedDuration = isCardio ? 35 : exercises.length * 8;

    return {
      day,
      type: dayType,
      focus: dayType,
      exercises,
      estimatedDuration,
      tips: getWorkoutTips(goalKey, dayType),
    };
  });

  return {
    splitName: splitConfig.type,
    daysPerWeek: splitConfig.days,
    goal: goalKey,
    activityLevel: actKey,
    weeklyPlan,
  };
}

function getWorkoutTips(goal, dayType) {
  const tips = {
    strength: [
      'Warm up 5-10 min before lifting',
      'Focus on form over weight',
      'Progressive overload: add 2.5-5kg when you can do all reps',
    ],
    cardio: [
      'Stay in aerobic zone (60-75% max heart rate)',
      'Drink water throughout',
      'Cool down with 5 min easy walking',
    ],
    hiit: [
      'Give maximum effort during work intervals',
      'Full recovery during rest periods',
      'Limit to 2-3x per week',
    ],
  };

  if (dayType.includes('HIIT')) return tips.hiit;
  if (dayType === 'Cardio' || dayType === 'LISS Cardio') return tips.cardio;
  return tips.strength;
}

export { generateWorkoutPlan, EXERCISE_DB };
