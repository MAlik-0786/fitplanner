import express from 'express';
import auth from '../middleware/auth.js';
import Profile from '../models/Profile.js';
import { generateWorkoutPlan } from '../services/wgerService.js';

const router = express.Router();

// @GET /api/workouts/plan
router.get('/plan', auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Complete your profile first' });
    }

    const plan = await generateWorkoutPlan(profile.goal, profile.activityLevel);
    res.json({ success: true, plan });
  } catch (err) {
    console.error('Workout plan error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
