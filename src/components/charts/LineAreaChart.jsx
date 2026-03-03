import { useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { COLORS } from '../../utils/format'

export default function LineAreaChart({ data, width, height = 220 }) {
  const svgRef = useRef(null)
  const tooltipRef = useRef(null)

  useEffect(() => {
    if (!data || !data.length || !svgRef.current) return

    const margin = { top: 20, right: 20, bottom: 40, left: 55 }
    const W = (width || svgRef.current.parentElement.clientWidth) - margin.left - margin.right
    const H = height - margin.top - margin.bottom

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3.select(svgRef.current)
      .attr('width', W + margin.left + margin.right)
      .attr('height', H + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    const parseDate = d3.timeParse('%Y-%m-%d')
    const parsed = data.map(d => ({
      date: parseDate(d.key_as_string),
      orders: d.doc_count,
      revenue: d.daily_revenue?.value ?? 0,
      customers: d.unique_customers?.value ?? 0,
    })).filter(d => d.date)

    // Scales
    const xScale = d3.scaleTime()
      .domain(d3.extent(parsed, d => d.date))
      .range([0, W])

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(parsed, d => d.orders) * 1.15])
      .nice()
      .range([H, 0])

    // Grid lines
    svg.append('g')
      .attr('class', 'grid')
      .call(d3.axisLeft(yScale).tickSize(-W).tickFormat(''))
      .call(g => {
        g.select('.domain').remove()
        g.selectAll('.tick line').attr('stroke', '#2a2a3a').attr('stroke-dasharray', '3,3')
      })

    // Area
    const area = d3.area()
      .x(d => xScale(d.date))
      .y0(H)
      .y1(d => yScale(d.orders))
      .curve(d3.curveCatmullRom)

    const grad = svg.append('defs').append('linearGradient')
      .attr('id', 'areaGrad').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1)
    grad.append('stop').attr('offset', '0%').attr('stop-color', COLORS.accent).attr('stop-opacity', 0.3)
    grad.append('stop').attr('offset', '100%').attr('stop-color', COLORS.accent).attr('stop-opacity', 0)

    svg.append('path')
      .datum(parsed)
      .attr('fill', 'url(#areaGrad)')
      .attr('d', area)

    // Line
    const line = d3.line()
      .x(d => xScale(d.date))
      .y(d => yScale(d.orders))
      .curve(d3.curveCatmullRom)

    svg.append('path')
      .datum(parsed)
      .attr('fill', 'none')
      .attr('stroke', COLORS.accent)
      .attr('stroke-width', 2)
      .attr('d', line)

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).ticks(6).tickFormat(d3.timeFormat('%b %d')))
      .call(g => {
        g.select('.domain').attr('stroke', '#2a2a3a')
        g.selectAll('.tick line').remove()
        g.selectAll('.tick text').attr('fill', '#6b6b80').attr('font-size', '11px').attr('font-family', 'Space Mono')
      })

    svg.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .call(g => {
        g.select('.domain').remove()
        g.selectAll('.tick line').remove()
        g.selectAll('.tick text').attr('fill', '#6b6b80').attr('font-size', '11px').attr('font-family', 'Space Mono')
      })

    // Tooltip overlay
    const bisect = d3.bisector(d => d.date).left
    const tooltip = d3.select(tooltipRef.current)

    const focus = svg.append('g').style('display', 'none')
    focus.append('circle').attr('r', 5).attr('fill', COLORS.accent).attr('stroke', '#fff').attr('stroke-width', 2)
    focus.append('line').attr('class', 'focus-line')
      .attr('y1', 0).attr('y2', H).attr('stroke', COLORS.accent).attr('stroke-dasharray', '3,3').attr('stroke-width', 1)

    svg.append('rect')
      .attr('width', W).attr('height', H)
      .attr('fill', 'none').attr('pointer-events', 'all')
      .on('mouseover', () => focus.style('display', null))
      .on('mouseout', () => { focus.style('display', 'none'); tooltip.style('display', 'none') })
      .on('mousemove', (event) => {
        const [mx] = d3.pointer(event)
        const x0 = xScale.invert(mx)
        const i = bisect(parsed, x0, 1)
        const d = parsed[Math.min(i, parsed.length - 1)]
        if (!d) return
        focus.attr('transform', `translate(${xScale(d.date)},${yScale(d.orders)})`)
        focus.select('.focus-line').attr('y1', H - yScale(d.orders))

        tooltip
          .style('display', 'block')
          .style('left', (event.offsetX + 60) + 'px')
          .style('top', (event.offsetY - 10) + 'px')
          .html(`<div style="color:#00e5ff;font-weight:700">${d3.timeFormat('%b %d')(d.date)}</div>
                 <div>Orders: <b>${d.orders}</b></div>
                 <div>Revenue: <b>$${Math.round(d.revenue).toLocaleString()}</b></div>
                 <div>Customers: <b>${d.customers}</b></div>`)
      })
  }, [data, width, height])

  return (
    <div className="relative w-full">
      <svg ref={svgRef} className="w-full" />
      <div ref={tooltipRef} className="d3-tooltip" style={{ display: 'none', position: 'absolute' }} />
    </div>
  )
}