import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Plus, Search, Timer, Trash2 } from 'lucide-react';
import apiClient from '../api/axiosClient';
import { ACTIVITY_TYPES, formatDateTime, formatDuration, getActivityMeta } from '../utils/activityMeta';

export default function ActivitiesPage({ refreshTrigger, onOpenLogModal }) {
  const [activities, setActivities] = useState([]);
  const [recIds, setRecIds] = useState(new Set());
  const [filterType, setFilterType] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [actRes, recRes] = await Promise.all([
        apiClient.get('/api/activities'),
        apiClient.get('/api/recommendations/me').catch(() => ({ data: [] })),
      ]);
      setActivities(actRes.data || []);
      setRecIds(new Set((recRes.data || []).map((r) => r.activityId)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll, refreshTrigger]);

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    await apiClient.delete(`/api/activities/${id}`);
    setActivities((prev) => prev.filter((a) => a.id !== id));
  };

  const filtered = useMemo(() => {
    return activities.filter((act) => {
      if (filterType !== 'ALL' && act.type !== filterType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const metricsStr = JSON.stringify(act.additionalMetrics || {}).toLowerCase();
        return act.type.toLowerCase().includes(q) || metricsStr.includes(q);
      }
      return true;
    });
  }, [activities, filterType, search]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-heading">My Workouts</h1>
          <p className="page-subtitle">
            Browse your workout history and open any session for tailored training, meal, and safety advice.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => onOpenLogModal('TREADMILL')}>
          <Plus size={17} />
          <span>Log Workout</span>
        </button>
      </div>

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Search workouts (e.g. treadmill, incline, speed)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 180 }}
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="ALL">All Workout Types</option>
          {ACTIVITY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: 50 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-secondary)' }}>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
            No matching workouts yet
          </div>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem' }}>
            Log your first session to start building your fitness history.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => onOpenLogModal('TREADMILL')}>
            Log Workout
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((act) => {
            const meta = getActivityMeta(act.type);
            const metricEntries = Object.entries(act.additionalMetrics || {});
            const hasRec = recIds.has(act.id);

            return (
              <Link key={act.id} to={`/activities/${act.id}`} className="activity-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '1rem' }}>{meta.label}</span>
                    <span className={`badge badge-${meta.color}`}>
                      <Timer size={12} /> {formatDuration(act.duration)}
                    </span>
                    <span className="badge badge-amber">
                      <Flame size={12} /> {act.caloriesBurned} kcal
                    </span>
                    <span className={`badge ${hasRec ? 'badge-emerald' : 'badge-cyan'}`}>
                      {hasRec ? 'Coach Ready' : 'Preparing Tips...'}
                    </span>
                  </div>

                  {metricEntries.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {metricEntries.map(([k, v]) => (
                        <span
                          key={k}
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--text-secondary)',
                            background: 'var(--bg-canvas)',
                            padding: '3px 9px',
                            borderRadius: 6,
                            border: '1px solid var(--border-subtle)',
                            textTransform: 'capitalize',
                          }}
                        >
                          {k.replace(/([A-Z])/g, ' $1')}: <strong>{String(v)}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Logged {formatDateTime(act.startTime || act.createdAt)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={(e) => handleDelete(e, act.id)}
                    title="Delete workout"
                    aria-label="Delete workout"
                  >
                    <Trash2 size={15} style={{ color: '#e11d48' }} />
                  </button>
                  <ArrowRight size={17} style={{ color: 'var(--text-muted)' }} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
