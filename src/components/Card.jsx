export default function Card({ title, subtitle, children, className = '' }) {
  return (
    <div
      className={`card-glow rounded-xl p-5 ${className}`}
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div className="mb-4">
        <h3 style={{ color: 'var(--text-primary)', fontFamily: 'Syne', fontWeight: 700, fontSize: 15, margin: 0 }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ color: 'var(--text-muted)', fontFamily: 'Space Mono', fontSize: 11, marginTop: 4 }}>
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </div>
  )
}