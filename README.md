# Parametric Lamp Designer 
A Python-based parametric lamp design tool with interactive spline editing, 3D visualization, and fabrication-oriented SVG export. This project allows the creation of layered lamp structures composed of: 
- horizontal laser-cut layers 
- vertical interlocking support ribs 
- spline-defined freeform geometries 
The application includes: 
- interactive GUI 
- draggable spline control points 
- 3D visualization 
- Excel project save/load 
- SVG export for fabrication 
--- 

# Important Note 
This project is heavily vibecoded. It was developed through iterative human-AI collaboration focused on rapid experimentation, geometry exploration, and fabrication prototyping rather than strict software engineering methodology. 
As a consequence: 
- the code prioritizes flexibility and fast iteration 
- parts of the architecture are intentionally lightweight 
- some geometry generation is procedural and heuristic 
- fabrication exports should always be visually inspected before manufacturing 

The project is intended as: 
- a creative CAD playground 
- a fabrication prototyping tool 
- an experimental parametric design environment rather than a production-grade CAD kernel. 
--- 

# Features 
## Geometry Design 
- Parametric lamp generation 
- Adjustable number of corners 
- Adjustable number of horizontal layers 
- Adjustable inner opening radius 
- Adjustable number of vertical supports 
- Radial symmetry mode 
- Spline-based geometry editing 
## Interactive Editing
- Draggable control points 
- Constrained endpoint editing 
- Automatic spline interpolation 
- Real-time geometry updates 
## Visualization 
- 2D profile editor 
- 3D OpenGL visualization 
- Horizontal spline visualization 
- Vertical spline visualization 
- Optional surface rendering 
## Fabrication Export 
- SVG export of horizontal layers 
- SVG export of vertical support ribs 
- Rectangular interlocking slots 
- Laser-cutting compatible geometry 
- Millimeter-based fabrication output 
## Persistence 
- Excel-based project save/load 
- Parameter storage 
- Control point storage 
--- 
# Installation 
## Requirements 
Python 3.10+ recommended. 
Install dependencies: 
```bash 
pip install pyqt5 pyqtgraph scipy pandas openpyxl numpy 
```
--- 
# Project Structure 
```text 
parametric_lamp/ 
│ 
├── main.py 
├── gui.py 
├── geometry.py 
├── svg_export.py 
├── excel_io.py 
├── draggable.py 
├── README.md 
└── requirements.txt 
``` 
--- 
# Running the Application 
```bash 
python main.py 
``` 
--- 
# GUI Overview 
## Left Panel Contains: 
- global geometry parameters 
- layer count 
- support count 
- symmetry toggle 
- save/load buttons 
- SVG export button 
## 2D Editor The left plot displays: 
- radius vs height 
- spline profiles 
- draggable control points Features: 
- add points 
- remove points 
- drag points interactively 
## 3D Viewer The right plot displays: 
- horizontal spline layers 
- vertical spline ribs 
- optional surface mesh 
--- 
# Units 
## Internal Design Units 
All design geometry inside the GUI uses: 
```text 
centimeters 
``` 
## Fabrication Export Units 
SVG exports use: 
```text 
millimeters 
``` 
--- 
# Fabrication Workflow 
The application exports: 
## Horizontal Layers Files: 
```text 
layer_000.svg layer_001.svg ... 
``` 
Each layer contains: 
- outer contour 
- inner circular opening 
- rectangular support slots 
## Vertical Supports Files: 
```text 
support_00.svg support_01.svg ... 
``` 
Supports contain: 
- vertical spine geometry 
- inward rectangular cutouts 
- interlocking geometry for layers 
--- 
# Current Limitations 
This is still an experimental fabrication tool. 
Known limitations include: 
- no kerf compensation 
- no boolean CAD backend 
- no STL export 
- no automatic nesting 
- no collision detection 
- no self-intersection analysis 
- no topology validation 
- no adaptive sampling 
- support geometry still relatively simple 
- no manufacturing tolerance model 
--- 
# Recommended Future Improvements 
## Geometry 
- proper CAD kernel integration 
- watertight mesh generation 
- robust boolean operations 
- adaptive spline tessellation 
## Fabrication 
- kerf compensation 
- dogbone corners 
- automatic sheet nesting 
- material thickness parameterization 
- tab tolerance controls 
## Export 
- STL export 
- DXF export 
- OBJ export 
- assembly drawings 
## UI 
- undo/redo 
- snapping/grid 
- point insertion on spline 
- multi-selection editing 
- direct 3D editing 
--- 
# Recommended Libraries for Future Work 
Potential future upgrades could involve: 
- shapely 
- trimesh 
- pyvista 
- OpenCascade 
- cadquery 
- svgpathtools 
--- 
# License 
Currently unspecified. Use at your own risk for fabrication workflows. Always inspect generated SVG files before manufacturing. 