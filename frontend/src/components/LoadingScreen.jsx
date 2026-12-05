import React from 'react';
import { Activity } from 'lucide-react';

export default function LoadingScreen({ message = 'Loading your SmartFit profile...' }) {
  return (
    <div className="loading-screen">
      <div className="brand-mark" style={{ width: 54, height: 54, borderRadius: 16 }}>
        <Activity size={26} strokeWidth={2.5} />
      </div>
      <div className="spinner" />
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', margin: 0 }}>{message}</p>
    </div>
  );
}
