import React, { useState } from 'react';
import { Flame, Plus, Sparkles, Timer, Trash2, X } from 'lucide-react';
import apiClient from '../api/axiosClient';
import { ACTIVITY_TYPES, getActivityMeta } from '../utils/activityMeta';
import { runWithWakeupRetry } from '../utils/wakeup';

export default function ActivityModal({ open, onClose, onCreated, initialType = 'TREADMILL' }) {
  const [type, setType] = useState(initialType);
  const [duration, setDuration] = useState('35');
  const [caloriesBurned, setCaloriesBurned] = useState('330');
  const [metrics, setMetrics] = useState(
    initialType === 'TREADMILL' ? { incline: '5', speed: '8.5' } : {}
  );
  const [customMetrics, setCustomMetrics] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (open) {
      const targetType = initialType || 'TREADMILL';
      setType(targetType);
      const nextMeta = getActivityMeta(targetType);
      setCaloriesBurned(String(Math.round(35 * nextMeta.caloriesPerMin)));
      setMetrics(targetType === 'TREADMILL' ? { incline: '5', speed: '8.5' } : {});
      setError('');
      setStatusMessage('');
    }
  }, [open, initialType]);

  if (!open) return null;

  const meta = getActivityMeta(type);

  const handleSelectType = (nextType) => {
    setType(nextType);
    const nextMeta = getActivityMeta(nextType);
    const mins = Number(duration) || 30;
    setCaloriesBurned(String(Math.round(mins * nextMeta.caloriesPerMin)));
    if (nextType === 'TREADMILL') {
      setMetrics({ incline: '5', speed: '8.5' });
    } else {
      setMetrics({});
    }
  };

  const handleMetricChange = (key, value) => {
    setMetrics((prev) => ({ ...prev, [key]: value }));
  };

  const handleEstimateCalories = () => {
    const mins = Math.max(1, Number(duration) || 30);
    setCaloriesBurned(String(Math.round(mins * meta.caloriesPerMin)));
  };

  const handleAddCustomRow = () => {
    setCustomMetrics((prev) => [...prev, { key: '', value: '' }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setSubmitting(true);

    try {
      const additionalMetrics = {};
      for (const field of meta.fields) {
        const raw = metrics[field.key];
        if (raw !== undefined && raw !== '') {
          additionalMetrics[field.key] = field.type === 'number' ? Number(raw) : raw;
        }
      }
      for (const row of customMetrics) {
        const k = row.key.trim();
        const v = row.value.trim();
        if (k && v) {
          additionalMetrics[k] = Number.isNaN(Number(v)) ? v : Number(v);
        }
      }

      const payload = {
        type,
        duration: Number(duration),
        caloriesBurned: Number(caloriesBurned),
        startTime: new Date().toISOString(),
        additionalMetrics,
      };

      const res = await runWithWakeupRetry(() => apiClient.post('/api/activities', payload), {
        onWaking: () => {
          setStatusMessage('Waking up your workout tracker (~30–45s on first visit)...');
        },
      });
      onCreated(res.data);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Unable to save your workout right now. Please wait a moment and try again.'
      );
    } finally {
      setSubmitting(false);
      setStatusMessage('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
              Log Your Workout
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Add your session stats to unlock personalized training, meal, and recovery tips.
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {statusMessage && (
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <span className="spinner spinner-sm" />
            <span>{statusMessage}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="field">
            <label className="field-label">Choose Workout Type</label>
            <div className="type-pill-grid">
              {ACTIVITY_TYPES.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={`type-pill ${type === item.value ? 'selected' : ''}`}
                  onClick={() => handleSelectType(item.value)}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="two-col">
            <div className="field">
              <label className="field-label">
                <Timer size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Duration (minutes)
              </label>
              <input
                className="input"
                type="number"
                min="1"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="field-label">
                  <Flame size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                  Calories Burned (kcal)
                </label>
                <button
                  type="button"
                  onClick={handleEstimateCalories}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-cyan)',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Estimate for me
                </button>
              </div>
              <input
                className="input"
                type="number"
                min="0"
                required
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(e.target.value)}
              />
            </div>
          </div>

          {meta.fields.length > 0 && (
            <div className="card" style={{ padding: 16, background: 'var(--bg-canvas)' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>
                {meta.label} Details (helps your AI Coach tailor advice)
              </div>
              <div className="two-col">
                {meta.fields.map((field) => (
                  <div className="field" key={field.key}>
                    <label className="field-label">{field.label}</label>
                    <input
                      className="input"
                      type={field.type}
                      step={field.step}
                      placeholder={field.placeholder}
                      value={metrics[field.key] ?? ''}
                      onChange={(e) => handleMetricChange(field.key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="field-label">Extra Notes or Numbers (optional)</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddCustomRow}>
                <Plus size={14} /> Add Detail
              </button>
            </div>
            {customMetrics.map((row, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input
                  className="input"
                  placeholder="e.g. Water intake (ml)"
                  value={row.key}
                  onChange={(e) => {
                    const copy = [...customMetrics];
                    copy[idx].key = e.target.value;
                    setCustomMetrics(copy);
                  }}
                />
                <input
                  className="input"
                  placeholder="e.g. 500"
                  value={row.value}
                  onChange={(e) => {
                    const copy = [...customMetrics];
                    copy[idx].value = e.target.value;
                    setCustomMetrics(copy);
                  }}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setCustomMetrics(customMetrics.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner spinner-sm" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  <span>Save Workout & Get Tips</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
