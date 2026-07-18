import express from 'express';
import auth from '../middleware/auth.js';
import { searchFoods } from '../services/usdaService.js';

const router = express.Router();

// @GET /api/food/search?q=chicken
router.get('/search', auth, async (req, res) => {
  try {
    const { q, limit } = req.query;
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Query must be at least 2 characters' });
    }

    const foods = await searchFoods(q.trim(), parseInt(limit) || 10);
    res.json({ success: true, foods });
  } catch (err) {
    console.error('Food search error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
