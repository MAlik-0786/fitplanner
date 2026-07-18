import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { ChevronDown, ChevronUp, Check, Clock, Dumbbell } from 'lucide-react';
import api from '../api/client';

const CATEGORY_ICONS = {
  strength: '🏋️',
  cardio: '🏃',
  flexibility: '🧘',
  other: '⚡',
};

const CATEGORY_COLORS = {
  strength: '#6366f1',
  cardio: '#ef4444',
  flexibility: '#10b981',
  other: '#f59e0b',
};

function ExerciseItem({ exercise }) {
  const [expanded, setExpanded] = useState(false);
  const cat = exercise.category || 'strength';

  const detail = exercise.sets
    ? `${exercise.sets} sets × ${exercise.reps || (exercise.duration + ' each')} • Rest ${exercise.rest || '60s'}`
    : exercise.duration
    ? `Duration: ${exercise.duration} • ${exercise.intensity || ''}`
    : '';

  return (
    <div className="exercise-item" style={{ flexDirection: 'column', alignItems: 'flex-start', cursor: 'pointer' }} onClick={() => setExpanded(!expanded)}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%' }}>
        <div className="exercise-icon" style={{ background: `${CATEGORY_COLORS[cat]}22` }}>
          <span>{CATEGORY_ICONS[cat]}</span>
        </div>
        <div className="exercise-info">
          <div className="exercise-name">{exercise.name}</div>
          <div className="exercise-detail">{detail}</div>
          <div className="exercise-category" style={{ color: CATEGORY_COLORS[cat], marginTop: 2 }}>{cat}</div>
        </div>
        <div style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>
      {expanded && exercise.instructions && (
        <div style={{ marginTop: 12, padding: '12px 14px', background: 'var(--bg-card)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, width: '100%' }}>
          <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 4 }}>How to perform:</strong>
          {exercise.instructions}
          {exercise.muscles && (
            <div style={{ marginTop: 8, color: 'var(--text-muted)', fontSize: 12 }}>
              <strong>Muscles:</strong> {exercise.muscles}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function WorkoutDayCard({ dayPlan }) {
  const [expanded, setExpanded] = useState(false);
  const isRest = dayPlan.type === 'Rest Day';

  const logWorkout = async () => {
    try {
      await Promise.all(
        (dayPlan.exercises || []).slice(0, 3).map((ex) =>
          api.post('/logs/workouts', {
            exerciseName: ex.name,
            category: ex.category || 'strength',
            duration_min: dayPlan.estimatedDuration || 45,
            caloriesBurned: Math.round(dayPlan.estimatedDuration * 5),
          })
        )
      );
      toast.success(`${dayPlan.day} workout logged! 💪`);
    } catch { toast.error('Failed to log workout'); }
  };

  return (
    <div className="workout-day-card">
      <div className="workout-day-header" onClick={() => setExpanded(!expanded)}>
        <div className="day-badge">{dayPlan.day.slice(0, 3)}</div>
        <div>
          <div className="day-type">{isRest ? '😴 Rest Day' : `${dayPlan.type}`}</div>
          <div className="day-focus text-sm text-muted">{isRest ? 'Recovery & sleep' : dayPlan.focus}</div>
        </div>
        {!isRest && (
          <div className="day-duration">
            <Clock size={14} style={{ display: 'inline', marginRight: 4 }} />
            {dayPlan.estimatedDuration} min
          </div>
        )}
        <div style={{ marginLeft: isRest ? 'auto' : 8, color: 'var(--text-muted)' }}>
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </div>

      {expanded && (
        isRest ? (
          <div className="rest-day">
            <div className="rest-day-icon">🛌</div>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 12 }}>Active recovery day</p>
            {dayPlan.tips?.map((tip, i) => (
              <div key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Check size={14} style={{ color: 'var(--success)' }} /> {tip}
              </div>
            ))}
          </div>
        ) : (
          <div>
            <div className="exercise-list">
              {dayPlan.exercises?.map((ex, i) => <ExerciseItem key={i} exercise={ex} />)}
            </div>
            {dayPlan.tips?.length > 0 && (
              <div style={{ padding: '0 20px 16px' }}>
                <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tips</div>
                {dayPlan.tips.map((tip, i) => (
                  <div key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                    <span style={{ color: 'var(--primary)', flexShrink: 0 }}>•</span> {tip}
                  </div>
                ))}
              </div>
            )}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
              <button className="btn btn-primary btn-sm w-full" onClick={logWorkout}>
                <Check size={14} /> Mark Workout Complete
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

export default function WorkoutPlan() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/workouts/plan')
      .then((res) => setPlan(res.data.plan))
      .catch(() => toast.error('Failed to load workout plan'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-overlay"><div className="loading-spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workout Plan 💪</h1>
        <p className="page-subtitle">
          {plan?.splitName} · {plan?.daysPerWeek} days/week
        </p>
      </div>

      {/* Split overview */}
      {plan && (
        <div className="card" style={{ marginBottom: 24, display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <div className="stat-label">Split</div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{plan.splitName}</div>
          </div>
          <div>
            <div className="stat-label">Training Days</div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{plan.daysPerWeek}/week</div>
          </div>
          <div>
            <div className="stat-label">Goal</div>
            <div style={{ fontWeight: 700, fontSize: 18, textTransform: 'capitalize' }}>{plan.goal?.replace('_', ' ')}</div>
          </div>
          <div>
            <div className="stat-label">Activity Level</div>
            <div style={{ fontWeight: 700, fontSize: 18, textTransform: 'capitalize' }}>{plan.activityLevel?.replace('_', ' ')}</div>
          </div>
        </div>
      )}

      <div className="workout-week">
        {plan?.weeklyPlan?.map((day, i) => (
          <WorkoutDayCard key={i} dayPlan={day} />
        ))}
      </div>

      <div className="disclaimer">
        ⚠️ Always warm up before exercising and cool down after. Stop if you experience pain or discomfort. Consult a fitness professional for personalized guidance.
      </div>
    </div>
  );
}
