import mongoose from 'mongoose';

const mealPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    plan: {
      breakfast: { name: String, description: String, calories: Number, protein: Number, carbs: Number, fat: Number, ingredients: [String], prepSteps: [String], portionSize: String },
      lunch:     { name: String, description: String, calories: Number, protein: Number, carbs: Number, fat: Number, ingredients: [String], prepSteps: [String], portionSize: String },
      dinner:    { name: String, description: String, calories: Number, protein: Number, carbs: Number, fat: Number, ingredients: [String], prepSteps: [String], portionSize: String },
      snacks:    { name: String, description: String, calories: Number, protein: Number, carbs: Number, fat: Number, ingredients: [String], prepSteps: [String], portionSize: String },
    },
    aiGenerated: { type: Boolean, default: true },
    targetCalories: Number,
  },
  { timestamps: true }
);

mealPlanSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model('MealPlan', mealPlanSchema);
