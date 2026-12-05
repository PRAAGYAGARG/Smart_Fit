import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PAGE_TITLES = {
  '/': "Today's Training",
  '/activities': 'My Workouts',
  '/insights': 'AI Coach',
  '/security': 'Account & Privacy',
};

export default function AppShell({ children, onOpenLogModal }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials =
    user?.firstName || user?.lastName
      ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()
      : (user?.email?.[0] || 'S').toUpperCase();

  const displayName =
    user?.firstName || user?.lastName
      ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
      : 'SmartFit Member';

  const currentTitle = location.pathname.startsWith('/activities/')
    ? 'Workout Breakdown'
    : PAGE_TITLES[location.pathname] || 'SmartFit';

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand-row" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark">
              <Activity size={20} strokeWidth={2.5} />
            </div>
            <div>
              <div className="brand-name">SmartFit</div>
              <div className="brand-sub">Fitness & AI Coach</div>
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav-list">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={18} />
            <span>Home</span>
          </NavLink>
          <NavLink
            to="/activities"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Dumbbell size={18} />
            <span>My Workouts</span>
          </NavLink>
          <NavLink
            to="/insights"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Sparkles size={18} />
            <span>AI Coach</span>
          </NavLink>
          <NavLink
            to="/security"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <ShieldCheck size={18} />
            <span>Account & Privacy</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{displayName}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout} style={{ justifyContent: 'flex-start' }}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-secondary btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <span className="topbar-title">{currentTitle}</span>
          </div>

          <div className="topbar-right">
            <div className="telemetry-badge">
              <span className="pulse-dot" />
              <span>Coach Ready</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={onOpenLogModal}>
              <Plus size={16} />
              <span>Log Workout</span>
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
