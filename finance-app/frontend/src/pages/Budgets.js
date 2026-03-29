// frontend/src/pages/Budgets.js
import React, { useEffect, useState, useCallback } from 'react';
import { budgetAPI, catAPI } from '../utils/api';

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const now = new Date();

export default function Budgets() {
  const [budgets,    setBudgets]    = useState([]);
  const [categories, setCategories] = useState([]);
  const [month,  setMonth]  = useState(now.getMonth() + 1);
  const [year]              = useState(now.getFullYear());
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [form,    setForm]    = useState({ category_id:'', monthly_limit:'' });
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState('');

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([
        budgetAPI.list({ month, year }),
        catAPI.list(),
      ]);
      setBudgets(b.data);
      setCategories(c.data);
    } catch (_) {}
    setLoading(false);
  }, [month, year]);

  useEffect(() => { load(); }, [load]);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await budgetAPI.upsert({ ...form, month, year });
      setModal(false);
      setForm({ category_id:'', monthly_limit:'' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteBudget = async id => {
    if (!window.confirm('Remove this budget?')) return;
    await budgetAPI.delete(id);
    load();
  };

  const getBarColor = pct => {
    if (pct >= 100) return 'var(--red)';
    if (pct >= 80)  return 'var(--amber)';
    return 'var(--green)';
  };

  // Categories that don't yet have a budget this month
  const budgetedIds = new Set(budgets.map(b => b.category_id));
  const availableCats = categories.filter(c => !budgetedIds.has(c.id));

  const totalBudgeted = budgets.reduce((s, b) => s + Number(b.monthly_limit), 0);
  const totalSpent    = budgets.reduce((s, b) => s + Number(b.spent), 0);

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Budgets</div>
          <div className="page-sub">Set monthly spending limits per category</div>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          <select className="form-select" style={{ width:'auto' }} value={month} onChange={e => setMonth(Number(e.target.value))}>
            {MONTHS.map((m,i) => <option key={i} value={i+1}>{m} {year}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => { setForm({ category_id:'', monthly_limit:'' }); setError(''); setModal(true); }}>
            + Set budget
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid-3" style={{ marginBottom:24 }}>
        <div className="stat-card">
          <div className="stat-label">Total budgeted</div>
          <div className="stat-value stat-accent">{fmt(totalBudgeted)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total spent</div>
          <div className="stat-value stat-red">{fmt(totalSpent)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Remaining</div>
          <div className={`stat-value ${totalBudgeted - totalSpent >= 0 ? 'stat-green' : 'stat-red'}`}>
            {fmt(totalBudgeted - totalSpent)}
          </div>
        </div>
      </div>

      {/* Budget cards grid */}
      {budgets.length === 0
        ? (
          <div className="card" style={{ textAlign:'center', padding:48 }}>
            <div style={{ fontSize:32, marginBottom:12 }}>◫</div>
            <div style={{ fontSize:16, fontWeight:600, marginBottom:8 }}>No budgets set for {MONTHS[month-1]}</div>
            <div style={{ color:'var(--muted)', fontSize:14, marginBottom:20 }}>Set limits to track overspending</div>
            <button className="btn btn-primary" onClick={() => { setForm({ category_id:'', monthly_limit:'' }); setModal(true); }}>Set first budget</button>
          </div>
        )
        : (
          <div className="grid-3">
            {budgets.map(b => {
              const pct   = Math.min(Number(b.pct_used), 100);
              const color = getBarColor(Number(b.pct_used));
              return (
                <div key={b.id} className="card">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ fontSize:20 }}>{b.icon}</span>
                      <div>
                        <div style={{ fontWeight:600, fontSize:14 }}>{b.category_name}</div>
                        <div style={{ fontSize:12, color:'var(--muted)' }}>Budget: {fmt(b.monthly_limit)}</div>
                      </div>
                    </div>
                    <span className={`badge ${Number(b.pct_used) >= 100 ? 'badge-red' : Number(b.pct_used) >= 80 ? 'badge-amber' : 'badge-green'}`}>
                      {Math.round(Number(b.pct_used))}%
                    </span>
                  </div>

                  <div className="progress-bar" style={{ marginBottom:10, height:8 }}>
                    <div className="progress-fill" style={{ width:`${pct}%`, background: color }} />
                  </div>

                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:13 }}>
                    <span style={{ color:'var(--muted)' }}>Spent: <span style={{ color, fontFamily:'var(--mono)', fontWeight:600 }}>{fmt(b.spent)}</span></span>
                    <span style={{ color:'var(--muted)' }}>Left: <span style={{ color:'var(--text)', fontFamily:'var(--mono)' }}>{fmt(Math.max(0, b.monthly_limit - b.spent))}</span></span>
                  </div>

                  <button className="btn btn-danger btn-sm" style={{ marginTop:12, width:'100%', justifyContent:'center' }} onClick={() => deleteBudget(b.id)}>
                    Remove budget
                  </button>
                </div>
              );
            })}
          </div>
        )
      }

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Set monthly budget</div>
            {error && <div style={{ background:'rgba(248,113,113,0.1)', border:'1px solid rgba(248,113,113,0.3)', borderRadius:8, padding:'10px 14px', fontSize:13, color:'var(--red)', marginBottom:16 }}>{error}</div>}
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-select" name="category_id" value={form.category_id} onChange={handle} required>
                  <option value="">Select category</option>
                  {availableCats.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly limit (₹) *</label>
                <input className="form-input" name="monthly_limit" type="number" min="1" step="1" value={form.monthly_limit} onChange={handle} placeholder="e.g. 5000" required />
              </div>
              <div style={{ color:'var(--muted)', fontSize:12, marginBottom:16 }}>
                Setting for: {MONTHS[month-1]} {year}
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit"  className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Set budget'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
