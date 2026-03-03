import { useState } from 'react'
import { useDashboardData } from './hooks/UseElasticSearch'
import { fmt, COLORS } from './utils/format'

import KPICard from './components/KPICard'
import Card from './components/Card'
import Skeleton from './components/Skeleton'
import Legend from './components/Legend'

import LineAreaChart from './components/charts/LineAreaChart'
import DonutChart from './components/charts/DonutChart'
import HorizontalBarChart from './components/charts/HorizontalBarChart'
import ScatterPlot from './components/charts/ScatterPlot'
import GroupedBarChart from './components/charts/GroupedBarChart'

const TIME_RANGES = [
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
  { label: '180d', value: 180 },
  { label: '1y', value: 365 },
]

const NAV_ITEMS = ['Overview', 'Products', 'Orders']

export default function App() {
  const [timeRange, setTimeRange] = useState(90)
  const [activeNav, setActiveNav] = useState('Overview')
  const { data, loading, error, refetch } = useDashboardData(timeRange)

  const kpi = data?.kpi
  const multi = data?.multiStats

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Header */}
      <header style={{
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 24px' }}>
          <div className="flex items-center justify-between" style={{ height: 60 }}>
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div style={{
                width: 34, height: 34, borderRadius: 8,
                background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: '#000', fontWeight: 900, fontFamily: 'Syne', fontSize: 16 }}>E</span>
              </div>
              <div>
                <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>
                  ElasticCommerce
                </div>
                <div style={{ fontFamily: 'Space Mono', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 2 }}>
                  ANALYTICS DASHBOARD
                </div>
              </div>
            </div>

            {/* Nav */}
            <nav className="flex gap-1">
              {NAV_ITEMS.map(n => (
                <button key={n} onClick={() => setActiveNav(n)} style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: activeNav === n ? 'rgba(0,229,255,0.1)' : 'transparent',
                  color: activeNav === n ? 'var(--accent)' : 'var(--text-muted)',
                  fontFamily: 'Syne', fontWeight: 600, fontSize: 13,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}>
                  {n}
                </button>
              ))}
            </nav>

            {/* Time range + refresh */}
            <div className="flex items-center gap-2">
              {TIME_RANGES.map(tr => (
                <button key={tr.value} onClick={() => setTimeRange(tr.value)} style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: `1px solid ${timeRange === tr.value ? 'var(--accent)' : 'var(--border)'}`,
                  background: timeRange === tr.value ? 'rgba(0,229,255,0.1)' : 'transparent',
                  color: timeRange === tr.value ? 'var(--accent)' : 'var(--text-muted)',
                  fontFamily: 'Space Mono', fontSize: 11, cursor: 'pointer',
                }}>
                  {tr.label}
                </button>
              ))}
              <button onClick={refetch} style={{
                padding: '5px 12px', borderRadius: 6,
                border: '1px solid var(--border)',
                background: 'transparent', color: 'var(--text-muted)',
                fontFamily: 'Space Mono', fontSize: 11, cursor: 'pointer',
              }}>
                ↺ Refresh
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '28px 24px' }}>

        {/* Error Banner */}
        {error && (
          <div style={{
            background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
            borderRadius: 10, padding: '16px 20px', marginBottom: 24,
            fontFamily: 'Space Mono', fontSize: 12,
          }}>
            <div style={{ color: '#f43f5e', fontWeight: 700, marginBottom: 4 }}>
              ⚠ Cannot connect to Elasticsearch
            </div>
            <div style={{ color: 'var(--text-muted)' }}>
              {error} — Ensure ES is running at localhost:9200 and the index 'ecommerce_orders' is populated.
            </div>
            <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
              See <code style={{ color: 'var(--accent)' }}>DATA_LOADING_GUIDE.md</code> to load sample data.
            </div>
          </div>
        )}

        {/* ── OVERVIEW TAB ── */}
        {activeNav === 'Overview' && (
          <>
            {/* KPI Row */}
            <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              {loading ? (
                <>
                  <Skeleton height={100} />
                  <Skeleton height={100} />
                  <Skeleton height={100} />
                  <Skeleton height={100} />
                  <Skeleton height={100} />
                </>
              ) : (
                <>
                  <KPICard
                    label="Total Revenue"
                    value={kpi ? fmt.currency(kpi.total_revenue?.value) : '—'}
                    sub={`Avg: ${kpi ? fmt.currency(kpi.avg_order_value?.value) : '—'} / order`}
                    color={COLORS.accent}
                    icon="💰"
                  />
                  <KPICard
                    label="Total Orders"
                    value={data ? fmt.number(data.totalOrders) : '—'}
                    sub={`Completed: ${multi ? fmt.number(multi.completedOrders) : '—'}`}
                    color={COLORS.accent2}
                    icon="📦"
                  />
                  <KPICard
                    label="Unique Customers"
                    value={kpi ? fmt.number(kpi.unique_customers?.value) : '—'}
                    sub="Cardinality aggregation"
                    color={COLORS.accent3}
                    icon="👤"
                  />
                  <KPICard
                    label="Avg Items / Order"
                    value={kpi ? fmt.decimal(kpi.avg_items_per_order?.value, 1) : '—'}
                    sub={`Max order: ${kpi ? fmt.currency(kpi.max_order?.value) : '—'}`}
                    color={COLORS.accent4}
                    icon="🛒"
                  />
                  <KPICard
                    label="Avg Rating"
                    value={multi ? '★ ' + fmt.decimal(multi.avgProductRating, 2) : '—'}
                    sub={`Lost to cancels: ${multi ? fmt.currency(multi.cancelledRevenueLost) : '—'}`}
                    color={COLORS.accent5}
                    icon="⭐"
                  />
                </>
              )}
            </div>

            {/* Orders Over Time */}
            <div className="mb-6">
              <Card
                title="Orders & Revenue Over Time"
                subtitle={`date_histogram · calendar_interval=day · last ${timeRange} days · nested sum + cardinality aggs`}
              >
                {loading ? <Skeleton height={220} /> : (
                  <LineAreaChart data={data?.ordersOverTime || []} height={220} />
                )}
              </Card>
            </div>

            {/* Second row: Weekly + Status Donut */}
            <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: '2fr 1fr' }}>
              <Card
                title="Weekly Orders vs Revenue"
                subtitle="date_histogram · calendar_interval=week · dual axis: orders (line) + revenue (bars)"
              >
                {loading ? <Skeleton height={220} /> : (
                  <GroupedBarChart data={data?.weeklyTrend || []} height={230} />
                )}
              </Card>

              <Card
                title="Order Status Distribution"
                subtitle="terms agg on status.keyword"
              >
                {loading ? <Skeleton height={220} /> : (
                  <>
                    <DonutChart data={data?.statusDistribution || []} height={200} />
                    <Legend items={(data?.statusDistribution || []).map((d, i) => ({
                      label: `${d.key} (${d.doc_count.toLocaleString()})`,
                      color: COLORS.series[i],
                    }))} />
                  </>
                )}
              </Card>
            </div>

            {/* Third row: Cities + Spending buckets */}
            <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <Card
                title="Customer Spending Segments"
                subtitle="range agg on total_amount · bubble size = order volume"
              >
                {loading ? <Skeleton height={220} /> : (
                  <ScatterPlot data={data?.spendingBuckets || []} height={220} />
                )}
              </Card>

              <Card
                title="Revenue by Payment Method"
                subtitle="terms agg on payment_method.keyword · nested sum agg"
              >
                {loading ? <Skeleton height={220} /> : (
                  <>
                    <DonutChart
                      data={(data?.paymentMethods || []).map(d => ({
                        key: d.key,
                        doc_count: Math.round(d.revenue?.value ?? 0),
                      }))}
                      labelKey="key"
                      valueKey="doc_count"
                      height={200}
                    />
                    <Legend items={(data?.paymentMethods || []).map((d, i) => ({
                      label: `${d.key} — ${fmt.currency(d.revenue?.value)}`,
                      color: COLORS.series[i],
                    }))} />
                  </>
                )}
              </Card>
            </div>
          </>
        )}

        {/* ── PRODUCTS TAB ── */}
        {activeNav === 'Products' && (
          <>
            <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <Card
                title="Top Products by Revenue"
                subtitle="terms agg · order by nested sum(total_amount) desc · size=10"
              >
                {loading ? <Skeleton height={280} /> : (
                  <HorizontalBarChart
                    data={data?.topProducts || []}
                    labelKey="key"
                    valueKey={d => d.product_revenue?.value ?? 0}
                    height={300}
                  />
                )}
              </Card>

              <Card
                title="Top Categories"
                subtitle="terms agg on category.keyword · nested revenue sum + avg order value"
              >
                {loading ? <Skeleton height={280} /> : (
                  <HorizontalBarChart
                    data={data?.categories || []}
                    labelKey="key"
                    valueKey={d => d.category_revenue?.value ?? 0}
                    height={300}
                  />
                )}
              </Card>
            </div>

            {/* Top products table */}
            <Card
              title="Product Performance Table"
              subtitle="terms agg: revenue sum · avg rating · order count per product"
            >
              {loading ? <Skeleton height={300} /> : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        {['Rank', 'Product', 'Revenue', 'Orders', 'Avg Rating'].map(h => (
                          <th key={h} style={{
                            textAlign: 'left', padding: '10px 12px',
                            borderBottom: '1px solid var(--border)',
                            color: 'var(--text-muted)', fontSize: 11,
                            fontFamily: 'Space Mono', letterSpacing: 1,
                          }}>{h.toUpperCase()}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.topProducts || []).map((p, i) => (
                        <tr key={p.key}
                          style={{ borderBottom: '1px solid #1a1a24' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-surface)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '10px 12px', fontFamily: 'Space Mono', fontSize: 12, color: COLORS.series[i] }}>#{i + 1}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13, color: 'var(--text-primary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.key}</td>
                          <td style={{ padding: '10px 12px', fontFamily: 'Space Mono', fontSize: 13, color: '#22c55e' }}>{fmt.currency(p.product_revenue?.value)}</td>
                          <td style={{ padding: '10px 12px', fontFamily: 'Space Mono', fontSize: 12, color: 'var(--text-muted)' }}>{fmt.number(p.times_ordered?.value ?? 0)}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13 }}>
                            <span style={{ color: '#f59e0b' }}>{'★'.repeat(Math.round(p.avg_rating?.value ?? 0))}</span>
                            <span style={{ color: 'var(--text-muted)', fontFamily: 'Space Mono', fontSize: 11 }}> {fmt.decimal(p.avg_rating?.value, 1)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}

        {/* ── ORDERS TAB ── */}
        {activeNav === 'Orders' && (
          <>
            {/* Spending bubbles full width */}
            <Card
              title="Order Value Distribution"
              subtitle="range aggregation: segments orders by spend bracket — bubble size = volume"
              className="mb-6"
            >
              {loading ? <Skeleton height={260} /> : (
                <ScatterPlot data={data?.spendingBuckets || []} height={260} />
              )}
            </Card>

            {/* Full-width time chart */}
            <Card
              title="Daily Order Volume (Extended)"
              subtitle={`date_histogram · ${timeRange} day window · unique customers per day via cardinality agg`}
              className="mb-6"
            >
              {loading ? <Skeleton height={260} /> : (
                <LineAreaChart data={data?.ordersOverTime || []} height={260} />
              )}
            </Card>

            {/* Stats row */}
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
              {!loading && kpi && (
                <>
                  <KPICard label="Min Order Value" value={fmt.currency(kpi.min_order?.value)} color={COLORS.accent3} icon="⬇" />
                  <KPICard label="Max Order Value" value={fmt.currency(kpi.max_order?.value)} color={COLORS.accent2} icon="⬆" />
                  <KPICard label="Avg Order Value" value={fmt.currency(kpi.avg_order_value?.value)} color={COLORS.accent} icon="≈" />
                  <KPICard
                    label="Cancelled Revenue"
                    value={multi ? fmt.currency(multi.cancelledRevenueLost) : '—'}
                    sub="Lost from cancellations"
                    color="#f43f5e"
                    icon="⚠"
                  />
                </>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div style={{
          marginTop: 48,
          padding: '20px 0',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{ fontFamily: 'Space Mono', fontSize: 10, color: 'var(--text-muted)' }}>
            ELASTICSEARCH AGGREGATION TYPES USED: date_histogram · terms · range · sum · avg · min · max · cardinality · value_count · bool(must/filter/should/must_not) · multi_match · _msearch
          </div>
          <div style={{ fontFamily: 'Space Mono', fontSize: 10, color: 'var(--text-muted)' }}>
            → localhost:9200 /es proxy · index: ecommerce_orders
          </div>
        </div>
      </main>
    </div>
  )
}