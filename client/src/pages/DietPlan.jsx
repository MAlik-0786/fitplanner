import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { RefreshCw, ChefHat, X, CheckCircle, Sparkles } from 'lucide-react';
import api from '../api/client';

const MEAL_COLORS = {
  breakfast: { color: '#f59e0b', emoji: '🌅', label: 'Breakfast' },
  lunch:     { color: '#10b981', emoji: '☀️',  label: 'Lunch'     },
  dinner:    { color: '#6366f1', emoji: '🌙',  label: 'Dinner'    },
  snacks:    { color: '#06b6d4', emoji: '🍎',  label: 'Snacks'    },
};

/* ─── Recipe modal ──────────────────────────────────────────────────── */
function RecipeModal({ meal, mealType, onClose }) {
  const meta = MEAL_COLORS[mealType];
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span style={{ fontSize: 18 }}>{meta.emoji}</span>
            <span className="modal-title" style={{ marginLeft: 10 }}>{meal.name}</span>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-muted)', padding: 4, borderRadius: 6 }} className="btn-ghost">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>{meal.description}</p>

          {/* Macros */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
            {[
              { label: 'Calories', value: `${meal.calories} kcal`, icon: '🔥' },
              { label: 'Protein',  value: `${meal.protein}g`,      icon: '💪' },
              { label: 'Carbs',    value: `${meal.carbs}g`,        icon: '🌾' },
              { label: 'Fat',      value: `${meal.fat}g`,          icon: '🥑' },
            ].map((m) => (
              <div key={m.label} style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '10px 14px', textAlign: 'center', flex: '1 1 80px' }}>
                <div style={{ fontSize: 20 }}>{m.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2 }}>{m.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.label}</div>
              </div>
            ))}
          </div>

          {/* Ingredients */}
          {meal.ingredients?.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">🛒 Ingredients</div>
              <div className="ingredient-list">
                {meal.ingredients.map((ing, i) => (
                  <div key={i} className="ingredient-item">
                    <div className="ingredient-bullet" />
                    <span>{ing}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prep Steps */}
          {meal.prepSteps?.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">👨‍🍳 How to Prepare</div>
              {meal.prepSteps.map((step, i) => (
                <div key={i} className="prep-step">
                  <div className="prep-number">{i + 1}</div>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}

          {meal.portionSize && (
            <div style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              📏 Portion size: <strong>{meal.portionSize}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Meal card ─────────────────────────────────────────────────────── */
function MealCard({ mealType, meal, onRegenerate, onComplete, regenerating, completing, isCompleted }) {
  const meta = MEAL_COLORS[mealType];
  const [showRecipe, setShowRecipe] = useState(false);

  if (!meal) return (
    <div className="meal-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>🍽️</div>
      <div>No meal generated yet</div>
    </div>
  );

  return (
    <>
      <div className="meal-card" style={{ opacity: isCompleted ? 0.85 : 1, transition: 'opacity 0.3s' }}>
        <div className="meal-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>{meta.emoji}</span>
            <span className="meal-type-badge" style={{ color: meta.color }}>{meta.label}</span>
            {isCompleted && (
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)', background: 'rgba(16,185,129,0.12)', padding: '2px 8px', borderRadius: 20 }}>
                ✓ Done
              </span>
            )}
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: meta.color }}>{meal.calories} kcal</span>
        </div>

        <div className="meal-card-body">
          <h3 className="meal-name">{meal.name}</h3>
          <p className="meal-description">{meal.description}</p>
          {meal.portionSize && <p className="meal-portion">📏 {meal.portionSize}</p>}

          <div className="meal-macros">
            <span className="macro-chip">💪 {meal.protein}g protein</span>
            <span className="macro-chip">🌾 {meal.carbs}g carbs</span>
            <span className="macro-chip">🥑 {meal.fat}g fat</span>
          </div>
        </div>

        <div className="meal-card-footer" style={{ flexWrap: 'wrap', gap: 8 }}>
          {/* Mark Complete */}
          {isCompleted ? (
            <button
              className="btn btn-sm"
              disabled
              style={{ flex: 2, background: 'rgba(16,185,129,0.15)', color: 'var(--success)', border: '1px solid rgba(16,185,129,0.3)', cursor: 'default' }}
            >
              <CheckCircle size={14} /> Completed ✓
            </button>
          ) : (
            <button
              className="btn btn-primary btn-sm"
              style={{ flex: 2 }}
              onClick={() => onComplete(mealType, meal)}
              disabled={completing === mealType}
            >
              <CheckCircle size={14} />
              {completing === mealType ? 'Logging…' : 'Mark Complete'}
            </button>
          )}

          {/* View Recipe */}
          <button className="btn btn-secondary btn-sm" onClick={() => setShowRecipe(true)} style={{ flex: 1 }}>
            <ChefHat size={14} /> Recipe
          </button>

          {/* Regenerate */}
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onRegenerate(mealType)}
            disabled={regenerating === mealType}
            title="Regenerate this meal"
            style={{ flex: 1 }}
          >
            <RefreshCw size={14} className={regenerating === mealType ? 'spin' : ''} />
            {regenerating === mealType ? '…' : 'Regen'}
          </button>
        </div>
      </div>

      {showRecipe && <RecipeModal meal={meal} mealType={mealType} onClose={() => setShowRecipe(false)} />}
    </>
  );
}

/* ─── Empty state (no plan yet) ─────────────────────────────────────── */
function NoPlanCard({ onGenerate, generating }) {
  return (
    <div style={{
      gridColumn: '1 / -1',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '64px 24px',
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-lg)',
      border: '2px dashed var(--border)',
      textAlign: 'center',
      gap: 20,
    }}>
      <div style={{ fontSize: 64 }}>🍽️</div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>No Meal Plan for Today</div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 14, maxWidth: 380, margin: '0 auto' }}>
          Your personalized AI-powered meal plan hasn't been generated yet. Click below to create one based on your nutrition goals.
        </div>
      </div>
      <button
        className="btn btn-primary"
        style={{ gap: 8, padding: '14px 32px', fontSize: 15, fontWeight: 700 }}
        onClick={onGenerate}
        disabled={generating}
      >
        <Sparkles size={18} />
        {generating ? 'Generating Your Plan…' : 'Generate My Diet Plan'}
      </button>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: -8 }}>
        ✨ Saved to your account — won't regenerate unless you request it
      </p>
    </div>
  );
}

/* ─── Main page ─────────────────────────────────────────────────────── */
export default function DietPlan() {
  const [mealPlan, setMealPlan] = useState(null);
  const [loggedMeals, setLoggedMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [regenerating, setRegenerating] = useState(null);
  const [completing, setCompleting] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [planRes, logsRes] = await Promise.all([
        api.get('/plans/diet'),
        api.get(`/logs/meals?date=${today}`),
      ]);
      setMealPlan(planRes.data.mealPlan);
      setLoggedMeals(logsRes.data.logs || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load diet plan');
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* Generate plan explicitly */
  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/plans/diet', { date: today });
      setMealPlan(res.data.mealPlan);
      toast.success('Your meal plan is ready! 🍽️');
    } catch {
      toast.error('Failed to generate meal plan');
    } finally {
      setGenerating(false);
    }
  };

  /* Regenerate a single meal slot */
  const handleRegenerate = async (mealType) => {
    setRegenerating(mealType);
    try {
      const res = await api.post(`/plans/diet/regenerate/${mealType}`, { date: today });
      setMealPlan(res.data.mealPlan);
      toast.success(`${mealType} regenerated! 🎲`);
    } catch {
      toast.error('Failed to regenerate meal');
    } finally {
      setRegenerating(null);
    }
  };

  /* Regenerate full plan */
  const handleRegenerateAll = async () => {
    setLoading(true);
    try {
      await api.delete(`/plans/diet?date=${today}`);
      await handleGenerate();
    } catch {
      toast.error('Failed to regenerate plan');
    } finally {
      setLoading(false);
    }
  };

  /* Mark a meal as complete → log it */
  const handleCompleteMeal = async (mealType, meal) => {
    setCompleting(mealType);
    try {
      await api.post('/logs/meals', {
        date: today,
        mealType,
        foodName: meal.name,
        portionGrams: 100,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
      });

      // Refresh logged meals to reflect completion
      const logsRes = await api.get(`/logs/meals?date=${today}`);
      setLoggedMeals(logsRes.data.logs || []);

      toast.success(`${MEAL_COLORS[mealType].label} logged! 🎉 Dashboard updated.`);
    } catch {
      toast.error('Failed to log meal');
    } finally {
      setCompleting(null);
    }
  };

  /* Is this meal type already logged today? */
  const isMealCompleted = (mealType, mealName) =>
    loggedMeals.some((l) => l.mealType === mealType && l.foodName === mealName);

  const plan = mealPlan?.plan || {};
  const totalCal  = Object.values(plan).reduce((s, m) => s + (m?.calories || 0), 0);
  const totalProt = Object.values(plan).reduce((s, m) => s + (m?.protein  || 0), 0);
  const totalCarb = Object.values(plan).reduce((s, m) => s + (m?.carbs    || 0), 0);
  const totalFat  = Object.values(plan).reduce((s, m) => s + (m?.fat      || 0), 0);

  if (loading) return <div className="loading-overlay"><div className="loading-spinner" /></div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Today's Diet Plan 🍽️</h1>
          <p className="page-subtitle">
            {mealPlan
              ? `${mealPlan.aiGenerated ? '✨ AI-generated' : '📋 Curated'} · ${totalCal} kcal total`
              : 'Generate your personalized plan below'}
          </p>
        </div>
        {mealPlan && (
          <button className="btn btn-secondary" onClick={handleRegenerateAll} disabled={loading || generating}>
            <RefreshCw size={16} /> Regenerate All
          </button>
        )}
      </div>

      {/* Meal grid / no-plan state */}
      <div className="meal-grid">
        {!mealPlan ? (
          <NoPlanCard onGenerate={handleGenerate} generating={generating} />
        ) : (
          ['breakfast', 'lunch', 'dinner', 'snacks'].map((type) => (
            <MealCard
              key={type}
              mealType={type}
              meal={plan[type]}
              onRegenerate={handleRegenerate}
              onComplete={handleCompleteMeal}
              regenerating={regenerating}
              completing={completing}
              isCompleted={isMealCompleted(type, plan[type]?.name)}
            />
          ))
        )}
      </div>

      {/* Daily totals */}
      {mealPlan && (
        <div className="card" style={{ marginTop: 24 }}>
          <div className="stat-label" style={{ marginBottom: 14 }}>Daily Totals</div>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            {[
              { label: 'Total Calories', value: `${totalCal} kcal`,  icon: '🔥' },
              { label: 'Total Protein',  value: `${totalProt}g`,     icon: '💪' },
              { label: 'Total Carbs',    value: `${totalCarb}g`,     icon: '🌾' },
              { label: 'Total Fat',      value: `${totalFat}g`,      icon: '🥑' },
            ].map((item) => (
              <div key={item.label} style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '12px 18px', textAlign: 'center', flex: '1 1 120px' }}>
                <div style={{ fontSize: 22 }}>{item.icon}</div>
                <div style={{ fontWeight: 800, fontSize: 18, marginTop: 4 }}>{item.value}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="disclaimer" style={{ marginTop: 20 }}>
        ⚠️ Meal plans are AI-generated suggestions. Actual nutritional values may vary. Consult a registered dietitian for medical dietary advice.
      </div>
    </div>
  );
}
