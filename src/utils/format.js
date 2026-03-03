export const fmt = {
  currency: (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v),
  number: (v) => new Intl.NumberFormat('en-US').format(Math.round(v)),
  decimal: (v, d = 2) => Number(v).toFixed(d),
  percent: (v, total) => total ? ((v / total) * 100).toFixed(1) + '%' : '0%',
  bytes: (b) => {
    if (b > 1e9) return (b / 1e9).toFixed(1) + ' GB'
    if (b > 1e6) return (b / 1e6).toFixed(1) + ' MB'
    return (b / 1e3).toFixed(1) + ' KB'
  }
}

export const COLORS = {
  accent: '#00e5ff',
  accent2: '#ff6b35',
  accent3: '#a855f7',
  accent4: '#22c55e',
  accent5: '#f59e0b',
  muted: '#6b6b80',
  series: ['#00e5ff', '#ff6b35', '#a855f7', '#22c55e', '#f59e0b', '#f43f5e', '#3b82f6', '#84cc16'],
}