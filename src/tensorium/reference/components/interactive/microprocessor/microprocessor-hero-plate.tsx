import * as React from 'react'

/**
 * MicroprocessorHeroPlate
 *
 * An authentic, precision logic analyzer bus timing diagram for the Intel 8085 CPU.
 * Visualizes the 4-state Opcode Fetch (M1) machine cycle (T1 - T4):
 * - CLK (System Clock square wave)
 * - ALE (Address Latch Enable strobe)
 * - AD7-AD0 (Multiplexed Address/Data bus diamond)
 * - RD# (Active-low read strobe)
 *
 * Clean, subtle, architectural, and immediately conveys microprocessor hardware.
 */
export function MicroprocessorHeroPlate() {
  return (
    <div 
      className="relative w-full h-full min-h-[175px] flex items-center justify-center p-2 rounded-lg border border-white/[0.07] bg-white/[0.015] select-none overflow-hidden" 
      aria-hidden="true"
    >
      {/* Subtle oscilloscope/logic analyzer graticule */}
      <div 
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.07) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.07) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px',
        }}
      />

      <svg 
        className="relative z-10 w-full max-w-[390px] h-auto overflow-visible" 
        viewBox="0 0 380 162" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* T-State Column Delimiters */}
        <g stroke="rgba(255, 255, 255, 0.09)" strokeWidth="1" strokeDasharray="3 3">
          <line x1="56" y1="20" x2="56" y2="142" />
          <line x1="134" y1="20" x2="134" y2="142" />
          <line x1="212" y1="20" x2="212" y2="142" />
          <line x1="290" y1="20" x2="290" y2="142" />
          <line x1="368" y1="20" x2="368" y2="142" />
        </g>

        {/* Top Header Labels */}
        <g className="font-mono text-[9px] fill-zinc-500 font-medium">
          <text x="12" y="14" fill="#52525b" fontSize="8.5" letterSpacing="0.06em">SIGNAL</text>
          <text x="95" y="14" fill="#a1a1aa" fontSize="10.5" fontWeight="600" textAnchor="middle">T₁</text>
          <text x="173" y="14" fill="#a1a1aa" fontSize="10.5" fontWeight="600" textAnchor="middle">T₂</text>
          <text x="251" y="14" fill="#a1a1aa" fontSize="10.5" fontWeight="600" textAnchor="middle">T₃</text>
          <text x="329" y="14" fill="#a1a1aa" fontSize="10.5" fontWeight="600" textAnchor="middle">T₄</text>
          <text x="368" y="14" fill="#71717a" fontSize="8.5" textAnchor="end" letterSpacing="0.04em">M1 · FETCH</text>
        </g>

        {/* ================= CHANNEL 1: CLK ================= */}
        <g>
          <text x="46" y="38" fill="#71717a" fontSize="9.5" fontFamily="monospace" textAnchor="end" fontWeight="500">
            CLK
          </text>
          {/* Continuous square clock pulses */}
          <path 
            d="M 56 42 H 57 V 26 H 95 V 42 H 134 V 26 H 173 V 42 H 212 V 26 H 251 V 42 H 290 V 26 H 329 V 42 H 368" 
            stroke="#d4d4d8" 
            strokeWidth="1.25" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
        </g>

        {/* ================= CHANNEL 2: ALE ================= */}
        <g>
          <text x="46" y="69" fill="#f59e0b" fontSize="9.5" fontFamily="monospace" textAnchor="end" fontWeight="600">
            ALE
          </text>
          {/* ALE Pulse: high during first half of T1, then drops to low */}
          <path 
            d="M 56 73 H 58 V 57 H 102 V 73 H 368" 
            stroke="#f59e0b" 
            strokeWidth="1.35" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
          <text x="108" y="66" fill="#a1a1aa" fontSize="7.5" fontFamily="monospace">
            Latch A0–A7
          </text>
        </g>

        {/* ================= CHANNEL 3: AD7-AD0 ================= */}
        <g>
          <text x="46" y="100" fill="#38bdf8" fontSize="9.5" fontFamily="monospace" textAnchor="end" fontWeight="600">
            AD7–0
          </text>

          {/* Phase 1: Address Bus Diamond in T1 */}
          <polygon 
            points="56,96 63,88 122,88 129,96 122,104 63,104" 
            fill="rgba(56, 189, 248, 0.08)" 
            stroke="#38bdf8" 
            strokeWidth="1.2" 
          />
          <text x="92" y="99" fill="#e0f2fe" fontSize="8.5" fontFamily="monospace" fontWeight="600" textAnchor="middle">
            ADDR [2050H]
          </text>

          {/* Bus float transition line */}
          <line x1="129" y1="96" x2="141" y2="96" stroke="#52525b" strokeWidth="1" strokeDasharray="2 2" />

          {/* Phase 2: Data Bus Diamond in T2 - T3 */}
          <polygon 
            points="141,96 148,88 273,88 280,96 273,104 148,104" 
            fill="rgba(56, 189, 248, 0.12)" 
            stroke="#38bdf8" 
            strokeWidth="1.2" 
          />
          <text x="211" y="99" fill="#38bdf8" fontSize="8.5" fontFamily="monospace" fontWeight="600" textAnchor="middle">
            OPCODE DATA [3EH]
          </text>

          {/* Phase 3: Idle Bus in T4 */}
          <line x1="280" y1="96" x2="368" y2="96" stroke="#52525b" strokeWidth="1" strokeDasharray="2 2" />
        </g>

        {/* ================= CHANNEL 4: RD# ================= */}
        <g>
          <text x="46" y="131" fill="#71717a" fontSize="9.5" fontFamily="monospace" textAnchor="end" fontWeight="500">
            RD#
          </text>
          {/* Active Low Read Strobe (falls in T2, rises at start of T4) */}
          <path 
            d="M 56 120 H 141 V 136 H 277 V 120 H 368" 
            stroke="#d4d4d8" 
            strokeWidth="1.25" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
          <text x="209" y="146" fill="#71717a" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
            Memory Read Active (Low)
          </text>
        </g>

        {/* ================= BOTTOM METRICS FOOTER ================= */}
        <g className="font-mono text-[8px] fill-zinc-500">
          <text x="12" y="157" fill="#52525b">
            T-STATE: 325.5 ns · M1 CYCLE: 1.302 µs
          </text>
          <text x="368" y="157" fill="#71717a" textAnchor="end">
            8085AH-2 · 3.072 MHz
          </text>
        </g>
      </svg>
    </div>
  )
}
