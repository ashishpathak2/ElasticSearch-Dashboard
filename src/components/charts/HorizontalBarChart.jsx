import { useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { COLORS } from '../../utils/format'

export default function HorizontalBarChart({ data, labelKey = 'key', valueKey = 'doc_count', colorKey, height = 280 }) {
  const svgRef = useRef(null)
  const tooltipRef = useRef(null)

  useEffect(() => {
    if (!data || !data.length || !svgRef.current) return

    const margin = { top: 10, right: 80, bottom: 20, left: 130 }
    const W = (svgRef.current.parentElement.clientWidth || 400) - margin.left - margin.right
    const H = height - margin.top - margin.bottom

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3.select(svgRef.current)
      .attr('width', W + margin.left + margin.right)
      .attr('height', H + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    const sliced = data.slice(0, 8)
    const getValue = d => typeof valueKey === 'function' ? valueKey(d) : (d[valueKey]?.value ?? d[valueKey] ?? 0)

    const yScale = d3.scaleBand()
      .domain(sliced.map(d => d[labelKey]))
      .range([0, H]).padding(0.35)

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(sliced, getValue) * 1.1])
      .range([0, W])

    const colorScale = d3.scaleOrdinal().domain(sliced.map(d => d[labelKey])).range(COLORS.series)
    const tooltip = d3.select(tooltipRef.current)

    // Bars
    svg.selectAll('.bar')
      .data(sliced)
      .enter().append('rect')
      .attr('class', 'bar')
      .attr('y', d => yScale(d[labelKey]))
      .attr('height', yScale.bandwidth())
      .attr('x', 0)
      .attr('width', 0)
      .attr('rx', 3)
      .attr('fill', (d, i) => colorScale(d[labelKey]))
      .attr('opacity', 0.8)
      .on('mouseover', function(event, d) {
        d3.select(this).attr('opacity', 1)
        tooltip.style('display', 'block')
          .style('left', (event.offsetX + 20) + 'px')
          .style('top', (event.offsetY - 10) + 'px')
          .html(`<b>${d[labelKey]}</b><br/>Value: <b>${Math.round(getValue(d)).toLocaleString()}</b>`)
      })
      .on('mouseout', function() {
        d3.select(this).attr('opacity', 0.8)
        tooltip.style('display', 'none')
      })
      .transition().duration(600).ease(d3.easeCubicOut)
      .attr('width', d => xScale(getValue(d)))

    // Value labels
    svg.selectAll('.label')
      .data(sliced)
      .enter().append('text')
      .attr('y', d => yScale(d[labelKey]) + yScale.bandwidth() / 2 + 4)
      .attr('x', d => xScale(getValue(d)) + 6)
      .attr('fill', '#6b6b80').attr('font-size', '11px').attr('font-family', 'Space Mono')
      .text(d => {
        const v = getValue(d)
        return v > 1000 ? '$' + (v / 1000).toFixed(1) + 'k' : Math.round(v)
      })

    // Y axis (labels)
    svg.append('g').call(d3.axisLeft(yScale).tickSize(0))
      .call(g => {
        g.select('.domain').remove()
        g.selectAll('.tick text')
          .attr('fill', '#a0a0b0').attr('font-size', '11px').attr('font-family', 'Syne')
          .attr('dx', '-4')
          .each(function() {
            const t = d3.select(this)
            const text = t.text()
            if (text.length > 16) t.text(text.slice(0, 16) + '…')
          })
      })

  }, [data, labelKey, valueKey, height])

  return (
    <div className="relative w-full">
      <svg ref={svgRef} className="w-full" />
      <div ref={tooltipRef} className="d3-tooltip" style={{ display: 'none', position: 'absolute' }} />
    </div>
  )
}