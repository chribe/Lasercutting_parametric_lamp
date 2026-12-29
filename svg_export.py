"""
svg_export.py
=============

SVG export utilities for the Parametric Lamp Designer.

Exports:
- horizontal layers
- vertical support ribs

All fabrication dimensions are exported in millimeters.
"""

import os
import numpy as np

from PyQt5.QtWidgets import (
    QFileDialog,
    QMessageBox,
)

from scipy.interpolate import PchipInterpolator

from geometry import (
    CM_TO_MM,
    get_radius_at,
    create_support_profile,
)


# ============================================================
# SVG SETTINGS
# ============================================================

STROKE_WIDTH_MM = 0.1

WOOD_THICKNESS_MM = 3.0

SLOT_DEPTH_MM = 6.0

SUPPORT_WIDTH_MM = 15.0

# ============================================================
# MAIN EXPORT
# ============================================================

def export_svg_layers(designer):

    directory = QFileDialog.getExistingDirectory(
        designer,
        "Select Export Directory"
    )

    if not directory:
        return

    export_horizontal_layers(
        designer,
        directory
    )

    export_vertical_supports(
        designer,
        directory
    )

    QMessageBox.information(
        designer,
        "Export Complete",
        (
            f"{designer.m} layer SVGs and "
            f"{designer.vertical_supports} "
            f"support SVGs exported."
        )
    )


# ============================================================
# EXPORT HORIZONTAL LAYERS
# ============================================================

def export_horizontal_layers(
    designer,
    directory
):

    z_samples = np.linspace(
        0,
        designer.h,
        designer.m
    )

    theta = np.linspace(
        0,
        2 * np.pi,
        designer.N,
        endpoint=False
    )

    support_angles = np.linspace(
        0,
        2 * np.pi,
        designer.vertical_supports,
        endpoint=False
    )

    for layer_index, zi in enumerate(z_samples):

        # ====================================================
        # OUTER CONTOUR
        # ====================================================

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

        angles.append(2 * np.pi)

        radii.append(radii[0])

        spline = PchipInterpolator(
            angles,
            radii
        )

        dense_angles = np.linspace(
            0,
            2 * np.pi,
            1000
        )

        dense_r = spline(
            dense_angles
        )

        dense_r = np.maximum(
            dense_r,
            designer.R + 0.1
        )

        outer_points = []

        for a, rr in zip(
            dense_angles,
            dense_r
        ):

            x_mm = (
                rr * np.cos(a)
                * CM_TO_MM
            )

            y_mm = (
                rr * np.sin(a)
                * CM_TO_MM
            )

            outer_points.append(
                (x_mm, y_mm)
            )

        inner_radius_mm = (
            designer.R * CM_TO_MM
        )

        max_extent = max(
            np.max(np.abs(
                [p[0] for p in outer_points]
            )),
            np.max(np.abs(
                [p[1] for p in outer_points]
            ))
        )

        size = max_extent * 2 + 40

        center = size / 2

        svg_path = os.path.join(
            directory,
            f"layer_{layer_index:03d}.svg"
        )

        with open(svg_path, "w") as f:

            f.write(
                f'<svg xmlns="http://www.w3.org/2000/svg" '
                f'width="{size:.3f}mm" '
                f'height="{size:.3f}mm" '
                f'viewBox="0 0 {size:.3f} {size:.3f}">\n'
            )

            # ================================================
            # OUTER PATH
            # ================================================

            outer_path = ""

            for idx, (x, y) in enumerate(
                outer_points
            ):

                xx = x + center
                yy = center - y

                if idx == 0:

                    outer_path += (
                        f"M {xx:.3f} {yy:.3f} "
                    )

                else:

                    outer_path += (
                        f"L {xx:.3f} {yy:.3f} "
                    )

            outer_path += "Z"

            # ================================================
            # INNER PATH WITH TRUE RECTANGULAR SLOTS
            # ================================================

            slot_angle = (
                WOOD_THICKNESS_MM
                / inner_radius_mm
            )

            slot_ranges = []

            for sa in support_angles:

                a0 = sa - slot_angle / 2
                a1 = sa + slot_angle / 2

                slot_ranges.append(
                    (a0, a1, sa)
                )

            slot_ranges = sorted(
                slot_ranges,
                key=lambda x: x[0]
            )

            inner_points = []

            n_arc = 80

            for idx, (a0, a1, sa) in enumerate(
                slot_ranges
            ):

                # ============================================
                # PREVIOUS SLOT END
                # ============================================

                if idx == 0:

                    prev_end = (
                        slot_ranges[-1][1]
                        - 2 * np.pi
                    )

                else:

                    prev_end = (
                        slot_ranges[idx - 1][1]
                    )

                # ============================================
                # ARC SECTION
                # ============================================

                arc_angles = np.linspace(
                    prev_end,
                    a0,
                    n_arc,
                    endpoint=False
                )

                for a in arc_angles:

                    aa = a % (2 * np.pi)

                    x = (
                        inner_radius_mm
                        * np.cos(aa)
                    )

                    y = (
                        inner_radius_mm
                        * np.sin(aa)
                    )

                    inner_points.append(
                        (x, y)
                    )

                # ============================================
                # RECTANGULAR SLOT
                # ============================================

                radial_dir = np.array([
                    np.cos(sa),
                    np.sin(sa)
                ])

                tangent_dir = np.array([
                    -np.sin(sa),
                    np.cos(sa)
                ])

                # clockwise ordering
                p1 = (
                    radial_dir * inner_radius_mm
                    - tangent_dir
                    * WOOD_THICKNESS_MM / 2
                )

                p2 = (
                    radial_dir * (
                        inner_radius_mm
                        + SLOT_DEPTH_MM
                    )
                    - tangent_dir
                    * WOOD_THICKNESS_MM / 2
                )

                p3 = (
                    radial_dir * (
                        inner_radius_mm
                        + SLOT_DEPTH_MM
                    )
                    + tangent_dir
                    * WOOD_THICKNESS_MM / 2
                )

                p4 = (
                    radial_dir * inner_radius_mm
                    + tangent_dir
                    * WOOD_THICKNESS_MM / 2
                )

                inner_points.extend([
                    tuple(p1),
                    tuple(p2),
                    tuple(p3),
                    tuple(p4),
                ])

            # ================================================
            # BUILD CONTINUOUS INNER PATH
            # ================================================

            inner_path = ""

            for idx, (x, y) in enumerate(
                inner_points
            ):

                xx = x + center
                yy = center - y

                if idx == 0:

                    inner_path += (
                        f"M {xx:.3f} {yy:.3f} "
                    )

                else:

                    inner_path += (
                        f"L {xx:.3f} {yy:.3f} "
                    )

            inner_path += "Z"

            # ================================================
            # COMBINED SHAPE
            # ================================================

            combined_path = (
                outer_path
                + " "
                + inner_path
            )

            f.write(
                f'<path d="{combined_path}" '
                f'fill="none" '
                f'fill-rule="evenodd" '
                f'stroke="black" '
                f'stroke-width="{STROKE_WIDTH_MM}"/>\n'
            )

            f.write("</svg>\n")


# ============================================================
# EXPORT VERTICAL SUPPORTS
# ============================================================
# ============================================================
# EXPORT VERTICAL SUPPORTS
# ============================================================

def export_vertical_supports(
    designer,
    directory
):

    z_samples = np.linspace(
        0,
        designer.h,
        designer.m
    )

    spine_width = SUPPORT_WIDTH_MM

    slot_width = WOOD_THICKNESS_MM

    slot_depth = SLOT_DEPTH_MM

    # margins
    bottom_extension = 50.0  # mm
    top_extension = 10.0     # mm

    for support_idx in range(
        designer.vertical_supports
    ):

        support_svg = os.path.join(
            directory,
            f"support_{support_idx:02d}.svg"
        )

        height = (
            designer.h * CM_TO_MM
            + bottom_extension
            + top_extension
            + 40
        )

        width = (
            spine_width
            + 40
        )

        left = 20

        top = 20

        spine_x0 = left
        spine_x1 = left + spine_width

        # ====================================================
        # BUILD SINGLE CLOCKWISE CONTOUR
        # ====================================================

        pts = []

        # top-left
        pts.append((
            spine_x0,
            top
        ))

        # top-right
        pts.append((
            spine_x1,
            top
        ))

        # ================================================
        # RIGHT SIDE WITH INWARD CUTOUTS
        # ================================================

        current_y = top

        sorted_layers = sorted(z_samples)

        for zi in reversed(sorted_layers):

            y_center = (
                height
                - zi * CM_TO_MM
                - bottom_extension
                - 20
            )

            y0 = (
                y_center
                - slot_width / 2
            )

            y1 = (
                y_center
                + slot_width / 2
            )

            # move downward
            pts.append((
                spine_x1,
                y0
            ))

            # inward cutout
            pts.append((
                spine_x1 - slot_depth,
                y0
            ))

            pts.append((
                spine_x1 - slot_depth,
                y1
            ))

            pts.append((
                spine_x1,
                y1
            ))

        # bottom-right
        pts.append((
            spine_x1,
            height - top
        ))

        # bottom-left
        pts.append((
            spine_x0,
            height - top
        ))

        # close left side upward
        pts.append((
            spine_x0,
            top
        ))

        # ====================================================
        # SVG
        # ====================================================

        with open(support_svg, "w") as f:

            f.write(
                f'<svg xmlns="http://www.w3.org/2000/svg" '
                f'width="{width:.3f}mm" '
                f'height="{height:.3f}mm" '
                f'viewBox="0 0 {width:.3f} {height:.3f}">\n'
            )

            path = ""

            for idx, (x, y) in enumerate(pts):

                if idx == 0:

                    path += (
                        f"M {x:.3f} {y:.3f} "
                    )

                else:

                    path += (
                        f"L {x:.3f} {y:.3f} "
                    )

            path += "Z"

            f.write(
                f'<path d="{path}" '
                f'fill="none" '
                f'stroke="black" '
                f'stroke-width="{STROKE_WIDTH_MM}"/>\n'
            )

            f.write("</svg>\n")