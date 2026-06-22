// frontend/src/pages/Insights.js
import React, { useEffect, useState, useCallback } from 'react';
import { insightsAPI, analyticsAPI } from '../utils/api';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const fmt  = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits:0 })}`;
const now  = new Date();
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const ICONS = {
  over_budget: '🚨',
  near_budget: '⚠️',
  spike:       '📈',
  forecast:    '🔮',
  saving:      '🎉',
  warning:     '⚠️',
};

export default function Insights() {
  const [month,  setMonth]  = useState(now.getMonth() + 1);
  const [year]              = useState(now.getFullYear());
  const [insights, setInsights] = useState([]);
  const [trends,   setTrends]   = useState([]);
  const [loading,  setLoading]  = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [i, t] = await Promise.all([
        insightsAPI.get({ month, year }),
        analyticsAPI.trends({ months: 6, month, year }),
      ]);
      setInsights(i.data.insights);
      setTrends(t.data);
    } catch (_) {}
    setLoading(false);
  }, [month, year]);

  useEffect(() => { load(); }, [load]);

  // Prediction: simple moving average for next month
  const prediction = (() => {
    if (trends.length < 2) return null;
    const last3 = trends.slice(-3);
    const avgExp = last3.reduce((s,t) => s + t.expenses, 0) / last3.length;
    const avgInc = last3.reduce((s,t) => s + t.income,   0) / last3.length;
    const trend  = trends.length >= 2
      ? trends[trends.length-1].expenses - trends[trends.length-2].expenses
      : 0;
    return {
      nextExpenses: Math.max(0, Math.round(avgExp + trend * 0.5)),
      nextIncome:   Math.round(avgInc),
      label: MONTHS[month % 12],
    };
  })();

  // Savings rate trend
  const savingsData = {
    labels: trends.map(t => t.month),
    datasets: [{
      label: 'Net savings',
      data:  trends.map(t => t.income - t.expenses),
      backgroundColor: trends.map(t => (t.income - t.expenses) >= 0 ? 'rgba(34,211,160,0.7)' : 'rgba(248,113,113,0.7)'),
      borderRadius: 6,
    }],
  };

  const groupedInsights = {
    critical: insights.filter(i => i.type === 'over_budget'),
    warnings: insights.filter(i => ['near_budget','spike','warning'].includes(i.type)),
    info:     insights.filter(i => ['forecast','saving'].includes(i.type)),
  };

  if (loading) return <div style={{ color:'var(--muted)', padding:40 }}>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Insights</div>
          <div className="page-sub">Smart analysis of your financial health</div>
        </div>
        <select className="form-select" style={{ width:'auto' }} value={month} onChange={e => setMonth(Number(e.target.value))}>
          {MONTHS.map((m,i) => <option key={i} value={i+1}>{m} {year}</option>)}
        </select>
      </div>

      {insights.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:48 }}>
          <div style={{ fontSize:32, marginBottom:12 }}>◎</div>
          <div style={{ fontSize:16, fontWeight:600, marginBottom:8 }}>No insights yet</div>
          <div style={{ color:'var(--muted)', fontSize:14 }}>Add transactions and set budgets to unlock smart insights.</div>
        </div>
      ) : (
        <>
          {/* Critical alerts */}
          {groupedInsights.critical.length > 0 && (
            <div className="card" style={{ marginBottom:20, border:'1px solid rgba(248,113,113,0.3)' }}>
              <div style={{ fontWeight:600, fontSize:14, marginBottom:12, color:'var(--red)' }}>🚨 Budget exceeded</div>
              {groupedInsights.critical.map((ins, i) => (
                <div key={i} className={`insight-card insight-${ins.type}`}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:12 }}>
                    <div>
                      <span style={{ marginRight:6 }}>{ICONS[ins.type]}</span>
                      <strong>{ins.category}</strong> — {ins.message}
                    </div>
                    <div style={{ textAlign:'right', flexShrink:0 }}>
                      <div style={{ fontFamily:'var(--mono)', fontSize:13, color:'var(--red)' }}>{fmt(ins.spent)}</div>
                      <div style={{ fontSize:11, color:'var(--muted)' }}>of {fmt(ins.limit)}</div>
                    </div>
                  </div>
                  <div className="progress-bar" style={{ marginTop:8 }}>
                    <div className="progress-fill" style={{ width:`${Math.min(ins.pct,100)}%`, background:'var(--red)' }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Warnings */}
          {groupedInsights.warnings.length > 0 && (
            <div className="card" style={{ marginBottom:20, border:'1px solid rgba(251,191,36,0.25)' }}>
              <div style={{ fontWeight:600, fontSize:14, marginBottom:12, color:'var(--amber)' }}>⚠️ Heads up</div>
              {groupedInsights.warnings.map((ins, i) => (
                <div key={i} className={`insight-card insight-${ins.type}`}>
                  <span style={{ marginRight:6 }}>{ICONS[ins.type]}</span>
                  {ins.type === 'near_budget'
                    ? <><strong>{ins.category}</strong>: {ins.message} ({fmt(ins.spent)} of {fmt(ins.limit)})</>
                    : ins.type === 'spike'
                    ? <><strong>{ins.category}</strong>: {ins.message} (this week: {fmt(ins.thisWeek)} vs avg {fmt(ins.avgWeek)})</>
                    : ins.message
                  }
                  {ins.pct != null && (
                    <div className="progress-bar" style={{ marginTop:8 }}>
                      <div className="progress-fill" style={{ width:`${Math.min(ins.pct,100)}%`, background:'var(--amber)' }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Info: forecast + saving */}
          {groupedInsights.info.length > 0 && (
            <div className="card" style={{ marginBottom:20 }}>
              <div style={{ fontWeight:600, fontSize:14, marginBottom:12, color:'var(--accent2)' }}>💡 Good to know</div>
              {groupedInsights.info.map((ins, i) => (
                <div key={i} className={`insight-card insight-${ins.type}`}>
                  <span style={{ marginRight:6 }}>{ICONS[ins.type]}</span>
                  {ins.message}
                  {ins.type === 'forecast' && (
                    <div style={{ marginTop:8, display:'flex', gap:16, fontSize:12, color:'var(--muted)' }}>
                      <span>Spent so far: <strong style={{ color:'var(--text)' }}>{fmt(ins.spentSoFar)}</strong></span>
                      <span>Daily avg: <strong style={{ color:'var(--text)' }}>{fmt(ins.dailyRate)}</strong></span>
                      <span>Days left: <strong style={{ color:'var(--text)' }}>{ins.daysLeft}</strong></span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Phase 5 Bonus: Prediction card */}
      {prediction && (
        <div className="card" style={{ marginBottom:24, border:'1px solid rgba(108,99,255,0.3)' }}>
          <div style={{ fontWeight:600, fontSize:14, marginBottom:16, color:'var(--accent2)' }}>🔮 Next month prediction</div>
          <div className="grid-3" style={{ marginBottom:0 }}>
            <div style={{ textAlign:'center', padding:'12px 0' }}>
              <div style={{ fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:6 }}>Predicted expenses</div>
              <div style={{ fontSize:22, fontWeight:700, fontFamily:'var(--mono)', color:'var(--red)', letterSpacing:'-1px' }}>{fmt(prediction.nextExpenses)}</div>
              <div style={{ fontSize:11, color:'var(--muted)', marginTop:4 }}>{prediction.label}</div>
            </div>
            <div style={{ textAlign:'center', padding:'12px 0', borderLeft:'1px solid var(--border)', borderRight:'1px solid var(--border)' }}>
              <div style={{ fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:6 }}>Predicted income</div>
              <div style={{ fontSize:22, fontWeight:700, fontFamily:'var(--mono)', color:'var(--green)', letterSpacing:'-1px' }}>{fmt(prediction.nextIncome)}</div>
              <div style={{ fontSize:11, color:'var(--muted)', marginTop:4 }}>{prediction.label}</div>
            </div>
            <div style={{ textAlign:'center', padding:'12px 0' }}>
              <div style={{ fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:6 }}>Predicted net</div>
              <div style={{ fontSize:22, fontWeight:700, fontFamily:'var(--mono)', color: prediction.nextIncome - prediction.nextExpenses >= 0 ? 'var(--green)' : 'var(--red)', letterSpacing:'-1px' }}>
                {fmt(prediction.nextIncome - prediction.nextExpenses)}
              </div>
              <div style={{ fontSize:11, color:'var(--muted)', marginTop:4 }}>Savings</div>
            </div>
          </div>
          <div style={{ marginTop:12, padding:'10px 12px', background:'rgba(108,99,255,0.07)', borderRadius:8, fontSize:12, color:'var(--muted)' }}>
            Prediction based on your last 3-month weighted average with trend adjustment. Add more historical data for better accuracy.
          </div>
        </div>
      )}

      {/* Savings bar chart */}
      {trends.length > 0 && (
        <div className="card">
          <div className="section-header">
            <span className="section-title">Monthly net savings (last 6 months)</span>
          </div>
          <div style={{ height:200 }}>
            <Bar data={savingsData} options={{
              responsive: true, maintainAspectRatio: false,
              plugins: { legend:{ display:false }, tooltip:{ callbacks:{ label: ctx => ` ${fmt(ctx.parsed.y)}` } } },
              scales: {
                x: { grid:{ color:'rgba(46,50,72,0.6)' }, ticks:{ color:'#8b8fa8', font:{ size:11 } } },
                y: { grid:{ color:'rgba(46,50,72,0.6)' }, ticks:{ color:'#8b8fa8', font:{ size:11 }, callback: v => '₹'+(v/1000).toFixed(0)+'k' } },
              },
            }} />
          </div>
        </div>
      )}
    </div>
  );
}
