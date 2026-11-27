import * as React from 'react'

/**
 * ComputerGraphicsHeroPlate
 *
 * Precision split viewport graphic showing the fundamental dualism of Computer Graphics:
 * continuous mathematical geometry (vector curve/line) mapped onto a discrete integer
 * raster pixel grid (scanline rasterization + Bresenham/Midpoint sampling).
 */
export function ComputerGraphicsHeroPlate() {
  // Precomputed Bresenham pixels from (2, 1) to (13, 8) on a 16x10 pixel lattice
  const linePixels: Array<[number, number]> = [
    [2, 8],
    [3, 7],
    [4, 7],
    [5, 6],
    [6, 5],
    [7, 5],
    [8, 4],
    [9, 4],
    [10, 3],
    [11, 2],
    [12, 2],
    [13, 1],
  ]

  // Circle octant sample pixels centered at (11, 6) with r=3 (clipped cleanly)
  const circlePixels: Array<[number, number]> = [
    [11, 3],
    [12, 3],
    [13, 4],
    [14, 5],
    [14, 6],
    [14, 7],
    [13, 8],
  ]

  const cellW = 20
  const cellH = 14
  const startX = 32
  const startY = 14

  return (
    <div
      className="relative w-full h-full min-h-[175px] flex items-center justify-center p-2 rounded-lg border border-white/[0.08] bg-white/[0.02] select-none overflow-hidden"
      aria-hidden="true"
    >
      <svg
        className="relative z-10 w-full max-w-[390px] h-auto overflow-visible"
        viewBox="0 0 380 168"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Top Metadata */}
        <g className="font-mono">
          <text x="14" y="10" fill="#71717a" fontSize="8" letterSpacing="0.06em">
            RASTER LATTICE · 16×10
          </text>
          <text x="366" y="10" fill="#a1a1aa" fontSize="8" textAnchor="end" letterSpacing="0.04em">
            P(x, y) → FRAME BUFFER
          </text>
        </g>

        {/* Pixel Grid */}
        <g stroke="rgba(255,255,255,0.07)" strokeWidth="0.8">
          {Array.from({ length: 17 }).map((_, i) => (
            <line
              key={`v-${i}`}
              x1={startX + i * cellW}
              y1={startY}
              x2={startX + i * cellW}
              y2={startY + 10 * cellH}
            />
          ))}
          {Array.from({ length: 11 }).map((_, j) => (
            <line
              key={`h-${j}`}
              x1={startX}
              y1={startY + j * cellH}
              x2={startX + 16 * cellW}
              y2={startY + j * cellH}
            />
          ))}
        </g>

        {/* Active Scanline Sweep Highlight */}
        <rect
          x={startX}
          y={startY + 4 * cellH}
          width={16 * cellW}
          height={cellH}
          fill="rgba(56, 189, 248, 0.06)"
        />
        <text
          x={startX - 5}
          y={startY + 4 * cellH + 10}
          fill="#38bdf8"
          fontSize="7.5"
          fontFamily="monospace"
          textAnchor="end"
        >
          y=4
        </text>

        {/* Rasterized Circle Arc Cells */}
        {circlePixels.map(([gx, gy], idx) => (
          <rect
            key={`c-${idx}`}
            x={startX + gx * cellW + 1}
            y={startY + gy * cellH + 1}
            width={cellW - 2}
            height={cellH - 2}
            rx="2"
            fill="rgba(245, 158, 11, 0.16)"
            stroke="#f59e0b"
            strokeWidth="1"
          />
        ))}

        {/* Rasterized Bresenham Line Cells */}
        {linePixels.map(([gx, gy], idx) => (
          <rect
            key={`l-${idx}`}
            x={startX + gx * cellW + 1}
            y={startY + gy * cellH + 1}
            width={cellW - 2}
            height={cellH - 2}
            rx="2"
            fill="rgba(56, 189, 248, 0.22)"
            stroke="#38bdf8"
            strokeWidth="1"
          />
        ))}

        {/* Continuous Ideal Vector Line Overlay */}
        <line
          x1={startX + 2.5 * cellW}
          y1={startY + 8.5 * cellH}
          x2={startX + 13.5 * cellW}
          y2={startY + 1.5 * cellH}
          stroke="#f4f4f5"
          strokeWidth="1.4"
          strokeDasharray="4 2"
        />

        {/* Endpoints */}
        <circle
          cx={startX + 2.5 * cellW}
          cy={startY + 8.5 * cellH}
          r="3.2"
          fill="#f4f4f5"
        />
        <circle
          cx={startX + 13.5 * cellW}
          cy={startY + 1.5 * cellH}
          r="3.2"
          fill="#f4f4f5"
        />

        {/* Continuous Ideal Circle Arc */}
        <circle
          cx={startX + 11.5 * cellW}
          cy={startY + 6.5 * cellH}
          r={3 * cellW}
          stroke="rgba(245, 158, 11, 0.55)"
          strokeWidth="1"
          strokeDasharray="3 3"
          clipPath="inset(0px)"
        />

        {/* Bottom Legend */}
        <g className="font-mono" fontSize="8">
          <text x="14" y="164" fill="#71717a">
            INT ARITHMETIC · p₀ = 2Δy − Δx
          </text>
          <text x="366" y="164" fill="#a1a1aa" textAnchor="end">
            SCANLINE · VECTOR → PIXEL
          </text>
        </g>
      </svg>
    </div>
  )
}
