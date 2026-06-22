// frontend/src/pages/Goals.js
import React, { useEffect, useState, useCallback } from 'react';
import { goalsAPI } from '../utils/api';
import { format, parseISO, differenceInDays } from 'date-fns';
import confetti from 'canvas-confetti';

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const ICONS  = ['🎯','🏠','✈️','🚗','💍','📱','🎓','💊','🏦','🎮'];

const EMPTY_GOAL = { name:'', target:'', deadline:'', icon:'🎯', color_hex:'#6366f1' };

export default function Goals() {
  const [goals,   setGoals]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [depositModal, setDepositModal] = useState(null);
  const [form,    setForm]    = useState(EMPTY_GOAL);
  const [deposit, setDeposit] = useState('');
  const [saving,  setSaving]  = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await goalsAPI.list();
      setGoals(res.data);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      await goalsAPI.create(form);
      setModal(false);
      setForm(EMPTY_GOAL);
      load();
    } catch (_) {}
    setSaving(false);
  };

  const submitDeposit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await goalsAPI.deposit(depositModal.id, { amount: deposit });
      const updated = res.data;
      setDepositModal(null);
      setDeposit('');
      load();

      // Fire confetti if goal is now complete
      if (Number(updated.saved) >= Number(updated.target)) {
        confetti({
          particleCount: 180,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#a78bfa', '#22d3a0', '#fbbf24', '#f87171'],
        });
      }
    } catch (_) {}
    setSaving(false);
  };

  const deleteGoal = async id => {
    if (!window.confirm('Delete this goal?')) return;
    await goalsAPI.delete(id);
    load();
  };

  const getDaysLeft = deadline => {
    if (!deadline) return null;
    return differenceInDays(parseISO(deadline), new Date());
  };

  const totalSaved  = goals.reduce((s, g) => s + Number(g.saved), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target), 0);

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Spending Goals</div>
          <div className="page-sub">Track your savings targets</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY_GOAL); setModal(true); }}>
          + New goal
        </button>
      </div>

      {/* Summary */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Total goals</div>
          <div className="stat-value stat-accent">{goals.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total saved</div>
          <div className="stat-value stat-green">{fmt(totalSaved)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total target</div>
          <div className="stat-value stat-accent">{fmt(totalTarget)}</div>
        </div>
      </div>

      {/* Goals grid */}
      {goals.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:48 }}>
          <div style={{ fontSize:32, marginBottom:12 }}>🎯</div>
          <div style={{ fontSize:16, fontWeight:600, marginBottom:8 }}>No goals yet</div>
          <div style={{ color:'var(--muted)', fontSize:14, marginBottom:20 }}>Set a savings target to get started</div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>Create first goal</button>
        </div>
      ) : (
        <div className="grid-3">
          {goals.map(g => {
            const pct      = Math.min(Math.round(Number(g.saved) / Number(g.target) * 100), 100);
            const daysLeft = getDaysLeft(g.deadline);
            const done     = pct >= 100;
            const barColor = done ? 'var(--green)' : pct >= 75 ? 'var(--accent2)' : 'var(--accent)';

            return (
              <div key={g.id} className="card" style={{ position:'relative' }}>
                {done && (
                  <div style={{ position:'absolute', top:12, right:12, fontSize:20 }}>✅</div>
                )}
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
                  <div style={{
                    width:42, height:42, borderRadius:'50%',
                    background: g.color_hex + '22',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:20,
                  }}>{g.icon}</div>
                  <div>
                    <div style={{ fontWeight:600, fontSize:14 }}>{g.name}</div>
                    {g.deadline && (
                      <div style={{ fontSize:12, color: daysLeft < 30 ? 'var(--amber)' : 'var(--muted)' }}>
                        {daysLeft < 0 ? 'Deadline passed' : `${daysLeft} days left`}
                        {' · '}{format(parseISO(g.deadline), 'd MMM yyyy')}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:6 }}>
                  <span style={{ color:'var(--muted)' }}>Saved</span>
                  <span style={{ fontFamily:'var(--mono)', fontWeight:600, color: barColor }}>
                    {fmt(g.saved)} <span style={{ color:'var(--muted)', fontWeight:400 }}>/ {fmt(g.target)}</span>
                  </span>
                </div>

                <div className="progress-bar" style={{ height:8, marginBottom:12 }}>
                  <div className="progress-fill" style={{ width:`${pct}%`, background: barColor }} />
                </div>

                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:12, color:'var(--muted)' }}>{pct}% complete</span>
                  <div style={{ display:'flex', gap:6 }}>
                    {!done && (
                      <button className="btn btn-ghost btn-sm" onClick={() => { setDepositModal(g); setDeposit(''); }}>
                        + Add
                      </button>
                    )}
                    <button className="btn btn-danger btn-sm" onClick={() => deleteGoal(g.id)}>Delete</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create goal modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">New saving goal</div>
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Goal name *</label>
                <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="e.g. New laptop" required />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Target amount (₹) *</label>
                  <input className="form-input" name="target" type="number" min="1" value={form.target} onChange={handle} placeholder="e.g. 50000" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Deadline</label>
                  <input className="form-input" name="deadline" type="date" value={form.deadline} onChange={handle} />
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Icon</label>
                  <select className="form-select" name="icon" value={form.icon} onChange={handle}>
                    {ICONS.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Colour</label>
                  <div style={{ display:'flex', alignItems:'center', gap:10, marginTop:6 }}>
                    <input
                      type="color"
                      name="color_hex"
                      value={form.color_hex}
                      onChange={handle}
                      style={{
                        width: 42, height: 42,
                        borderRadius: '50%',
                        border: '2px solid var(--border)',
                        cursor: 'pointer',
                        padding: 2,
                        background: 'none',
                      }}
                    />
                    <span style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
                      {form.color_hex}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Create goal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deposit modal */}
      {depositModal && (
        <div className="modal-overlay" onClick={() => setDepositModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:360 }}>
            <div className="modal-title">Add to "{depositModal.name}"</div>
            <div style={{ marginBottom:16, fontSize:13, color:'var(--muted)' }}>
              Current: {fmt(depositModal.saved)} / {fmt(depositModal.target)}
            </div>
            <form onSubmit={submitDeposit}>
              <div className="form-group">
                <label className="form-label">Amount to add (₹) *</label>
                <input className="form-input" type="number" min="1" value={deposit} onChange={e => setDeposit(e.target.value)} placeholder="e.g. 5000" required />
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setDepositModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Add funds'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}