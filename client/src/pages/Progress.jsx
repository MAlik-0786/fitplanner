import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingDown, Scale, Flame, Dumbbell, Sparkles } from 'lucide-react';
import api from '../api/client';

export default function Progress() {
  const [range, setRange] = useState(7);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState([]);
  const [weight, setWeight] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);
  const [profile, setProfile] = useState(null);

  const fetchStats = async () => {
    try {
      const [statsRes, profileRes] = await Promise.all([
        api.get(`/dashboard/stats?range=${range}`),
        api.get('/profile')
      ]);
      setStats(statsRes.data.stats || []);
      setProfile(profileRes.data.profile);
    } catch {
      toast.error('Failed to load progress statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [range]);

  const handleLogWeight = async (e) => {
    e.preventDefault();
    if (!weight || parseFloat(weight) <= 0) {
      toast.error('Please enter a valid weight');
      return;
    }
    setSavingWeight(true);
    try {
      await api.post('/logs/weight', { weight_kg: parseFloat(weight) });
      toast.success('Weight logged successfully! ⚖️');
      setWeight('');
      fetchStats();
    } catch {
      toast.error('Failed to log weight');
    } finally {
      setSavingWeight(false);
    }
  };

  if (loading) return <div className="loading-overlay"><div className="loading-spinner" /></div>;

  const currentWeight = stats.filter(s => s.weight_kg !== null).slice(-1)[0]?.weight_kg || profile?.weight_kg || 'N/A';
  const targetWeight = profile?.targetWeight_kg || 'N/A';
  const caloriesAvg = stats.length ? Math.round(stats.reduce((acc, s) => acc + s.calories, 0) / stats.length) : 0;
  const workoutsTotal = stats.reduce((acc, s) => acc + s.workouts, 0);

  // Formatting date for chart labels (e.g. "Jul 11" or "Monday")
  const formattedChartData = stats.map(item => {
    const d = new Date(item.date);
    const dayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return {
      ...item,
      label: dayLabel,
      weight: item.weight_kg || undefined // prevent line chart dropping to 0
    };
  });

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Progress Tracker 📈</h1>
          <p className="page-subtitle">Analyze your habits and physical changes</p>
        </div>
        <div className="chart-range-tabs">
          {[
            { value: 7, label: '7 Days' },
            { value: 30, label: '30 Days' },
            { value: 90, label: '90 Days' },
          ].map((tab) => (
            <button
              key={tab.value}
              className={`chart-tab ${range === tab.value ? 'chart-tab-active' : ''}`}
              onClick={() => setRange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="dashboard-grid" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Current Weight</div>
              <div className="stat-value">{currentWeight} {currentWeight !== 'N/A' && 'kg'}</div>
              <div className="stat-subtext">Target: {targetWeight} kg</div>
            </div>
            <Scale size={28} className="text-primary" />
          </div>
        </div>

        <div className="card">
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Daily Average Calories</div>
              <div className="stat-value">{caloriesAvg}</div>
              <div className="stat-subtext">Target: {profile?.dailyCalorieTarget || 2000} kcal</div>
            </div>
            <Flame size={28} style={{ color: '#ef4444' }} />
          </div>
        </div>

        <div className="card">
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Total Workouts</div>
              <div className="stat-value">{workoutsTotal}</div>
              <div className="stat-subtext">Over the last {range} days</div>
            </div>
            <Dumbbell size={28} style={{ color: '#10b981' }} />
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Left Side: Weight Log Form & Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Log Today's Weight</h3>
            <form onSubmit={handleLogWeight} className="flex gap-2">
              <div className="form-group" style={{ flex: 1 }}>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  placeholder="e.g. 72.5"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary animate-pulse" disabled={savingWeight}>
                {savingWeight ? 'Saving...' : 'Log Weight'}
              </button>
            </form>
          </div>

          <div className="card-glass" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Sparkles size={16} className="text-warning" />
              Fitness Recommendations
            </h3>
            <p className="text-sm text-secondary" style={{ lineHeight: 1.5 }}>
              {profile?.goal === 'lose_weight' && 'Your current calorie deficit is targets at -500 kcal from TDEE. Keep protein high (~30%) to conserve lean muscle tissue during weight reduction.'}
              {profile?.goal === 'gain_weight' && 'You are in a clean surplus (+500 kcal). Focus on progressive strength training to ensure weight gain is primarily lean muscle mass.'}
              {profile?.goal === 'maintain' && 'You are consuming energy at your TDEE level. Make sure you hit your daily water and sleep targets to optimize daily energy and recovery.'}
            </p>
          </div>
        </div>

        {/* Right Side: Weight Trend Graph */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Weight Trend (kg)</h3>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} />
                <YAxis domain={['auto', 'auto']} stroke="var(--text-muted)" fontSize={11} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text)', borderRadius: 10 }}
                  labelStyle={{ fontWeight: 700 }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--primary)"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: 'var(--bg-card)' }}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Calorie Adherence Bar Chart */}
      <div className="chart-card" style={{ marginBottom: 24 }}>
        <div className="chart-header">
          <h3 className="chart-title">Calorie Intake vs. Target</h3>
        </div>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={formattedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} />
              <YAxis stroke="var(--text-muted)" fontSize={11} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text)', borderRadius: 10 }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar name="Consumed Calories" dataKey="calories" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              <Bar name="Target Calories" dataKey="target" fill="rgba(255,255,255,0.15)" stroke="var(--border)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
