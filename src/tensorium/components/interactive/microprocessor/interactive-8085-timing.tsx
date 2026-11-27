import * as React from 'react'
import { Button } from '../../ui/button'
import { cn } from '../../../lib/utils'

type MachineCycle = 'opcode-fetch' | 'memory-read' | 'memory-write' | 'io-read' | 'io-write'

interface CycleDef {
  id: MachineCycle
  title: string
  tStates: number
  iom: 0 | 1
  s1: 0 | 1
  s0: 0 | 1
  isRead: boolean
  description: string
  tStateDetails: { [key: number]: string }
}

const CYCLES: Record<MachineCycle, CycleDef> = {
  'opcode-fetch': {
    id: 'opcode-fetch',
    title: 'Opcode Fetch Cycle (4 T-States)',
    tStates: 4,
    iom: 0,
    s1: 1,
    s0: 1,
    isRead: true,
    description: 'The fundamental machine cycle that reads the instruction byte (opcode) from memory and decodes it inside the MPU.',
    tStateDetails: {
      1: 'T1: MPU sends out PC high byte on A15-A8 and PC low byte on AD7-AD0. ALE goes HIGH to latch AD7-AD0 into external 74LS373. IO/M\'=0, S1=1, S0=1.',
      2: 'T2: ALE goes LOW. AD7-AD0 enters High-Z (floating) state to allow memory device to drive it. RD\' drops LOW to enable memory output.',
      3: 'T3: Memory places the opcode byte onto AD7-AD0. MPU reads the opcode into the internal Instruction Register. RD\' goes back HIGH.',
      4: 'T4: The opcode is decoded by the internal Instruction Decoder. No external bus activity occurs on the system bus during this T-state.',
    },
  },
  'memory-read': {
    id: 'memory-read',
    title: 'Memory Read Cycle (3 T-States)',
    tStates: 3,
    iom: 0,
    s1: 1,
    s0: 0,
    isRead: true,
    description: 'Reads operand data or second/third instruction bytes from memory location addressed by register pair (e.g. HL, BC) or PC.',
    tStateDetails: {
      1: 'T1: 16-bit address placed on bus (A15-A8 high byte, AD7-AD0 low byte). ALE pulses HIGH. Status lines IO/M\'=0, S1=1, S0=0.',
      2: 'T2: ALE returns LOW. RD\' strobe asserts LOW. Memory access time begins while AD7-AD0 floats awaiting data.',
      3: 'T3: Memory data is transferred into internal CPU register. RD\' returns HIGH to complete transfer.',
    },
  },
  'memory-write': {
    id: 'memory-write',
    title: 'Memory Write Cycle (3 T-States)',
    tStates: 3,
    iom: 0,
    s1: 0,
    s0: 1,
    isRead: false,
    description: 'Writes 8-bit data from CPU register (e.g. Accumulator) into the designated memory address.',
    tStateDetails: {
      1: 'T1: Address placed on address bus. ALE pulses HIGH to latch low address. IO/M\'=0, S1=0, S0=1.',
      2: 'T2: ALE goes LOW. CPU places data to be written onto AD7-AD0 bus. WR\' line goes LOW.',
      3: 'T3: Memory writes data byte while WR\' remains low. WR\' rises HIGH at the end of T3 to latch data into RAM cell.',
    },
  },
  'io-read': {
    id: 'io-read',
    title: 'I/O Read Cycle (3 T-States)',
    tStates: 3,
    iom: 1,
    s1: 1,
    s0: 0,
    isRead: true,
    description: 'Reads data from an external input port (e.g. IN 80H). Port address is duplicated on both A15-A8 and AD7-AD0.',
    tStateDetails: {
      1: 'T1: 8-bit Port address is duplicated onto both A15-A8 and AD7-AD0. ALE pulses HIGH. IO/M\'=1, S1=1, S0=0.',
      2: 'T2: ALE goes LOW. RD\' goes LOW. Selected I/O port decodes address and places data on AD7-AD0.',
      3: 'T3: CPU reads input byte into Accumulator. RD\' de-asserts to HIGH.',
    },
  },
  'io-write': {
    id: 'io-write',
    title: 'I/O Write Cycle (3 T-States)',
    tStates: 3,
    iom: 1,
    s1: 0,
    s0: 1,
    isRead: false,
    description: 'Sends data from Accumulator to an output port (e.g. OUT 01H). Port address appears on both address halves.',
    tStateDetails: {
      1: 'T1: Port address duplicated on A15-A8 and AD7-AD0. ALE pulses HIGH. IO/M\'=1, S1=0, S0=1.',
      2: 'T2: Data from Accumulator output onto AD7-AD0. WR\' asserts LOW.',
      3: 'T3: Output port latches data on the rising edge of WR\'.',
    },
  },
}

export function Interactive8085Timing() {
  const [selectedCycle, setSelectedCycle] = React.useState<MachineCycle>('opcode-fetch')
  const [activeTState, setActiveTState] = React.useState<number>(1)

  const cycle = CYCLES[selectedCycle]

  // Switch cycle resets T-state if exceeding current cycle length
  const handleCycleChange = (c: MachineCycle) => {
    setSelectedCycle(c)
    if (activeTState > CYCLES[c].tStates) {
      setActiveTState(1)
    }
  }

  // Waveform dimensions
  const svgWidth = 600
  const svgHeight = 240
  const leftMargin = 90
  const plotWidth = svgWidth - leftMargin - 20
  const tWidth = plotWidth / cycle.tStates

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4">
        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
          Hardware Bus Waveform Engine
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Intel 8085 Bus Timing Diagram Simulator
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Switch between machine cycles and scrub clock states (T1–T4) to inspect synchronized signal transitions on CLK, ALE, Address/Data, and Read/Write strobes.
        </p>
      </div>

      {/* Cycle Selector Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        {(Object.keys(CYCLES) as MachineCycle[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleCycleChange(key)}
            className={cn(
              'px-3 py-1.5 rounded-lg transition-colors font-medium cursor-pointer border',
              selectedCycle === key
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            )}
          >
            {CYCLES[key].title.split(' (')[0]}
          </button>
        ))}
      </div>

      {/* SVG Waveform Rendering */}
      <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 overflow-x-auto text-zinc-100 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800 text-[11px] text-zinc-400">
          <span>Current Cycle: <strong className="text-emerald-400">{cycle.title}</strong></span>
          <span>Status: IO/M'={cycle.iom}, S1={cycle.s1}, S0={cycle.s0}</span>
        </div>

        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full max-w-full select-none">
          {/* T-State Column Guides */}
          {Array.from({ length: cycle.tStates }).map((_, i) => {
            const x = leftMargin + i * tWidth
            const isCurrent = activeTState === i + 1
            return (
              <g key={i}>
                <rect
                  x={x}
                  y={0}
                  width={tWidth}
                  height={svgHeight}
                  fill={isCurrent ? 'rgba(16, 185, 129, 0.08)' : 'none'}
                />
                <line x1={x} y1={0} x2={x} y2={svgHeight} stroke="#27272a" strokeDasharray="3 3" />
                <text x={x + tWidth / 2} y={15} fill={isCurrent ? '#10b981' : '#71717a'} textAnchor="middle" fontSize={11} fontWeight={isCurrent ? 'bold' : 'normal'}>
                  T{i + 1}
                </text>
              </g>
            )
          })}
          <line x1={leftMargin + cycle.tStates * tWidth} y1={0} x2={leftMargin + cycle.tStates * tWidth} y2={svgHeight} stroke="#27272a" strokeDasharray="3 3" />

          {/* Active T-State Highlight Cursor */}
          <line
            x1={leftMargin + (activeTState - 1) * tWidth + tWidth / 2}
            y1={18}
            x2={leftMargin + (activeTState - 1) * tWidth + tWidth / 2}
            y2={svgHeight}
            stroke="#10b981"
            strokeWidth={1.5}
            strokeDasharray="2 2"
          />

          {/* Signal 1: CLK */}
          <g transform="translate(0, 30)">
            <text x={10} y={15} fill="#a1a1aa" fontSize={10}>CLK</text>
            <path
              d={Array.from({ length: cycle.tStates })
                .map((_, i) => {
                  const x = leftMargin + i * tWidth
                  const half = tWidth / 2
                  return `M ${x} 20 L ${x} 5 L ${x + half} 5 L ${x + half} 20 L ${x + tWidth} 20`
                })
                .join(' ')}
              stroke="#38bdf8"
              strokeWidth={1.5}
              fill="none"
            />
          </g>

          {/* Signal 2: ALE */}
          <g transform="translate(0, 65)">
            <text x={10} y={15} fill="#a1a1aa" fontSize={10}>ALE</text>
            <path
              d={`M ${leftMargin} 20 L ${leftMargin + 10} 5 L ${leftMargin + tWidth - 10} 5 L ${leftMargin + tWidth} 20 L ${leftMargin + cycle.tStates * tWidth} 20`}
              stroke="#fbbf24"
              strokeWidth={1.5}
              fill="none"
            />
          </g>

          {/* Signal 3: A15-A8 (Higher Order Address) */}
          <g transform="translate(0, 100)">
            <text x={10} y={15} fill="#a1a1aa" fontSize={10}>A15 - A8</text>
            {/* Bus envelope */}
            <path
              d={`M ${leftMargin} 12.5 L ${leftMargin + 10} 5 L ${leftMargin + cycle.tStates * tWidth - 10} 5 L ${leftMargin + cycle.tStates * tWidth} 12.5 L ${leftMargin + cycle.tStates * tWidth - 10} 20 L ${leftMargin + 10} 20 Z`}
              stroke="#a78bfa"
              strokeWidth={1.2}
              fill="rgba(167, 139, 250, 0.1)"
            />
            <text x={leftMargin + 30} y={15} fill="#c4b5fd" fontSize={9}>Higher Address (Valid throughout)</text>
          </g>

          {/* Signal 4: AD7-AD0 (Multiplexed Address / Data) */}
          <g transform="translate(0, 135)">
            <text x={10} y={15} fill="#a1a1aa" fontSize={10}>AD7 - AD0</text>
            {/* T1: Address Envelope */}
            <path
              d={`M ${leftMargin} 12.5 L ${leftMargin + 5} 5 L ${leftMargin + tWidth - 5} 5 L ${leftMargin + tWidth} 12.5 L ${leftMargin + tWidth - 5} 20 L ${leftMargin + 5} 20 Z`}
              stroke="#a78bfa"
              strokeWidth={1.2}
              fill="rgba(167, 139, 250, 0.1)"
            />
            <text x={leftMargin + tWidth / 2} y={15} fill="#c4b5fd" fontSize={8} textAnchor="middle">Addr</text>

            {/* T2 onwards: High-Z then Data Envelope */}
            {cycle.isRead ? (
              <>
                {/* Floating in early T2 */}
                <line x1={leftMargin + tWidth} y1={12.5} x2={leftMargin + tWidth + 15} y2={12.5} stroke="#52525b" strokeDasharray="2 2" />
                {/* Data in late T2 to T3 */}
                <path
                  d={`M ${leftMargin + tWidth + 15} 12.5 L ${leftMargin + tWidth + 20} 5 L ${leftMargin + (cycle.id === 'opcode-fetch' ? 3 * tWidth : 3 * tWidth) - 5} 5 L ${leftMargin + (cycle.id === 'opcode-fetch' ? 3 * tWidth : 3 * tWidth)} 12.5 L ${leftMargin + (cycle.id === 'opcode-fetch' ? 3 * tWidth : 3 * tWidth) - 5} 20 L ${leftMargin + tWidth + 20} 20 Z`}
                  stroke="#34d399"
                  strokeWidth={1.2}
                  fill="rgba(52, 211, 153, 0.1)"
                />
                <text x={leftMargin + 2 * tWidth} y={15} fill="#6ee7b7" fontSize={9} textAnchor="middle">
                  {cycle.id === 'opcode-fetch' ? 'Opcode Byte' : 'Data In'}
                </text>
              </>
            ) : (
              <>
                {/* Write Data Envelope starting in T2 */}
                <path
                  d={`M ${leftMargin + tWidth + 5} 12.5 L ${leftMargin + tWidth + 10} 5 L ${leftMargin + 3 * tWidth - 5} 5 L ${leftMargin + 3 * tWidth} 12.5 L ${leftMargin + 3 * tWidth - 5} 20 L ${leftMargin + tWidth + 10} 20 Z`}
                  stroke="#34d399"
                  strokeWidth={1.2}
                  fill="rgba(52, 211, 153, 0.1)"
                />
                <text x={leftMargin + 2 * tWidth} y={15} fill="#6ee7b7" fontSize={9} textAnchor="middle">Data Out</text>
              </>
            )}
          </g>

          {/* Signal 5: RD' or WR' */}
          <g transform="translate(0, 175)">
            <text x={10} y={15} fill="#a1a1aa" fontSize={10}>{cycle.isRead ? "RD'" : "WR'"}</text>
            {cycle.isRead ? (
              <path
                d={`M ${leftMargin} 5 L ${leftMargin + tWidth + 10} 5 L ${leftMargin + tWidth + 10} 20 L ${leftMargin + (cycle.id === 'opcode-fetch' ? 3 * tWidth : 3 * tWidth) - 10} 20 L ${leftMargin + (cycle.id === 'opcode-fetch' ? 3 * tWidth : 3 * tWidth) - 10} 5 L ${leftMargin + cycle.tStates * tWidth} 5`}
                stroke="#f43f5e"
                strokeWidth={1.5}
                fill="none"
              />
            ) : (
              <path
                d={`M ${leftMargin} 5 L ${leftMargin + tWidth + 15} 5 L ${leftMargin + tWidth + 15} 20 L ${leftMargin + 3 * tWidth - 10} 20 L ${leftMargin + 3 * tWidth - 10} 5 L ${leftMargin + cycle.tStates * tWidth} 5`}
                stroke="#f43f5e"
                strokeWidth={1.5}
                fill="none"
              />
            )}
          </g>

          {/* Signal 6: IO/M', S1, S0 Status */}
          <g transform="translate(0, 210)">
            <text x={10} y={12} fill="#a1a1aa" fontSize={9}>IO/M', S1, S0</text>
            <path
              d={`M ${leftMargin} 10 L ${leftMargin + 5} 5 L ${leftMargin + cycle.tStates * tWidth - 5} 5 L ${leftMargin + cycle.tStates * tWidth} 10 L ${leftMargin + cycle.tStates * tWidth - 5} 15 L ${leftMargin + 5} 15 Z`}
              stroke="#fb923c"
              strokeWidth={1.2}
              fill="rgba(251, 146, 60, 0.1)"
            />
            <text x={leftMargin + 20} y={12} fill="#fdba74" fontSize={8}>Status stable across cycle</text>
          </g>
        </svg>
      </div>

      {/* Scrubbable T-State Stepper Controls */}
      <div className="flex items-center justify-between p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-xl my-4 shadow-2xs">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-zinc-500 mr-1">Inspect State:</span>
          {Array.from({ length: cycle.tStates }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveTState(i + 1)}
              className={cn(
                'w-8 h-8 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center border',
                activeTState === i + 1
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs'
                  : 'bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700/80 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700/60'
              )}
            >
              T{i + 1}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant="outline"
            disabled={activeTState <= 1}
            onClick={() => setActiveTState((prev) => Math.max(1, prev - 1))}
            className="text-xs font-mono h-8"
          >
            ← Prev
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={activeTState >= cycle.tStates}
            onClick={() => setActiveTState((prev) => Math.min(cycle.tStates, prev + 1))}
            className="text-xs font-mono h-8"
          >
            Next →
          </Button>
        </div>
      </div>

      {/* T-State Hardware Action Card */}
      <div className="p-4 md:p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-xs text-zinc-700 dark:text-zinc-300 space-y-1.5 shadow-2xs">
        <div className="flex items-center justify-between font-semibold text-zinc-900 dark:text-zinc-100">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-zinc-100" />
            Silicon Activity in State T{activeTState}:
          </span>
          <span className="font-mono text-[11px] text-zinc-500">Clock State {activeTState} of {cycle.tStates}</span>
        </div>
        <p className="leading-relaxed text-zinc-600 dark:text-zinc-400 mt-1">
          {cycle.tStateDetails[activeTState]}
        </p>
      </div>
    </div>
  )
}
