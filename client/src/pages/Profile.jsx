import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { User, Scale, Activity, Apple, AlertTriangle, ShieldCheck } from 'lucide-react';
import api from '../api/client';

const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary (no exercise)' },
  { value: 'lightly_active', label: 'Lightly Active (1-3 days/week)' },
  { value: 'moderately_active', label: 'Moderately Active (3-5 days/week)' },
  { value: 'very_active', label: 'Very Active (6-7 days/week)' },
  { value: 'extra_active', label: 'Extra Active (intense train/job)' },
];

const GOAL_OPTIONS = [
  { value: 'lose_weight', label: 'Lose Weight' },
  { value: 'gain_weight', label: 'Gain Weight' },
  { value: 'maintain', label: 'Maintain' },
];

const DIET_OPTIONS = [
  { value: 'non_vegetarian', label: 'Non-Vegetarian' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'eggetarian', label: 'Eggetarian' },
];

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [profileName, setProfilename] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchProfile = async () => {
    try {
      const res = await api.get('/profile');
      setProfile(res.data.profile);
      setProfilename(res.data.name)

      reset(res.data.profile);
    } catch {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const onSubmit = async (data) => {
    setUpdating(true);
    try {
      // Split allergies if comma separated
      let allergiesArray = Array.isArray(data.allergies)
        ? data.allergies
        : data.allergies?.split(',').map(a => a.trim()).filter(Boolean) || [];

      const payload = {
        name: data.name,
        age: parseInt(data.age),
        gender: data.gender,
        height_cm: parseFloat(data.height_cm),
        weight_kg: parseFloat(data.weight_kg),
        activityLevel: data.activityLevel,
        goal: data.goal,
        targetWeight_kg: data.targetWeight_kg ? parseFloat(data.targetWeight_kg) : undefined,
        dietaryPreference: data.dietaryPreference,
        allergies: allergiesArray,
        medicalConditions: data.medicalConditions || '',
      };

      const res = await api.put('/profile', payload);
      setProfile(res.data.profile);
      reset(res.data.profile);
      toast.success('Profile updated successfully! BMI/BMR recalculated 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="loading-overlay"><div className="loading-spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">hello' user👤</h1>
        <p className="page-subtitle">Manage your personal metrics and preferences</p>
      </div>

      <div className="grid-2">
        {/* Left Side: Calculations & Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {profile && (
            <div className="card">
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Calculated Target Metrics</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { label: 'Body Mass Index (BMI)', value: `${profile.bmi} (${profile.bmiCategory})`, icon: Scale, color: 'var(--primary)' },
                  { label: 'Basal Metabolic Rate (BMR)', value: `${profile.bmr} kcal`, icon: User, color: 'var(--secondary)' },
                  { label: 'Daily Energy Expenditure (TDEE)', value: `${profile.tdee} kcal`, icon: Activity, color: 'var(--accent)' },
                  { label: 'Daily Calorie Target', value: `${profile.dailyCalorieTarget} kcal`, icon: Apple, color: 'var(--danger)' },
                ].map((item) => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: `${item.color}22`, display: 'flex', alignItems: 'center', justify: 'center' }}>
                      <item.icon size={18} style={{ color: item.color }} />
                    </div>
                    <div>
                      <div className="text-xs text-muted">{item.label}</div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 20, padding: 14, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10, display: 'flex', gap: 10 }}>
                <ShieldCheck className="text-success" size={20} style={{ flexShrink: 0 }} />
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Your targets are calculated dynamically using the Mifflin-St Jeor equation. Adjusting weight, height, or activity levels in the form will immediately recalculate your ideal intake.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Edit Form */}
        <div className="card">
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Edit Health Metrics</h3>
          <form className="step-form" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid-2">
              <div className="form-group">
                <label className="label">Age</label>
                <input
                  type="number"
                  className={`input ${errors.age ? 'input-error' : ''}`}
                  {...register('age', { required: 'Required', min: 10, max: 120 })}
                />
              </div>
              <div className="form-group">
                <label className="label">Gender</label>
                <select className="select" {...register('gender', { required: true })}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="label">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  className={`input ${errors.weight_kg ? 'input-error' : ''}`}
                  {...register('weight_kg', { required: 'Required', min: 20, max: 500 })}
                />
              </div>
              <div className="form-group">
                <label className="label">Height (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  className={`input ${errors.height_cm ? 'input-error' : ''}`}
                  {...register('height_cm', { required: 'Required', min: 50, max: 300 })}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="label">Daily Goal</label>
                <select className="select" {...register('goal', { required: true })}>
                  {GOAL_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  placeholder="e.g. 68"
                  {...register('targetWeight_kg')}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="label">Activity Level</label>
              <select className="select" {...register('activityLevel', { required: true })}>
                {ACTIVITY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="label">Dietary Preference</label>
              <select className="select" {...register('dietaryPreference', { required: true })}>
                {DIET_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="label">Allergies (comma separated)</label>
              <input
                className="input"
                placeholder="e.g. dairy, nuts, gluten"
                {...register('allergies')}
              />
            </div>

            <div className="form-group">
              <label className="label">Medical Conditions</label>
              <input
                className="input"
                placeholder="e.g. diabetes, thyroid, PCOS"
                {...register('medicalConditions')}
              />
            </div>

            <button type="submit" className="btn btn-primary w-full btn-lg" disabled={updating}>
              {updating ? 'Saving Changes...' : 'Save Settings'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
