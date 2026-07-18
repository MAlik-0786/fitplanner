import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const STEPS = [
  { title: 'Personal Info', subtitle: 'Tell us about yourself' },
  { title: 'Body Measurements', subtitle: 'Your current stats' },
  { title: 'Activity & Goals', subtitle: 'What are you aiming for?' },
  { title: 'Diet Preferences', subtitle: 'Help us personalize your meals' },
  { title: 'Review & Finish', subtitle: 'Almost there!' },
];

const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise', emoji: '🛋️' },
  { value: 'lightly_active', label: 'Lightly Active', desc: '1-3 days/week', emoji: '🚶' },
  { value: 'moderately_active', label: 'Moderately Active', desc: '3-5 days/week', emoji: '🏃' },
  { value: 'very_active', label: 'Very Active', desc: '6-7 days/week', emoji: '🏋️' },
  { value: 'extra_active', label: 'Extra Active', desc: 'Physical job + training', emoji: '⚡' },
];

const GOAL_OPTIONS = [
  { value: 'lose_weight', label: 'Lose Weight', emoji: '🔥', desc: 'Calorie deficit of 500 kcal/day' },
  { value: 'gain_weight', label: 'Gain Weight', emoji: '💪', desc: 'Calorie surplus of 500 kcal/day' },
  { value: 'maintain', label: 'Maintain', emoji: '⚖️', desc: 'Stay at current weight' },
];

const DIET_OPTIONS = [
  { value: 'non_vegetarian', label: 'Non-Vegetarian', emoji: '🍗', desc: 'Includes meat, fish, eggs' },
  { value: 'vegetarian', label: 'Vegetarian', emoji: '🥗', desc: 'No meat, dairy & eggs OK' },
  { value: 'vegan', label: 'Vegan', emoji: '🌱', desc: 'No animal products' },
  { value: 'eggetarian', label: 'Eggetarian', emoji: '🥚', desc: 'Vegetarian + eggs' },
];

const ALLERGY_OPTIONS = ['nuts', 'dairy', 'gluten', 'shellfish', 'soy', 'eggs', 'fish'];

function calcBMI(w, h, weightUnit, heightUnit) {
  let kg = weightUnit === 'lbs' ? w * 0.453592 : parseFloat(w);
  let cm = heightUnit === 'ft' ? h * 30.48 : parseFloat(h);
  if (!kg || !cm) return null;
  return (kg / Math.pow(cm / 100, 2)).toFixed(1);
}

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [weightUnit, setWeightUnit] = useState('kg');
  const [heightUnit, setHeightUnit] = useState('cm');
  const [selectedAllergies, setSelectedAllergies] = useState([]);
  const { updateUser } = useAuth();
  const navigate = useNavigate();

  const { register, handleSubmit, watch, getValues, formState: { errors } } = useForm({
    defaultValues: { gender: 'male', activityLevel: 'moderately_active', goal: 'maintain', dietaryPreference: 'non_vegetarian' },
  });

  const weight = watch('weight');
  const height = watch('height');
  const bmi = calcBMI(weight, height, weightUnit, heightUnit);

  const toggleAllergy = (a) => {
    setSelectedAllergies((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]);
  };

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      let weight_kg = parseFloat(data.weight);
      let height_cm = parseFloat(data.height);
      let targetWeight_kg = data.targetWeight ? parseFloat(data.targetWeight) : undefined;

      if (weightUnit === 'lbs') weight_kg *= 0.453592;
      if (heightUnit === 'ft') height_cm *= 30.48;

      const payload = {
        age: parseInt(data.age),
        gender: data.gender,
        height_cm: Math.round(height_cm * 10) / 10,
        weight_kg: Math.round(weight_kg * 10) / 10,
        activityLevel: data.activityLevel,
        goal: data.goal,
        targetWeight_kg,
        dietaryPreference: data.dietaryPreference,
        allergies: selectedAllergies,
        medicalConditions: data.medicalConditions || '',
      };

      await api.post('/profile', payload);
      updateUser({ isProfileComplete: true });
      toast.success('Profile saved! Your plan is ready 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const vals = getValues();

  return (
    <div className="onboarding-root">
      <div className="onboarding-header">
        <div style={{ fontSize: 32, marginBottom: 8 }}>💪</div>
        <h1 className="onboarding-title text-gradient">Let's build your plan</h1>
        <p className="text-muted text-sm">Step {step + 1} of {STEPS.length}</p>
      </div>

      <div className="step-indicator">
        {STEPS.map((_, i) => (
          <div key={i} className={`step-dot ${i === step ? 'step-dot-active' : i < step ? 'step-dot-done' : ''}`} />
        ))}
      </div>

      <div className="onboarding-card">
        <h2 className="step-title">{STEPS[step].title}</h2>
        <p className="step-subtitle">{STEPS[step].subtitle}</p>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* ── STEP 0: Personal Info ─────────────────────────── */}
          {step === 0 && (
            <div className="step-form">
              <div className="grid-2">
                <div className="form-group">
                  <label className="label">Age</label>
                  <input className={`input ${errors.age ? 'input-error' : ''}`} type="number" placeholder="25" min="10" max="120"
                    {...register('age', { required: 'Required', min: { value: 10, message: 'Min age 10' }, max: { value: 120, message: 'Max age 120' } })} />
                  {errors.age && <span className="error-msg">{errors.age.message}</span>}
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
            </div>
          )}

          {/* ── STEP 1: Body Measurements ─────────────────────── */}
          {step === 1 && (
            <div className="step-form">
              <div className="form-group">
                <div className="flex justify-between items-center mb-2">
                  <label className="label">Weight</label>
                  <div className="unit-toggle">
                    {['kg', 'lbs'].map((u) => (
                      <button key={u} type="button" className={`unit-btn ${weightUnit === u ? 'unit-btn-active' : ''}`} onClick={() => setWeightUnit(u)}>{u}</button>
                    ))}
                  </div>
                </div>
                <input className={`input ${errors.weight ? 'input-error' : ''}`} type="number" step="0.1"
                  placeholder={weightUnit === 'kg' ? '70' : '154'}
                  {...register('weight', { required: 'Required', min: { value: 20, message: 'Too low' }, max: { value: 999, message: 'Too high' } })} />
                {errors.weight && <span className="error-msg">{errors.weight.message}</span>}
              </div>

              <div className="form-group">
                <div className="flex justify-between items-center mb-2">
                  <label className="label">Height</label>
                  <div className="unit-toggle">
                    {['cm', 'ft'].map((u) => (
                      <button key={u} type="button" className={`unit-btn ${heightUnit === u ? 'unit-btn-active' : ''}`} onClick={() => setHeightUnit(u)}>{u}</button>
                    ))}
                  </div>
                </div>
                <input className={`input ${errors.height ? 'input-error' : ''}`} type="number" step="0.1"
                  placeholder={heightUnit === 'cm' ? '175' : '5.9'}
                  {...register('height', { required: 'Required', min: { value: 50, message: 'Too low' }, max: { value: 10, message: 'Too high', ...(heightUnit === 'ft' && { max: 8 }) } })} />
                {errors.height && <span className="error-msg">{errors.height.message}</span>}
              </div>

              {bmi && (
                <div className="bmi-preview">
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Your BMI</div>
                  <div style={{ fontSize: 36, fontWeight: 900 }} className="text-gradient">{bmi}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {bmi < 18.5 ? '📉 Underweight' : bmi < 25 ? '✅ Normal weight' : bmi < 30 ? '⚠️ Overweight' : '🔴 Obese'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── STEP 2: Activity & Goals ─────────────────────── */}
          {step === 2 && (
            <div className="step-form">
              <div className="form-group">
                <label className="label">Activity Level</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {ACTIVITY_OPTIONS.map((opt) => (
                    <label key={opt.value} style={{ cursor: 'pointer' }}>
                      <input type="radio" {...register('activityLevel')} value={opt.value} style={{ display: 'none' }} />
                      <div className={`card ${watch('activityLevel') === opt.value ? 'card-glass' : ''}`}
                        style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', border: watch('activityLevel') === opt.value ? '1px solid var(--primary)' : undefined }}>
                        <span style={{ fontSize: 24 }}>{opt.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{opt.label}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{opt.desc}</div>
                        </div>
                        {watch('activityLevel') === opt.value && <Check size={18} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="label">Your Goal</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {GOAL_OPTIONS.map((opt) => (
                    <label key={opt.value} style={{ flex: 1, cursor: 'pointer' }}>
                      <input type="radio" {...register('goal')} value={opt.value} style={{ display: 'none' }} />
                      <div className="card" style={{ padding: '14px 12px', textAlign: 'center', cursor: 'pointer', border: watch('goal') === opt.value ? '1px solid var(--primary)' : undefined, background: watch('goal') === opt.value ? 'rgba(99,102,241,0.1)' : undefined }}>
                        <div style={{ fontSize: 24, marginBottom: 4 }}>{opt.emoji}</div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{opt.label}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="label">Target Weight (optional)</label>
                <div style={{ position: 'relative' }}>
                  <input className="input" type="number" step="0.5" placeholder={`e.g. ${weightUnit === 'kg' ? '65 kg' : '143 lbs'}`}
                    {...register('targetWeight')} />
                  <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-muted)' }}>{weightUnit}</span>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: Diet Preferences ─────────────────────── */}
          {step === 3 && (
            <div className="step-form">
              <div className="form-group">
                <label className="label">Dietary Preference</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {DIET_OPTIONS.map((opt) => (
                    <label key={opt.value} style={{ cursor: 'pointer' }}>
                      <input type="radio" {...register('dietaryPreference')} value={opt.value} style={{ display: 'none' }} />
                      <div className="card" style={{ padding: '14px 12px', textAlign: 'center', cursor: 'pointer', border: watch('dietaryPreference') === opt.value ? '1px solid var(--primary)' : undefined, background: watch('dietaryPreference') === opt.value ? 'rgba(99,102,241,0.1)' : undefined }}>
                        <div style={{ fontSize: 28, marginBottom: 6 }}>{opt.emoji}</div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{opt.label}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="label">Allergies / Restrictions</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {ALLERGY_OPTIONS.map((a) => (
                    <button key={a} type="button"
                      className={selectedAllergies.includes(a) ? 'badge badge-primary' : 'badge badge-secondary'}
                      style={{ padding: '6px 14px', fontSize: 13, cursor: 'pointer', transition: 'all 0.2s' }}
                      onClick={() => toggleAllergy(a)}>
                      {selectedAllergies.includes(a) ? '✓ ' : ''}{a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="label">Medical Conditions (optional)</label>
                <input className="input" type="text" placeholder="e.g. diabetes, thyroid, PCOS..."
                  {...register('medicalConditions')} />
                <span className="text-xs text-muted" style={{ marginTop: 4 }}>This is only used to add appropriate disclaimers — not medical advice.</span>
              </div>
            </div>
          )}

          {/* ── STEP 4: Review ───────────────────────────────── */}
          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'Age', value: `${vals.age} years` },
                { label: 'Gender', value: vals.gender },
                { label: 'Weight', value: `${vals.weight} ${weightUnit}` },
                { label: 'Height', value: `${vals.height} ${heightUnit}` },
                { label: 'Activity', value: ACTIVITY_OPTIONS.find((a) => a.value === vals.activityLevel)?.label },
                { label: 'Goal', value: GOAL_OPTIONS.find((g) => g.value === vals.goal)?.label },
                { label: 'Diet', value: DIET_OPTIONS.find((d) => d.value === vals.dietaryPreference)?.label },
                { label: 'Allergies', value: selectedAllergies.length ? selectedAllergies.join(', ') : 'None' },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{value}</span>
                </div>
              ))}

              <div className="disclaimer">
                ⚠️ FitPlanner provides general fitness guidance only. Always consult a healthcare professional before making significant dietary or exercise changes.
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
            {step > 0 && (
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={prev}>
                <ChevronLeft size={18} /> Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={next}>
                Next <ChevronRight size={18} />
              </button>
            ) : (
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                {loading ? 'Saving...' : '🚀 Build My Plan!'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
