// frontend/src/components/KeyboardShortcuts.js
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function KeyboardShortcuts({ onNewTransaction }) {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      // Skip if typing in an input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      switch (e.key) {
        case 'n': onNewTransaction?.(); break;           // N — new transaction
        case '1': navigate('/'); break;                  // 1 — dashboard
        case '2': navigate('/transactions'); break;      // 2 — transactions
        case '3': navigate('/analytics'); break;         // 3 — analytics
        case '4': navigate('/budgets'); break;           // 4 — budgets
        case '5': navigate('/insights'); break;          // 5 — insights
        case '6': navigate('/goals'); break;             // 6 — goals
        case '7': navigate('/networth'); break;         // 7 — net worth
        default: break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate, onNewTransaction]);

  return null;
}