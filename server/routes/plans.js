import express from 'express';
import auth from '../middleware/auth.js';
import Profile from '../models/Profile.js';
import MealPlan from '../models/MealPlan.js';
import { generateMealPlan, regenerateSingleMeal } from '../services/geminiService.js';

const router = express.Router();

// @GET /api/plans/diet?date=YYYY-MM-DD
// Only fetches from DB — does NOT auto-generate
router.get('/diet', auth, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const userId = req.user._id;

    const mealPlan = await MealPlan.findOne({ userId, date });
    res.json({ success: true, mealPlan: mealPlan || null });
  } catch (err) {
    console.error('Diet plan fetch error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @POST /api/plans/diet — explicitly generate (or regenerate) a meal plan for a date
router.post('/diet', auth, async (req, res) => {
  try {
    const date = req.body.date || new Date().toISOString().split('T')[0];
    const userId = req.user._id;

    const profile = await Profile.findOne({ userId });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Complete your profile first' });
    }

    // Remove existing plan for this date so we get a fresh one
    await MealPlan.deleteOne({ userId, date });

    const { plan, aiGenerated } = await generateMealPlan(
      profile,
      profile.dailyCalorieTarget,
      profile.macros
    );

    const mealPlan = await MealPlan.create({
      userId,
      date,
      plan,
      aiGenerated,
      targetCalories: profile.dailyCalorieTarget,
    });

    res.json({ success: true, mealPlan });
  } catch (err) {
    console.error('Diet plan generate error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @POST /api/plans/diet/regenerate/:mealType
router.post('/diet/regenerate/:mealType', auth, async (req, res) => {
  try {
    const { mealType } = req.params;
    const validTypes = ['breakfast', 'lunch', 'dinner', 'snacks'];
    if (!validTypes.includes(mealType)) {
      return res.status(400).json({ success: false, message: 'Invalid meal type' });
    }

    const date = req.body.date || new Date().toISOString().split('T')[0];
    const userId = req.user._id;

    const [profile, mealPlan] = await Promise.all([
      Profile.findOne({ userId }),
      MealPlan.findOne({ userId, date }),
    ]);

    if (!profile || !mealPlan) {
      return res.status(404).json({ success: false, message: 'Plan not found' });
    }

    const newMeal = await regenerateSingleMeal(
      mealType,
      profile,
      profile.dailyCalorieTarget,
      profile.macros,
      mealPlan.plan
    );

    mealPlan.plan[mealType] = newMeal;
    mealPlan.markModified('plan');
    await mealPlan.save();

    res.json({ success: true, meal: newMeal, mealPlan });
  } catch (err) {
    console.error('Regenerate meal error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @DELETE /api/plans/diet — clear plan so it can be regenerated
router.delete('/diet', auth, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    await MealPlan.deleteOne({ userId: req.user._id, date });
    res.json({ success: true, message: 'Plan cleared' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
