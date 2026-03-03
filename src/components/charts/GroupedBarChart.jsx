import { useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { COLORS } from '../../utils/format'

export default function GroupedBarChart({ data, height = 220 }) {
  const svgRef = useRef(null)
  const tooltipRef = useRef(null)

  useEffect(() => {
    if (!data || !data.length || !svgRef.current) return

    const margin = { top: 20, right: 30, bottom: 45, left: 55 }
    const W = (svgRef.current.parentElement.clientWidth || 400) - margin.left - margin.right
    const H = height - margin.top - margin.bottom

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3.select(svgRef.current)
      .attr('width', W + margin.left + margin.right)
      .attr('height', H + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    const parseDate = d3.timeParse('%Y-%m-%d')
    const parsed = data.map(d => ({
      week: parseDate(d.key_as_string),
      orders: d.orders?.value ?? d.doc_count,
      revenue: d.revenue?.value ?? 0,
    })).filter(d => d.week)

    const xScale = d3.scaleBand()
      .domain(parsed.map(d => d.week))
      .range([0, W]).padding(0.3)

    const yLeft = d3.scaleLinear()
      .domain([0, d3.max(parsed, d => d.orders) * 1.2]).nice()
      .range([H, 0])

    const yRight = d3.scaleLinear()
      .domain([0, d3.max(parsed, d => d.revenue) * 1.2]).nice()
      .range([H, 0])

    // Grid
    svg.append('g').call(d3.axisLeft(yLeft).tickSize(-W).tickFormat(''))
      .call(g => { g.select('.domain').remove(); g.selectAll('.tick line').attr('stroke', '#2a2a3a').attr('stroke-dasharray', '3,3') })

    const tooltip = d3.select(tooltipRef.current)

    // Revenue bars (background)
    svg.selectAll('.bar-revenue')
      .data(parsed)
      .enter().append('rect')
      .attr('x', d => xScale(d.week))
      .attr('y', H)
      .attr('width', xScale.bandwidth())
      .attr('rx', 2)
      .attr('fill', COLORS.accent2)
      .attr('opacity', 0.5)
      .on('mouseover', function(event, d) {
        d3.select(this).attr('opacity', 0.9)
        tooltip.style('display', 'block')
          .style('left', (event.offsetX + 20) + 'px')
          .style('top', (event.offsetY - 10) + 'px')
          .html(`<div style="color:#ff6b35">Week of ${d3.timeFormat('%b %d')(d.week)}</div>
                 <div>Orders: <b>${d.orders}</b></div>
                 <div>Revenue: <b>$${Math.round(d.revenue).toLocaleString()}</b></div>`)
      })
      .on('mouseout', function() { d3.select(this).attr('opacity', 0.5); tooltip.style('display', 'none') })
      .transition().duration(600).ease(d3.easeCubicOut)
      .attr('y', d => yRight(d.revenue))
      .attr('height', d => H - yRight(d.revenue))

    // Orders line
    const line = d3.line()
      .x(d => xScale(d.week) + xScale.bandwidth() / 2)
      .y(d => yLeft(d.orders))
      .curve(d3.curveMonotoneX)

    svg.append('path')
      .datum(parsed)
      .attr('fill', 'none')
      .attr('stroke', COLORS.accent)
      .attr('stroke-width', 2.5)
      .attr('d', line)

    svg.selectAll('.dot')
      .data(parsed)
      .enter().append('circle')
      .attr('cx', d => xScale(d.week) + xScale.bandwidth() / 2)
      .attr('cy', d => yLeft(d.orders))
      .attr('r', 4)
      .attr('fill', COLORS.accent)
      .attr('stroke', '#0a0a0f').attr('stroke-width', 2)

    // Axes
    svg.append('g').attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickFormat(d3.timeFormat('%b %d')))
      .call(g => {
        g.select('.domain').attr('stroke', '#2a2a3a')
        g.selectAll('.tick line').remove()
        g.selectAll('.tick text').attr('fill', '#6b6b80').attr('font-size', '10px').attr('font-family', 'Space Mono')
          .attr('transform', 'rotate(-30)').attr('text-anchor', 'end')
      })

    svg.append('g').call(d3.axisLeft(yLeft).ticks(4))
      .call(g => { g.select('.domain').remove(); g.selectAll('.tick line').remove(); g.selectAll('.tick text').attr('fill', '#6b6b80').attr('font-size', '10px').attr('font-family', 'Space Mono') })

    svg.append('g').attr('transform', `translate(${W},0)`)
      .call(d3.axisRight(yRight).ticks(4).tickFormat(v => `$${(v / 1000).toFixed(0)}k`))
      .call(g => { g.select('.domain').remove(); g.selectAll('.tick line').remove(); g.selectAll('.tick text').attr('fill', '#ff6b35').attr('font-size', '10px').attr('font-family', 'Space Mono') })

    // Legend
    const legend = [{ label: 'Orders', color: COLORS.accent }, { label: 'Revenue', color: COLORS.accent2 }]
    const lg = svg.append('g').attr('transform', `translate(${W - 140}, -15)`)
    legend.forEach((l, i) => {
      lg.append('rect').attr('x', i * 70).attr('width', 10).attr('height', 10).attr('fill', l.color).attr('rx', 2)
      lg.append('text').attr('x', i * 70 + 14).attr('y', 9).attr('fill', '#a0a0b0').attr('font-size', '10px').attr('font-family', 'Space Mono').text(l.label)
    })

  }, [data, height])

  return (
    <div className="relative w-full">
      <svg ref={svgRef} className="w-full" />
      <div ref={tooltipRef} className="d3-tooltip" style={{ display: 'none', position: 'absolute' }} />
    </div>
  )
}