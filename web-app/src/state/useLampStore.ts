import { create } from 'zustand'

export type Point = {
  r: number
  z: number
}

export type InteractionMode =
  | 'move'
  | 'add'
  | 'delete'

type LampStore = {
  // ======================================================
  // GEOMETRY
  // ======================================================

  corners: number

  currentCorner: number

  height: number

  innerRadius: number

  layers: number

  supports: number

  symmetry: boolean

  // ======================================================
  // LASER CUTTER
  // ======================================================

  laserWidth: number

  laserHeight: number

  // ======================================================
  // VISUALIZATION
  // ======================================================

  showSurface: boolean

  showRings: boolean

  showVerticals: boolean

  // ======================================================
  // INTERACTION
  // ======================================================

  interactionMode: InteractionMode

  // ======================================================
  // PROFILES
  // ======================================================

  profiles: Point[][]

  // ======================================================
  // SETTERS
  // ======================================================

  setCorners: (v: number) => void

  setCurrentCorner: (
    v: number
  ) => void

  setHeight: (v: number) => void

  setInnerRadius: (
    v: number
  ) => void

  setLayers: (v: number) => void

  setSupports: (
    v: number
  ) => void

  setSymmetry: (
    v: boolean
  ) => void

  setLaserWidth: (
    v: number
  ) => void

  setLaserHeight: (
    v: number
  ) => void

  setShowSurface: (
    v: boolean
  ) => void

  setShowRings: (
    v: boolean
  ) => void

  setShowVerticals: (
    v: boolean
  ) => void

  setInteractionMode: (
    v: InteractionMode
  ) => void

  updateProfile: (
    corner: number,
    profile: Point[]
  ) => void
}

// ========================================================
// DEFAULT PROFILE
// ========================================================

function createDefaultProfile(
  height: number
): Point[] {
  return [
    {
      r: 10,
      z: 0,
    },

    {
      r: 15,
      z: height * 0.5,
    },

    {
      r: 12,
      z: height,
    },
  ]
}

// ========================================================
// STORE
// ========================================================

export const useLampStore =
  create<LampStore>(
    (set, get) => ({
      // geometry

      corners: 4,

      currentCorner: 0,

      height: 150,

      innerRadius: 3,

      layers: 20,

      supports: 3,

      symmetry: false,

      // laser cutter

      laserWidth: 30,

      laserHeight: 40,

      // visualization

      showSurface: true,

      showRings: true,

      showVerticals: true,

      // interaction

      interactionMode: 'move',

      // profiles

      profiles: [
        createDefaultProfile(
          150
        ),

        createDefaultProfile(
          150
        ),

        createDefaultProfile(
          150
        ),

        createDefaultProfile(
          150
        ),
      ],

      // setters

      setCorners: (v) => {
        const oldProfiles =
          get().profiles

        const nextProfiles: Point[][] =
          []

        for (
          let i = 0;
          i < v;
          i++
        ) {
          nextProfiles.push(
            oldProfiles[i] ||
              createDefaultProfile(
                get().height
              )
          )
        }

        set({
          corners: v,
          profiles: nextProfiles,
        })
      },

      setCurrentCorner: (v) =>
        set({
          currentCorner: v,
        }),

      setHeight: (v) =>
        set({
          height: v,
        }),

      setInnerRadius: (v) =>
        set({
          innerRadius: v,
        }),

      setLayers: (v) =>
        set({
          layers: v,
        }),

      setSupports: (v) =>
        set({
          supports: v,
        }),

      setSymmetry: (v) =>
        set({
          symmetry: v,
        }),

      setLaserWidth: (v) =>
        set({
          laserWidth: v,
        }),

      setLaserHeight: (v) =>
        set({
          laserHeight: v,
        }),

      // visualization setters

      setShowSurface: (v) =>
        set({
          showSurface: v,
        }),

      setShowRings: (v) =>
        set({
          showRings: v,
        }),

      setShowVerticals: (v) =>
        set({
          showVerticals: v,
        }),

      // interaction setter

      setInteractionMode: (v) =>
        set({
          interactionMode: v,
        }),

      // profile update

      updateProfile: (
        corner,
        profile
      ) => {
        const nextProfiles = [
          ...get().profiles,
        ]

        nextProfiles[corner] =
          profile

        set({
          profiles: nextProfiles,
        })
      },
    })
  )