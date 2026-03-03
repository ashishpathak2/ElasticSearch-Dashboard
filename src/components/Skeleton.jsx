export default function Skeleton({ height = 200, className = '' }) {
  return (
    <div
      className={`skeleton rounded-lg ${className}`}
      style={{ height }}
    />
  )
}