"""
gui.py
======

Main GUI for the Parametric Lamp Designer.
"""

import numpy as np

from PyQt5.QtWidgets import (
    QMainWindow,
    QWidget,
    QFileDialog,
    QLabel,
    QPushButton,
    QSpinBox,
    QDoubleSpinBox,
    QListWidget,
    QMessageBox,
    QCheckBox,
    QSlider,
    QHBoxLayout,
    QVBoxLayout,
    QGridLayout,
)

from PyQt5.QtCore import Qt

import pyqtgraph as pg
import pyqtgraph.opengl as gl

from draggable import DraggableScatter

from geometry import (
    create_vertical_interpolator,
    get_radius_at,
    build_rings,
)

from svg_export import export_svg_layers

from excel_io import (
    save_project_excel,
    load_project_excel,
)


class LampDesigner(QMainWindow):

    def __init__(self):

        super().__init__()

        self.setWindowTitle(
            "Parametric Lamp Designer"
        )

        self.resize(1800, 1000)

        # ====================================================
        # PARAMETERS
        # ====================================================

        self.N = 4
        self.h = 150.0
        self.R = 3.0
        self.m = 20

        self.vertical_supports = 3

        self.radial_symmetry = False

        self.current_corner = 0

        self.loaded_file = None

        self.corner_points = {}

        self.initialize_corners()

        self.build_ui()

        self.update_all()

    # ========================================================
    # INITIALIZATION
    # ========================================================

    def initialize_corners(self):

        self.corner_points = {}

        count = (
            1 if self.radial_symmetry
            else self.N
        )

        for i in range(count):

            self.corner_points[i] = [
                (10, 0),
                (15, self.h * 0.5),
                (12, self.h)
            ]

    # ========================================================
    # UI
    # ========================================================

    def build_ui(self):

        central = QWidget()

        self.setCentralWidget(central)

        root_layout = QVBoxLayout()

        central.setLayout(root_layout)

        # ====================================================
        # WARNING BANNER
        # ====================================================

        self.warning_banner = QLabel("")

        self.warning_banner.setStyleSheet("""
            background-color: rgb(180,30,30);
            color: white;
            font-size: 16px;
            font-weight: bold;
            padding: 8px;
        """)

        self.warning_banner.hide()

        root_layout.addWidget(
            self.warning_banner
        )

        # ====================================================
        # MAIN LAYOUT
        # ====================================================

        main_layout = QHBoxLayout()

        root_layout.addLayout(main_layout)

        # ====================================================
        # CONTROLS
        # ====================================================

        controls = QWidget()

        controls_layout = QGridLayout()

        controls.setLayout(controls_layout)

        row = 0

        # symmetry
        self.symmetry_cb = QCheckBox(
            "Radial Symmetry"
        )

        self.symmetry_cb.stateChanged.connect(
            self.change_symmetry
        )

        controls_layout.addWidget(
            self.symmetry_cb,
            row,
            0,
            1,
            2
        )

        row += 1

        # corners
        controls_layout.addWidget(
            QLabel("Corners N"),
            row,
            0
        )

        self.n_spin = QSpinBox()

        self.n_spin.setRange(3, 100)

        self.n_spin.setValue(self.N)

        self.n_spin.valueChanged.connect(
            self.change_N
        )

        controls_layout.addWidget(
            self.n_spin,
            row,
            1
        )

        row += 1

        # height
        controls_layout.addWidget(
            QLabel("Height h"),
            row,
            0
        )

        self.h_spin = QDoubleSpinBox()

        self.h_spin.setRange(1, 10000)

        self.h_spin.setValue(self.h)

        self.h_spin.valueChanged.connect(
            self.change_h
        )

        controls_layout.addWidget(
            self.h_spin,
            row,
            1
        )

        row += 1

        # radius
        controls_layout.addWidget(
            QLabel("Inner Radius R"),
            row,
            0
        )

        self.r_spin = QDoubleSpinBox()

        self.r_spin.setRange(0.1, 10000)

        self.r_spin.setValue(self.R)

        self.r_spin.valueChanged.connect(
            self.change_R
        )

        controls_layout.addWidget(
            self.r_spin,
            row,
            1
        )

        row += 1

        # layers
        controls_layout.addWidget(
            QLabel("Layers m"),
            row,
            0
        )

        self.m_spin = QSpinBox()

        self.m_spin.setRange(2, 500)

        self.m_spin.setValue(self.m)

        self.m_spin.valueChanged.connect(
            self.change_m
        )

        controls_layout.addWidget(
            self.m_spin,
            row,
            1
        )

        row += 1

        # supports
        controls_layout.addWidget(
            QLabel("Vertical Supports"),
            row,
            0
        )

        self.support_spin = QSpinBox()

        self.support_spin.setRange(1, 64)

        self.support_spin.setValue(
            self.vertical_supports
        )

        self.support_spin.valueChanged.connect(
            self.change_supports
        )

        controls_layout.addWidget(
            self.support_spin,
            row,
            1
        )

        row += 1

        # file label
        self.file_label = QLabel(
            "No file loaded"
        )

        controls_layout.addWidget(
            self.file_label,
            row,
            0,
            1,
            2
        )

        row += 1

        # load/save
        self.load_btn = QPushButton(
            "Load"
        )

        self.load_btn.clicked.connect(
            self.load_excel
        )

        controls_layout.addWidget(
            self.load_btn,
            row,
            0
        )

        self.save_btn = QPushButton(
            "Save"
        )

        self.save_btn.clicked.connect(
            self.save_excel
        )

        controls_layout.addWidget(
            self.save_btn,
            row,
            1
        )

        row += 1

        # export
        self.export_btn = QPushButton(
            "Export SVG"
        )

        self.export_btn.clicked.connect(
            self.export_svgs
        )

        controls_layout.addWidget(
            self.export_btn,
            row,
            0,
            1,
            2
        )

        row += 1

        # corner slider
        controls_layout.addWidget(
            QLabel("Corner"),
            row,
            0
        )

        self.corner_slider = QSlider(
            Qt.Horizontal
        )

        self.corner_slider.setMinimum(0)

        self.corner_slider.setMaximum(
            self.N - 1
        )

        self.corner_slider.valueChanged.connect(
            self.change_corner
        )

        controls_layout.addWidget(
            self.corner_slider,
            row,
            1
        )

        row += 1

        # add/remove
        self.add_btn = QPushButton(
            "Add Point"
        )

        self.add_btn.clicked.connect(
            self.add_point_mode
        )

        controls_layout.addWidget(
            self.add_btn,
            row,
            0
        )

        self.remove_btn = QPushButton(
            "Remove Point"
        )

        self.remove_btn.clicked.connect(
            self.remove_selected_point
        )

        controls_layout.addWidget(
            self.remove_btn,
            row,
            1
        )

        row += 1

        # point list
        self.point_list = QListWidget()

        controls_layout.addWidget(
            self.point_list,
            row,
            0,
            5,
            2
        )

        row += 5

        # display options
        self.show_vertical_cb = QCheckBox(
            "Show vertical splines"
        )

        self.show_vertical_cb.setChecked(True)

        self.show_vertical_cb.stateChanged.connect(
            self.update_3d
        )

        controls_layout.addWidget(
            self.show_vertical_cb,
            row,
            0,
            1,
            2
        )

        row += 1

        self.show_horizontal_cb = QCheckBox(
            "Show horizontal splines"
        )

        self.show_horizontal_cb.setChecked(True)

        self.show_horizontal_cb.stateChanged.connect(
            self.update_3d
        )

        controls_layout.addWidget(
            self.show_horizontal_cb,
            row,
            0,
            1,
            2
        )

        row += 1

        self.show_surface_cb = QCheckBox(
            "Show surface"
        )

        self.show_surface_cb.setChecked(False)

        self.show_surface_cb.stateChanged.connect(
            self.update_3d
        )

        controls_layout.addWidget(
            self.show_surface_cb,
            row,
            0,
            1,
            2
        )

        main_layout.addWidget(
            controls,
            1
        )

        # ====================================================
        # PLOTS
        # ====================================================

        plots_layout = QHBoxLayout()

        # 2D
        self.plot2d = pg.PlotWidget()

        self.plot2d.setLabel(
            'left',
            'Height z [cm]'
        )

        self.plot2d.setLabel(
            'bottom',
            'Radius r [cm]'
        )

        self.plot2d.showGrid(
            x=True,
            y=True
        )

        self.plot2d.scene().sigMouseClicked.connect(
            self.mouse_clicked
        )

        plots_layout.addWidget(
            self.plot2d,
            1
        )

        # 3D
        self.view3d = gl.GLViewWidget()

        self.view3d.setCameraPosition(
            distance=300
        )

        plots_layout.addWidget(
            self.view3d,
            1
        )

        main_layout.addLayout(
            plots_layout,
            4
        )

    # ========================================================
    # PARAMETER CHANGES
    # ========================================================

    def change_supports(self, value):

        self.vertical_supports = value

        self.update_all()

    def change_symmetry(self):

        self.radial_symmetry = (
            self.symmetry_cb.isChecked()
        )

        if self.radial_symmetry:

            self.corner_slider.setEnabled(False)

        else:

            self.corner_slider.setEnabled(True)

        self.initialize_corners()

        self.update_all()

    def change_N(self, value):

        self.N = value

        self.initialize_corners()

        self.corner_slider.setMaximum(
            self.N - 1
        )

        self.update_all()

    def change_h(self, value):

        self.h = value

        self.update_all()

    def change_R(self, value):

        self.R = value

        self.update_all()

    def change_m(self, value):

        self.m = value

        self.update_all()

    def change_corner(self, value):

        self.current_corner = value

        self.update_2d()

    # ========================================================
    # POINTS
    # ========================================================

    def add_point_mode(self):

        QMessageBox.information(
            self,
            "Add Point",
            "Click inside the plot."
        )

    def mouse_clicked(self, event):

        pos = event.scenePos()

        if self.plot2d.sceneBoundingRect().contains(pos):

            mouse_point = (
                self.plot2d.plotItem.vb.mapSceneToView(
                    pos
                )
            )

            r = mouse_point.x()
            z = mouse_point.y()

            if r <= self.R:
                return

            if z <= 0 or z >= self.h:
                return

            self.corner_points[
                self.current_corner
            ].append((r, z))

            self.corner_points[
                self.current_corner
            ] = sorted(
                self.corner_points[
                    self.current_corner
                ],
                key=lambda p: p[1]
            )

            self.update_all()

    def remove_selected_point(self):

        row = self.point_list.currentRow()

        if row < 0:
            return

        pts = self.corner_points[
            self.current_corner
        ]

        if row == 0 or row == len(pts) - 1:
            return

        pts.pop(row)

        self.update_all()

    # ========================================================
    # WARNING
    # ========================================================

    def update_warning_banner(self):

        max_radius = 0

        z_values = np.linspace(
            0,
            self.h,
            self.m
        )

        for zi in z_values:

            for i in range(self.N):

                r = get_radius_at(
                    self,
                    i,
                    zi
                )

                max_radius = max(
                    max_radius,
                    r
                )

        diameter = 2 * max_radius

        if diameter > 30:

            self.warning_banner.setText(
                f"WARNING: Maximum width "
                f"{diameter:.1f} cm (>30 cm)"
            )

            self.warning_banner.show()

        else:

            self.warning_banner.hide()

    # ========================================================
    # UPDATE
    # ========================================================

    def update_all(self):

        self.update_warning_banner()

        self.update_2d()

        self.update_3d()

    # ========================================================
    # 2D
    # ========================================================

    def update_2d(self):

        self.plot2d.clear()

        pts = sorted(
            self.corner_points[
                self.current_corner
            ],
            key=lambda p: p[1]
        )

        r = np.array([p[0] for p in pts])

        z = np.array([p[1] for p in pts])

        self.point_list.clear()

        for p in pts:

            self.point_list.addItem(
                f"r={p[0]:.2f}, z={p[1]:.2f}"
            )

        interpolator = (
            create_vertical_interpolator(
                self,
                self.current_corner
            )
        )

        zz = np.linspace(
            0,
            self.h,
            500
        )

        rr = interpolator(zz)

        rr = np.maximum(
            rr,
            self.R + 0.1
        )

        self.plot2d.plot(
            rr,
            zz,
            pen=pg.mkPen(
                'b',
                width=3
            )
        )

        # inner radius
        self.plot2d.plot(
            [self.R, self.R],
            [0, self.h],
            pen=pg.mkPen(
                color=(150, 150, 150),
                width=2,
                style=Qt.DashLine
            )
        )

        pos = np.vstack([r, z]).T

        self.scatter = DraggableScatter(
            self
        )

        self.scatter.setData(
            pos=pos,
            data=np.array(
                [(i,) for i in range(len(pos))],
                dtype=[('index', int)]
            )
        )

        self.plot2d.addItem(
            self.scatter
        )

        self.plot2d.setXRange(0, 25)

        self.plot2d.setYRange(
            0,
            self.h
        )

    # ========================================================
    # 3D
    # ========================================================

    def update_3d(self):

        self.view3d.clear()

        grid = gl.GLGridItem()

        grid.scale(10, 10, 1)

        self.view3d.addItem(grid)

        rings = build_rings(self)

        # horizontal rings
        if self.show_horizontal_cb.isChecked():

            for ring in rings:

                item = gl.GLLinePlotItem(
                    pos=ring,
                    color=(0, 1, 0, 1),
                    width=2,
                    antialias=True
                )

                self.view3d.addItem(item)

        # vertical splines
        if self.show_vertical_cb.isChecked():

            theta = np.linspace(
                0,
                2 * np.pi,
                self.N,
                endpoint=False
            )

            for i in range(self.N):

                line = []

                for zi in np.linspace(
                    0,
                    self.h,
                    250
                ):

                    rr = get_radius_at(
                        self,
                        i,
                        zi
                    )

                    x = rr * np.cos(theta[i])
                    y = rr * np.sin(theta[i])

                    line.append([x, y, zi])

                line = np.array(line)

                item = gl.GLLinePlotItem(
                    pos=line,
                    color=(1, 0, 0, 1),
                    width=3,
                    antialias=True
                )

                self.view3d.addItem(item)

        # surface
        if self.show_surface_cb.isChecked():

            vertices = []
            faces = []

            n_ring = len(rings[0])

            for ring in rings:

                for p in ring:
                    vertices.append(p)

            vertices = np.array(vertices)

            for i in range(len(rings) - 1):

                for j in range(n_ring - 1):

                    a = i * n_ring + j
                    b = a + 1
                    c = a + n_ring
                    d = c + 1

                    faces.append([a, b, c])
                    faces.append([b, d, c])

            faces = np.array(faces)

            mesh = gl.GLMeshItem(
                vertexes=vertices,
                faces=faces,
                smooth=True,
                drawEdges=False,
                shader='shaded',
                color=(0.7, 0.7, 1.0, 0.65)
            )

            self.view3d.addItem(mesh)

    # ========================================================
    # EXPORT
    # ========================================================

    def export_svgs(self):

        export_svg_layers(self)

    # ========================================================
    # SAVE / LOAD
    # ========================================================

    def save_excel(self):

        save_project_excel(self)

    def load_excel(self):

        load_project_excel(self)

        self.update_all()