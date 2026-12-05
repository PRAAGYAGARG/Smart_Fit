import React from 'react';
import { Apple, ArrowUpRight, Lightbulb, ShieldAlert, Sparkles } from 'lucide-react';
import { formatDateTime, getActivityMeta } from '../utils/activityMeta';

export default function RecommendationCard({ recommendation, compact = false }) {
  if (!recommendation) return null;
  const meta = getActivityMeta(recommendation.activityType);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="kpi-icon"
            style={{ background: '#dbeafe', color: '#2563eb' }}
          >
            <Sparkles size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '1rem' }}>
              {meta.label} Coaching Breakdown
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Prepared {formatDateTime(recommendation.createdAt)}
            </div>
          </div>
        </div>

        <span className="badge badge-emerald">
          SmartFit AI Coach
        </span>
      </div>

      <div
        style={{
          padding: 15,
          borderRadius: 12,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          lineHeight: 1.62,
          fontSize: '0.94rem',
          color: 'var(--text-primary)',
        }}
      >
        {recommendation.recommendation}
      </div>

      {!compact && (
        <div className="two-col">
          {recommendation.improvements?.length > 0 && (
            <SectionBlock
              icon={<ArrowUpRight size={16} />}
              title="How to Improve (Muscle & Fat Burn)"
              badgeClass="badge-emerald"
              items={recommendation.improvements}
            />
          )}

          {recommendation.suggestions?.length > 0 && (
            <SectionBlock
              icon={<Lightbulb size={16} />}
              title="Next Workout Ideas"
              badgeClass="badge-cyan"
              items={recommendation.suggestions}
            />
          )}

          {recommendation.diet?.length > 0 && (
            <SectionBlock
              icon={<Apple size={16} />}
              title="Nutrition & Recovery"
              badgeClass="badge-amber"
              items={recommendation.diet}
            />
          )}

          {recommendation.safety?.length > 0 && (
            <SectionBlock
              icon={<ShieldAlert size={16} />}
              title="Safety & Form Tips"
              badgeClass="badge-rose"
              items={recommendation.safety}
            />
          )}
        </div>
      )}
    </div>
  );
}

function SectionBlock({ icon, title, badgeClass, items }) {
  return (
    <div
      style={{
        padding: 15,
        borderRadius: 12,
        background: 'var(--bg-canvas)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className={`badge ${badgeClass}`}>
          {icon}
          <span>{title}</span>
        </span>
      </div>
      <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
        {items.map((item, idx) => (
          <li key={idx} style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
