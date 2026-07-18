/**
 * Core health calculation engine
 * BMI, BMR (Mifflin-St Jeor), TDEE, macros
 */

export const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
};

export const BMI_CATEGORIES = [
  { max: 18.5, label: 'Underweight', color: '#60a5fa' },
  { max: 25.0, label: 'Normal weight', color: '#4ade80' },
  { max: 30.0, label: 'Overweight', color: '#facc15' },
  { max: Infinity, label: 'Obese', color: '#f87171' },
];

export function calcBMI(weight_kg, height_cm) {
  const height_m = height_cm / 100;
  return Math.round((weight_kg / (height_m * height_m)) * 10) / 10;
}

export function getBMICategory(bmi) {
  const cat = BMI_CATEGORIES.find((c) => bmi < c.max);
  return cat ? cat.label : 'Obese';
}

export function calcBMR(weight_kg, height_cm, age, gender) {
  const base = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  if (gender === 'male') return Math.round(base + 5);
  if (gender === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

export function calcTDEE(bmr, activityLevel) {
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] || 1.2));
}

export function calcDailyTarget(tdee, goal) {
  if (goal === 'lose_weight') return Math.max(1200, tdee - 500);
  if (goal === 'gain_weight') return tdee + 500;
  return tdee;
}

export function calcMacros(dailyCalories) {
  const protein_cal = Math.round(dailyCalories * 0.3);
  const carbs_cal   = Math.round(dailyCalories * 0.4);
  const fat_cal     = Math.round(dailyCalories * 0.3);
  return {
    protein_cal, carbs_cal, fat_cal,
    protein_g: Math.round(protein_cal / 4),
    carbs_g:   Math.round(carbs_cal / 4),
    fat_g:     Math.round(fat_cal / 9),
  };
}

export function calcWaterTarget(weight_kg) {
  return Math.round(weight_kg * 35);
}

export function runFullCalculation(profileData) {
  const { weight_kg, height_cm, age, gender, activityLevel, goal, targetWeight_kg } = profileData;
  const bmi              = calcBMI(weight_kg, height_cm);
  const bmiCategory      = getBMICategory(bmi);
  const bmr              = calcBMR(weight_kg, height_cm, age, gender);
  const tdee             = calcTDEE(bmr, activityLevel);
  const dailyCalorieTarget = calcDailyTarget(tdee, goal);
  const macros           = calcMacros(dailyCalorieTarget);
  const waterTarget_ml   = calcWaterTarget(weight_kg);
  const diff = targetWeight_kg ? Math.abs(weight_kg - targetWeight_kg) : 0;
  const timelineWeeks    = targetWeight_kg ? Math.ceil(diff / 0.5) : null;
  return { bmi, bmiCategory, bmr, tdee, dailyCalorieTarget, macros, waterTarget_ml, timelineWeeks };
}
