// frontend/src/pages/Analytics.js
import React, { useEffect, useState, useCallback } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { analyticsAPI } from '../utils/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Tooltip, Legend, Filler);

const fmt = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const now = new Date();

// ── Sankey Diagram ────────────────────────────────────────────────────────────
function SankeyDiagram({ income, expenses, byCategory }) {
  if (!income || !byCategory?.length) return (
    <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:14 }}>
      No data for this month
    </div>
  );

  const W = 600, H = 220;
  const nodeW = 24;
  const gap = 12;
  const totalExp = byCategory.reduce((s, c) => s + Number(c.total), 0);
  const savings  = Math.max(0, income - totalExp);
  const allFlows = [...byCategory.map(c => ({ label: `${c.icon} ${c.name}`, value: Number(c.total), color: c.color_hex }))];
  if (savings > 0) allFlows.push({ label: '🏦 Savings', value: savings, color: '#22d3a0' });

  const totalH = H - gap * (allFlows.length - 1);
  let yOffset = 0;
  const flows = allFlows.map(f => {
    const h = (f.value / income) * totalH;
    const y = yOffset;
    yOffset += h + gap;
    return { ...f, h, y };
  });

  // Income node height
  const incomeH = (income / income) * totalH + gap * (allFlows.length - 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width:'100%', height: H }}>
      {/* Income node */}
      <rect x={0} y={0} width={nodeW} height={incomeH} fill="#22d3a0" rx={4} />
      <text x={nodeW + 8} y={incomeH / 2 + 5} fill="#22d3a0" fontSize={12} fontWeight={600}>
        Income {fmt(income)}
      </text>

      {flows.map((f, i) => {
        const x1 = nodeW;
        const x2 = W - nodeW - 120;
        const cy1 = f.y + f.h / 2;
        const cy2 = f.y + f.h / 2;

        // Bezier path for the flow
        const path = `M ${x1} ${f.y} C ${x1 + 80} ${f.y}, ${x2 - 80} ${f.y}, ${x2} ${f.y}
                      L ${x2} ${f.y + f.h} C ${x2 - 80} ${f.y + f.h}, ${x1 + 80} ${f.y + f.h}, ${x1} ${f.y + f.h} Z`;

        return (
          <g key={i}>
            {/* Flow band */}
            <path d={path} fill={f.color} opacity={0.25} />
            {/* Category node */}
            <rect x={x2} y={f.y} width={nodeW} height={f.h} fill={f.color} rx={3} />
            {/* Label */}
            <text x={x2 + nodeW + 8} y={f.y + f.h / 2 + 4} fill="var(--text)" fontSize={11}>
              {f.label}
            </text>
            <text x={x2 + nodeW + 8} y={f.y + f.h / 2 + 16} fill="var(--muted)" fontSize={10}>
              {fmt(f.value)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function Analytics() {
  const [month,  setMonth]  = useState(now.getMonth() + 1);
  const [year]              = useState(now.getFullYear());
  const [summary,  setSummary]  = useState(null);
  const [trends,   setTrends]   = useState([]);
  const [merchants,setMerchants]= useState([]);
  const [loading,  setLoading]  = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t, m] = await Promise.all([
        analyticsAPI.summary({ month, year }),
        analyticsAPI.trends({ months: 6 }),
        analyticsAPI.topMerchants({ month, year, limit: 5 }),
      ]);
      setSummary(s.data);
      setTrends(t.data);
      setMerchants(m.data);
    } catch (_) {}
    setLoading(false);
  }, [month, year]);

  useEffect(() => { load(); }, [load]);

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const barData = summary ? {
    labels:   summary.byCategory.map(c => `${c.icon} ${c.name}`),
    datasets: [{
      label: 'Spent',
      data:  summary.byCategory.map(c => c.total),
      backgroundColor: summary.byCategory.map(c => c.color_hex + 'bb'),
      borderColor:     summary.byCategory.map(c => c.color_hex),
      borderWidth: 1.5,
      borderRadius: 6,
    }],
  } : null;

  const trendData = {
    labels: trends.map(t => t.month),
    datasets: [
      { label:'Income',   data: trends.map(t => t.income),   borderColor:'#22d3a0', backgroundColor:'rgba(34,211,160,0.08)', fill:true, tension:0.4, pointRadius:3 },
      { label:'Expenses', data: trends.map(t => t.expenses), borderColor:'#f87171', backgroundColor:'rgba(248,113,113,0.08)', fill:true, tension:0.4, pointRadius:3 },
    ],
  };

  const baseOpts = (yFmt) => ({
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color:'#8b8fa8', font:{ size:12 } } },
      tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.parsed.y)}` } },
    },
    scales: {
      x: { grid:{ color:'rgba(46,50,72,0.6)' }, ticks:{ color:'#8b8fa8', font:{ size:11 } } },
      y: { grid:{ color:'rgba(46,50,72,0.6)' }, ticks:{ color:'#8b8fa8', font:{ size:11 }, stepSize: 200, callback: yFmt } },
    },
  });

  const maxSpend = summary?.byCategory[0]?.total || 1;

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Analytics</div>
          <div className="page-sub">Deep dive into your spending patterns</div>
        </div>
        <select className="form-select" style={{ width:'auto' }} value={month} onChange={e => setMonth(Number(e.target.value))}>
          {MONTHS.map((m,i) => <option key={i} value={i+1}>{m} {year}</option>)}
        </select>
      </div>

      {/* Monthly summary row */}
      <div className="grid-3" style={{ marginBottom:24 }}>
        <div className="stat-card">
          <div className="stat-label">Total income</div>
          <div className="stat-value stat-green">{fmt(summary?.income || 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total expenses</div>
          <div className="stat-value stat-red">{fmt(summary?.expenses || 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Savings rate</div>
          <div className="stat-value stat-accent">
            {summary?.income > 0 ? Math.round((summary.net / summary.income) * 100) : 0}%
          </div>
        </div>
      </div>

      {/* Sankey Diagram */}
      <div className="card" style={{ marginBottom:24 }}>
        <div className="section-header">
          <span className="section-title">Money flow — {MONTHS[month-1]}</span>
        </div>
        <SankeyDiagram
          income={summary?.income || 0}
          expenses={summary?.expenses || 0}
          byCategory={summary?.byCategory || []}
        />
      </div>

      {/* Category bar chart */}
      <div className="card" style={{ marginBottom:24 }}>
        <div className="section-header">
          <span className="section-title">Spending by category — {MONTHS[month-1]}</span>
        </div>
        <div style={{ height:280 }}>
          {barData?.datasets[0]?.data?.length
            ? <Bar data={barData} options={baseOpts(v => `₹${v}`)} />
            : <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:14 }}>No expense data for this month</div>
          }
        </div>
      </div>

      {/* Trends + top merchants row */}
      <div className="grid-2" style={{ marginBottom:24 }}>
        <div className="card">
          <div className="section-header">
            <span className="section-title">6-month income vs expenses</span>
          </div>
          <div style={{ height:220 }}>
            {trends.length
              ? <Line data={trendData} options={baseOpts(v => `₹${v}`)} />
              : <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:14 }}>Not enough data yet</div>
            }
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <span className="section-title">Top merchants this month</span>
          </div>
          {merchants.length === 0
            ? <div style={{ color:'var(--muted)', fontSize:14 }}>No merchant data</div>
            : merchants.map((m, i) => (
                <div key={i} style={{ marginBottom:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4, fontSize:13 }}>
                    <span>{m.merchant}</span>
                    <span style={{ fontFamily:'var(--mono)', color:'var(--red)' }}>{fmt(m.total)}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width:`${Math.round(m.total/merchants[0].total*100)}%`, background:'#6c63ff' }} />
                  </div>
                </div>
              ))
          }
        </div>
      </div>

      {/* Category detail table */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border)' }}>
          <span className="section-title">Category breakdown — {MONTHS[month-1]}</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Transactions</th>
              <th style={{ textAlign:'right' }}>Amount</th>
              <th style={{ width:200 }}>Share</th>
            </tr>
          </thead>
          <tbody>
            {summary?.byCategory?.length === 0
              ? <tr><td colSpan={4} style={{ textAlign:'center', color:'var(--muted)', padding:24 }}>No expenses this month</td></tr>
              : summary?.byCategory?.map(c => (
                  <tr key={c.id}>
                    <td>
                      <span className="badge" style={{ background: c.color_hex + '22', color: c.color_hex }}>
                        {c.icon} {c.name}
                      </span>
                    </td>
                    <td style={{ color:'var(--muted)', fontSize:13 }}>{c.count}</td>
                    <td style={{ textAlign:'right', fontFamily:'var(--mono)', fontWeight:600 }}>{fmt(c.total)}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div className="progress-bar" style={{ flex:1 }}>
                          <div className="progress-fill" style={{ width:`${Math.round(c.total/maxSpend*100)}%`, background: c.color_hex }} />
                        </div>
                        <span style={{ fontSize:12, color:'var(--muted)', minWidth:32, textAlign:'right' }}>
                          {Math.round(c.total / (summary.expenses || 1) * 100)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}