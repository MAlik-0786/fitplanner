import express from 'express';
import auth from '../middleware/auth.js';
import MealLog from '../models/MealLog.js';
import DailyLog from '../models/DailyLog.js';
import WorkoutLog from '../models/WorkoutLog.js';

const router = express.Router();

// ─── MEAL LOGS ───────────────────────────────────────────────────────────────

// @GET /api/logs/meals?date=YYYY-MM-DD
router.get('/meals', auth, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const logs = await MealLog.find({ userId: req.user._id, date }).sort({ createdAt: 1 });
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @POST /api/logs/meals
router.post('/meals', auth, async (req, res) => {
  try {
    const { date, mealType, foodName, portionGrams, calories, protein, carbs, fat, fdcId } = req.body;

    if (!foodName || !mealType) {
      return res.status(400).json({ success: false, message: 'Food name and meal type are required' });
    }

    const log = await MealLog.create({
      userId: req.user._id,
      date: date || new Date().toISOString().split('T')[0],
      mealType,
      foodName,
      portionGrams: portionGrams || 100,
      calories: Math.round(calories || 0),
      protein: Math.round((protein || 0) * 10) / 10,
      carbs: Math.round((carbs || 0) * 10) / 10,
      fat: Math.round((fat || 0) * 10) / 10,
      fdcId,
    });

    res.status(201).json({ success: true, log });
  } catch (err) {
    console.error('Meal log error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @DELETE /api/logs/meals/:id
router.delete('/meals/:id', auth, async (req, res) => {
  try {
    const log = await MealLog.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });
    res.json({ success: true, message: 'Meal log deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── WATER LOGS ──────────────────────────────────────────────────────────────

// @POST /api/logs/water
router.post('/water', auth, async (req, res) => {
  try {
    const { date, water_ml } = req.body;
    const logDate = date || new Date().toISOString().split('T')[0];

    const log = await DailyLog.findOneAndUpdate(
      { userId: req.user._id, date: logDate },
      { $inc: { water_ml: parseInt(water_ml) || 250 } },
      { new: true, upsert: true }
    );

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @PUT /api/logs/water/set — set exact value
router.put('/water/set', auth, async (req, res) => {
  try {
    const { date, water_ml } = req.body;
    const logDate = date || new Date().toISOString().split('T')[0];

    const log = await DailyLog.findOneAndUpdate(
      { userId: req.user._id, date: logDate },
      { water_ml: parseInt(water_ml) || 0 },
      { new: true, upsert: true }
    );

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── WEIGHT LOGS ─────────────────────────────────────────────────────────────

// @POST /api/logs/weight
router.post('/weight', auth, async (req, res) => {
  try {
    const { date, weight_kg } = req.body;
    if (!weight_kg) return res.status(400).json({ success: false, message: 'Weight is required' });

    const logDate = date || new Date().toISOString().split('T')[0];

    const log = await DailyLog.findOneAndUpdate(
      { userId: req.user._id, date: logDate },
      { weight_kg: parseFloat(weight_kg) },
      { new: true, upsert: true }
    );

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── WORKOUT LOGS ─────────────────────────────────────────────────────────────

// @GET /api/logs/workouts?date=YYYY-MM-DD
router.get('/workouts', auth, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const logs = await WorkoutLog.find({ userId: req.user._id, date }).sort({ createdAt: 1 });
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @POST /api/logs/workouts
router.post('/workouts', auth, async (req, res) => {
  try {
    const { date, exerciseName, category, duration_min, sets, reps, weight_kg, caloriesBurned, notes } = req.body;

    if (!exerciseName) {
      return res.status(400).json({ success: false, message: 'Exercise name is required' });
    }

    const log = await WorkoutLog.create({
      userId: req.user._id,
      date: date || new Date().toISOString().split('T')[0],
      exerciseName,
      category: category || 'other',
      duration_min: duration_min || 0,
      sets,
      reps,
      weight_kg,
      caloriesBurned: caloriesBurned || 0,
      notes: notes || '',
    });

    res.status(201).json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── HISTORY ─────────────────────────────────────────────────────────────────

// @GET /api/logs/history?range=30
router.get('/history', auth, async (req, res) => {
  try {
    const range = parseInt(req.query.range) || 30;
    const userId = req.user._id;

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - range);
    const fromStr = fromDate.toISOString().split('T')[0];

    const [dailyLogs, mealLogs, workoutLogs] = await Promise.all([
      DailyLog.find({ userId, date: { $gte: fromStr } }).sort({ date: 1 }),
      MealLog.find({ userId, date: { $gte: fromStr } }).sort({ date: 1 }),
      WorkoutLog.find({ userId, date: { $gte: fromStr } }).sort({ date: 1 }),
    ]);

    res.json({ success: true, dailyLogs, mealLogs, workoutLogs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
