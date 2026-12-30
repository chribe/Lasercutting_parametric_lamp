import ProfileEditor from './components/ProfileEditor'

import ThreeView from './components/ThreeView'

import { useLampStore } from './state/useLampStore'

import type {
  InteractionMode,
} from './state/useLampStore'

import {
  saveExcel,
  loadExcel,
} from './export/excel'

import {
  exportSvgZip,
} from './export/svg'

function App() {
  const {
    corners,
    currentCorner,
    height,
    innerRadius,
    layers,
    supports,

    symmetry,

    laserWidth,
    laserHeight,

    interactionMode,

    showSurface,
    showRings,
    showVerticals,

    profiles,
  } = useLampStore()

  // ========================================================
  // MODE
  // ========================================================

  const setMode = (
    mode: InteractionMode
  ) => {
    useLampStore
      .getState()
      .setInteractionMode(mode)
  }

  // ========================================================
  // LASER WARNING
  // ========================================================

  const maxPlateRadius =
    Math.max(
      ...profiles.flatMap(
        (profile) =>
          profile.map((p) => p.r)
      )
    )

  const plateDiameter =
    maxPlateRadius * 2

  const exceedsLaser =
    plateDiameter > laserWidth ||
    plateDiameter > laserHeight

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <div
      style={{
        display: 'flex',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#1e1e1e',
        color: 'white',
        fontFamily: 'sans-serif',
      }}
    >
      {/* ================================================= */}
      {/* SIDEBAR */}
      {/* ================================================= */}

      <div
        style={{
          width: '320px',
          padding: '20px',
          background: '#2a2a2a',
          borderRight: '1px solid #444',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          boxSizing: 'border-box',
          overflowY: 'auto',
        }}
      >
        {/* TITLE */}

        <h2
          style={{
            margin: 0,
            marginBottom: '12px',
          }}
        >
          Parametric Lamp
        </h2>

        {/* ============================================= */}
        {/* INTERACTION MODES */}
        {/* ============================================= */}

        <div
          style={{
            display: 'flex',
            gap: '8px',
          }}
        >
          <ModeButton
            active={
              interactionMode ===
              'move'
            }
            onClick={() =>
              setMode('move')
            }
          >
            Move
          </ModeButton>

          <ModeButton
            active={
              interactionMode ===
              'add'
            }
            onClick={() =>
              setMode('add')
            }
          >
            Add
          </ModeButton>

          <ModeButton
            active={
              interactionMode ===
              'delete'
            }
            onClick={() =>
              setMode('delete')
            }
          >
            Delete
          </ModeButton>
        </div>

        {/* ============================================= */}
        {/* GEOMETRY */}
        {/* ============================================= */}

        <label style={labelStyle}>
          <span>Corners</span>

          <input
            type="number"
            min={1}
            max={100}
            value={corners}
            onChange={(e) =>
              useLampStore
                .getState()
                .setCorners(
                  Number(
                    e.target.value
                  )
                )
            }
            style={inputStyle}
          />
        </label>

        {/* CURRENT CORNER */}

        {!symmetry && (
          <label
            style={labelStyle}
          >
            <span>
              Current Corner:{' '}
              {currentCorner}
            </span>

            <input
              type="range"
              min={0}
              max={corners - 1}
              value={currentCorner}
              onChange={(e) =>
                useLampStore
                  .getState()
                  .setCurrentCorner(
                    Number(
                      e.target.value
                    )
                  )
              }
            />
          </label>
        )}

        {/* HEIGHT */}

        <label style={labelStyle}>
          <span>Height</span>

          <input
            type="number"
            value={height}
            onChange={(e) =>
              useLampStore
                .getState()
                .setHeight(
                  Number(
                    e.target.value
                  )
                )
            }
            style={inputStyle}
          />
        </label>

        {/* INNER RADIUS */}

        <label style={labelStyle}>
          <span>
            Inner Radius
          </span>

          <input
            type="number"
            value={innerRadius}
            onChange={(e) =>
              useLampStore
                .getState()
                .setInnerRadius(
                  Number(
                    e.target.value
                  )
                )
            }
            style={inputStyle}
          />
        </label>

        {/* LAYERS */}

        <label style={labelStyle}>
          <span>Layers</span>

          <input
            type="number"
            value={layers}
            onChange={(e) =>
              useLampStore
                .getState()
                .setLayers(
                  Number(
                    e.target.value
                  )
                )
            }
            style={inputStyle}
          />
        </label>

        {/* SUPPORTS */}

        <label style={labelStyle}>
          <span>Supports</span>

          <input
            type="number"
            value={supports}
            onChange={(e) =>
              useLampStore
                .getState()
                .setSupports(
                  Number(
                    e.target.value
                  )
                )
            }
            style={inputStyle}
          />
        </label>

        {/* ROTATIONAL SYMMETRY */}

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <input
            type="checkbox"
            checked={symmetry}
            onChange={(e) =>
              useLampStore
                .getState()
                .setSymmetry(
                  e.target.checked
                )
            }
          />

          Rotational Symmetry
        </label>

        {/* ============================================= */}
        {/* LASER CUTTER */}
        {/* ============================================= */}

        <div
          style={{
            marginTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div
            style={{
              fontSize: '14px',
              opacity: 0.8,
            }}
          >
            Laser Cutter Size (cm)
          </div>

          <label style={labelStyle}>
            <span>Width X</span>

            <input
              type="number"
              value={laserWidth}
              onChange={(e) =>
                useLampStore
                  .getState()
                  .setLaserWidth(
                    Number(
                      e.target.value
                    )
                  )
              }
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            <span>Height Y</span>

            <input
              type="number"
              value={laserHeight}
              onChange={(e) =>
                useLampStore
                  .getState()
                  .setLaserHeight(
                    Number(
                      e.target.value
                    )
                  )
              }
              style={inputStyle}
            />
          </label>
        </div>

        {/* ============================================= */}
        {/* VISUALIZATION */}
        {/* ============================================= */}

        <div
          style={{
            marginTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              fontSize: '14px',
              opacity: 0.8,
              marginBottom: '4px',
            }}
          >
            Visualization
          </div>

          <label
            style={checkboxStyle}
          >
            <input
              type="checkbox"
              checked={
                showSurface
              }
              onChange={(e) =>
                useLampStore
                  .getState()
                  .setShowSurface(
                    e.target.checked
                  )
              }
            />

            Show Surface
          </label>

          <label
            style={checkboxStyle}
          >
            <input
              type="checkbox"
              checked={showRings}
              onChange={(e) =>
                useLampStore
                  .getState()
                  .setShowRings(
                    e.target.checked
                  )
              }
            />

            Show Rings
          </label>

          <label
            style={checkboxStyle}
          >
            <input
              type="checkbox"
              checked={
                showVerticals
              }
              onChange={(e) =>
                useLampStore
                  .getState()
                  .setShowVerticals(
                    e.target.checked
                  )
              }
            />

            Show Verticals
          </label>
        </div>

        {/* ============================================= */}
        {/* EXPORT */}
        {/* ============================================= */}

        <div
          style={{
            display: 'flex',
            gap: '8px',
            marginTop: '12px',
          }}
        >
          <button
            onClick={() =>
              saveExcel()
            }
            style={buttonStyle}
          >
            Save Excel
          </button>

          <button
            onClick={() =>
              loadExcel()
            }
            style={buttonStyle}
          >
            Load Excel
          </button>
        </div>

        <button
          onClick={() =>
            exportSvgZip()
          }
          style={buttonStyle}
        >
          Export SVG ZIP
        </button>

        {/* ============================================= */}
        {/* LASER WARNING */}
        {/* ============================================= */}

        {exceedsLaser && (
          <div
            style={{
              padding: '12px',
              background: '#992222',
              borderRadius: '8px',
              color: 'white',
              fontWeight: 'bold',
              fontSize: '14px',
            }}
          >
            Warning:
            Layer size exceeds
            laser cutter dimensions.
          </div>
        )}

        {/* SPACER */}

        <div style={{ flex: 1 }} />

        {/* FOOTER */}

        <div
          style={{
            fontSize: '12px',
            opacity: 0.6,
          }}
        >
          Vibecoded parametric
          fabrication tool
        </div>
      </div>

      {/* ================================================= */}
      {/* MAIN AREA */}
      {/* ================================================= */}

      <div
        style={{
          flex: 1,
          display: 'flex',
        }}
      >
        {/* 2D */}

        <div
          style={{
            flex: 1,
            borderRight:
              '1px solid #444',
            display: 'flex',
            justifyContent:
              'center',
            alignItems: 'center',
            background: '#202020',
          }}
        >
          <ProfileEditor />
        </div>

        {/* 3D */}

        <div
          style={{
            flex: 1,
            background: '#181818',
          }}
        >
          <ThreeView />
        </div>
      </div>
    </div>
  )
}

// ==========================================================
// MODE BUTTON
// ==========================================================

type ModeButtonProps = {
  children: React.ReactNode

  active?: boolean

  onClick?: () => void
}

function ModeButton({
  children,
  active,
  onClick,
}: ModeButtonProps) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: '10px',
        background: active
          ? '#4da6ff'
          : '#333',
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

// ==========================================================
// STYLES
// ==========================================================

const labelStyle: React.CSSProperties =
  {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  }

const checkboxStyle: React.CSSProperties =
  {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  }

const inputStyle: React.CSSProperties =
  {
    width: '100%',
    padding: '8px',
    background: '#1a1a1a',
    color: 'white',
    border: '1px solid #555',
    borderRadius: '4px',
    boxSizing: 'border-box',
  }

const buttonStyle: React.CSSProperties =
  {
    flex: 1,
    padding: '10px',
    background: '#333',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  }

export default App