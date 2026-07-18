import mongoose from 'mongoose';

const workoutLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    exerciseName: { type: String, required: true },
    category: { type: String, enum: ['strength', 'cardio', 'flexibility', 'other'], default: 'other' },
    duration_min: { type: Number, default: 0 },
    sets: { type: Number },
    reps: { type: Number },
    weight_kg: { type: Number },
    caloriesBurned: { type: Number, default: 0 },
    completed: { type: Boolean, default: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

workoutLogSchema.index({ userId: 1, date: 1 });

export default mongoose.model('WorkoutLog', workoutLogSchema);
