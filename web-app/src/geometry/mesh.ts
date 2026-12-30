import * as THREE from 'three'

/*
============================================================
BUILD TRIANGULATED SURFACE MESH
============================================================

Converts horizontal spline rings into:
- vertices
- triangle indices

Used for:
- 3D shaded rendering
- future STL export
- geometry validation

Assumptions:
- all rings have same point count
- rings are ordered bottom → top
- rings are closed loops
*/

export type MeshData = {
  positions: Float32Array
  indices: Uint32Array
}

/*
============================================================
MAIN MESH GENERATION
============================================================
*/

export function buildSurfaceMesh(
  rings: THREE.Vector3[][]
): MeshData {
  if (rings.length < 2) {
    return {
      positions: new Float32Array(),
      indices: new Uint32Array(),
    }
  }

  const ringSize = rings[0].length

  /*
  ==========================================================
  BUILD POSITION BUFFER
  ==========================================================
  */

  const vertices: number[] = []

  for (const ring of rings) {
    for (const p of ring) {
      vertices.push(
        p.x,
        p.y,
        p.z
      )
    }
  }

  /*
  ==========================================================
  BUILD TRIANGLES
  ==========================================================
  */

  const indices: number[] = []

  for (
    let layer = 0;
    layer < rings.length - 1;
    layer++
  ) {
    for (
      let i = 0;
      i < ringSize - 1;
      i++
    ) {
      const a =
        layer * ringSize + i

      const b = a + 1

      const c =
        a + ringSize

      const d = c + 1

      /*
      Triangle 1
      */

      indices.push(a)
      indices.push(b)
      indices.push(c)

      /*
      Triangle 2
      */

      indices.push(b)
      indices.push(d)
      indices.push(c)
    }
  }

  return {
    positions: new Float32Array(
      vertices
    ),

    indices: new Uint32Array(
      indices
    ),
  }
}

/*
============================================================
THREE BUFFER GEOMETRY
============================================================
*/

export function createBufferGeometry(
  rings: THREE.Vector3[][]
) {
  const meshData =
    buildSurfaceMesh(rings)

  const geometry =
    new THREE.BufferGeometry()

  geometry.setAttribute(
    'position',

    new THREE.BufferAttribute(
      meshData.positions,
      3
    )
  )

  geometry.setIndex(
    new THREE.BufferAttribute(
      meshData.indices,
      1
    )
  )

  geometry.computeVertexNormals()

  return geometry
}