import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    age: { type: Number, required: true, min: 10, max: 120 },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    height_cm: { type: Number, required: true, min: 50, max: 300 },
    weight_kg: { type: Number, required: true, min: 20, max: 500 },
    activityLevel: {
      type: String,
      enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'],
      required: true,
    },
    goal: { type: String, enum: ['lose_weight', 'gain_weight', 'maintain'], required: true },
    targetWeight_kg: { type: Number },
    dietaryPreference: {
      type: String,
      enum: ['non_vegetarian', 'vegetarian', 'vegan', 'eggetarian'],
      default: 'non_vegetarian',
    },
    allergies: [{ type: String }],
    medicalConditions: { type: String, default: '' },
    bmi: { type: Number },
    bmiCategory: { type: String },
    bmr: { type: Number },
    tdee: { type: Number },
    dailyCalorieTarget: { type: Number },
    macros: {
      protein_g: Number, carbs_g: Number, fat_g: Number,
      protein_cal: Number, carbs_cal: Number, fat_cal: Number,
    },
    waterTarget_ml: { type: Number, default: 2500 },
  },
  { timestamps: true }
);

export default mongoose.model('Profile', profileSchema);
