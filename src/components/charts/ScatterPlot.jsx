import { useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { COLORS } from '../../utils/format'

/**
 * ScatterPlot — shows spending segments as bubbles
 * Each bubble = one spend range bucket
 * x = midpoint of spend range, y = count, radius = relative count
 */
export default function ScatterPlot({ data, height = 220 }) {
  const svgRef = useRef(null)
  const tooltipRef = useRef(null)

  useEffect(() => {
    if (!data || !data.length || !svgRef.current) return

    const margin = { top: 20, right: 20, bottom: 50, left: 55 }
    const W = (svgRef.current.parentElement.clientWidth || 400) - margin.left - margin.right
    const H = height - margin.top - margin.bottom

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3.select(svgRef.current)
      .attr('width', W + margin.left + margin.right)
      .attr('height', H + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Parse bucket midpoints
    const parsed = data.map((d, i) => ({
      label: d.key,
      count: d.doc_count,
      mid: d.from != null && d.to != null
        ? (d.from + d.to) / 2
        : d.from != null ? d.from + 200 : 25,
    }))

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(parsed, d => d.mid) * 1.2]).nice()
      .range([0, W])

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(parsed, d => d.count) * 1.3]).nice()
      .range([H, 0])

    const rScale = d3.scaleSqrt()
      .domain([0, d3.max(parsed, d => d.count)])
      .range([10, 40])

    const colorScale = d3.scaleOrdinal().domain(parsed.map(d => d.label)).range(COLORS.series)

    // Grid
    svg.append('g').call(d3.axisLeft(yScale).tickSize(-W).tickFormat(''))
      .call(g => { g.select('.domain').remove(); g.selectAll('.tick line').attr('stroke', '#2a2a3a').attr('stroke-dasharray', '3,3') })

    const tooltip = d3.select(tooltipRef.current)

    // Bubbles
    svg.selectAll('.bubble')
      .data(parsed)
      .enter().append('circle')
      .attr('class', 'bubble')
      .attr('cx', d => xScale(d.mid))
      .attr('cy', H)
      .attr('r', 0)
      .attr('fill', d => colorScale(d.label))
      .attr('opacity', 0.7)
      .attr('stroke', d => colorScale(d.label))
      .attr('stroke-width', 2)
      .on('mouseover', function(event, d) {
        d3.select(this).attr('opacity', 1)
        tooltip.style('display', 'block')
          .style('left', (event.offsetX + 20) + 'px')
          .style('top', (event.offsetY - 10) + 'px')
          .html(`<b>${d.label}</b><br/>Orders: <b>${d.count.toLocaleString()}</b>`)
      })
      .on('mouseout', function() {
        d3.select(this).attr('opacity', 0.7)
        tooltip.style('display', 'none')
      })
      .transition().duration(700).ease(d3.easeBounceOut)
      .attr('cy', d => yScale(d.count))
      .attr('r', d => rScale(d.count))

    // Labels inside bubbles
    svg.selectAll('.bubble-label')
      .data(parsed)
      .enter().append('text')
      .attr('x', d => xScale(d.mid))
      .attr('y', d => yScale(d.count) + 4)
      .attr('text-anchor', 'middle')
      .attr('fill', '#fff').attr('font-size', '10px').attr('font-family', 'Space Mono')
      .attr('pointer-events', 'none')
      .text(d => d.count > 0 ? d.count.toLocaleString() : '')

    // Axes
    svg.append('g').attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(v => `$${v}`))
      .call(g => {
        g.select('.domain').attr('stroke', '#2a2a3a')
        g.selectAll('.tick line').remove()
        g.selectAll('.tick text').attr('fill', '#6b6b80').attr('font-size', '11px').attr('font-family', 'Space Mono')
      })

    svg.append('g').call(d3.axisLeft(yScale).ticks(4))
      .call(g => {
        g.select('.domain').remove()
        g.selectAll('.tick line').remove()
        g.selectAll('.tick text').attr('fill', '#6b6b80').attr('font-size', '11px').attr('font-family', 'Space Mono')
      })

  }, [data, height])

  return (
    <div className="relative w-full">
      <svg ref={svgRef} className="w-full" />
      <div ref={tooltipRef} className="d3-tooltip" style={{ display: 'none', position: 'absolute' }} />
    </div>
  )
}