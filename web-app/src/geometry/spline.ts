import Spline from 'cubic-spline'

export type ProfilePoint = {
  r: number
  z: number
}

export function createSpline(
  profile: ProfilePoint[]
) {
  const sorted = [...profile].sort(
    (a, b) => a.z - b.z
  )

  const z = sorted.map((p) => p.z)
  const r = sorted.map((p) => p.r)

  return new Spline(z, r)
}

export function evaluateSpline(
  profile: ProfilePoint[],
  z: number
) {
  const spline = createSpline(profile)

  return spline.at(z)
}