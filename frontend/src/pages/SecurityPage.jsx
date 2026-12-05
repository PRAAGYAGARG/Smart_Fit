import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Smartphone, UserCheck } from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/activityMeta';

export default function SecurityPage() {
  const { user, manualRotateRefresh } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [rotating, setRotating] = useState(false);
  const [message, setMessage] = useState('');

  const loadAccountInfo = async () => {
    try {
      const res = await apiClient.get('/api/users/me');
      setProfileData(res.data);
    } catch (err) {
      console.error('Failed to load account info:', err);
    }
  };

  useEffect(() => {
    loadAccountInfo();
  }, []);

  const handleRefreshSession = async () => {
    setRotating(true);
    setMessage('');
    try {
      await manualRotateRefresh();
      await loadAccountInfo();
      setMessage('Your login session was safely refreshed.');
    } catch {
      setMessage('Could not refresh your session right now.');
    } finally {
      setRotating(false);
    }
  };

  const tokens = profileData?.recentTokens || [];
  const activeCount = profileData?.activeSessions ?? 1;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-heading">Account & Privacy</h1>
          <p className="page-subtitle">
            Manage your profile status and keep track of your active signed-in devices.
          </p>
        </div>

        <button className="btn btn-secondary" onClick={handleRefreshSession} disabled={rotating}>
          <RefreshCw size={15} className={rotating ? 'spinner-sm' : ''} />
          <span>{rotating ? 'Refreshing...' : 'Refresh Login Session'}</span>
        </button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Membership Status</span>
            <div className="kpi-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
              <UserCheck size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.45rem' }}>
            {user?.status === 'ACTIVE' ? 'Active' : user?.status || 'Active'}
          </div>
          <div className="kpi-foot">{user?.email}</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Signed-In Devices</span>
            <div className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Smartphone size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.45rem' }}>
            {activeCount} {activeCount === 1 ? 'Device' : 'Devices'}
          </div>
          <div className="kpi-foot">Currently active on your account</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Account Protection</span>
            <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4f46e5' }}>
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.45rem' }}>
            Protected
          </div>
          <div className="kpi-foot">Automatic suspicious activity guard</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
          Recent Sign-In Activity
        </h3>

        {tokens.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No recent sign-in activity recorded.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {tokens.map((t, idx) => {
              const isCurrent = t.status === 'ACTIVE';
              const isEnded = t.status === 'USED';
              const badgeClass = isCurrent ? 'badge-emerald' : isEnded ? 'badge-cyan' : 'badge-rose';
              const label = isCurrent ? 'Active Now' : isEnded ? 'Completed' : 'Blocked for Safety';

              return (
                <div key={idx} className="activity-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`badge ${badgeClass}`}>{label}</span>
                      <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>
                        {isCurrent ? 'Current signed-in browser' : 'Previous session check-in'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Started: {formatDateTime(t.createdAt)} • Valid until: {formatDateTime(t.expiresAt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
