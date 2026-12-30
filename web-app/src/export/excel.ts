import * as XLSX from 'xlsx'

import { saveAs } from 'file-saver'

import { useLampStore } from '../state/useLampStore'

// ==========================================================
// SAVE EXCEL
// ==========================================================

export function saveExcel() {
  const state =
    useLampStore.getState()

  // ========================================================
  // PARAMETERS SHEET
  // ========================================================

  const parameters = [
    {
      N: state.corners,

      h: state.height,

      R: state.innerRadius,

      m: state.layers,

      supports:
        state.supports,

      symmetry:
        state.symmetry,
    },
  ]

  // ========================================================
  // POINTS SHEET
  // ========================================================

  const points: any[] = []

  state.profiles.forEach(
    (profile, edge) => {
      profile.forEach((p) => {
        points.push({
          edge,

          r: p.r,

          z: p.z,
        })
      })
    }
  )

  // ========================================================
  // CREATE WORKBOOK
  // ========================================================

  const workbook =
    XLSX.utils.book_new()

  // parameters sheet
  const wsParameters =
    XLSX.utils.json_to_sheet(
      parameters
    )

  // points sheet
  const wsPoints =
    XLSX.utils.json_to_sheet(
      points
    )

  XLSX.utils.book_append_sheet(
    workbook,
    wsParameters,
    'parameters'
  )

  XLSX.utils.book_append_sheet(
    workbook,
    wsPoints,
    'points'
  )

  // ========================================================
  // EXPORT
  // ========================================================

  const excelBuffer =
    XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    })

  const blob = new Blob(
    [excelBuffer],
    {
      type:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }
  )

  saveAs(
    blob,
    'lamp_project.xlsx'
  )
}

// ==========================================================
// LOAD EXCEL
// ==========================================================

export async function loadExcel() {
  const input =
    document.createElement(
      'input'
    )

  input.type = 'file'

  input.accept = '.xlsx'

  input.onchange = async (e) => {
    const file =
      (
        e.target as HTMLInputElement
      ).files?.[0]

    if (!file) return

    // ======================================================
    // READ FILE
    // ======================================================

    const data =
      await file.arrayBuffer()

    const workbook =
      XLSX.read(data)

    // ======================================================
    // READ SHEETS
    // ======================================================

    const parametersSheet =
      workbook.Sheets[
        'parameters'
      ]

    const pointsSheet =
      workbook.Sheets[
        'points'
      ]

    if (
      !parametersSheet ||
      !pointsSheet
    ) {
      alert(
        'Invalid Excel structure.'
      )

      return
    }

    const parameters =
      XLSX.utils.sheet_to_json(
        parametersSheet
      )[0] as any

    const points =
      XLSX.utils.sheet_to_json(
        pointsSheet
      ) as any[]

    // ======================================================
    // REBUILD PROFILES
    // ======================================================

    const profiles: any[] = []

    const cornerCount =
      Number(parameters.N)

    for (
      let i = 0;
      i < cornerCount;
      i++
    ) {
      profiles.push([])
    }

    points.forEach((p) => {
      const edge =
        Number(p.edge)

      if (!profiles[edge]) {
        profiles[edge] = []
      }

      profiles[edge].push({
        r: Number(p.r),

        z: Number(p.z),
      })
    })

    // sort by z
    profiles.forEach((profile) => {
      profile.sort(
        (
          a: any,
          b: any
        ) => a.z - b.z
      )
    })

    // ======================================================
    // UPDATE STORE
    // ======================================================

    useLampStore.setState({
      corners:
        Number(parameters.N),

      currentCorner: 0,

      height:
        Number(parameters.h),

      innerRadius:
        Number(parameters.R),

      layers:
        Number(parameters.m),

      supports: Number(
        parameters.supports || 3
      ),

      symmetry: Boolean(
        parameters.symmetry
      ),

      profiles,
    })
  }

  input.click()
}