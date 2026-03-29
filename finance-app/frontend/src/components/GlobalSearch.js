// frontend/src/components/GlobalSearch.js
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { txAPI } from '../utils/api';
import { format, parseISO } from 'date-fns';

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function GlobalSearch() {
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState([]);
  const [open,    setOpen]    = useState(false);
  const [loading, setLoading] = useState(false);
  const ref    = useRef(null);
  const timer  = useRef(null);
  const navigate = useNavigate();

  // Close on outside click
  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Keyboard shortcut — press / to focus
  useEffect(() => {
    const handler = e => {
      if (e.key === '/' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        ref.current?.querySelector('input')?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const search = async (q) => {
    if (!q.trim()) { setResults([]); setOpen(false); return; }
    setLoading(true);
    try {
      const res = await txAPI.globalSearch(q);
      setResults(res.data);
      setOpen(true);
    } catch (_) {}
    setLoading(false);
  };

  const onChange = e => {
    const q = e.target.value;
    setQuery(q);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => search(q), 300);
  };

  const goTo = () => {
    navigate(`/transactions?search=${query}`);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={ref} style={{ position: 'relative', flex: 1, maxWidth: 420 }}>
      <div style={{ position: 'relative' }}>
        <span style={{
          position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
          color: 'var(--muted)', fontSize: 14, pointerEvents: 'none',
        }}>🔍</span>
        <input
          value={query}
          onChange={onChange}
          onFocus={() => query && setOpen(true)}
          placeholder="Search transactions… (press /)"
          style={{
            width: '100%',
            background: 'var(--bg3)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text)',
            fontSize: 13,
            padding: '8px 12px 8px 34px',
            outline: 'none',
            fontFamily: 'var(--font)',
          }}
        />
        {loading && (
          <span style={{
            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--muted)', fontSize: 11,
          }}>…</span>
        )}
      </div>

      {open && (
        <div style={{
          position: 'absolute', top: '110%', left: 0, right: 0,
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, zIndex: 9990,
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          overflow: 'hidden',
        }}>
          {results.length === 0 ? (
            <div style={{ padding: '16px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>
              No results found
            </div>
          ) : (
            <>
              {results.map(tx => (
                <div
                  key={tx.id}
                  onClick={() => { navigate('/transactions'); setOpen(false); setQuery(''); }}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 14px', cursor: 'pointer',
                    borderBottom: '1px solid var(--border)',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {tx.category_icon && (
                      <span style={{
                        width: 28, height: 28, borderRadius: '50%',
                        background: (tx.color_hex || '#6366f1') + '22',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 13, flexShrink: 0,
                      }}>{tx.category_icon}</span>
                    )}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>
                        {tx.description || tx.merchant || '—'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {tx.category_name && `${tx.category_name} · `}
                        {format(parseISO(tx.date), 'd MMM yyyy')}
                      </div>
                    </div>
                  </div>
                  <span style={{
                    fontFamily: 'var(--mono)', fontWeight: 600, fontSize: 13,
                    color: tx.type === 'income' ? 'var(--green)' : 'var(--red)',
                  }}>
                    {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                  </span>
                </div>
              ))}
              <div
                onClick={goTo}
                style={{
                  padding: '10px 14px', fontSize: 12, color: 'var(--accent2)',
                  cursor: 'pointer', textAlign: 'center',
                  background: 'var(--bg3)',
                }}
              >
                View all results for "{query}" →
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}