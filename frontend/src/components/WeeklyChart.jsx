import React, { useMemo, useState } from 'react';

export default function WeeklyChart({ activities }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const days = useMemo(() => {
    const today = new Date();
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      result.push({ key, label, calories: 0, minutes: 0, count: 0 });
    }

    for (const act of activities) {
      const ts = act.startTime || act.createdAt;
      if (!ts) continue;
      const key = new Date(ts).toISOString().slice(0, 10);
      const bucket = result.find((r) => r.key === key);
      if (bucket) {
        bucket.calories += act.caloriesBurned || 0;
        bucket.minutes += act.duration || 0;
        bucket.count += 1;
      }
    }
    return result;
  }, [activities]);

  const maxCalories = Math.max(400, ...days.map((d) => d.calories));

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
            7-Day Energy Output
          </h3>
          <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Daily calories burned & active training minutes
          </p>
        </div>
        <span className="badge badge-emerald">Last 7 Days</span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 10,
          alignItems: 'end',
          height: 190,
          paddingTop: 18,
          position: 'relative',
        }}
      >
        {days.map((day, idx) => {
          const pct = Math.max(6, Math.round((day.calories / maxCalories) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={day.key}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                height: '100%',
                gap: 8,
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              {isHovered && (
                <div
                  style={{
                    position: 'absolute',
                    top: -12,
                    background: '#ffffff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 8,
                    padding: '5px 8px',
                    fontSize: '0.72rem',
                    whiteSpace: 'nowrap',
                    zIndex: 10,
                    boxShadow: '0 8px 20px rgba(37, 99, 235, 0.14)',
                  }}
                >
                  <div className="mono" style={{ color: '#2563eb', fontWeight: 700 }}>
                    {day.calories} kcal
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    {day.minutes}m • {day.count} {day.count === 1 ? 'session' : 'sessions'}
                  </div>
                </div>
              )}

              <div
                style={{
                  width: '100%',
                  maxWidth: 42,
                  height: '130px',
                  background: '#eff6ff',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'flex-end',
                  overflow: 'hidden',
                  padding: 3,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${day.calories === 0 ? 4 : pct}%`,
                    borderRadius: 7,
                    background:
                      day.calories > 0
                        ? 'linear-gradient(180deg, #38bdf8 0%, #2563eb 100%)'
                        : '#cbd5e1',
                    transition: 'height 0.35s ease, filter 0.2s ease',
                    filter: isHovered ? 'brightness(1.08)' : 'none',
                  }}
                />
              </div>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {day.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
