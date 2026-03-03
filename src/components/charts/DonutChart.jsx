import { useRef, useEffect } from 'react'
import * as d3 from 'd3'
import { COLORS } from '../../utils/format'

export default function DonutChart({ data, valueKey = 'doc_count', labelKey = 'key', height = 220 }) {
  const svgRef = useRef(null)
  const tooltipRef = useRef(null)

  useEffect(() => {
    if (!data || !data.length || !svgRef.current) return

    const W = svgRef.current.parentElement.clientWidth
    const H = height
    const radius = Math.min(W, H) / 2 - 20
    const innerRadius = radius * 0.55

    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3.select(svgRef.current)
      .attr('width', W).attr('height', H)
      .append('g')
      .attr('transform', `translate(${W / 2},${H / 2})`)

    const colorScale = d3.scaleOrdinal().domain(data.map(d => d[labelKey])).range(COLORS.series)

    const pie = d3.pie().value(d => d[valueKey]).sort(null)
    const arc = d3.arc().innerRadius(innerRadius).outerRadius(radius).cornerRadius(3).padAngle(0.02)
    const arcHover = d3.arc().innerRadius(innerRadius).outerRadius(radius + 8).cornerRadius(3).padAngle(0.02)

    const tooltip = d3.select(tooltipRef.current)
    const total = d3.sum(data, d => d[valueKey])

    const arcs = svg.selectAll('.arc')
      .data(pie(data))
      .enter().append('g').attr('class', 'arc')

    arcs.append('path')
      .attr('d', arc)
      .attr('fill', d => colorScale(d.data[labelKey]))
      .attr('opacity', 0.85)
      .on('mouseover', function(event, d) {
        d3.select(this).transition().duration(200).attr('d', arcHover).attr('opacity', 1)
        tooltip.style('display', 'block')
          .style('left', (event.offsetX + 10) + 'px')
          .style('top', (event.offsetY - 10) + 'px')
          .html(`<div style="color:${colorScale(d.data[labelKey])};font-weight:700">${d.data[labelKey]}</div>
                 <div>Count: <b>${d.data[valueKey].toLocaleString()}</b></div>
                 <div>Share: <b>${((d.data[valueKey] / total) * 100).toFixed(1)}%</b></div>
                 ${d.data.revenue ? `<div>Revenue: <b>$${Math.round(d.data.revenue?.value ?? 0).toLocaleString()}</b></div>` : ''}`)
      })
      .on('mouseout', function() {
        d3.select(this).transition().duration(200).attr('d', arc).attr('opacity', 0.85)
        tooltip.style('display', 'none')
      })

    // Center label
    svg.append('text').attr('text-anchor', 'middle').attr('dy', '-0.3em')
      .attr('fill', '#e8e8f0').attr('font-size', '22px').attr('font-weight', '700')
      .attr('font-family', 'Syne')
      .text(total.toLocaleString())
    svg.append('text').attr('text-anchor', 'middle').attr('dy', '1.2em')
      .attr('fill', '#6b6b80').attr('font-size', '11px').attr('font-family', 'Space Mono')
      .text('TOTAL')

  }, [data, valueKey, labelKey, height])

  return (
    <div className="relative w-full">
      <svg ref={svgRef} className="w-full" />
      <div ref={tooltipRef} className="d3-tooltip" style={{ display: 'none', position: 'absolute' }} />
    </div>
  )
}