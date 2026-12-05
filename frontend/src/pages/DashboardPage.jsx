import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Clock,
  Dumbbell,
  Flame,
  Plus,
  Sparkles,
} from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import WeeklyChart from '../components/WeeklyChart';
import RecommendationCard from '../components/RecommendationCard';
import { formatDateTime, formatDuration, getActivityMeta } from '../utils/activityMeta';
import { runWithWakeupRetry } from '../utils/wakeup';

const QUICK_PROGRAMS = [
  {
    type: 'TREADMILL',
    title: 'Incline Treadmill Burn',
    subtitle: 'Boost leg strength & calorie burn with slope intervals',
    tag: 'Cardio & Toning',
    image: '/images/hero-fitness.jpg',
  },
  {
    type: 'WEIGHT_TRAINING',
    title: 'Strength & Muscle',
    subtitle: 'Track sets, reps, and weights for progressive gains',
    tag: 'Hypertrophy',
    image: '/images/workout-strength.jpg',
  },
  {
    type: 'RUNNING',
    title: 'Outdoor Track Run',
    subtitle: 'Build endurance with pace, distance & recovery food tips',
    tag: 'Endurance',
    image: '/images/workout-cardio.jpg',
  },
];

export default function DashboardPage({ refreshTrigger, onOpenLogModal }) {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [actRes, recRes] = await Promise.all([
        runWithWakeupRetry(() => apiClient.get('/api/activities'), { maxAttempts: 6, delayMs: 8000 }),
        apiClient.get('/api/recommendations/me').catch(() => ({ data: [] })),
      ]);
      setActivities(actRes.data || []);
      setRecommendations(recRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshTrigger]);

  // Poll briefly when a newly saved workout is waiting for its coaching breakdown
  useEffect(() => {
    const recIds = new Set(recommendations.map((r) => r.activityId));
    const hasPending = activities.some((a) => !recIds.has(a.id));
    if (!hasPending || activities.length === 0) return;

    const timer = setInterval(() => {
      apiClient
        .get('/api/recommendations/me')
        .then((res) => setRecommendations(res.data || []))
        .catch(() => {});
    }, 3000);

    return () => clearInterval(timer);
  }, [activities, recommendations]);

  const stats = useMemo(() => {
    const totalMinutes = activities.reduce((sum, a) => sum + (a.duration || 0), 0);
    const totalCalories = activities.reduce((sum, a) => sum + (a.caloriesBurned || 0), 0);
    return {
      workouts: activities.length,
      totalMinutes,
      totalCalories,
      insights: recommendations.length,
    };
  }, [activities, recommendations]);

  const recByActivityId = useMemo(() => {
    const map = new Map();
    for (const r of recommendations) {
      map.set(r.activityId, r);
    }
    return map;
  }, [recommendations]);

  const latestRecommendation = recommendations[0] || null;
  const greetingName = user?.firstName || 'Athlete';

  return (
    <>
      <div
        className="hero-banner"
        style={{
          backgroundImage:
            'linear-gradient(90deg, rgba(15, 23, 42, 0.88) 0%, rgba(30, 58, 138, 0.7) 55%, rgba(15, 23, 42, 0.35) 100%), url("/images/hero-fitness.jpg")',
        }}
      >
        <div style={{ maxWidth: 560, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="badge" style={{ alignSelf: 'flex-start', background: 'rgba(56, 189, 248, 0.22)', color: '#bae6fd', border: '1px solid rgba(125, 211, 252, 0.35)' }}>
            <Sparkles size={13} /> Daily Training Hub
          </span>
          <h1 className="page-heading" style={{ fontSize: '2rem' }}>
            Ready to train, {greetingName}?
          </h1>
          <p className="page-subtitle" style={{ color: '#e2e8f0', margin: 0 }}>
            Log your workout in seconds and get personalized training tweaks, meal recovery ideas, and safety tips.
          </p>
          <div style={{ marginTop: 6 }}>
            <button className="btn btn-primary" onClick={() => onOpenLogModal('TREADMILL')}>
              <Plus size={17} />
              <span>Log Today&apos;s Workout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Workouts Completed</span>
            <div className="kpi-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
              <Dumbbell size={18} />
            </div>
          </div>
          <div className="kpi-value">{stats.workouts}</div>
          <div className="kpi-foot">Total sessions logged</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Time</span>
            <div className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Clock size={18} />
            </div>
          </div>
          <div className="kpi-value">{formatDuration(stats.totalMinutes)}</div>
          <div className="kpi-foot">Time spent moving</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Calories Burned</span>
            <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
              <Flame size={18} />
            </div>
          </div>
          <div className="kpi-value">{stats.totalCalories.toLocaleString()}</div>
          <div className="kpi-foot">Total energy burned</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Coach Plans Ready</span>
            <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4f46e5' }}>
              <Sparkles size={18} />
            </div>
          </div>
          <div className="kpi-value">{stats.insights}</div>
          <div className="kpi-foot">Custom guides created for you</div>
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
            Quick Start a Workout
          </h3>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Pick a session style to log fast
          </span>
        </div>
        <div className="preset-grid">
          {QUICK_PROGRAMS.map((item) => (
            <button
              key={item.type}
              type="button"
              className="preset-card"
              onClick={() => onOpenLogModal(item.type)}
            >
              <img src={item.image} alt={item.title} className="preset-img" />
              <div className="preset-body">
                <span className="badge badge-emerald" style={{ marginBottom: 8 }}>
                  {item.tag}
                </span>
                <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>{item.title}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {item.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="dashboard-split">
        <WeeklyChart activities={activities} />

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
              Recent Workouts
            </h3>
            <Link to="/activities" style={{ fontSize: '0.82rem', color: '#2563eb', fontWeight: 600 }}>
              View all →
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'grid', placeItems: 'center', padding: 36 }}>
              <div className="spinner" />
            </div>
          ) : activities.length === 0 ? (
            <div
              style={{
                padding: 28,
                borderRadius: 12,
                border: '1px dashed var(--border-strong)',
                textAlign: 'center',
                color: 'var(--text-secondary)',
              }}
            >
              <Activity size={28} style={{ color: '#2563eb', marginBottom: 8 }} />
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No workouts logged yet</div>
              <p style={{ fontSize: '0.84rem', margin: '6px 0 14px' }}>
                Log your first treadmill run or strength workout to unlock personalized AI coaching.
              </p>
              <button className="btn btn-primary btn-sm" onClick={() => onOpenLogModal('TREADMILL')}>
                Log First Workout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activities.slice(0, 5).map((act) => {
                const meta = getActivityMeta(act.type);
                const hasRec = recByActivityId.has(act.id);
                return (
                  <Link key={act.id} to={`/activities/${act.id}`} className="activity-row">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{meta.label}</span>
                        <span className={`badge ${hasRec ? 'badge-emerald' : 'badge-amber'}`}>
                          {hasRec ? 'Coach Ready' : 'Preparing Tips...'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        {formatDuration(act.duration)} • {act.caloriesBurned} kcal • {formatDateTime(act.startTime || act.createdAt)}
                      </div>
                    </div>
                    <ArrowRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {latestRecommendation && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
              Latest AI Coach Breakdown
            </h3>
            <Link
              to={`/activities/${latestRecommendation.activityId}`}
              style={{ fontSize: '0.84rem', color: '#2563eb', fontWeight: 600 }}
            >
              Open full guide →
            </Link>
          </div>
          <RecommendationCard recommendation={latestRecommendation} />
        </div>
      )}
    </>
  );
}
