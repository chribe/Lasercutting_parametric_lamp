import { Canvas } from '@react-three/fiber'

import {
  OrbitControls,
  Line,
} from '@react-three/drei'

import { useMemo } from 'react'

import * as THREE from 'three'

import { useLampStore } from '../state/useLampStore'

import { evaluateSpline } from '../geometry/spline'

import {
  createBufferGeometry,
} from '../geometry/mesh'

const RING_SAMPLES = 160

const VERTICAL_SAMPLES = 200

export default function ThreeView() {
  const {
    profiles,
    layers,
    height,

    symmetry,

    showSurface,
    showRings,
    showVerticals,
  } = useLampStore()

  // ========================================================
  // EFFECTIVE PROFILES
  // ========================================================

  const effectiveProfiles =
    symmetry
      ? [profiles[0]]
      : profiles

  // ========================================================
  // CREATE HORIZONTAL RINGS
  // ========================================================

  const rings = useMemo(() => {
    const result: THREE.Vector3[][] = []

    for (
      let layer = 0;
      layer < layers;
      layer++
    ) {
      const z =
        (layer / (layers - 1)) *
        height

      const ring: THREE.Vector3[] = []

      // ================================================
      // BUILD CLOSED CONTROL POLYGON
      // ================================================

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

        if (
          Number.isNaN(r) ||
          !Number.isFinite(r)
        ) {
          r = 1
        }

        r = Math.max(r, 0.1)

        controlPoints.push(
          new THREE.Vector3(
            r * Math.cos(angle),
            0,
            r * Math.sin(angle)
          )
        )
      }

      // ================================================
      // CLOSED CATMULL-ROM CURVE
      // ================================================

      const curve =
        new THREE.CatmullRomCurve3(
          controlPoints,
          true, // closed
          'catmullrom',
          0.5
        )

      const sampled =
        curve.getPoints(
          RING_SAMPLES
        )

      for (const p of sampled) {
        ring.push(
          new THREE.Vector3(
            p.x,
            z,
            p.z
          )
        )
      }

      result.push(ring)
    }

    return result
  }, [
    effectiveProfiles,
    layers,
    height,
  ])

  // ========================================================
  // CREATE VERTICAL SPLINES
  // ========================================================

  const verticalSplines = useMemo(() => {
    const result: THREE.Vector3[][] = []

    for (
      let corner = 0;
      corner <
      effectiveProfiles.length;
      corner++
    ) {
      const pts: THREE.Vector3[] =
        []

      const angle =
        (corner /
          effectiveProfiles.length) *
        Math.PI *
        2

      for (
        let i = 0;
        i <= VERTICAL_SAMPLES;
        i++
      ) {
        const z =
          (i /
            VERTICAL_SAMPLES) *
          height

        let r = evaluateSpline(
          effectiveProfiles[
            corner
          ],
          z
        )

        if (
          Number.isNaN(r) ||
          !Number.isFinite(r)
        ) {
          r = 1
        }

        r = Math.max(r, 0.1)

        const x =
          r * Math.cos(angle)

        const zz =
          r * Math.sin(angle)

        pts.push(
          new THREE.Vector3(
            x,
            z,
            zz
          )
        )
      }

      result.push(pts)
    }

    return result
  }, [
    effectiveProfiles,
    height,
  ])

  // ========================================================
  // SURFACE GEOMETRY
  // ========================================================

  const surfaceGeometry =
    useMemo(() => {
      return createBufferGeometry(
        rings
      )
    }, [rings])

  // ========================================================
  // CENTRAL AXIS
  // ========================================================

  const verticalAxis = [
    new THREE.Vector3(
      0,
      0,
      0
    ),

    new THREE.Vector3(
      0,
      height + 20,
      0
    ),
  ]

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <Canvas
      camera={{
        position: [60, 80, 60],
        fov: 45,
      }}
    >
      {/* ============================================= */}
      {/* BACKGROUND */}
      {/* ============================================= */}

      <color
        attach="background"
        args={['#181818']}
      />

      {/* ============================================= */}
      {/* LIGHTING */}
      {/* ============================================= */}

      <ambientLight intensity={0.8} />

      <directionalLight
        position={[40, 80, 40]}
        intensity={1.2}
      />

      {/* ============================================= */}
      {/* GRID */}
      {/* ============================================= */}

      <gridHelper
        args={[100, 20]}
        position={[0, 0, 0]}
      />

      {/* ============================================= */}
      {/* AXES */}
      {/* ============================================= */}

      <axesHelper args={[20]} />

      {/* ============================================= */}
      {/* CENTRAL AXIS */}
      {/* ============================================= */}

      <Line
        points={verticalAxis}
        color="#888888"
        lineWidth={1}
      />

      {/* ============================================= */}
      {/* SURFACE */}
      {/* ============================================= */}

      {showSurface && (
        <mesh
          geometry={
            surfaceGeometry
          }
        >
          <meshStandardMaterial
            color="#6699ff"
            metalness={0.1}
            roughness={0.6}
            side={
              THREE.DoubleSide
            }
            transparent
            opacity={0.7}
          />
        </mesh>
      )}

      {/* ============================================= */}
      {/* HORIZONTAL RINGS */}
      {/* ============================================= */}

      {showRings &&
        rings.map((ring, i) => (
          <Line
            key={`ring-${i}`}
            points={ring}
            color="#55ff88"
            lineWidth={1}
          />
        ))}

      {/* ============================================= */}
      {/* VERTICAL SPLINES */}
      {/* ============================================= */}

      {showVerticals &&
        verticalSplines.map(
          (spline, i) => (
            <Line
              key={`spline-${i}`}
              points={spline}
              color="#ff5555"
              lineWidth={2}
            />
          )
        )}

      {/* ============================================= */}
      {/* CONTROLS */}
      {/* ============================================= */}

      <OrbitControls
        enableDamping
        dampingFactor={0.1}
      />
    </Canvas>
  )
}