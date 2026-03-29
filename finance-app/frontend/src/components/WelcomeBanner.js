// frontend/src/components/WelcomeBanner.js
import { useState, useEffect } from 'react';

export default function WelcomeBanner({ name }) {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const key = `welcomed_${name}`;
    if (!localStorage.getItem(key)) {
      setVisible(true);
      localStorage.setItem(key, 'true');
      const t1 = setTimeout(() => setFading(true), 3000);
      const t2 = setTimeout(() => setVisible(false), 5000);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [name]);

  if (!visible) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0,
      zIndex: 9998,
      background: 'linear-gradient(90deg, rgba(108,99,255,0.15), rgba(167,139,250,0.15))',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid rgba(108,99,255,0.3)',
      padding: '14px 32px',
      textAlign: 'center',
      fontSize: '14px',
      color: 'var(--text)',
      animation: 'slideDown 0.4s ease',
      opacity: fading ? 0 : 1,
      transition: 'opacity 2s ease',
    }}>
      👋 Welcome back, <strong style={{ color: 'var(--accent2)' }}>{name}</strong>!
      <style>{`
        @keyframes slideDown {
          from { transform: translateY(-100%); opacity: 0; }
          to   { transform: translateY(0);     opacity: 1; }
        }
      `}</style>
    </div>
  );
}