// frontend/src/pages/Transactions.js
import React, { useEffect, useState, useCallback } from 'react';
import { txAPI, catAPI } from '../utils/api';
import { format, parseISO } from 'date-fns';
import KeyboardShortcuts from '../components/KeyboardShortcuts';

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const today = () => new Date().toISOString().split('T')[0];

const EMPTY = { amount:'', type:'expense', description:'', merchant:'', date: today(), category_id:'', is_recurring:'0', recurring_notify:'1', notes:'', tags:'' };

export default function Transactions() {
  const [txns,       setTxns]       = useState([]);
  const [categories, setCategories] = useState([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [modal,      setModal]      = useState(false);
  const [editing,    setEditing]    = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState('');
  const [filters,    setFilters]    = useState({ type:'', category:'', search:'', offset: 0 });

  const LIMIT = 20;

  const loadCats = useCallback(async () => {
    const res = await catAPI.list();
    setCategories(res.data);
  }, []);

  const loadTxns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await txAPI.list({ ...filters, limit: LIMIT });
      setTxns(res.data.data);
      setTotal(res.data.total);
    } catch (_) {}
    setLoading(false);
  }, [filters]);

  useEffect(() => { loadCats(); }, [loadCats]);
  useEffect(() => { loadTxns(); }, [loadTxns]);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setError(''); setModal(true); };
  const openEdit   = tx  => {
    setEditing(tx.id);
    setForm({
      amount: tx.amount, type: tx.type,
      description: tx.description||'', merchant: tx.merchant||'',
      date: tx.date, category_id: tx.category_id||'',
      is_recurring: tx.recurring_interval === 'yearly' ? '2' : tx.is_recurring ? '1' : '0',
      recurring_notify: tx.recurring_notify !== undefined ? String(tx.recurring_notify) : '1',
      notes: tx.notes || '',
      tags:  tx.tags  || '',
    });
    setError('');
    setModal(true);
  };
  const closeModal = () => setModal(false);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const setFilter = e => setFilters(f => ({ ...f, [e.target.name]: e.target.value, offset: 0 }));

  const submit = async e => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        is_recurring:        form.is_recurring !== '0' ? 1 : 0,
        recurring_interval:  form.is_recurring === '1' ? 'monthly' : form.is_recurring === '2' ? 'yearly' : null,
        recurring_notify:    Number(form.recurring_notify),
        next_recur_date:     form.is_recurring !== '0' ? form.date : null,
      };
      if (editing) await txAPI.update(editing, payload);
      else         await txAPI.create(payload);
      closeModal();
      loadTxns();
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteTx = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    await txAPI.delete(id);
    loadTxns();
  };

  const downloadCSV = async () => {
    const res = await txAPI.exportCSV();
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a   = document.createElement('a');
    a.href    = url;
    a.download = 'transactions.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <KeyboardShortcuts onNewTransaction={openCreate} />

      <div className="page-header">
        <div>
          <div className="page-title">Transactions</div>
          <div className="page-sub">{total} total records</div>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button className="btn btn-ghost" onClick={downloadCSV}>⬇ Export CSV</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add transaction</button>
        </div>
      </div>

      {/* Filters */}
      <div className="card card-sm" style={{ marginBottom:20, display:'flex', gap:12, flexWrap:'wrap' }}>
        <input className="form-input" style={{ flex:2, minWidth:160 }} placeholder="Search description or merchant…" name="search" value={filters.search} onChange={setFilter} />
        <select className="form-select" style={{ flex:1, minWidth:120 }} name="type" value={filters.type} onChange={setFilter}>
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select className="form-select" style={{ flex:1, minWidth:140 }} name="category" value={filters.category} onChange={setFilter}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        <input className="form-input" style={{ minWidth:130 }} type="date" name="from" value={filters.from||''} onChange={setFilter} />
        <input className="form-input" style={{ minWidth:130 }} type="date" name="to"   value={filters.to||''}   onChange={setFilter} />
      </div>

      {/* Table */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Type</th>
              <th>Recurring</th>
              <th style={{ textAlign:'right' }}>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--muted)', padding:32 }}>Loading…</td></tr>
            ) : txns.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--muted)', padding:32 }}>No transactions found</td></tr>
            ) : txns.map(tx => (
              <tr key={tx.id}>
                <td style={{ color:'var(--muted)', fontSize:13 }}>{format(parseISO(tx.date), 'd MMM yyyy')}</td>
                <td>
                  <div style={{ fontWeight:500 }}>{tx.description || '—'}</div>
                  {tx.merchant && <div style={{ fontSize:12, color:'var(--muted)' }}>{tx.merchant}</div>}
                  {tx.notes && <div style={{ fontSize:11, color:'var(--muted)', fontStyle:'italic', marginTop:2 }}>{tx.notes}</div>}
                  {tx.tags && (
                    <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginTop:3 }}>
                      {tx.tags.split(',').map(t => t.trim()).filter(Boolean).map(tag => (
                        <span key={tag} className="badge badge-accent" style={{ fontSize:10, padding:'1px 6px' }}>{tag}</span>
                      ))}
                    </div>
                  )}
                </td>
                <td>
                  {tx.category_name
                    ? <span className="badge" style={{ background: tx.color_hex + '22', color: tx.color_hex }}>{tx.category_icon} {tx.category_name}</span>
                    : <span style={{ color:'var(--muted)' }}>—</span>
                  }
                </td>
                <td><span className={`badge ${tx.type === 'income' ? 'badge-green' : 'badge-red'}`}>{tx.type}</span></td>
                <td>
                  {tx.is_recurring
                    ? <span className="badge badge-accent">🔄 {tx.recurring_interval}</span>
                    : <span style={{ color:'var(--muted)', fontSize:12 }}>—</span>
                  }
                </td>
                <td style={{ textAlign:'right', fontFamily:'var(--mono)', fontWeight:600, color: tx.type==='income' ? 'var(--green)' : 'var(--red)' }}>
                  {tx.type==='income' ? '+':'-'}{fmt(tx.amount)}
                </td>
                <td style={{ whiteSpace:'nowrap' }}>
                  <button className="btn btn-ghost btn-sm" style={{ marginRight:6 }} onClick={() => openEdit(tx)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteTx(tx.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > LIMIT && (
        <div style={{ display:'flex', gap:8, justifyContent:'center', marginTop:16 }}>
          <button className="btn btn-ghost btn-sm" disabled={filters.offset === 0} onClick={() => setFilters(f => ({ ...f, offset: f.offset - LIMIT }))}>← Prev</button>
          <span style={{ padding:'6px 12px', fontSize:13, color:'var(--muted)' }}>{Math.floor(filters.offset/LIMIT)+1} / {Math.ceil(total/LIMIT)}</span>
          <button className="btn btn-ghost btn-sm" disabled={filters.offset + LIMIT >= total} onClick={() => setFilters(f => ({ ...f, offset: f.offset + LIMIT }))}>Next →</button>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editing ? 'Edit transaction' : 'New transaction'}</div>
            {error && <div style={{ background:'rgba(248,113,113,0.1)', border:'1px solid rgba(248,113,113,0.3)', borderRadius:8, padding:'10px 14px', fontSize:13, color:'var(--red)', marginBottom:16 }}>{error}</div>}
            <form onSubmit={submit}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Amount (₹) *</label>
                  <input className="form-input" name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={handle} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select className="form-select" name="type" value={form.type} onChange={handle} required>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" name="description" value={form.description} onChange={handle} placeholder="e.g. Lunch at Swiggy" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Merchant</label>
                  <input className="form-input" name="merchant" value={form.merchant} onChange={handle} placeholder="e.g. Swiggy" />
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input className="form-input" type="date" name="date" value={form.date} onChange={handle} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Category <span style={{ color:'var(--muted)' }}>(auto-detected if blank)</span></label>
                <select className="form-select" name="category_id" value={form.category_id} onChange={handle}>
                  <option value="">Auto-detect</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Recurring</label>
                  <select className="form-select" name="is_recurring" value={form.is_recurring} onChange={handle}>
                    <option value="0">Not recurring</option>
                    <option value="1">Monthly</option>
                    <option value="2">Yearly</option>
                  </select>
                </div>
                {form.is_recurring !== '0' && (
                  <div className="form-group">
                    <label className="form-label">Notify when auto-created?</label>
                    <select className="form-select" name="recurring_notify" value={form.recurring_notify} onChange={handle}>
                      <option value="1">Yes — show notification</option>
                      <option value="0">No — create silently</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input className="form-input" name="notes" value={form.notes} onChange={handle} placeholder="Optional note…" />
              </div>
              <div className="form-group">
                <label className="form-label">Tags <span style={{ color:'var(--muted)' }}>(comma separated)</span></label>
                <input className="form-input" name="tags" value={form.tags} onChange={handle} placeholder="e.g. business, reimbursable" />
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:8 }}>
                <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}