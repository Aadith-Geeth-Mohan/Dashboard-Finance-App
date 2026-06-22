// frontend/src/pages/NetWorth.js
import React, { useEffect, useState, useCallback } from 'react';
import { networthAPI } from '../utils/api';

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const ASSET_ICONS      = ['🏠','🚗','💰','📈','🏦','💎','🖥️','📱'];
const LIABILITY_ICONS  = ['💳','🏦','📋','🏥','🎓','🔧'];
const ASSET_CATEGORIES      = ['Property','Vehicle','Cash','Investments','Savings','Valuables','Electronics','Other'];
const LIABILITY_CATEGORIES  = ['Credit Card','Loan','Mortgage','Medical','Education','Other'];

const EMPTY = { name:'', type:'asset', value:'', category:'Other', icon:'💰' };

export default function NetWorth() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState(EMPTY);
  const [saving,  setSaving]  = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await networthAPI.get();
      setData(res.data);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModal(true); };
  const openEdit   = item => { setEditing(item.id); setForm({ name: item.name, type: item.type, value: item.value, category: item.category, icon: item.icon }); setModal(true); };

  const submit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) await networthAPI.update(editing, form);
      else         await networthAPI.create(form);
      setModal(false);
      load();
    } catch (_) {}
    setSaving(false);
  };

  const deleteItem = async id => {
    if (!window.confirm('Delete this item?')) return;
    await networthAPI.delete(id);
    load();
  };

  const assets      = data?.items.filter(i => i.type === 'asset')      || [];
  const liabilities = data?.items.filter(i => i.type === 'liability')  || [];
  const netWorth    = data?.netWorth || 0;
  const isPositive  = netWorth >= 0;

  const icons      = form.type === 'asset' ? ASSET_ICONS : LIABILITY_ICONS;
  const categories = form.type === 'asset' ? ASSET_CATEGORIES : LIABILITY_CATEGORIES;

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Net Worth</div>
          <div className="page-sub">Assets vs liabilities — your financial picture</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add item</button>
      </div>

      {/* Net worth hero card */}
      <div className="card" style={{ marginBottom:24, textAlign:'center', padding:'32px 24px', border: `1px solid ${isPositive ? 'rgba(34,211,160,0.3)' : 'rgba(248,113,113,0.3)'}` }}>
        <div style={{ fontSize:13, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:8 }}>Total Net Worth</div>
        <div style={{ fontSize:48, fontWeight:800, fontFamily:'var(--mono)', color: isPositive ? 'var(--green)' : 'var(--red)', letterSpacing:'-2px' }}>
          {isPositive ? '' : '-'}{fmt(Math.abs(netWorth))}
        </div>
        <div style={{ display:'flex', justifyContent:'center', gap:32, marginTop:16 }}>
          <div>
            <div style={{ fontSize:12, color:'var(--muted)' }}>Total Assets</div>
            <div style={{ fontSize:20, fontWeight:700, color:'var(--green)', fontFamily:'var(--mono)' }}>{fmt(data?.totalAssets || 0)}</div>
          </div>
          <div style={{ width:1, background:'var(--border)' }} />
          <div>
            <div style={{ fontSize:12, color:'var(--muted)' }}>Total Liabilities</div>
            <div style={{ fontSize:20, fontWeight:700, color:'var(--red)', fontFamily:'var(--mono)' }}>{fmt(data?.totalLiabilities || 0)}</div>
          </div>
        </div>

        {/* Visual bar */}
        {(data?.totalAssets > 0 || data?.totalLiabilities > 0) && (
          <div style={{ marginTop:20, height:8, borderRadius:4, background:'var(--bg3)', overflow:'hidden', maxWidth:400, margin:'20px auto 0' }}>
            <div style={{
              height:'100%',
              width: `${Math.min(100, (data.totalAssets / (data.totalAssets + data.totalLiabilities)) * 100)}%`,
              background:'var(--green)',
              borderRadius:4,
              transition:'width 0.5s ease',
            }} />
          </div>
        )}
      </div>

      {/* Assets & Liabilities columns */}
      <div className="grid-2" style={{ marginBottom:24 }}>
        {/* Assets */}
        <div className="card">
          <div className="section-header" style={{ marginBottom:16 }}>
            <span className="section-title" style={{ color:'var(--green)' }}>Assets</span>
            <span style={{ fontSize:13, fontFamily:'var(--mono)', color:'var(--green)', fontWeight:600 }}>{fmt(data?.totalAssets || 0)}</span>
          </div>
          {assets.length === 0
            ? <div style={{ color:'var(--muted)', fontSize:14, padding:'12px 0' }}>No assets added yet</div>
            : assets.map(item => (
                <div key={item.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <span style={{ fontSize:20 }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize:13, fontWeight:500 }}>{item.name}</div>
                      <div style={{ fontSize:11, color:'var(--muted)' }}>{item.category}</div>
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ fontFamily:'var(--mono)', fontSize:13, fontWeight:600, color:'var(--green)' }}>{fmt(item.value)}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteItem(item.id)}>✕</button>
                  </div>
                </div>
              ))
          }
        </div>

        {/* Liabilities */}
        <div className="card">
          <div className="section-header" style={{ marginBottom:16 }}>
            <span className="section-title" style={{ color:'var(--red)' }}>Liabilities</span>
            <span style={{ fontSize:13, fontFamily:'var(--mono)', color:'var(--red)', fontWeight:600 }}>{fmt(data?.totalLiabilities || 0)}</span>
          </div>
          {liabilities.length === 0
            ? <div style={{ color:'var(--muted)', fontSize:14, padding:'12px 0' }}>No liabilities added yet</div>
            : liabilities.map(item => (
                <div key={item.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <span style={{ fontSize:20 }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize:13, fontWeight:500 }}>{item.name}</div>
                      <div style={{ fontSize:11, color:'var(--muted)' }}>{item.category}</div>
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ fontFamily:'var(--mono)', fontSize:13, fontWeight:600, color:'var(--red)' }}>{fmt(item.value)}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteItem(item.id)}>✕</button>
                  </div>
                </div>
              ))
          }
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editing ? 'Edit item' : 'Add item'}</div>
            <form onSubmit={submit}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select className="form-select" name="type" value={form.type} onChange={handle}>
                    <option value="asset">Asset</option>
                    <option value="liability">Liability</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Icon</label>
                  <select className="form-select" name="icon" value={form.icon} onChange={handle}>
                    {icons.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="e.g. Savings account" required />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Value (₹) *</label>
                  <input className="form-input" name="value" type="number" min="0" value={form.value} onChange={handle} placeholder="e.g. 100000" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" name="category" value={form.category} onChange={handle}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}