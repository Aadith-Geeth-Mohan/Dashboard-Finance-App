// frontend/src/components/RecurringNotification.js
import { useState, useEffect } from 'react';
import { txAPI } from '../utils/api';

export default function RecurringNotification() {
  const [notifications, setNotifications] = useState([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await txAPI.recurringNotifications();
        if (res.data?.length > 0) setNotifications(res.data);
      } catch (_) {}
    };
    fetch();
  }, []);

  if (dismissed || notifications.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: 90,
      right: 32,
      zIndex: 9996,
      background: 'var(--bg2)',
      border: '1px solid rgba(108,99,255,0.4)',
      borderRadius: 'var(--radius)',
      padding: '16px 20px',
      width: 300,
      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      animation: 'slideUp 0.3s ease',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent2)' }}>
          🔄 Recurring transactions created
        </span>
        <button onClick={() => setDismissed(true)} style={{
          background: 'none', border: 'none', color: 'var(--muted)',
          cursor: 'pointer', fontSize: 16, lineHeight: 1,
        }}>✕</button>
      </div>
      {notifications.map((n, i) => (
        <div key={i} style={{
          fontSize: 12, color: 'var(--muted)', padding: '6px 0',
          borderTop: i > 0 ? '1px solid var(--border)' : 'none',
          display: 'flex', justifyContent: 'space-between',
        }}>
          <span>{n.description || n.merchant || 'Transaction'}</span>
          <span style={{ color: n.type === 'income' ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--mono)', fontWeight: 600 }}>
            {n.type === 'income' ? '+' : '-'}₹{Number(n.amount).toLocaleString('en-IN')}
          </span>
        </div>
      ))}
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(10px); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}