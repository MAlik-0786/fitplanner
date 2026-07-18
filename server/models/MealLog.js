import mongoose from 'mongoose';

const mealLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    mealType: { type: String, enum: ['breakfast', 'lunch', 'dinner', 'snacks'], required: true },
    foodName: { type: String, required: true },
    portionGrams: { type: Number, default: 100 },
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    fdcId: { type: String },
  },
  { timestamps: true }
);

mealLogSchema.index({ userId: 1, date: 1 });

export default mongoose.model('MealLog', mealLogSchema);
