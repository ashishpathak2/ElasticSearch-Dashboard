export default function KPICard({ label, value, sub, color = '#00e5ff', icon }) {
  return (
    <div
      className="card-glow rounded-xl p-5 flex flex-col gap-2"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between">
        <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 2 }}>
          {label.toUpperCase()}
        </span>
        {icon && <span style={{ fontSize: 18 }}>{icon}</span>}
      </div>
      <div style={{ color, fontSize: 28, fontWeight: 800, fontFamily: 'Syne', lineHeight: 1 }}>
        {value}
      </div>
      {sub && (
        <div style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'Space Mono' }}>
          {sub}
        </div>
      )}
    </div>
  )
}