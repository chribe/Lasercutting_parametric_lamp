"""
geometry.py
===========

Geometry utilities for the Parametric Lamp Designer.
"""

import numpy as np

from scipy.interpolate import PchipInterpolator


# ============================================================
# UNIT CONVERSION
# ============================================================

CM_TO_MM = 10.0


# ============================================================
# VERTICAL INTERPOLATION
# ============================================================

def create_vertical_interpolator(
    designer,
    corner
):
    """
    Create a monotonic spline interpolator
    for one corner profile.
    """

    if designer.radial_symmetry:
        corner = 0

    pts = sorted(
        designer.corner_points[corner],
        key=lambda p: p[1]
    )

    cleaned = []

    eps = 1e-6

    last_z = -1e9

    for r, z in pts:

        if z <= last_z:
            z = last_z + eps

        cleaned.append((r, z))

        last_z = z

    r = np.array([
        p[0] for p in cleaned
    ])

    z = np.array([
        p[1] for p in cleaned
    ])

    interpolator = PchipInterpolator(
        z,
        r
    )

    return interpolator


# ============================================================
# RADIUS EVALUATION
# ============================================================

def get_radius_at(
    designer,
    corner,
    z_value
):
    """
    Evaluate radius at height z.
    """

    if designer.radial_symmetry:
        corner = 0

    interpolator = (
        create_vertical_interpolator(
            designer,
            corner
        )
    )

    r = float(
        interpolator(z_value)
    )

    # enforce minimum radius
    r = max(
        r,
        designer.R + 0.1
    )

    return r


# ============================================================
# BUILD HORIZONTAL RINGS
# ============================================================

def build_rings(designer):
    """
    Build smooth horizontal spline rings
    for the 3D visualization.
    """

    theta = np.linspace(
        0,
        2 * np.pi,
        designer.N,
        endpoint=False
    )

    z_samples = np.linspace(
        0,
        designer.h,
        designer.m
    )

    rings = []

    for zi in z_samples:

        angles = []
        radii = []

        for i in range(designer.N):

            rr = get_radius_at(
                designer,
                i,
                zi
            )

            angles.append(theta[i])

            radii.append(rr)

        # periodic closure
        angles.append(2 * np.pi)

        radii.append(radii[0])

        spline = PchipInterpolator(
            angles,
            radii
        )

        dense_angles = np.linspace(
            0,
            2 * np.pi,
            250
        )

        dense_r = spline(
            dense_angles
        )

        dense_r = np.maximum(
            dense_r,
            designer.R + 0.1
        )

        ring = []

        for a, rr in zip(
            dense_angles,
            dense_r
        ):

            x = rr * np.cos(a)
            y = rr * np.sin(a)

            ring.append([
                x,
                y,
                zi
            ])

        rings.append(
            np.array(ring)
        )

    return rings


# ============================================================
# CREATE SUPPORT PROFILE
# ============================================================

def create_support_profile(designer):
    """
    Create averaged vertical support profile.

    Used for fabrication export of the
    vertical support ribs.
    """

    z_values = np.linspace(
        0,
        designer.h,
        600
    )

    profile = []

    for z in z_values:

        if designer.radial_symmetry:

            r = get_radius_at(
                designer,
                0,
                z
            )

        else:

            radii = []

            for i in range(designer.N):

                radii.append(
                    get_radius_at(
                        designer,
                        i,
                        z
                    )
                )

            r = np.mean(radii)

        profile.append((r, z))

    return profile


# ============================================================
# MAXIMUM DIAMETER
# ============================================================

def compute_maximum_diameter(
    designer
):
    """
    Compute maximum diameter
    across all layers.
    """

    max_radius = 0

    z_values = np.linspace(
        0,
        designer.h,
        designer.m
    )

    for zi in z_values:

        for i in range(designer.N):

            rr = get_radius_at(
                designer,
                i,
                zi
            )

            max_radius = max(
                max_radius,
                rr
            )

    return 2 * max_radius


# ============================================================
# BUILD SURFACE MESH
# ============================================================

def build_surface_mesh(
    designer
):
    """
    Generate triangulated mesh
    from horizontal rings.
    """

    rings = build_rings(
        designer
    )

    vertices = []
    faces = []

    n_ring = len(rings[0])

    for ring in rings:

        for p in ring:

            vertices.append(p)

    vertices = np.array(vertices)

    for i in range(
        len(rings) - 1
    ):

        for j in range(
            n_ring - 1
        ):

            a = i * n_ring + j
            b = a + 1

            c = a + n_ring
            d = c + 1

            faces.append([
                a,
                b,
                c
            ])

            faces.append([
                b,
                d,
                c
            ])

    faces = np.array(faces)

    return vertices, faces


# ============================================================
# CREATE INNER CIRCLE
# ============================================================

def create_inner_circle(
    radius,
    z=0,
    n=300
):
    """
    Create inner circular guide.
    """

    pts = []

    for a in np.linspace(
        0,
        2 * np.pi,
        n
    ):

        x = radius * np.cos(a)
        y = radius * np.sin(a)

        pts.append([
            x,
            y,
            z
        ])

    return np.array(pts)


# ============================================================
# SUPPORT SLOT ANGLES
# ============================================================

def get_support_angles(
    vertical_supports
):
    """
    Return evenly spaced support angles.
    """

    return np.linspace(
        0,
        2 * np.pi,
        vertical_supports,
        endpoint=False
    )


# ============================================================
# OUTER CONTOUR AT HEIGHT
# ============================================================

def build_outer_contour_at_height(
    designer,
    z_value,
    samples=800
):
    """
    Generate outer contour
    at a specific height.
    """

    theta = np.linspace(
        0,
        2 * np.pi,
        designer.N,
        endpoint=False
    )

    angles = []
    radii = []

    for i in range(designer.N):

        rr = get_radius_at(
            designer,
            i,
            z_value
        )

        angles.append(theta[i])

        radii.append(rr)

    angles.append(2 * np.pi)

    radii.append(radii[0])

    spline = PchipInterpolator(
        angles,
        radii
    )

    dense_angles = np.linspace(
        0,
        2 * np.pi,
        samples
    )

    dense_r = spline(
        dense_angles
    )

    dense_r = np.maximum(
        dense_r,
        designer.R + 0.1
    )

    pts = []

    for a, rr in zip(
        dense_angles,
        dense_r
    ):

        x = rr * np.cos(a)
        y = rr * np.sin(a)

        pts.append((x, y))

    return pts