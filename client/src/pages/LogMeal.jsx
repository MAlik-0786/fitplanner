import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Search, Plus, Trash2, Utensils, Apple, Info, Calculator } from 'lucide-react';
import api from '../api/client';

const MEAL_TYPES = [
  { value: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { value: 'lunch', label: 'Lunch', emoji: '☀️' },
  { value: 'dinner', label: 'Dinner', emoji: '🌙' },
  { value: 'snacks', label: 'Snacks', emoji: '🍎' },
];

export default function LogMeal() {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [mealLogs, setMealLogs] = useState([]);
  const [targets, setTargets] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [portion, setPortion] = useState(100);
  const [customMode, setCustomMode] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { mealType: 'breakfast', foodName: '', calories: '', protein: '', carbs: '', fat: '' }
  });

  const fetchLogsAndTargets = async () => {
    try {
      const [logsRes, dashRes] = await Promise.all([
        api.get(`/logs/meals?date=${date}`),
        api.get('/dashboard/today'),
      ]);
      setMealLogs(logsRes.data.logs);
      setTargets(dashRes.data.data.targets);
    } catch {
      toast.error('Failed to load meal logs');
    }
  };

  useEffect(() => {
    fetchLogsAndTargets();
  }, [date]);

  // Debounced search
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const delay = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get(`/food/search?q=${searchQuery}`);
        setSearchResults(res.data.foods || []);
      } catch {
        toast.error('Food search failed');
      } finally {
        setSearching(false);
      }
    }, 500);

    return () => clearTimeout(delay);
  }, [searchQuery]);

  const handleSelectFood = (food) => {
    setSelectedFood(food);
    setSearchQuery('');
    setSearchResults([]);
    setPortion(food.servingSize || 100);
  };

  const calculateNutrition = (field) => {
    if (!selectedFood) return 0;
    const factor = portion / 100;
    return Math.round(selectedFood[field] * factor * 10) / 10;
  };

  const handleAddFood = async (mealType) => {
    if (!selectedFood) return;
    try {
      const payload = {
        date,
        mealType,
        foodName: selectedFood.name,
        portionGrams: portion,
        calories: calculateNutrition('calories'),
        protein: calculateNutrition('protein'),
        carbs: calculateNutrition('carbs'),
        fat: calculateNutrition('fat'),
        fdcId: selectedFood.fdcId,
      };
      await api.post('/logs/meals', payload);
      toast.success('Food logged successfully! 🍽️');
      setSelectedFood(null);
      fetchLogsAndTargets();
    } catch {
      toast.error('Failed to log food');
    }
  };

  const handleAddCustom = async (data) => {
    try {
      const payload = {
        date,
        mealType: data.mealType,
        foodName: data.foodName,
        portionGrams: 100,
        calories: parseFloat(data.calories),
        protein: parseFloat(data.protein || 0),
        carbs: parseFloat(data.carbs || 0),
        fat: parseFloat(data.fat || 0),
      };
      await api.post('/logs/meals', payload);
      toast.success('Custom food logged! 🍽️');
      reset({ mealType: data.mealType, foodName: '', calories: '', protein: '', carbs: '', fat: '' });
      setCustomMode(false);
      fetchLogsAndTargets();
    } catch {
      toast.error('Failed to log custom food');
    }
  };

  const handleDeleteLog = async (id) => {
    try {
      await api.delete(`/logs/meals/${id}`);
      toast.success('Food log deleted');
      fetchLogsAndTargets();
    } catch {
      toast.error('Failed to delete log');
    }
  };

  const totals = mealLogs.reduce((acc, log) => ({
    calories: acc.calories + (log.calories || 0),
    protein: acc.protein + (log.protein || 0),
    carbs: acc.carbs + (log.carbs || 0),
    fat: acc.fat + (log.fat || 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Log Meals 🍽️</h1>
          <p className="page-subtitle">Track your nutritional intake</p>
        </div>
        <div className="form-group" style={{ width: 'auto' }}>
          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ padding: '8px 12px', fontSize: 14 }}
          />
        </div>
      </div>

      <div className="grid-2">
        {/* Left Side: Search & Input */}
        <div style={{ display: 'flex', flexTarget: 'column', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Log Food</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => { setCustomMode(!customMode); setSelectedFood(null); }}
              >
                {customMode ? 'Search Database' : 'Add Custom Food'}
              </button>
            </div>

            {!customMode ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="food-search-container">
                  <label className="label">Search Food Database</label>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      className="input"
                      style={{ paddingLeft: 36 }}
                      placeholder="Search chicken breast, brown rice, banana..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  {searching && (
                    <div style={{ padding: 12, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>Searching database...</div>
                  )}

                  {searchResults.length > 0 && (
                    <div className="food-results">
                      {searchResults.map((food) => (
                        <div key={food.fdcId || food.name} className="food-result-item" onClick={() => handleSelectFood(food)}>
                          <div className="food-result-name">{food.name}</div>
                          <div className="food-result-detail">
                            {food.brand ? `${food.brand} · ` : ''}{food.calories} kcal / 100g
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedFood && (
                  <div className="card-glass" style={{ padding: 16, animation: 'fadeIn 0.3s' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div>
                        <h4 style={{ fontWeight: 700, fontSize: 15 }}>{selectedFood.name}</h4>
                        {selectedFood.brand && <div className="text-xs text-muted">{selectedFood.brand}</div>}
                      </div>
                      <button className="badge badge-secondary" onClick={() => setSelectedFood(null)}>Cancel</button>
                    </div>

                    <div className="grid-2" style={{ marginBottom: 16 }}>
                      <div className="form-group">
                        <label className="label">Portion Size (grams)</label>
                        <input
                          type="number"
                          className="input"
                          value={portion}
                          onChange={(e) => setPortion(Math.max(1, parseFloat(e.target.value) || 0))}
                          min="1"
                        />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Nutrition Preview</div>
                        <div style={{ fontWeight: 800, fontSize: 20, color: 'var(--primary)' }}>
                          {calculateNutrition('calories')} kcal
                        </div>
                        <div className="text-xs text-secondary">
                          P: {calculateNutrition('protein')}g | C: {calculateNutrition('carbs')}g | F: {calculateNutrition('fat')}g
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      {MEAL_TYPES.map((m) => (
                        <button
                          key={m.value}
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => handleAddFood(m.value)}
                        >
                          {m.emoji} {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form className="step-form" onSubmit={handleSubmit(handleAddCustom)}>
                <div className="form-group">
                  <label className="label">Meal Type</label>
                  <select className="select" {...register('mealType', { required: true })}>
                    {MEAL_TYPES.map((m) => (
                      <option key={m.value} value={m.value}>{m.emoji} {m.label}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="label">Food Name</label>
                  <input
                    className={`input ${errors.foodName ? 'input-error' : ''}`}
                    placeholder="e.g. Grandma's Apple Pie"
                    {...register('foodName', { required: 'Required' })}
                  />
                  {errors.foodName && <span className="error-msg">{errors.foodName.message}</span>}
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="label">Calories (kcal)</label>
                    <input
                      type="number"
                      className={`input ${errors.calories ? 'input-error' : ''}`}
                      placeholder="e.g. 250"
                      {...register('calories', { required: 'Required', min: 0 })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">Protein (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      placeholder="e.g. 12"
                      {...register('protein')}
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="label">Carbs (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      placeholder="e.g. 35"
                      {...register('carbs')}
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">Fat (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      placeholder="e.g. 8"
                      {...register('fat')}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary w-full">
                  <Plus size={16} /> Add Custom Food
                </button>
              </form>
            )}
          </div>

          {/* Daily Goal vs Logged Comparison */}
          {targets && (
            <div className="card">
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Nutrient Target Comparison</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { label: 'Calories', current: totals.calories, target: targets.calories, unit: 'kcal', color: '#6366f1' },
                  { label: 'Protein', current: totals.protein, target: targets.protein, unit: 'g', color: '#8b5cf6' },
                  { label: 'Carbs', current: totals.carbs, target: targets.carbs, unit: 'g', color: '#06b6d4' },
                  { label: 'Fat', current: totals.fat, target: targets.fat, unit: 'g', color: '#ef4444' },
                ].map((item) => {
                  const pct = Math.min(100, Math.round((item.current / item.target) * 100));
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-sm" style={{ marginBottom: 4 }}>
                        <span style={{ fontWeight: 600 }}>{item.label}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {Math.round(item.current)} / {item.target} {item.unit} ({pct}%)
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: item.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Logged List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ flex: 1 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Logged Meals ({mealLogs.length})</h3>

            {mealLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                <Utensils size={36} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.5 }} />
                <p>No meals logged for this day yet.</p>
                <p className="text-xs">Use the search box on the left to log food items.</p>
              </div>
            ) : (
              <div className="logged-meals">
                {MEAL_TYPES.map((type) => {
                  const logsOfType = mealLogs.filter((log) => log.mealType === type.value);
                  if (logsOfType.length === 0) return null;

                  return (
                    <div key={type.value} style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{type.emoji}</span>
                        <span style={{ textTransform: 'capitalize' }}>{type.label}</span>
                        <span className="badge badge-secondary" style={{ marginLeft: 6 }}>
                          {logsOfType.reduce((s, m) => s + (m.calories || 0), 0)} kcal
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {logsOfType.map((log) => (
                          <div key={log._id} className="logged-meal-item">
                            <div className="logged-meal-info">
                              <div className="logged-meal-name">{log.foodName}</div>
                              <div className="logged-meal-detail">
                                {log.portionGrams}g · {log.calories} kcal (P: {log.protein}g | C: {log.carbs}g | F: {log.fat}g)
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--danger)', padding: 6 }}
                              onClick={() => handleDeleteLog(log._id)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
