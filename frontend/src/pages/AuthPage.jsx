import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle, Apple, Dumbbell, Eye, EyeOff, Flame, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { runWithWakeupRetry } from '../utils/wakeup';

export default function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const { login, signup, authAlert, clearAuthAlert } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    clearAuthAlert();
    setLoading(true);

    try {
      await runWithWakeupRetry(
        () => (isSignup ? signup({ email, password, firstName, lastName }) : login({ email, password })),
        {
          onWaking: () => {
            setStatusMessage('Waking up SmartFit (~30–45s after inactivity)...');
          },
        }
      );
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'We could not sign you in. Please check your email and password.'
      );
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  };

  return (
    <div className="auth-layout">
      <section
        className="auth-hero"
        style={{
          backgroundImage:
            'linear-gradient(135deg, rgba(15, 23, 42, 0.86) 0%, rgba(30, 58, 138, 0.72) 55%, rgba(15, 23, 42, 0.9) 100%), url("/images/hero-fitness.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="brand-mark">
            <Activity size={22} strokeWidth={2.5} />
          </div>
          <div>
            <div className="brand-name" style={{ fontSize: '1.35rem', color: '#ffffff' }}>
              SmartFit
            </div>
            <div className="brand-sub" style={{ color: '#bfdbfe' }}>Personal AI Fitness Coach</div>
          </div>
        </div>

        <div style={{ maxWidth: 530 }}>
          <span className="badge" style={{ marginBottom: 16, background: 'rgba(56, 189, 248, 0.2)', color: '#bae6fd', border: '1px solid rgba(125, 211, 252, 0.35)' }}>
            <Sparkles size={13} /> Workouts • Nutrition • Recovery
          </span>
          <h1 className="auth-hero-title">
            Train smarter every day with your{' '}
            <span style={{ color: '#60a5fa' }}>personal AI fitness coach</span>.
          </h1>
          <p style={{ color: '#e2e8f0', fontSize: '1rem', lineHeight: 1.65 }}>
            Track treadmill runs, strength sessions, cycling, and HIIT in seconds. SmartFit turns your daily
            workouts into clear muscle-building, fat-burn, meal, and safety advice tailored to your goals.
          </p>

          <div className="auth-feature-grid">
            <div className="auth-feature">
              <div className="kpi-icon" style={{ background: 'rgba(59, 130, 246, 0.25)', color: '#93c5fd' }}>
                <Dumbbell size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  Tailored Training Plans
                </div>
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: 2 }}>
                  Know exactly when to raise your treadmill incline for strength or boost speed for fat burn.
                </div>
              </div>
            </div>

            <div className="auth-feature">
              <div className="kpi-icon" style={{ background: 'var(--accent-amber-soft)', color: '#fbbf24' }}>
                <Apple size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  Smart Nutrition & Hydration
                </div>
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: 2 }}>
                  Get simple post-workout meal, protein, and hydration recommendations matched to your burn.
                </div>
              </div>
            </div>

            <div className="auth-feature">
              <div className="kpi-icon" style={{ background: 'var(--accent-cyan-soft)', color: '#22d3ee' }}>
                <ShieldCheck size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  Built-In Injury Prevention
                </div>
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: 2 }}>
                  Form reminders, warm-up tips, and recovery pacing so you progress safely without burnout.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: '0.82rem', color: '#94a3b8' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Flame size={14} style={{ color: '#fbbf24' }} /> Personalized Calorie & Goal Guidance
          </span>
        </div>
      </section>

      <section className="auth-form-pane">
        <div className="auth-card">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
              {isSignup ? 'Create your SmartFit account' : 'Welcome back'}
            </h2>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              {isSignup
                ? 'Start tracking workouts and unlock personalized AI coaching.'
                : 'Sign in to view your workouts, progress, and daily coaching tips.'}
            </p>
          </div>

          {authAlert && (
            <div
              className={`alert ${authAlert.type === 'error' ? 'alert-error' : 'alert-info'}`}
              style={{ marginBottom: 16 }}
            >
              <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{authAlert.message}</span>
            </div>
          )}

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

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {isSignup && (
              <div className="two-col" style={{ gap: 12 }}>
                <div className="field">
                  <label className="field-label">First name</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Alex"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label">Last name</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Mercer"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="field">
              <label className="field-label">Email address</label>
              <input
                className="input"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 4,
                  }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ marginTop: 6, padding: '12px 18px' }}
            >
              {loading ? (
                <>
                  <span className="spinner spinner-sm" />
                  <span>{isSignup ? 'Creating account...' : 'Signing in...'}</span>
                </>
              ) : (
                <>
                  <Lock size={15} />
                  <span>{isSignup ? 'Start Training Free' : 'Sign In'}</span>
                </>
              )}
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid var(--border-subtle)',
              textAlign: 'center',
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
            }}
          >
            {isSignup ? (
              <>
                Already have an account?{' '}
                <Link to="/login" style={{ color: '#2563eb', fontWeight: 600 }}>
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to SmartFit?{' '}
                <Link to="/signup" style={{ color: '#2563eb', fontWeight: 600 }}>
                  Create an account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
