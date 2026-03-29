// frontend/src/components/ThemeToggle.js
import { useState, useEffect } from 'react';

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    return localStorage.getItem('theme') !== 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <button
      onClick={() => setDark(d => !d)}
      className="nav-item"
      style={{ marginTop: 'auto' }}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className="nav-icon">{dark ? '☀️' : '🌙'}</span>
      {dark ? 'Light mode' : 'Dark mode'}
    </button>
  );
}