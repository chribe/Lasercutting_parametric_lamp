import { useMemo } from 'react'

import { useLampStore } from '../state/useLampStore'

import { evaluateSpline } from '../geometry/spline'

const WIDTH = 600
const HEIGHT = 700

const PADDING = 60

const SPLINE_SAMPLES = 200

export default function ProfileEditor() {
  const {
    height,
    profiles,
    innerRadius,
    currentCorner,
    interactionMode,
    symmetry,
  } = useLampStore()

  const profile = symmetry
    ? profiles[0]
    : profiles[currentCorner]

  // ========================================================
  // AUTO SCALE
  // ========================================================

  const maxRadius =
    Math.max(
      innerRadius + 1,

      ...profile.map((p) => p.r)
    ) * 1.15

  // ========================================================
  // SCALE
  // ========================================================

  const xScale = (r: number) => {
    return (
      PADDING +
      (r / maxRadius) *
        (WIDTH - 2 * PADDING)
    )
  }

  const yScale = (z: number) => {
    return (
      HEIGHT -
      PADDING -
      (z / height) *
        (HEIGHT - 2 * PADDING)
    )
  }

  const invXScale = (x: number) => {
    return (
      ((x - PADDING) /
        (WIDTH - 2 * PADDING)) *
      maxRadius
    )
  }

  const invYScale = (y: number) => {
    return (
      ((HEIGHT -
        PADDING -
        y) /
        (HEIGHT - 2 * PADDING)) *
      height
    )
  }

  // ========================================================
  // SPLINE PATH
  // ========================================================

  const pathData = useMemo(() => {
    if (profile.length < 2)
      return ''

    let path = ''

    for (
      let i = 0;
      i <= SPLINE_SAMPLES;
      i++
    ) {
      const z =
        (i / SPLINE_SAMPLES) *
        height

      let r = evaluateSpline(
        profile,
        z
      )

      if (
        Number.isNaN(r) ||
        !Number.isFinite(r)
      ) {
        continue
      }

      r = Math.max(
        r,
        innerRadius + 0.1
      )

      const x = xScale(r)

      const y = yScale(z)

      if (i === 0) {
        path += `M ${x} ${y} `
      } else {
        path += `L ${x} ${y} `
      }
    }

    return path
  }, [
    profile,
    height,
    innerRadius,
    maxRadius,
  ])

  // ========================================================
  // DRAGGING
  // ========================================================

  const handleDrag = (
    index: number,
    e:
      | React.MouseEvent<SVGCircleElement>
      | React.TouchEvent<SVGCircleElement>
  ) => {
    if (
      interactionMode !== 'move'
    ) {
      return
    }

    e.preventDefault()

    const svg =
      (
        e.target as SVGCircleElement
      ).ownerSVGElement

    if (!svg) return

    const rect =
      svg.getBoundingClientRect()

    const move = (
      clientX: number,
      clientY: number
    ) => {
      const x =
        clientX - rect.left

      const y =
        clientY - rect.top

      let r = invXScale(x)

      let z = invYScale(y)

      r = Math.max(
        innerRadius + 0.1,
        r
      )

      z = Math.max(
        0,
        Math.min(height, z)
      )

      const updated = [
        ...profile,
      ]

      // endpoints horizontal only
      if (index === 0) {
        z = 0
      }

      if (
        index ===
        profile.length - 1
      ) {
        z = height
      }

      updated[index] = {
        r,
        z,
      }

      updated.sort(
        (a, b) => a.z - b.z
      )

      useLampStore
        .getState()
        .updateProfile(
          symmetry
            ? 0
            : currentCorner,
          updated
        )
    }

    // mouse move

    const mouseMove = (
      ev: MouseEvent
    ) => {
      move(
        ev.clientX,
        ev.clientY
      )
    }

    const mouseUp = () => {
      window.removeEventListener(
        'mousemove',
        mouseMove
      )

      window.removeEventListener(
        'mouseup',
        mouseUp
      )
    }

    // touch move

    const touchMove = (
      ev: TouchEvent
    ) => {
      if (
        ev.touches.length === 0
      )
        return

      move(
        ev.touches[0].clientX,
        ev.touches[0].clientY
      )
    }

    const touchEnd = () => {
      window.removeEventListener(
        'touchmove',
        touchMove
      )

      window.removeEventListener(
        'touchend',
        touchEnd
      )
    }

    window.addEventListener(
      'mousemove',
      mouseMove
    )

    window.addEventListener(
      'mouseup',
      mouseUp
    )

    window.addEventListener(
      'touchmove',
      touchMove
    )

    window.addEventListener(
      'touchend',
      touchEnd
    )
  }

  // ========================================================
  // ADD POINT
  // ========================================================

  const handleSvgClick = (
    e:
      | React.MouseEvent<SVGSVGElement>
      | React.TouchEvent<SVGSVGElement>
  ) => {
    if (
      interactionMode !== 'add'
    ) {
      return
    }

    const rect =
      e.currentTarget.getBoundingClientRect()

    let clientX = 0
    let clientY = 0

    // mouse
    if ('clientX' in e) {
      clientX = e.clientX
      clientY = e.clientY
    }

    // touch
    if (
      'touches' in e &&
      e.touches.length > 0
    ) {
      clientX =
        e.touches[0].clientX

      clientY =
        e.touches[0].clientY
    }

    const x =
      clientX - rect.left

    const y =
      clientY - rect.top

    let r = invXScale(x)

    let z = invYScale(y)

    r = Math.max(
      innerRadius + 0.1,
      r
    )

    z = Math.max(
      0,
      Math.min(height, z)
    )

    if (z <= 0 || z >= height)
      return

    const updated = [
      ...profile,
      { r, z },
    ]

    updated.sort(
      (a, b) => a.z - b.z
    )

    useLampStore
      .getState()
      .updateProfile(
        symmetry
          ? 0
          : currentCorner,
        updated
      )
  }

  // ========================================================
  // REMOVE POINT
  // ========================================================

  const handleRemovePoint = (
    index: number
  ) => {
    if (
      interactionMode !==
      'delete'
    ) {
      return
    }

    if (
      index === 0 ||
      index === profile.length - 1
    ) {
      return
    }

    const updated =
      profile.filter(
        (_, i) => i !== index
      )

    useLampStore
      .getState()
      .updateProfile(
        symmetry
          ? 0
          : currentCorner,
        updated
      )
  }

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      style={{
        background: '#202020',
        touchAction: 'none',
      }}
      onClick={handleSvgClick}
      onTouchStart={
        handleSvgClick
      }
    >
      {/* GRID + X LABELS */}

      {Array.from(
        { length: 6 },
        (_, i) => {
          const r =
            (i / 5) *
            maxRadius

          return (
            <g key={r}>
              <line
                x1={xScale(r)}
                x2={xScale(r)}
                y1={PADDING}
                y2={
                  HEIGHT -
                  PADDING
                }
                stroke="#333"
              />

              <text
                x={xScale(r)}
                y={
                  HEIGHT -
                  PADDING +
                  20
                }
                fill="#888"
                fontSize={12}
                textAnchor="middle"
              >
                {r.toFixed(1)}
              </text>
            </g>
          )
        }
      )}

      {/* GRID + Y LABELS */}

      {Array.from(
        { length: 7 },
        (_, i) => {
          const z =
            (i / 6) * height

          return (
            <g key={z}>
              <line
                x1={PADDING}
                x2={
                  WIDTH -
                  PADDING
                }
                y1={yScale(z)}
                y2={yScale(z)}
                stroke="#333"
              />

              <text
                x={PADDING - 10}
                y={
                  yScale(z) + 4
                }
                fill="#888"
                fontSize={12}
                textAnchor="end"
              >
                {z.toFixed(0)}
              </text>
            </g>
          )
        }
      )}

      {/* INNER RADIUS */}

      <line
        x1={xScale(innerRadius)}
        x2={xScale(innerRadius)}
        y1={PADDING}
        y2={HEIGHT - PADDING}
        stroke="#888"
        strokeDasharray="5 5"
      />

      {/* SPLINE */}

      <path
        d={pathData}
        fill="none"
        stroke="#4da6ff"
        strokeWidth={3}
      />

      {/* POINTS */}

      {profile.map((p, i) => (
        <g key={i}>
          {/* invisible touch area */}

          <circle
            cx={xScale(p.r)}
            cy={yScale(p.z)}
            r={24}
            fill="transparent"
            onMouseDown={(e) =>
              handleDrag(i, e)
            }
            onTouchStart={(e) =>
              handleDrag(i, e)
            }
            onClick={() =>
              handleRemovePoint(i)
            }
          />

          {/* visible point */}

          <circle
            cx={xScale(p.r)}
            cy={yScale(p.z)}
            r={10}
            fill="#ff5555"
            pointerEvents="none"
          />
        </g>
      ))}

      {/* AXES */}

      <line
        x1={PADDING}
        x2={PADDING}
        y1={PADDING}
        y2={HEIGHT - PADDING}
        stroke="white"
      />

      <line
        x1={PADDING}
        x2={WIDTH - PADDING}
        y1={HEIGHT - PADDING}
        y2={HEIGHT - PADDING}
        stroke="white"
      />

      {/* AXIS LABELS */}

      <text
        x={WIDTH / 2}
        y={HEIGHT - 10}
        fill="#aaa"
        fontSize={14}
        textAnchor="middle"
      >
        Radius r [cm]
      </text>

      <text
        x={20}
        y={HEIGHT / 2}
        fill="#aaa"
        fontSize={14}
        textAnchor="middle"
        transform={`rotate(-90 20 ${HEIGHT / 2})`}
      >
        Height z [cm]
      </text>

      {/* MODE DISPLAY */}

      <text
        x={20}
        y={30}
        fill="#888"
        fontSize={16}
      >
        Mode: {interactionMode}
      </text>

      {symmetry && (
        <text
          x={20}
          y={55}
          fill="#55ff88"
          fontSize={14}
        >
          Rotational Symmetry
        </text>
      )}
    </svg>
  )
}