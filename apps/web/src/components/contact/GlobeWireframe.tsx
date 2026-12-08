import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { GeoPermissibleObjects } from 'd3'
import { feature } from 'topojson-client'

export interface GlobeWireframeProps {
  width?: number
  height?: number
  className?: string
  strokeColor?: string
  strokeWidth?: number
  graticuleColor?: string
  graticuleOpacity?: number
  sphereOutlineColor?: string
  sphereOutlineWidth?: number
  autoRotate?: boolean
  autoRotateSpeed?: number
  rotateToLocation?: string | [number, number]
  rotateCities?: string[]
  rotationSpeed?: number
  initialRotation?: [number, number]
  enableInteraction?: boolean
  showGraticule?: boolean
  startAsGlobe?: boolean
  countryFillColor?: string
  countryHoverColor?: string
  variant?: 'wireframe' | 'wireframesolid' | 'solid'
  scale?: number
  backgroundColor?: string
}

interface GeoFeature {
  type: string
  geometry: Record<string, unknown>
  properties: Record<string, unknown>
}

interface CustomProjection extends d3.GeoProjection {
  alpha(value: number): CustomProjection
  alpha(): number
}

const CITY_COORDINATES: Record<string, [number, number]> = {
  'san francisco': [37.7749, -122.4194],
  'new york': [40.7128, -74.006],
  london: [51.5074, -0.1278],
  tokyo: [35.6762, 139.6503],
  paris: [48.8566, 2.3522],
  dubai: [25.2048, 55.2708],
  singapore: [1.3521, 103.8198],
  sydney: [-33.8688, 151.2093],
  mumbai: [19.076, 72.8777],
  bangalore: [12.9716, 77.5946],
  frankfurt: [50.1109, 8.6821],
}

function orthographicRaw(x: number, y: number): [number, number] {
  const cosy = Math.cos(y)
  return [cosy * Math.sin(x), Math.sin(y)]
}

function equirectangularRaw(lambda: number, phi: number): [number, number] {
  return [lambda, phi]
}

function interpolateProjection(
  raw0: (lambda: number, phi: number) => [number, number],
  raw1: (lambda: number, phi: number) => [number, number],
): CustomProjection {
  let t = 0

  const createRawProjection = (
    alpha: number,
  ): ((lambda: number, phi: number) => [number, number]) => {
    return (lambda: number, phi: number): [number, number] => {
      const [x0, y0] = raw0(lambda, phi)
      const [x1, y1] = raw1(lambda, phi)
      return [x0 + alpha * (x1 - x0), y0 + alpha * (y1 - y0)]
    }
  }

  const projection = d3.geoProjection(createRawProjection(t)) as unknown as CustomProjection

  const alphaMethod = ((value?: number): CustomProjection | number => {
    if (value !== undefined) {
      t = +value
      const newProjection = d3.geoProjection(
        createRawProjection(t),
      ) as unknown as CustomProjection

      if (projection.scale()) newProjection.scale(projection.scale()!)
      if (projection.translate()) newProjection.translate(projection.translate()!)
      if (projection.rotate()) newProjection.rotate(projection.rotate()!)
      if (projection.precision()) newProjection.precision(projection.precision()!)

      newProjection.alpha = alphaMethod as CustomProjection['alpha']
      return newProjection
    }
    return t
  }) as CustomProjection['alpha']

  projection.alpha = alphaMethod
  return projection
}

export const GlobeWireframe: React.FC<GlobeWireframeProps> = ({
  width,
  height,
  className = 'aspect-square w-full max-w-150',
  strokeColor = '#38bdf8',
  strokeWidth = 0.7,
  graticuleColor = '#1e3a8a',
  graticuleOpacity = 0.22,
  sphereOutlineColor = '#0052cb',
  sphereOutlineWidth = 1.2,
  autoRotate = true,
  autoRotateSpeed = 0.45,
  rotateToLocation,
  rotateCities = ['london', 'singapore', 'mumbai', 'dubai', 'tokyo'],
  rotationSpeed = 4000,
  initialRotation = [-122, -37],
  enableInteraction = true,
  showGraticule = true,
  startAsGlobe = true,
  countryFillColor,
  countryHoverColor,
  variant = 'wireframe',
  scale = 1,
  backgroundColor,
}) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [progress] = useState(startAsGlobe ? 0 : 100)
  const [worldData, setWorldData] = useState<GeoFeature[]>([])
  const [rotation, setRotation] = useState<[number, number]>(initialRotation)
  const [isDragging, setIsDragging] = useState(false)
  const [lastMouse, setLastMouse] = useState([0, 0])
  const [isVisible, setIsVisible] = useState(false)
  const rotationInterval = useRef<ReturnType<typeof setInterval> | null>(null)
  const rotationAnimFrame = useRef<number | null>(null)
  const rotationStartTime = useRef<number | null>(null)
  const rotationFrom = useRef<[number, number]>([0, 0])
  const rotationTo = useRef<[number, number]>([0, 0])
  const animationFrame = useRef<number | null>(null)
  const [currentCityIndex, setCurrentCityIndex] = useState(0)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const resizeObserver = useRef<ResizeObserver | null>(null)
  const rotationRef = useRef(rotation)

  useEffect(() => {
    rotationRef.current = rotation
  }, [rotation])

  const useResponsive = !width && !height
  const finalWidth = useResponsive ? dimensions.width : width || 800
  const finalHeight = useResponsive ? dimensions.height : height || 500
  const defaultCountryFillColor = countryFillColor || (variant === 'solid' ? 'currentColor' : 'none')
  const defaultBackgroundColor = backgroundColor || 'transparent'

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return
    const container = containerRef.current

    const updateDimensions = () => {
      if (container && useResponsive) {
        const measuredWidth = container.offsetWidth || 300
        setDimensions({ width: measuredWidth, height: measuredWidth })
      }
    }

    updateDimensions()

    if (useResponsive && typeof ResizeObserver !== 'undefined') {
      resizeObserver.current = new ResizeObserver(updateDimensions)
      resizeObserver.current.observe(container)
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          const [entry] = entries
          if (entry) setIsVisible(entry.isIntersecting)
        },
        { threshold: 0.05 },
      )
      observer.observe(container)
      return () => {
        if (resizeObserver.current) resizeObserver.current.disconnect()
        observer.unobserve(container)
      }
    }

    const rafId = window.requestAnimationFrame(() => setIsVisible(true))
    return () => {
      window.cancelAnimationFrame(rafId)
      if (resizeObserver.current) resizeObserver.current.disconnect()
    }
  }, [useResponsive])

  useEffect(() => {
    if (typeof window === 'undefined') return
    let active = true
    const loadWorldData = async () => {
      try {
        const response = await fetch('/countries-110m.json')
        if (!response.ok) throw new Error('Local atlas missing')
        const world = (await response.json()) as Parameters<typeof feature>[0] & {
          objects: { countries: Parameters<typeof feature>[1] }
        }
        const geo = feature(world, world.objects.countries) as unknown as {
          features?: GeoFeature[]
        }
        if (active && Array.isArray(geo.features)) {
          setWorldData(geo.features)
        }
      } catch {
        if (!active) return
        setWorldData([
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-180, -90],
                  [180, -90],
                  [180, 90],
                  [-180, 90],
                  [-180, -90],
                ],
              ],
            },
            properties: {},
          },
        ])
      }
    }
    void loadWorldData()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!autoRotate || !isVisible || isDragging || rotateCities.length > 0) {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current)
        animationFrame.current = null
      }
      return
    }

    const rotate = () => {
      setRotation((prev) => [(prev[0] + autoRotateSpeed) % 360, prev[1]])
      animationFrame.current = requestAnimationFrame(rotate)
    }

    animationFrame.current = requestAnimationFrame(rotate)
    return () => {
      if (animationFrame.current) cancelAnimationFrame(animationFrame.current)
    }
  }, [autoRotate, autoRotateSpeed, isVisible, isDragging, rotateCities.length])

  const animateRotationTo = useCallback((target: [number, number], duration = 1200) => {
    if (typeof window === 'undefined') return
    if (rotationAnimFrame.current) cancelAnimationFrame(rotationAnimFrame.current)

    rotationFrom.current = rotationRef.current
    rotationTo.current = target
    rotationStartTime.current = performance.now()

    const animate = (time: number) => {
      const elapsed = time - (rotationStartTime.current || 0)
      const t = Math.min(elapsed / duration, 1)
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2

      const lon =
        rotationFrom.current[0] + (rotationTo.current[0] - rotationFrom.current[0]) * eased
      const lat =
        rotationFrom.current[1] + (rotationTo.current[1] - rotationFrom.current[1]) * eased

      setRotation([lon, lat])
      if (t < 1) {
        rotationAnimFrame.current = requestAnimationFrame(animate)
      }
    }

    rotationAnimFrame.current = requestAnimationFrame(animate)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (rotateCities.length === 0 || !isVisible) return

    const rotateToNextCity = () => {
      const nextIndex = (currentCityIndex + 1) % rotateCities.length
      const city = rotateCities[nextIndex].toLowerCase()
      const coordinates = CITY_COORDINATES[city]
      if (coordinates) {
        animateRotationTo([-coordinates[1], -coordinates[0]], rotationSpeed * 0.6)
        setCurrentCityIndex(nextIndex)
      }
    }

    const city = rotateCities[currentCityIndex].toLowerCase()
    const coordinates = CITY_COORDINATES[city]
    if (coordinates) {
      animateRotationTo([-coordinates[1], -coordinates[0]], rotationSpeed * 0.6)
    }

    rotationInterval.current = setInterval(rotateToNextCity, rotationSpeed)
    return () => {
      if (rotationInterval.current) clearInterval(rotationInterval.current)
    }
  }, [rotateCities, currentCityIndex, rotationSpeed, isVisible, animateRotationTo])

  useEffect(() => {
    if (!rotateToLocation) return
    let coordinates: [number, number]
    if (typeof rotateToLocation === 'string') {
      coordinates = CITY_COORDINATES[rotateToLocation.toLowerCase()] || [0, 0]
    } else {
      coordinates = rotateToLocation
    }
    animateRotationTo([-coordinates[1], -coordinates[0]], 800)
  }, [rotateToLocation, animateRotationTo])

  const handleMouseDown = (event: React.MouseEvent) => {
    if (!enableInteraction) return
    setIsDragging(true)
    const rect = svgRef.current?.getBoundingClientRect()
    if (rect) setLastMouse([event.clientX - rect.left, event.clientY - rect.top])
  }

  const handleMouseMove = (event: React.MouseEvent) => {
    if (!isDragging || !enableInteraction) return
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return
    const currentMouse = [event.clientX - rect.left, event.clientY - rect.top]
    const dx = currentMouse[0] - lastMouse[0]
    const dy = currentMouse[1] - lastMouse[1]
    const sensitivity = variant === 'wireframe' ? 0.5 : 0.4
    setRotation((prev) => [
      prev[0] + dx * sensitivity,
      Math.max(-90, Math.min(90, prev[1] - dy * sensitivity)),
    ])
    setLastMouse(currentMouse)
  }

  const handleMouseUp = () => setIsDragging(false)

  useEffect(() => {
    if (!svgRef.current || worldData.length === 0 || !isVisible) return
    if (useResponsive && dimensions.width === 0) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const renderGraticule = variant === 'wireframe' && showGraticule && graticuleOpacity > 0
    const finalStrokeWidth = variant === 'solid' ? strokeWidth * 0.5 : strokeWidth
    const finalOpacity = variant === 'solid' ? 0.3 : 1.0
    const finalSphereOutlineWidth = variant === 'wireframe' ? sphereOutlineWidth : 1.5

    if (defaultBackgroundColor !== 'transparent') {
      const radius = (Math.min(finalWidth, finalHeight) / 2) * scale * 0.9
      svg
        .append('circle')
        .attr('cx', finalWidth / 2)
        .attr('cy', finalHeight / 2)
        .attr('r', radius)
        .attr('fill', defaultBackgroundColor)
    }

    let projection: d3.GeoProjection | CustomProjection
    const path = d3.geoPath()

    if (variant === 'wireframe') {
      const t = progress / 100
      const alpha = Math.pow(t, 0.5)
      const baseScale = Math.min(finalWidth, finalHeight) / 2
      const scaleRange = d3
        .scaleLinear()
        .domain([0, 1])
        .range([baseScale * 0.9 * scale, baseScale * 0.54 * scale])

      projection = interpolateProjection(orthographicRaw, equirectangularRaw)
        .scale(scaleRange(alpha))
        .translate([finalWidth / 2, finalHeight / 2])
        .rotate([rotation[0], rotation[1]])
        .precision(0.1)

      ;(projection as CustomProjection).alpha(alpha)
      path.projection(projection)
    } else {
      projection = d3
        .geoOrthographic()
        .scale((Math.min(finalWidth, finalHeight) / 2) * scale * 0.9)
        .translate([finalWidth / 2, finalHeight / 2])
        .rotate([rotation[0], rotation[1]])
        .precision(0.1)
      path.projection(projection)
    }

    if (renderGraticule) {
      const graticule = d3.geoGraticule()
      const graticulePath = path(graticule())
      if (graticulePath) {
        svg
          .append('path')
          .datum(graticule())
          .attr('d', graticulePath)
          .attr('fill', 'none')
          .attr('stroke', graticuleColor)
          .attr('stroke-width', 1)
          .attr('opacity', graticuleOpacity)
      }
    }

    svg
      .selectAll('.country')
      .data(worldData)
      .enter()
      .append('path')
      .attr('class', 'country')
      .attr('d', (d: GeoFeature) => {
        const pathString = path(d as unknown as GeoPermissibleObjects)
        if (!pathString || pathString.includes('NaN') || pathString.includes('Infinity')) {
          return ''
        }
        return pathString
      })
      .attr('fill', defaultCountryFillColor)
      .attr('stroke', strokeColor)
      .attr('stroke-width', finalStrokeWidth)
      .attr('opacity', finalOpacity)
      .on('mouseenter', function (this: SVGPathElement) {
        if (countryHoverColor && variant === 'solid') {
          d3.select(this).attr('fill', countryHoverColor)
        }
      })
      .on('mouseleave', function (this: SVGPathElement) {
        if (variant === 'solid') {
          d3.select(this).attr('fill', defaultCountryFillColor)
        }
      })

    const sphereOutline = path({ type: 'Sphere' })
    if (sphereOutline) {
      svg
        .append('path')
        .datum({ type: 'Sphere' })
        .attr('d', sphereOutline)
        .attr('fill', 'none')
        .attr('stroke', sphereOutlineColor)
        .attr('stroke-width', finalSphereOutlineWidth)
        .attr('opacity', variant === 'wireframe' ? 1.0 : 0.8)
    }
  }, [
    worldData,
    progress,
    rotation,
    isVisible,
    finalWidth,
    finalHeight,
    strokeColor,
    strokeWidth,
    graticuleColor,
    graticuleOpacity,
    sphereOutlineColor,
    sphereOutlineWidth,
    showGraticule,
    defaultCountryFillColor,
    countryHoverColor,
    variant,
    scale,
    defaultBackgroundColor,
    useResponsive,
    dimensions.width,
  ])

  return (
    <div ref={containerRef} className={`relative select-none ${className}`}>
      <svg
        ref={svgRef}
        width={finalWidth}
        height={finalHeight}
        aria-label="Interactive global delivery wireframe globe"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={useResponsive ? 'w-full h-full opacity-0 transition-opacity duration-700' : ''}
        style={{
          cursor: enableInteraction ? (isDragging ? 'grabbing' : 'grab') : 'default',
          opacity: useResponsive ? (dimensions.width > 0 ? 1 : 0) : 1,
        }}
      />
    </div>
  )
}
