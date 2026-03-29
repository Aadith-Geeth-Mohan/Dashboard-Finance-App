// frontend/src/pages/Dashboard.js
import React, { useEffect, useState, useCallback } from 'react';
import { Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, PointElement, LineElement, Filler,
} from 'chart.js';
import { analyticsAPI, txAPI, insightsAPI } from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import { format, parseISO } from 'date-fns';
import HeatmapCalendar from '../components/HeatmapCalendar';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler);

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year]  = useState(now.getFullYear());

  const [summary,  setSummary]  = useState(null);
  const [recent,   setRecent]   = useState([]);
  const [insights, setInsights] = useState([]);
  const [loading,  setLoading]  = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t, i] = await Promise.all([
        analyticsAPI.summary({ month, year }),
        txAPI.list({ limit: 8 }),
        insightsAPI.get({ month, year }),
      ]);
      setSummary(s.data);
      setRecent(t.data.data);
      setInsights(i.data.insights.slice(0, 4));
    } catch (_) {}
    setLoading(false);
  }, [month, year]);

  useEffect(() => { load(); }, [load]);

  const donutData = summary ? {
    labels: summary.byCategory.map(c => c.name),
    datasets: [{
      data:            summary.byCategory.map(c => c.total),
      backgroundColor: summary.byCategory.map(c => c.color_hex + 'cc'),
      borderColor:     summary.byCategory.map(c => c.color_hex),
      borderWidth: 1.5,
      hoverOffset: 6,
    }],
  } : null;

  const lineData = summary ? {
    labels:   summary.daily.map(d => format(parseISO(d.date), 'd MMM')),
    datasets: [{
      label: 'Daily spend',
      data:  summary.daily.map(d => d.total),
      borderColor: '#6c63ff',
      backgroundColor: 'rgba(108,99,255,0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 3,
      pointBackgroundColor: '#6c63ff',
    }],
  } : null;

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ₹${Number(ctx.parsed).toLocaleString('en-IN')}` } } },
    scales: {
      x: { grid: { color: 'rgba(46,50,72,0.6)' }, ticks: { color: '#8b8fa8', font: { size: 11 } } },
      y: { grid: { color: 'rgba(46,50,72,0.6)' }, ticks: { color: '#8b8fa8', font: { size: 11 }, callback: v => '₹' + (v/1000).toFixed(0)+'k' } },
    },
  };

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">Good day, {user?.name?.split(' ')[0]} 👋</div>
          <div className="page-sub">Here's your financial overview</div>
        </div>
        <select className="form-select" style={{ width:'auto' }} value={month} onChange={e => setMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => <option key={i} value={i+1}>{m} {year}</option>)}
        </select>
      </div>

      {/* Stat cards */}
      <div className="grid-4" style={{ marginBottom:24 }}>
        <div className="stat-card">
          <div className="stat-label">Total income</div>
          <div className="stat-value stat-green">{fmt(summary?.income || 0)}</div>
          <div className="stat-sub">This month</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total expenses</div>
          <div className="stat-value stat-red">{fmt(summary?.expenses || 0)}</div>
          <div className="stat-sub">This month</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Net balance</div>
          <div className={`stat-value ${(summary?.net||0) >= 0 ? 'stat-green':'stat-red'}`}>{fmt(summary?.net || 0)}</div>
          <div className="stat-sub">Income − expenses</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Transactions</div>
          <div className="stat-value stat-accent">{summary?.byCategory.reduce((a,c) => a + c.count, 0) || 0}</div>
          <div className="stat-sub">This month</div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid-2" style={{ marginBottom:24 }}>
        <div className="card">
          <div className="section-header">
            <span className="section-title">Daily spending</span>
          </div>
          <div style={{ height:220 }}>
            {lineData?.labels?.length
              ? <Line data={lineData} options={chartOpts} />
              : <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:14 }}>No data for this month</div>
            }
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <span className="section-title">By category</span>
          </div>
          <div style={{ display:'flex', gap:20, alignItems:'center' }}>
            <div style={{ width:160, height:160, flexShrink:0 }}>
              {donutData?.datasets[0]?.data?.length
                ? <Doughnut data={donutData} options={{ responsive:true, maintainAspectRatio:false, cutout:'68%', plugins:{ legend:{ display:false }, tooltip:{ callbacks:{ label: ctx => ` ${ctx.label}: ₹${Number(ctx.parsed).toLocaleString('en-IN')}` } } } }} />
                : <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:13 }}>No data</div>
              }
            </div>
            <div style={{ flex:1, overflowY:'auto', maxHeight:160 }}>
              {summary?.byCategory.slice(0,7).map(c => (
                <div key={c.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13 }}>
                    <span style={{ width:8, height:8, borderRadius:'50%', background:c.color_hex, flexShrink:0 }} />
                    <span>{c.icon} {c.name}</span>
                  </div>
                  <span style={{ fontSize:13, fontFamily:'var(--mono)', color:'var(--muted)' }}>{fmt(c.total)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap Calendar */}
      <HeatmapCalendar />

      {/* Bottom row: Recent transactions + Insights */}
      <div className="grid-2">
        <div className="card">
          <div className="section-header">
            <span className="section-title">Recent transactions</span>
          </div>
          {recent.length === 0
            ? <div style={{ color:'var(--muted)', fontSize:14, padding:'12px 0' }}>No transactions yet</div>
            : recent.map(tx => (
                <div key={tx.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <span style={{ fontSize:18 }}>{tx.category_icon || '📌'}</span>
                    <div>
                      <div style={{ fontSize:13, fontWeight:500 }}>{tx.description || tx.merchant || 'Transaction'}</div>
                      <div style={{ fontSize:11, color:'var(--muted)' }}>{tx.category_name} · {format(parseISO(tx.date), 'd MMM')}</div>
                    </div>
                  </div>
                  <span style={{ fontFamily:'var(--mono)', fontSize:14, color: tx.type==='income' ? 'var(--green)' : 'var(--red)', fontWeight:600 }}>
                    {tx.type==='income' ? '+':'-'}{fmt(tx.amount)}
                  </span>
                </div>
              ))
          }
        </div>

        <div className="card">
          <div className="section-header">
            <span className="section-title">Insights</span>
          </div>
          {insights.length === 0
            ? <div style={{ color:'var(--muted)', fontSize:14, padding:'12px 0' }}>Add transactions and budgets to see insights.</div>
            : insights.map((ins, i) => (
                <div key={i} className={`insight-card insight-${ins.type}`}>
                  <span style={{ marginRight:6 }}>{ins.icon || (ins.type==='saving'?'✅':ins.type==='forecast'?'📊':'⚠️')}</span>
                  {ins.message}
                </div>
              ))
          }
        </div>
      </div>
    </div>
  );
}