// frontend/src/pages/Register.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm]   = useState({ name:'', email:'', password:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await register(form.name, form.email, form.password);
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:20 }}>
      <div style={{ width:'100%', maxWidth:400 }}>

        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ fontSize:32, marginBottom:8 }}>◈</div>
          <h1 style={{ fontSize:24, fontWeight:700 }}>Create account</h1>
          <p style={{ color:'var(--muted)', fontSize:14, marginTop:4 }}>Start tracking your finances</p>
        </div>

        <div className="card">
          {error && <div style={{ background:'rgba(248,113,113,0.1)', border:'1px solid rgba(248,113,113,0.3)', borderRadius:8, padding:'10px 14px', fontSize:13, color:'var(--red)', marginBottom:16 }}>{error}</div>}
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="Priya Sharma" required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" name="email" value={form.email} onChange={handle} placeholder="you@example.com" required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" name="password" value={form.password} onChange={handle} placeholder="Min. 8 characters" minLength={8} required />
            </div>
            <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center', marginTop:4 }} disabled={loading}>
              {loading ? 'Creating…' : 'Create account'}
            </button>
          </form>
        </div>

        <p style={{ textAlign:'center', marginTop:16, fontSize:14, color:'var(--muted)' }}>
          Have an account? <Link to="/login" style={{ color:'var(--accent2)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
