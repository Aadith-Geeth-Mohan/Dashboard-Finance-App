// frontend/src/components/CurrencyWidget.js
import { useState, useEffect, useRef } from 'react';

const CURRENCIES = ['USD','EUR','GBP','INR','JPY','AUD','CAD','SGD','AED','CHF'];
const PANEL_W = 260;
const PANEL_H = 280; // approx
const BTN_SIZE = 48;

export default function CurrencyWidget() {
  const [open, setOpen]       = useState(false);
  const [amount, setAmount]   = useState('1');
  const [from, setFrom]       = useState('USD');
  const [to, setTo]           = useState('INR');
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [pos, setPos]         = useState({ x: window.innerWidth - 80, y: window.innerHeight - 80 });
  const dragging = useRef(false);
  const offset   = useRef({ x: 0, y: 0 });
  const didDrag  = useRef(false);

  const convert = async () => {
    if (!amount) return;
    setLoading(true);
    try {
      const res  = await fetch(`https://api.exchangerate-api.com/v4/latest/${from}`);
      const data = await res.json();
      setResult((parseFloat(amount) * data.rates[to]).toFixed(2));
    } catch {
      setResult('Error');
    }
    setLoading(false);
  };

  useEffect(() => { if (open) convert(); }, [open, from, to]);

  const onMouseDown = (e) => {
    dragging.current = true;
    didDrag.current  = false;
    offset.current   = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    e.preventDefault();
  };

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!dragging.current) return;
      didDrag.current = true;
      setPos({
        x: Math.min(Math.max(e.clientX - offset.current.x, 0), window.innerWidth  - BTN_SIZE),
        y: Math.min(Math.max(e.clientY - offset.current.y, 0), window.innerHeight - BTN_SIZE),
      });
    };
    const onMouseUp = () => { dragging.current = false; };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup',   onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup',   onMouseUp);
    };
  }, []);

  const handleClick = () => {
    if (!didDrag.current) setOpen(o => !o);
  };

  // Calculate panel position so it always stays inside the viewport
  const getPanelStyle = () => {
    const margin = 8;
    const btnCenterX = pos.x + BTN_SIZE / 2;
    const btnCenterY = pos.y + BTN_SIZE / 2;

    // Try to open above the button, fall back to below
    let top  = pos.y - PANEL_H - 12;
    let left = btnCenterX - PANEL_W / 2;

    // If goes off top, open below
    if (top < margin) top = pos.y + BTN_SIZE + 12;

    // Clamp horizontally
    if (left < margin) left = margin;
    if (left + PANEL_W > window.innerWidth - margin)
      left = window.innerWidth - PANEL_W - margin;

    // Clamp vertically (if below goes off screen too)
    if (top + PANEL_H > window.innerHeight - margin)
      top = window.innerHeight - PANEL_H - margin;

    return { position: 'fixed', top, left };
  };

  return (
    <>
      <button
        onMouseDown={onMouseDown}
        onClick={handleClick}
        style={{
          position: 'fixed',
          left: pos.x, top: pos.y,
          zIndex: 9997,
          width: BTN_SIZE, height: BTN_SIZE,
          borderRadius: '50%',
          background: 'var(--accent)',
          border: 'none', cursor: 'grab',
          fontSize: 20, color: '#fff',
          boxShadow: '0 4px 20px rgba(108,99,255,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform 0.2s',
          transform: open ? 'rotate(45deg)' : 'rotate(0deg)',
          userSelect: 'none',
        }}
      >₿</button>

      {open && (
        <div style={{
          ...getPanelStyle(),
          zIndex: 9997,
          background: 'var(--bg2)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: 20, width: PANEL_W,
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          animation: 'slideUp 0.2s ease',
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 14, color: 'var(--accent2)' }}>
            Currency Converter
          </div>

          <input
            type="number" value={amount}
            onChange={e => setAmount(e.target.value)}
            onBlur={convert}
            className="form-input"
            style={{ marginBottom: 10 }}
            placeholder="Amount"
          />

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <select value={from} onChange={e => setFrom(e.target.value)} className="form-select">
              {CURRENCIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <button onClick={() => { setFrom(to); setTo(from); }} style={{
              background: 'var(--bg3)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', color: 'var(--text)',
              cursor: 'pointer', padding: '0 10px', fontSize: 16,
            }}>⇄</button>
            <select value={to} onChange={e => setTo(e.target.value)} className="form-select">
              {CURRENCIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <button onClick={convert} className="btn btn-primary" style={{ width: '100%' }}>
            {loading ? 'Converting…' : 'Convert'}
          </button>

          {result && (
            <div style={{
              marginTop: 14, padding: '10px 14px',
              background: 'var(--bg3)', borderRadius: 'var(--radius-sm)',
              fontSize: 18, fontWeight: 700, fontFamily: 'var(--mono)',
              color: 'var(--accent2)', textAlign: 'center',
            }}>
              {amount} {from} = {result} {to}
            </div>
          )}

          <style>{`
            @keyframes slideUp {
              from { transform: translateY(10px); opacity: 0; }
              to   { transform: translateY(0);    opacity: 1; }
            }
          `}</style>
        </div>
      )}
    </>
  );
}