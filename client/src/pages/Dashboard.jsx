import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Droplets, Flame, Dumbbell, Zap, TrendingUp, Plus } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../api/client';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/dashboard/today');
      setData(res.data.data);
    } catch {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, []);

  const handleAddWater = async () => {
    try {
      const res = await api.post('/logs/water', { water_ml: 250 });
      setData((prev) => ({ ...prev, water_ml: res.data.log.water_ml }));
      toast.success('+250ml water logged 💧');
    } catch { toast.error('Failed to log water'); }
  };

  if (loading) return (
    <div className="loading-overlay">
      <div className="loading-spinner" />
    </div>
  );

  if (!data) return null;

  const calPct = Math.min(100, Math.round((data.consumed.calories / data.targets.calories) * 100));
  const waterPct = Math.min(100, Math.round((data.water_ml / data.targets.water) * 100));
  const waterGlasses = Math.round(data.targets.water / 250);
  const filledGlasses = Math.round(data.water_ml / 250);

  const bmiColor = data.bmiCategory === 'Normal weight' ? '#10b981' : data.bmiCategory === 'Underweight' ? '#60a5fa' : data.bmiCategory === 'Overweight' ? '#f59e0b' : '#ef4444';

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard 🏠</h1>
        <p className="page-subtitle">{today}</p>
      </div>

      <div className="dashboard-grid">

        {/* ── Calories Ring ─────────────────────── */}
        <div className="card" style={{ gridColumn: 'span 1' }}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Calories Today</div>
              <div className="stat-value">{data.consumed.calories}</div>
              <div className="stat-subtext">of {data.targets.calories} kcal target</div>
            </div>
            <div style={{ width: 90, height: 90 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart innerRadius="60%" outerRadius="100%" data={[{ value: calPct, fill: '#6366f1' }]} startAngle={90} endAngle={-270}>
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: 'var(--border)' }} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="progress-bar" style={{ marginTop: 12 }}>
            <div className="progress-fill" style={{ width: `${calPct}%` }} />
          </div>
          <div className="text-sm text-muted" style={{ marginTop: 6 }}>{calPct}% of daily goal</div>
        </div>

        {/* ── Macros ───────────────────────────── */}
        <div className="card">
          <div className="stat-label" style={{ marginBottom: 16 }}>Macros Breakdown</div>
          {[
            { label: 'Protein', key: 'protein', class: 'macro-protein', unit: 'g', target: data.targets.protein },
            { label: 'Carbs', key: 'carbs', class: 'macro-carbs', unit: 'g', target: data.targets.carbs },
            { label: 'Fat', key: 'fat', class: 'macro-fat', unit: 'g', target: data.targets.fat },
          ].map(({ label, key, class: cls, unit, target }) => {
            const pct = Math.min(100, Math.round(((data.consumed[key] || 0) / target) * 100));
            return (
              <div key={key} className="macro-row">
                <span className="macro-label text-sm">{label}</span>
                <div className="macro-bar">
                  <div className={`macro-fill ${cls}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="macro-value">{data.consumed[key] || 0}g</span>
              </div>
            );
          })}
        </div>

        {/* ── Water Tracker ────────────────────── */}
        <div className="card">
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Water Intake</div>
              <div className="stat-value" style={{ color: 'var(--secondary)', WebkitTextFillColor: 'var(--secondary)' }}>{data.water_ml}</div>
              <div className="stat-subtext">ml of {data.targets.water} ml</div>
            </div>
            <Droplets size={32} style={{ color: 'var(--secondary)', opacity: 0.8 }} />
          </div>
          <div className="water-glasses" style={{ marginTop: 16 }}>
            {Array.from({ length: Math.min(waterGlasses, 10) }, (_, i) => (
              <div key={i} className={`water-glass ${i < filledGlasses ? 'water-glass-full' : 'water-glass-empty'}`} onClick={handleAddWater} title="Click to add 250ml" />
            ))}
          </div>
          <button className="water-btn w-full" style={{ marginTop: 14 }} onClick={handleAddWater}>
            <Droplets size={16} style={{ display: 'inline', marginRight: 6 }} />
            + 250ml
          </button>
        </div>

        {/* ── Streak ───────────────────────────── */}
        <div className="card">
          <div className="stat-label" style={{ textAlign: 'center' }}>Daily Streak</div>
          <div className="streak-display">
            <span className="streak-fire">🔥</span>
            <div className="streak-count">{data.streak}</div>
            <div className="streak-label">{data.streak === 1 ? 'day' : 'days'} in a row</div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${Math.min(100, (data.streak / 30) * 100)}%` }} />
          </div>
          <div className="text-xs text-muted text-center" style={{ marginTop: 6 }}>Goal: 30-day streak</div>
        </div>

        {/* ── BMI Card ─────────────────────────── */}
        <div className="card">
          <div className="stat-label">BMI</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 12 }}>
            <div style={{ fontSize: 48, fontWeight: 900, color: bmiColor }}>{data.bmi}</div>
            <div>
              <div style={{ fontWeight: 700, color: bmiColor, fontSize: 15 }}>{data.bmiCategory}</div>
              <div className="text-sm text-muted">Body Mass Index</div>
            </div>
          </div>
          {/* Simple visual gauge */}
          <div style={{ position: 'relative', marginTop: 16, height: 12, borderRadius: 99, background: 'linear-gradient(90deg, #60a5fa 0%, #4ade80 30%, #facc15 60%, #f87171 100%)' }}>
            <div style={{
              position: 'absolute',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              left: `${Math.min(95, Math.max(5, ((data.bmi - 15) / 25) * 100))}%`,
              width: 16, height: 16, borderRadius: '50%',
              background: 'white',
              border: `3px solid ${bmiColor}`,
              boxShadow: `0 0 8px ${bmiColor}`,
              transition: 'left 0.5s ease',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }} className="text-xs text-muted">
            <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
          </div>
        </div>

        {/* ── Today's Goal ─────────────────────── */}
        <div className="card">
          <div className="stat-label" style={{ marginBottom: 16 }}>Today's Summary</div>
          {[
            { icon: Flame, label: 'Calorie Target', value: `${data.targets.calories} kcal`, color: '#ef4444' },
            { icon: Zap, label: 'Protein Target', value: `${data.targets.protein}g`, color: '#6366f1' },
            { icon: Dumbbell, label: 'Workouts Done', value: data.workoutsToday, color: '#10b981' },
            { icon: TrendingUp, label: 'Goal', value: (data.goal || '').replace('_', ' '), color: '#f59e0b' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} style={{ color }} />
              </div>
              <div>
                <div className="text-xs text-muted">{label}</div>
                <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'capitalize' }}>{value}</div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Quick actions */}
      <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
        <a href="/log-meal" className="btn btn-primary gap-2"><Plus size={16} /> Log Meal</a>
        <a href="/diet-plan" className="btn btn-secondary gap-2">🍽️ View Diet Plan</a>
        <a href="/workout-plan" className="btn btn-secondary gap-2">💪 Workout Plan</a>
        <a href="/progress" className="btn btn-secondary gap-2"><TrendingUp size={16} /> Progress</a>
      </div>

      <div className="disclaimer">
        ⚠️ This app provides general fitness guidance and is not a substitute for professional medical or dietary advice. Consult a healthcare professional for personalized health decisions.
      </div>
    </div>
  );
}
