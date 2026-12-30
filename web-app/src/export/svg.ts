import JSZip from 'jszip'

import { saveAs } from 'file-saver'

import * as THREE from 'three'

import { useLampStore } from '../state/useLampStore'

import { evaluateSpline } from '../geometry/spline'

// ==========================================================
// CONSTANTS
// ==========================================================

const CM_TO_MM = 10

const OUTER_SAMPLES = 400

const STROKE_WIDTH = 0.1

const SUPPORT_WIDTH = 15 // mm

const SLOT_WIDTH = 3 // mm

const SLOT_DEPTH = 6 // mm

// ==========================================================
// EXPORT ALL SVGS
// ==========================================================

export async function exportSvgZip() {
  const zip = new JSZip()

  const state =
    useLampStore.getState()

  // ========================================================
  // HORIZONTAL LAYERS
  // ========================================================

  for (
    let layer = 0;
    layer < state.layers;
    layer++
  ) {
    const svg =
      generateLayerSvg(layer)

    zip.file(
      `layer_${String(layer).padStart(3, '0')}.svg`,
      svg
    )
  }

  // ========================================================
  // SUPPORTS
  // ========================================================

  for (
    let i = 0;
    i < state.supports;
    i++
  ) {
    const svg =
      generateSupportSvg(i)

    zip.file(
      `support_${String(i).padStart(2, '0')}.svg`,
      svg
    )
  }

  // ========================================================
  // GENERATE ZIP
  // ========================================================

  const blob =
    await zip.generateAsync({
      type: 'blob',
    })

  saveAs(
    blob,
    'lamp_svgs.zip'
  )
}

// ==========================================================
// GENERATE LAYER SVG
// ==========================================================

function generateLayerSvg(
  layerIndex: number
) {
  const state =
    useLampStore.getState()

  const effectiveProfiles =
    state.symmetry
      ? [state.profiles[0]]
      : state.profiles

  const z =
    (layerIndex /
      (state.layers - 1)) *
    state.height

  // ========================================================
  // BUILD SMOOTH OUTER CONTOUR
  // ========================================================

  const controlPoints: THREE.Vector3[] =
    []

  for (
    let i = 0;
    i < effectiveProfiles.length;
    i++
  ) {
    const angle =
      (i /
        effectiveProfiles.length) *
      Math.PI *
      2

    let r = evaluateSpline(
      effectiveProfiles[i],
      z
    )

    r = Math.max(
      r,
      state.innerRadius + 0.1
    )

    r *= CM_TO_MM

    controlPoints.push(
      new THREE.Vector3(
        r * Math.cos(angle),
        0,
        r * Math.sin(angle)
      )
    )
  }

  const curve =
    new THREE.CatmullRomCurve3(
      controlPoints,
      true,
      'catmullrom',
      0.5
    )

  const sampled =
    curve.getPoints(
      OUTER_SAMPLES
    )

  const outerPoints =
    sampled.map((p) => ({
      x: p.x,
      y: p.z,
    }))

  // ========================================================
  // SIZE
  // ========================================================

  const maxR =
    Math.max(
      ...outerPoints.map((p) =>
        Math.abs(p.x)
      ),

      ...outerPoints.map((p) =>
        Math.abs(p.y)
      )
    ) + 20

  const size = maxR * 2

  const center = size / 2

  // ========================================================
  // OUTER PATH
  // ========================================================

  let outerPath = ''

  outerPoints.forEach(
    (p, idx) => {
      const x = p.x + center

      const y =
        center - p.y

      if (idx === 0) {
        outerPath += `M ${x} ${y} `
      } else {
        outerPath += `L ${x} ${y} `
      }
    }
  )

  outerPath += 'Z'

  // ========================================================
  // INNER PATH WITH TRUE RECTANGULAR SLOTS
  // ========================================================

  const innerR =
    state.innerRadius *
    CM_TO_MM

  const supportAngles = Array.from(
    {
      length: state.supports,
    },
    (_, i) =>
      (i / state.supports) *
      Math.PI *
      2
  )

  const innerPts: {
    x: number
    y: number
  }[] = []

  const ARC_SAMPLES = 40

  const slotAngle =
    SLOT_WIDTH / innerR

  for (
    let s = 0;
    s < supportAngles.length;
    s++
  ) {
    const sa =
      supportAngles[s]

    const nextSa =
      supportAngles[
        (s + 1) %
          supportAngles.length
      ]

    // ======================================================
    // RECTANGULAR SLOT
    // ======================================================

    const radial = {
      x: Math.cos(sa),
      y: Math.sin(sa),
    }

    const tangent = {
      x: -Math.sin(sa),
      y: Math.cos(sa),
    }

    // IMPORTANT:
    // contour remains CLOCKWISE

    const p1 = {
      x:
        radial.x * innerR -
        tangent.x *
          SLOT_WIDTH /
          2,

      y:
        radial.y * innerR -
        tangent.y *
          SLOT_WIDTH /
          2,
    }

    const p2 = {
      x:
        radial.x *
          (innerR +
            SLOT_DEPTH) -
        tangent.x *
          SLOT_WIDTH /
          2,

      y:
        radial.y *
          (innerR +
            SLOT_DEPTH) -
        tangent.y *
          SLOT_WIDTH /
          2,
    }

    const p3 = {
      x:
        radial.x *
          (innerR +
            SLOT_DEPTH) +
        tangent.x *
          SLOT_WIDTH /
          2,

      y:
        radial.y *
          (innerR +
            SLOT_DEPTH) +
        tangent.y *
          SLOT_WIDTH /
          2,
    }

    const p4 = {
      x:
        radial.x * innerR +
        tangent.x *
          SLOT_WIDTH /
          2,

      y:
        radial.y * innerR +
        tangent.y *
          SLOT_WIDTH /
          2,
    }

    // continuous contour traversal
    innerPts.push(p1)
    innerPts.push(p2)
    innerPts.push(p3)
    innerPts.push(p4)

    // ======================================================
    // ARC TO NEXT SLOT
    // ======================================================

    const a0 =
      sa + slotAngle / 2

    let a1 =
      nextSa - slotAngle / 2

    if (a1 <= a0) {
      a1 += Math.PI * 2
    }

    for (
      let i = 0;
      i <= ARC_SAMPLES;
      i++
    ) {
      const t =
        i / ARC_SAMPLES

      const a =
        a0 + (a1 - a0) * t

      const aa =
        a % (Math.PI * 2)

      innerPts.push({
        x:
          innerR *
          Math.cos(aa),

        y:
          innerR *
          Math.sin(aa),
      })
    }
  }

  // ========================================================
  // INNER PATH
  // ========================================================

  let innerPath = ''

  innerPts.forEach((p, idx) => {
    const x = p.x + center

    const y =
      center - p.y

    if (idx === 0) {
      innerPath += `M ${x} ${y} `
    } else {
      innerPath += `L ${x} ${y} `
    }
  })

  innerPath += 'Z'

  // ========================================================
  // SVG
  // ========================================================

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="${size}mm"
     height="${size}mm"
     viewBox="0 0 ${size} ${size}">

  <path
    d="${outerPath} ${innerPath}"
    fill="none"
    fill-rule="evenodd"
    stroke="black"
    stroke-width="${STROKE_WIDTH}"
  />

</svg>
`
}

// ==========================================================
// SUPPORT SVG
// ==========================================================

function generateSupportSvg(
  _supportIndex: number
) {
  const state =
    useLampStore.getState()

  const height =
    state.height * CM_TO_MM

  const totalHeight =
    height + 60

  const width =
    SUPPORT_WIDTH + 40

  const left = 20

  const top = 10

  const x0 = left

  const x1 =
    left + SUPPORT_WIDTH

  const pts: {
    x: number
    y: number
  }[] = []

  // top-left
  pts.push({
    x: x0,
    y: top,
  })

  // top-right
  pts.push({
    x: x1,
    y: top,
  })

  // ========================================================
  // CUTOUTS
  // ========================================================

  const zSamples = Array.from(
    {
      length: state.layers,
    },
    (_, i) =>
      (i /
        (state.layers - 1)) *
      height
  )

  for (const z of zSamples.reverse()) {
    const y =
      totalHeight - z - 20

    const y0 =
      y - SLOT_WIDTH / 2

    const y1 =
      y + SLOT_WIDTH / 2

    pts.push({
      x: x1,
      y: y0,
    })

    pts.push({
      x:
        x1 - SLOT_DEPTH,
      y: y0,
    })

    pts.push({
      x:
        x1 - SLOT_DEPTH,
      y: y1,
    })

    pts.push({
      x: x1,
      y: y1,
    })
  }

  // bottom-right
  pts.push({
    x: x1,
    y: totalHeight - 10,
  })

  // bottom-left
  pts.push({
    x: x0,
    y: totalHeight - 10,
  })

  // close
  pts.push({
    x: x0,
    y: top,
  })

  // ========================================================
  // PATH
  // ========================================================

  let path = ''

  pts.forEach((p, idx) => {
    if (idx === 0) {
      path += `M ${p.x} ${p.y} `
    } else {
      path += `L ${p.x} ${p.y} `
    }
  })

  path += 'Z'

  // ========================================================
  // SVG
  // ========================================================

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="${width}mm"
     height="${totalHeight}mm"
     viewBox="0 0 ${width} ${totalHeight}">

  <path
    d="${path}"
    fill="none"
    stroke="black"
    stroke-width="${STROKE_WIDTH}"
  />

</svg>
`
}