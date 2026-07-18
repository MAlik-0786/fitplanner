import express from 'express';
import auth from '../middleware/auth.js';
import Profile from '../models/Profile.js';
import MealLog from '../models/MealLog.js';
import DailyLog from '../models/DailyLog.js';
import WorkoutLog from '../models/WorkoutLog.js';

const router = express.Router();

// @GET /api/dashboard/today
router.get('/today', auth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const userId = req.user._id;

    const [profile, mealLogs, dailyLog, workoutLogs] = await Promise.all([
      Profile.findOne({ userId }),
      MealLog.find({ userId, date: today }),
      DailyLog.findOne({ userId, date: today }),
      WorkoutLog.find({ userId, date: today }),
    ]);

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    // Aggregate meal nutrition
    const consumed = mealLogs.reduce(
      (acc, log) => ({
        calories: acc.calories + (log.calories || 0),
        protein: acc.protein + (log.protein || 0),
        carbs: acc.carbs + (log.carbs || 0),
        fat: acc.fat + (log.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    // Calculate streak
    const streak = await calculateStreak(userId);

    res.json({
      success: true,
      data: {
        date: today,
        targets: {
          calories: profile.dailyCalorieTarget,
          protein: profile.macros?.protein_g,
          carbs: profile.macros?.carbs_g,
          fat: profile.macros?.fat_g,
          water: profile.waterTarget_ml,
        },
        consumed,
        water_ml: dailyLog?.water_ml || 0,
        weight_kg: dailyLog?.weight_kg || null,
        workoutsToday: workoutLogs.length,
        streak,
        bmi: profile.bmi,
        bmiCategory: profile.bmiCategory,
        goal: profile.goal,
        mealLogs,
        workoutLogs,
      },
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @GET /api/dashboard/stats?range=7
router.get('/stats', auth, async (req, res) => {
  try {
    const range = parseInt(req.query.range) || 7;
    const userId = req.user._id;
    const dates = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    const [dailyLogs, mealLogs, workoutLogs, profile] = await Promise.all([
      DailyLog.find({ userId, date: { $in: dates } }),
      MealLog.find({ userId, date: { $in: dates } }),
      WorkoutLog.find({ userId, date: { $in: dates } }),
      Profile.findOne({ userId }),
    ]);

    const stats = dates.map((date) => {
      const dayMeals = mealLogs.filter((m) => m.date === date);
      const dayLog = dailyLogs.find((d) => d.date === date);
      const dayWorkouts = workoutLogs.filter((w) => w.date === date);

      const calories = dayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);

      return {
        date,
        calories,
        target: profile?.dailyCalorieTarget || 2000,
        water_ml: dayLog?.water_ml || 0,
        weight_kg: dayLog?.weight_kg || null,
        workouts: dayWorkouts.length,
        caloriesBurned: dayWorkouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0),
      };
    });

    res.json({ success: true, stats, range });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

async function calculateStreak(userId) {
  try {
    const logs = await DailyLog.find({ userId })
      .sort({ date: -1 })
      .select('date')
      .limit(90);

    if (!logs.length) return 0;

    let streak = 0;
    const today = new Date().toISOString().split('T')[0];
    let currentDate = today;

    for (const log of logs) {
      if (log.date === currentDate) {
        streak++;
        const d = new Date(currentDate);
        d.setDate(d.getDate() - 1);
        currentDate = d.toISOString().split('T')[0];
      } else {
        break;
      }
    }

    return streak;
  } catch {
    return 0;
  }
}

export default router;
