// frontend/src/components/HeatmapCalendar.js
import { useEffect, useState } from 'react';
import { analyticsAPI } from '../utils/api';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function HeatmapCalendar() {
  const [data,    setData]    = useState({});
  const [year,    setYear]    = useState(new Date().getFullYear());
  const [tooltip, setTooltip] = useState(null);
  const [max,     setMax]     = useState(1);

  useEffect(() => {
    analyticsAPI.heatmap({ year }).then(res => {
      const map = {};
      let m = 0;
      for (const row of res.data) {
        map[row.date] = Number(row.total);
        if (Number(row.total) > m) m = Number(row.total);
      }
      setData(map);
      setMax(m || 1);
    }).catch(() => {});
  }, [year]);

  // Build week columns for the full year
  const startDate = new Date(year, 0, 1);
  const startDay  = startDate.getDay(); // 0=Sun
  const totalDays = ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0) ? 366 : 365;

  // Build array of all days padded to start on Sunday
  const cells = [];
  for (let i = 0; i < startDay; i++) cells.push(null); // padding
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(year, 0, i + 1);
    const key = d.toISOString().split('T')[0];
    cells.push({ date: key, day: d.getDate(), month: d.getMonth() });
  }

  // Group into weeks
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const getColor = (val) => {
    if (!val) return 'var(--bg3)';
    const pct = val / max;
    if (pct < 0.25) return 'rgba(99,102,241,0.25)';
    if (pct < 0.5)  return 'rgba(99,102,241,0.45)';
    if (pct < 0.75) return 'rgba(99,102,241,0.7)';
    return '#6366f1';
  };

  // Month label positions
  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const first = week.find(c => c !== null);
    if (first && first.month !== lastMonth) {
      monthLabels.push({ wi, label: MONTHS[first.month] });
      lastMonth = first.month;
    }
  });

  return (
    <div className="card" style={{ marginBottom: 24, overflowX: 'auto' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <span className="section-title">Spending Heatmap — {year}</span>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setYear(y => y - 1)}>← {year-1}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setYear(y => y + 1)}>{year+1} →</button>
        </div>
      </div>

      <div style={{ position:'relative' }}>
        {/* Day labels */}
        <div style={{ display:'flex', flexDirection:'column', gap:2, position:'absolute', left:0, top:20 }}>
          {DAYS.map((d, i) => (
            <div key={d} style={{ height:12, fontSize:9, color:'var(--muted)', lineHeight:'12px', display: i % 2 === 1 ? 'block' : 'none' }}>
              {d}
            </div>
          ))}
        </div>

        <div style={{ marginLeft:28 }}>
          {/* Month labels */}
          <div style={{ display:'flex', marginBottom:4, position:'relative', height:16 }}>
            {monthLabels.map(({ wi, label }) => (
              <div key={label} style={{
                position:'absolute', left: wi * 14,
                fontSize:10, color:'var(--muted)', fontWeight:600,
              }}>{label}</div>
            ))}
          </div>

          {/* Grid */}
          <div style={{ display:'flex', gap:2 }}>
            {weeks.map((week, wi) => (
              <div key={wi} style={{ display:'flex', flexDirection:'column', gap:2 }}>
                {week.map((cell, di) => (
                  <div
                    key={di}
                    style={{
                      width:12, height:12,
                      borderRadius:2,
                      background: cell ? getColor(data[cell.date]) : 'transparent',
                      cursor: cell ? 'pointer' : 'default',
                      position:'relative',
                    }}
                    onMouseEnter={e => {
                      if (!cell) return;
                      const amt = data[cell.date];
                      setTooltip({
                        x: e.clientX, y: e.clientY,
                        text: `${cell.date}: ${amt ? `₹${Number(amt).toLocaleString('en-IN')}` : 'No spending'}`,
                      });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:12, justifyContent:'flex-end' }}>
        <span style={{ fontSize:11, color:'var(--muted)' }}>Less</span>
        {[0, 0.25, 0.5, 0.75, 1].map(p => (
          <div key={p} style={{ width:12, height:12, borderRadius:2, background: p === 0 ? 'var(--bg3)' : `rgba(99,102,241,${0.25 + p * 0.75})` }} />
        ))}
        <span style={{ fontSize:11, color:'var(--muted)' }}>More</span>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div style={{
          position:'fixed', left: tooltip.x + 12, top: tooltip.y - 30,
          background:'var(--bg2)', border:'1px solid var(--border)',
          borderRadius:6, padding:'4px 10px', fontSize:12,
          color:'var(--text)', zIndex:9999, pointerEvents:'none',
          boxShadow:'0 4px 12px rgba(0,0,0,0.3)',
        }}>{tooltip.text}</div>
      )}
    </div>
  );
}