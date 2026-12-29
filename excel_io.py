"""
excel_io.py
===========

Excel save/load utilities for the
Parametric Lamp Designer.
"""

import pandas as pd

from PyQt5.QtWidgets import (
    QFileDialog,
    QMessageBox,
)


# ============================================================
# SAVE PROJECT
# ============================================================

def save_project_excel(designer):

    if designer.loaded_file is None:

        filename, _ = QFileDialog.getSaveFileName(
            designer,
            "Save Excel Project",
            "",
            "Excel Files (*.xlsx)"
        )

        if not filename:
            return

        designer.loaded_file = filename

    try:

        # ====================================================
        # PARAMETERS
        # ====================================================

        params = {
            "N": [designer.N],
            "h": [designer.h],
            "R": [designer.R],
            "m": [designer.m],
            "vertical_supports": [
                designer.vertical_supports
            ],
            "radial_symmetry": [
                designer.radial_symmetry
            ]
        }

        df_params = pd.DataFrame(params)

        # ====================================================
        # POINTS
        # ====================================================

        rows = []

        for edge, pts in (
            designer.corner_points.items()
        ):

            for p in pts:

                rows.append([
                    edge,
                    p[0],
                    p[1]
                ])

        df_points = pd.DataFrame(
            rows,
            columns=[
                "edge",
                "r",
                "z"
            ]
        )

        # ====================================================
        # WRITE EXCEL
        # ====================================================

        with pd.ExcelWriter(
            designer.loaded_file
        ) as writer:

            df_params.to_excel(
                writer,
                sheet_name="parameters",
                index=False
            )

            df_points.to_excel(
                writer,
                sheet_name="points",
                index=False
            )

        designer.file_label.setText(
            designer.loaded_file
        )

        QMessageBox.information(
            designer,
            "Save Complete",
            "Project saved successfully."
        )

    except Exception as e:

        QMessageBox.critical(
            designer,
            "Save Error",
            str(e)
        )


# ============================================================
# LOAD PROJECT
# ============================================================

def load_project_excel(designer):

    filename, _ = QFileDialog.getOpenFileName(
        designer,
        "Load Excel Project",
        "",
        "Excel Files (*.xlsx)"
    )

    if not filename:
        return

    try:

        # ====================================================
        # READ SHEETS
        # ====================================================

        df_params = pd.read_excel(
            filename,
            sheet_name="parameters"
        )

        df_points = pd.read_excel(
            filename,
            sheet_name="points"
        )

        # ====================================================
        # PARAMETERS
        # ====================================================

        designer.N = int(
            df_params["N"][0]
        )

        designer.h = float(
            df_params["h"][0]
        )

        designer.R = float(
            df_params["R"][0]
        )

        designer.m = int(
            df_params["m"][0]
        )

        # optional backward compatibility
        if (
            "vertical_supports"
            in df_params.columns
        ):

            designer.vertical_supports = int(
                df_params[
                    "vertical_supports"
                ][0]
            )

        else:

            designer.vertical_supports = 3

        if (
            "radial_symmetry"
            in df_params.columns
        ):

            designer.radial_symmetry = bool(
                df_params[
                    "radial_symmetry"
                ][0]
            )

        else:

            designer.radial_symmetry = False

        # ====================================================
        # UPDATE UI
        # ====================================================

        designer.n_spin.setValue(
            designer.N
        )

        designer.h_spin.setValue(
            designer.h
        )

        designer.r_spin.setValue(
            designer.R
        )

        designer.m_spin.setValue(
            designer.m
        )

        designer.support_spin.setValue(
            designer.vertical_supports
        )

        designer.symmetry_cb.setChecked(
            designer.radial_symmetry
        )

        # ====================================================
        # LOAD POINTS
        # ====================================================

        designer.corner_points = {}

        for _, row in (
            df_points.iterrows()
        ):

            edge = int(row["edge"])

            if (
                edge
                not in designer.corner_points
            ):

                designer.corner_points[
                    edge
                ] = []

            designer.corner_points[
                edge
            ].append(
                (
                    float(row["r"]),
                    float(row["z"])
                )
            )

        # ensure sorted
        for edge in (
            designer.corner_points.keys()
        ):

            designer.corner_points[
                edge
            ] = sorted(
                designer.corner_points[
                    edge
                ],
                key=lambda p: p[1]
            )

        # ====================================================
        # SLIDER SETTINGS
        # ====================================================

        designer.corner_slider.setMaximum(
            max(0, designer.N - 1)
        )

        designer.current_corner = 0

        designer.corner_slider.setValue(0)

        if designer.radial_symmetry:

            designer.corner_slider.setEnabled(
                False
            )

        else:

            designer.corner_slider.setEnabled(
                True
            )

        # ====================================================
        # FILE LABEL
        # ====================================================

        designer.loaded_file = filename

        designer.file_label.setText(
            filename
        )

        QMessageBox.information(
            designer,
            "Load Complete",
            "Project loaded successfully."
        )

    except Exception as e:

        QMessageBox.critical(
            designer,
            "Load Error",
            str(e)
        )