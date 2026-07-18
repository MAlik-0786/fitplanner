import express from 'express';
import auth from '../middleware/auth.js';
import PDFDocument from 'pdfkit';
import Profile from '../models/Profile.js';
import MealLog from '../models/MealLog.js';
import DailyLog from '../models/DailyLog.js';
import WorkoutLog from '../models/WorkoutLog.js';

const router = express.Router();

// @GET /api/export/weekly — download PDF weekly report
router.get('/weekly', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const user = req.user;

    // Get last 7 days
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    const [profile, mealLogs, dailyLogs, workoutLogs] = await Promise.all([
      Profile.findOne({ userId }),
      MealLog.find({ userId, date: { $in: dates } }),
      DailyLog.find({ userId, date: { $in: dates } }),
      WorkoutLog.find({ userId, date: { $in: dates } }),
    ]);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=fitplanner-report-${dates[0]}-to-${dates[6]}.pdf`);
    doc.pipe(res);

    // Header
    doc.fontSize(24).fillColor('#6366f1').text('FitPlanner Weekly Report', { align: 'center' });
    doc.fontSize(12).fillColor('#6b7280').text(`${dates[0]} to ${dates[6]}`, { align: 'center' });
    doc.fontSize(14).fillColor('#111827').text(`\nName: ${user.name}`, { align: 'left' });
    doc.moveDown();

    // Profile stats
    if (profile) {
      doc.fontSize(16).fillColor('#6366f1').text('Health Stats');
      doc.fontSize(11).fillColor('#374151');
      doc.text(`BMI: ${profile.bmi} (${profile.bmiCategory})`);
      doc.text(`Daily Calorie Target: ${profile.dailyCalorieTarget} kcal`);
      doc.text(`Goal: ${profile.goal?.replace('_', ' ')}`);
      doc.moveDown();
    }

    // Daily summary table
    doc.fontSize(16).fillColor('#6366f1').text('Daily Summary');
    doc.moveDown(0.5);

    dates.forEach((date) => {
      const dayMeals = mealLogs.filter((m) => m.date === date);
      const dayLog = dailyLogs.find((d) => d.date === date);
      const dayWorkouts = workoutLogs.filter((w) => w.date === date);
      const totalCal = dayMeals.reduce((s, m) => s + (m.calories || 0), 0);

      doc.fontSize(12).fillColor('#1f2937').text(date, { underline: true });
      doc.fontSize(10).fillColor('#374151');
      doc.text(`  Calories: ${totalCal} / ${profile?.dailyCalorieTarget || '-'} kcal`);
      doc.text(`  Water: ${dayLog?.water_ml || 0} ml`);
      if (dayLog?.weight_kg) doc.text(`  Weight: ${dayLog.weight_kg} kg`);
      doc.text(`  Workouts: ${dayWorkouts.length}`);
      doc.moveDown(0.3);
    });

    // Meals logged
    doc.addPage();
    doc.fontSize(16).fillColor('#6366f1').text('Meals Logged This Week');
    doc.moveDown(0.5);

    dates.forEach((date) => {
      const dayMeals = mealLogs.filter((m) => m.date === date);
      if (!dayMeals.length) return;
      doc.fontSize(12).fillColor('#1f2937').text(date, { underline: true });
      dayMeals.forEach((m) => {
        doc.fontSize(10).fillColor('#374151')
          .text(`  [${m.mealType}] ${m.foodName} — ${m.calories} kcal | P: ${m.protein}g | C: ${m.carbs}g | F: ${m.fat}g`);
      });
      doc.moveDown(0.3);
    });

    // Disclaimer
    doc.fontSize(8).fillColor('#9ca3af').text(
      '\n\nDisclaimer: This report provides general fitness guidance and is not a substitute for professional medical or dietary advice.',
      { align: 'center' }
    );

    doc.end();
  } catch (err) {
    console.error('PDF export error:', err);
    res.status(500).json({ success: false, message: 'Failed to generate PDF' });
  }
});

export default router;
