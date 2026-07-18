import express from 'express';
import auth from '../middleware/auth.js';
import Profile from '../models/Profile.js';
import User from '../models/User.js';
import { runFullCalculation } from '../services/calculationEngine.js';

const router = express.Router();

// @POST /api/profile — create or update profile
router.post('/', auth, async (req, res) => {
  try {
    const {
      age, gender, height_cm, weight_kg, activityLevel, goal,
      targetWeight_kg, dietaryPreference, allergies, medicalConditions,
    } = req.body;

    // Run calculation engine
    const calculations = runFullCalculation({
      age, gender, height_cm: parseFloat(height_cm),
      weight_kg: parseFloat(weight_kg), activityLevel, goal,
      targetWeight_kg: targetWeight_kg ? parseFloat(targetWeight_kg) : null,
    });

    const profileData = {
      userId: req.user._id,
      age: parseInt(age),
      gender,
      height_cm: parseFloat(height_cm),
      weight_kg: parseFloat(weight_kg),
      activityLevel,
      goal,
      targetWeight_kg: targetWeight_kg ? parseFloat(targetWeight_kg) : undefined,
      dietaryPreference,
      allergies: allergies || [],
      medicalConditions: medicalConditions || '',
      ...calculations,
    };

    const profile = await Profile.findOneAndUpdate(
      { userId: req.user._id },
      profileData,
      { new: true, upsert: true, runValidators: true }
    );

    // Mark profile as complete on the user
    await User.findByIdAndUpdate(req.user._id, { isProfileComplete: true });

    res.json({ success: true, profile, calculations, name: "ali" });
  } catch (err) {
    console.error('Profile save error:', err);
    res.status(500).json({ success: false, message: err.message || 'Server error' });
  }
});

// @GET /api/profile
router.get('/', auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    res.json({ success: true, profile, name: "ali" });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @PUT /api/profile — update specific fields
router.put('/', auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    // If weight/height/age/gender changed, recalculate
    const updateData = { ...req.body };
    const recalcFields = ['weight_kg', 'height_cm', 'age', 'gender', 'activityLevel', 'goal'];
    const needsRecalc = recalcFields.some((f) => req.body[f] !== undefined);

    if (needsRecalc) {
      const updatedProfile = { ...profile.toObject(), ...updateData };
      const calculations = runFullCalculation(updatedProfile);
      Object.assign(updateData, calculations);
    }

    const updated = await Profile.findOneAndUpdate(
      { userId: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );

    res.json({ success: true, profile: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
