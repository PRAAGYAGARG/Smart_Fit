import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import apiClient from '../api/axiosClient';
import RecommendationCard from '../components/RecommendationCard';
import { ACTIVITY_TYPES } from '../utils/activityMeta';

export default function InsightsPage({ refreshTrigger }) {
  const [recommendations, setRecommendations] = useState([]);
  const [filterType, setFilterType] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/recommendations/me');
      setRecommendations(res.data || []);
    } catch {
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  const filtered = useMemo(() => {
    if (filterType === 'ALL') return recommendations;
    return recommendations.filter((r) => r.activityType === filterType);
  }, [recommendations, filterType]);

  return (
    <>
      <div
        className="hero-banner"
        style={{
          minHeight: 170,
          backgroundImage:
            'linear-gradient(90deg, rgba(15, 23, 42, 0.88) 0%, rgba(30, 58, 138, 0.68) 58%, rgba(15, 23, 42, 0.35) 100%), url("/images/nutrition-recovery.jpg")',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <span className="badge" style={{ marginBottom: 10, background: 'rgba(56, 189, 248, 0.22)', color: '#bae6fd', border: '1px solid rgba(125, 211, 252, 0.35)' }}>
              Training • Meals • Recovery
            </span>
            <h1 className="page-heading">Your AI Coach Feed</h1>
            <p className="page-subtitle" style={{ color: '#cbd5e1' }}>
              Personalized muscle, fat-burn, meal, and safety advice created from your workouts.
            </p>
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 190 }}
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
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: 50 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Sparkles size={30} style={{ color: '#2563eb', marginBottom: 10 }} />
          <div style={{ fontWeight: 600, fontSize: '1.02rem' }}>No coaching reports yet</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '6px 0 16px' }}>
            Log your first workout and your SmartFit Coach will prepare personalized training & meal tips here.
          </p>
          <Link to="/activities" className="btn btn-primary btn-sm">
            Go to My Workouts
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {filtered.map((rec) => (
            <RecommendationCard key={rec.id} recommendation={rec} />
          ))}
        </div>
      )}
    </>
  );
}
