// frontend/src/components/Layout.js
import React, { useState } from 'react';
import WelcomeBanner from './WelcomeBanner';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import CurrencyWidget from './CurrencyWidget';
import RecurringNotification from './RecurringNotification';
import ThemeToggle from './ThemeToggle';
import GlobalSearch from './GlobalSearch';
import KeyboardShortcuts from './KeyboardShortcuts';

const NAV = [
  { to: '/',             icon: '◈', label: 'Dashboard'    },
  { to: '/transactions', icon: '⇄', label: 'Transactions' },
  { to: '/analytics',    icon: '◉', label: 'Analytics'    },
  { to: '/budgets',      icon: '◫', label: 'Budgets'      },
  { to: '/insights',     icon: '◎', label: 'Insights'     },
  { to: '/goals',        icon: '🎯', label: 'Goals'       },
  { to: '/networth',     icon: '📈', label: 'Net Worth'   },
];

const KEYBINDS = [
  { key: 'N',   desc: 'New transaction' },
  { key: '1',   desc: 'Dashboard' },
  { key: '2',   desc: 'Transactions' },
  { key: '3',   desc: 'Analytics' },
  { key: '4',   desc: 'Budgets' },
  { key: '5',   desc: 'Insights' },
  { key: '6',   desc: 'Goals' },
  { key: '7',   desc: 'Net Worth' },
  { key: '/',   desc: 'Focus search bar' },
  { key: 'Esc', desc: 'Close modal' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showKeybinds, setShowKeybinds] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="app-shell">
      <KeyboardShortcuts />
      <WelcomeBanner name={user?.name} />
      <RecurringNotification />
      <aside className="sidebar">
        <div className="sidebar-logo">
          Finwise <span>/ track</span>
        </div>

        <nav style={{ flex: 1 }}>
          {NAV.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setShowKeybinds(true)}>
            <span className="nav-icon">⌨️</span> Keybinds
          </button>
          <ThemeToggle />
          <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)', marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{user?.email}</div>
          </div>
          <button className="nav-item" onClick={handleLogout} style={{ color: 'var(--red)' }}>
            <span className="nav-icon">⊗</span> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div style={{ display:'flex', alignItems:'center', marginBottom: 24, gap: 16 }}>
          <GlobalSearch />
        </div>
        <Outlet />
      </main>
      <CurrencyWidget />

      {/* Keybinds modal */}
      {showKeybinds && (
        <div className="modal-overlay" onClick={() => setShowKeybinds(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <div className="modal-title">⌨️ Keyboard Shortcuts</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {KEYBINDS.map(({ key, desc }) => (
                  <tr key={key} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 0', width: 80 }}>
                      <span style={{
                        display: 'inline-block',
                        background: 'var(--bg3)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        padding: '2px 10px',
                        fontFamily: 'var(--mono)',
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--accent2)',
                      }}>{key}</span>
                    </td>
                    <td style={{ padding: '10px 0', fontSize: 13, color: 'var(--muted)' }}>{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn btn-ghost" onClick={() => setShowKeybinds(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}