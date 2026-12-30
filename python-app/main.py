"""
main.py
=======

Entry point for the Parametric Lamp Designer.

Run:
    python main.py
"""

import sys

from PyQt5.QtWidgets import QApplication

import pyqtgraph as pg

from gui import LampDesigner


def main():

    app = QApplication(sys.argv)

    pg.setConfigOptions(
        antialias=True
    )

    window = LampDesigner()

    window.show()

    sys.exit(app.exec_())


if __name__ == "__main__":

    main()