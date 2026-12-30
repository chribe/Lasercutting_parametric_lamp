"""
draggable.py
============

Draggable control points for the
Parametric Lamp Designer.
"""

import numpy as np

import pyqtgraph as pg

from PyQt5.QtCore import Qt


class DraggableScatter(pg.GraphItem):

    def __init__(self, parent):

        self.parent_widget = parent

        self.drag_index = None

        self.pos = None

        self.point_data = None

        super().__init__()

    # ========================================================
    # SET DATA
    # ========================================================

    def setData(self, **kwds):

        if 'pos' not in kwds:
            return

        self.pos = np.array(
            kwds['pos']
        )

        self.point_data = kwds.get(
            'data',
            None
        )

        pg.GraphItem.setData(
            self,
            pos=self.pos,
            data=self.point_data,
            size=12,
            symbol='o',
            pxMode=True,
            pen=pg.mkPen(None),
            brush=pg.mkBrush(
                255,
                0,
                0,
                255
            )
        )

    # ========================================================
    # DRAGGING
    # ========================================================

    def mouseDragEvent(self, ev):

        if ev.button() != Qt.LeftButton:

            ev.ignore()

            return

        # ====================================================
        # START DRAG
        # ====================================================

        if ev.isStart():

            pts = self.scatter.pointsAt(
                ev.buttonDownPos()
            )

            if len(pts) == 0:

                ev.ignore()

                return

            self.drag_index = (
                pts[0].data()[0]
            )

            ev.accept()

            return

        # ====================================================
        # END DRAG
        # ====================================================

        if ev.isFinish():

            self.drag_index = None

            ev.accept()

            return

        # ====================================================
        # NO ACTIVE DRAG
        # ====================================================

        if self.drag_index is None:

            ev.ignore()

            return

        # ====================================================
        # MAP MOUSE POSITION
        # ====================================================

        vb = (
            self.parent_widget
            .plot2d
            .plotItem
            .vb
        )

        mouse_point = (
            vb.mapSceneToView(
                ev.scenePos()
            )
        )

        # ====================================================
        # CURRENT POINTS
        # ====================================================

        pts = sorted(
            self.parent_widget.corner_points[
                self.parent_widget.current_corner
            ],
            key=lambda p: p[1]
        )

        # ====================================================
        # RADIUS
        # ====================================================

        r = max(
            self.parent_widget.R + 0.1,
            float(mouse_point.x())
        )

        # ====================================================
        # ENDPOINTS MOVE ONLY HORIZONTALLY
        # ====================================================

        if self.drag_index == 0:

            z = 0

        elif self.drag_index == len(pts) - 1:

            z = self.parent_widget.h

        # ====================================================
        # INTERIOR POINTS
        # ====================================================

        else:

            z = float(mouse_point.y())

            min_gap = 0.5

            lower_z = (
                pts[self.drag_index - 1][1]
                + min_gap
            )

            upper_z = (
                pts[self.drag_index + 1][1]
                - min_gap
            )

            z = max(z, lower_z)

            z = min(z, upper_z)

            z = np.clip(
                z,
                0,
                self.parent_widget.h
            )

        # ====================================================
        # UPDATE POSITION
        # ====================================================

        self.pos[self.drag_index] = [r, z]

        new_pts = []

        for p in self.pos:

            new_pts.append(
                (
                    float(p[0]),
                    float(p[1])
                )
            )

        new_pts = sorted(
            new_pts,
            key=lambda x: x[1]
        )

        self.parent_widget.corner_points[
            self.parent_widget.current_corner
        ] = new_pts

        # ====================================================
        # UPDATE GUI
        # ====================================================

        self.parent_widget.update_all()

        ev.accept()