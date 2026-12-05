import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Flame, Gauge, Sparkles, Timer } from 'lucide-react';
import apiClient from '../api/axiosClient';
import RecommendationCard from '../components/RecommendationCard';
import { formatDateTime, formatDuration, getActivityMeta } from '../utils/activityMeta';

function getBannerImage(type) {
  if (type === 'WEIGHT_TRAINING') return '/images/workout-strength.jpg';
  if (type === 'RUNNING' || type === 'WALKING' || type === 'CYCLING') return '/images/workout-cardio.jpg';
  return '/images/hero-fitness.jpg';
}

export default function ActivityDetailPage() {
  const { id } = useParams();
  const [activity, setActivity] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let pollTimer = null;

    const load = async () => {
      try {
        const actRes = await apiClient.get(`/api/activities/${id}`);
        if (!active) return;
        setActivity(actRes.data);

        try {
          const recRes = await apiClient.get(`/api/recommendations/activity/${id}`);
          if (active) setRecommendation(recRes.data);
        } catch (recErr) {
          if (recErr.response?.status === 404) {
            pollTimer = setInterval(async () => {
              try {
                const retryRes = await apiClient.get(`/api/recommendations/activity/${id}`);
                if (active) {
                  setRecommendation(retryRes.data);
                  clearInterval(pollTimer);
                }
              } catch {
                // Keep checking until coaching report is ready
              }
            }, 2500);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load workout details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [id]);

  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', padding: 64 }}>
        <div className="spinner" />
      </div>
    );
  }

  if (error || !activity) {
    return (
      <div className="card">
        <div className="alert alert-error">{error || 'Workout not found'}</div>
        <Link to="/activities" className="btn btn-secondary btn-sm" style={{ marginTop: 14 }}>
          <ArrowLeft size={15} /> Back to My Workouts
        </Link>
      </div>
    );
  }

  const meta = getActivityMeta(activity.type);
  const metrics = Object.entries(activity.additionalMetrics || {});

  return (
    <>
      <div
        className="hero-banner"
        style={{
          minHeight: 175,
          backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.88) 0%, rgba(30, 58, 138, 0.68) 60%, rgba(15, 23, 42, 0.35) 100%), url("${getBannerImage(activity.type)}")`,
        }}
      >
        <Link
          to="/activities"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.84rem',
            color: '#cbd5e1',
            marginBottom: 10,
          }}
        >
          <ArrowLeft size={15} /> Back to My Workouts
        </Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 className="page-heading">{meta.label} Session</h1>
            <p className="page-subtitle" style={{ color: '#cbd5e1' }}>
              <Calendar size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              {formatDateTime(activity.startTime || activity.createdAt)}
            </p>
          </div>
          <span className={`badge ${recommendation ? 'badge-emerald' : 'badge-amber'}`}>
            {recommendation ? 'Coach Report Ready' : 'Preparing Your Coach Report...'}
          </span>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Duration</span>
            <div className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Timer size={18} />
            </div>
          </div>
          <div className="kpi-value">{formatDuration(activity.duration)}</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Calories Burned</span>
            <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
              <Flame size={18} />
            </div>
          </div>
          <div className="kpi-value">{activity.caloriesBurned} kcal</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Burn Pace</span>
            <div className="kpi-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
              <Gauge size={18} />
            </div>
          </div>
          <div className="kpi-value">
            {activity.duration > 0 ? (activity.caloriesBurned / activity.duration).toFixed(1) : '0.0'} kcal/min
          </div>
        </div>
      </div>

      {metrics.length > 0 && (
        <div className="card">
          <h3 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '1rem' }}>
            Workout Stats
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>
            {metrics.map(([key, value]) => (
              <div
                key={key}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {key.replace(/([A-Z])/g, ' $1')}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 4 }}>
                  {String(value)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recommendation ? (
        <RecommendationCard recommendation={recommendation} />
      ) : (
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 28 }}>
          <div className="spinner" />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              <Sparkles size={16} style={{ color: '#2563eb' }} />
              <span>Your SmartFit Coach is reviewing your workout...</span>
            </div>
            <p style={{ margin: '5px 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Give us just a few seconds to put together your personalized workout, meal, and safety tips.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
