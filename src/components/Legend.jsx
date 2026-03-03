import { COLORS } from '../utils/format'

export default function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-3 mt-3">
      {items.map((item, i) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <div style={{ width: 10, height: 10, borderRadius: 2, background: item.color || COLORS.series[i] }} />
          <span style={{ fontSize: 11, fontFamily: 'Space Mono', color: 'var(--text-muted)' }}>{item.label}</span>
        </div>
      ))}
    </div>
  )
}